import copy
import http.server
import json
import os
import sqlite3
import sys
import tempfile
import threading
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import merge  # noqa: E402
import scan  # noqa: E402

ROUTES = {}


class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        code, body = ROUTES.get(self.path.split("?")[0], (404, ""))
        self.send_response(code)
        self.end_headers()
        self.wfile.write(body.encode())

    def log_message(self, *args):
        pass


def make_ig_db(path, run_status="partial", run_error=None, failed=5, total=100, snapshots=12000, stats=None):
    db = sqlite3.connect(path)
    now_ms = int(time.time() * 1000)
    db.executescript(
        """
        CREATE TABLE runs (id INTEGER PRIMARY KEY, kind TEXT, status TEXT, started_at INT, finished_at INT,
                           heartbeat_at INT, error TEXT, stats TEXT);
        CREATE TABLE run_items (id INTEGER PRIMARY KEY, run_id INT, status TEXT, error TEXT);
        CREATE TABLE reel_snapshots (id INTEGER PRIMARY KEY, stat_date TEXT);
        CREATE TABLE accounts (id INTEGER PRIMARY KEY, status TEXT, link_check TEXT);
        """
    )
    db.execute("INSERT INTO runs VALUES (1, 'scheduled', ?, ?, ?, ?, ?, ?)",
               (run_status, now_ms - 3_600_000, now_ms - 600_000, now_ms - 600_000, run_error, stats))
    for i in range(total):
        st = "failed" if i < failed else "done"
        db.execute("INSERT INTO run_items (run_id, status, error) VALUES (1, ?, ?)",
                   (st, "TikHub /v1/fetch_user_reels HTTP 400: Request failed. Please retry" if st == "failed" else None))
    today = scan.datetime.now(scan.BRT).strftime("%Y-%m-%d")
    db.executemany("INSERT INTO reel_snapshots (stat_date) VALUES (?)", [(today,)] * snapshots)
    db.execute("INSERT INTO accounts (status, link_check) VALUES ('active', 'ok')")
    db.commit()
    db.close()


def make_cp_dbs(root, failed_batches=0, push_uncertain=0, phone_checked_ago=60):
    now = time.time()
    p = os.path.join(root, "pipeline.db")
    db = sqlite3.connect(p)
    db.execute("CREATE TABLE batches (id TEXT, data TEXT, status TEXT, created REAL)")
    for i in range(failed_batches):
        db.execute("INSERT INTO batches VALUES (?, ?, 'failed', ?)",
                   (f"b{i}", json.dumps({"error": "RunPod GPU not set up"}), now - 3600))
    db.execute("INSERT INTO batches VALUES ('ok', '{}', 'done', ?)", (now - 3600,))
    db.commit()
    db.close()

    s = os.path.join(root, "shipping.db")
    db = sqlite3.connect(s)
    db.executescript(
        """
        CREATE TABLE shipments (id TEXT, status TEXT);
        CREATE TABLE shipping_upload_jobs (sequence INT, last_error TEXT, updated REAL);
        CREATE TABLE pending_builds (id TEXT, created REAL, last_error TEXT);
        INSERT INTO shipments VALUES ('s1', 'ready');
        """
    )
    db.commit()
    db.close()

    f = os.path.join(root, "farm.db")
    db = sqlite3.connect(f)
    db.executescript(
        """
        CREATE TABLE deliveries (id TEXT, status TEXT, updated REAL, error TEXT);
        CREATE TABLE phone_activity (device TEXT, last_drop REAL, checked REAL);
        """
    )
    for i in range(push_uncertain):
        db.execute("INSERT INTO deliveries VALUES (?, 'push_uncertain', ?, NULL)", (f"d{i}", now))
    db.execute("INSERT INTO phone_activity VALUES ('p1', ?, ?)", (now - 3600, now - phone_checked_ago))
    db.commit()
    db.close()
    return p, s, f


HEALTHY_PROCS = [
    r"C:\Hive\content-pipeline\runtime\python\pythonw.exe watchdog.py",
    r"C:\Hive\nodejs\node.exe node_modules/next/dist/bin/next start -p 3200 -H 127.0.0.1",
    r"node.exe node_modules/tsx/dist/cli.mjs --env-file=.env src/worker/index.ts",
]


class ScanTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        cls.base = f"http://127.0.0.1:{cls.server.server_port}"
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = self.tmp.name
        ROUTES.clear()
        ROUTES.update({
            "/ig-public": (200, "ok"),
            "/ig-local": (200, "ok"),
            "/ig-ready": (200, '{"status":200,"readyConnections":4}'),
            "/cp-public": (302, ""),
            "/api": (200, '{"ok":true}'),
            "/portal": (302, ""),
            "/ship": (200, "{}"),
            "/farm": (200, "{}"),
            "/legacy": (200, '{"readyConnections":4}'),
            "/new": (200, '{"readyConnections":4}'),
        })
        self.logs = {}
        for key in scan.LOGS:
            path = os.path.join(self.root, key.replace("/", "_") + ".log")
            open(path, "w").close()
            self.logs[key] = path

    def tearDown(self):
        self.tmp.cleanup()

    def params(self, **overrides):
        ig_db = os.path.join(self.root, "ig.db")
        if not os.path.exists(ig_db):
            make_ig_db(ig_db)
        if not os.path.exists(os.path.join(self.root, "pipeline.db")):
            make_cp_dbs(self.root)
        b = self.base
        p = {
            "paths": {
                "ig_public": b + "/ig-public", "ig_local": b + "/ig-local", "ig_tunnel_ready": b + "/ig-ready",
                "ig_db": ig_db, "cp_public": b + "/cp-public", "cp_api": b + "/api", "cp_portal": b + "/portal",
                "cp_ship": b + "/ship", "cp_farm": b + "/farm", "cp_pm": "http://127.0.0.1:1/x", "cp_auto": "http://127.0.0.1:1/x",
                "cp_legacy_ready": b + "/legacy", "cp_new_ready": b + "/new",
                "cp_pipeline_db": os.path.join(self.root, "pipeline.db"),
                "cp_shipping_db": os.path.join(self.root, "shipping.db"),
                "cp_farm_db": os.path.join(self.root, "farm.db"),
            },
            "logs": self.logs,
            "procs": HEALTHY_PROCS,
        }
        p.update(overrides)
        return p

    def test_service_account_email_on_every_scan(self):
        sa = os.path.join(self.root, "sa.json")
        with open(sa, "w", encoding="utf-8") as fh:
            json.dump({"client_email": "robot@test.iam.gserviceaccount.com", "private_key": "x"}, fh)
        env_path = os.path.join(self.root, "google.env")
        with open(env_path, "w", encoding="utf-8") as fh:
            fh.write("GOOGLE_SA_CLIENT_EMAIL=drive-bot@test.iam.gserviceaccount.com\nGOOGLE_SA_PRIVATE_KEY=x\n")
        base_paths = self.params()["paths"]
        base_paths["ig_google_sa"] = sa
        base_paths["cp_google_env"] = env_path
        result = scan.Scan(self.params(paths=base_paths)).run()
        self.assertEqual(result["nodes"]["igsystem"]["sheets"]["e"], "robot@test.iam.gserviceaccount.com")
        self.assertEqual(result["nodes"]["content-pipeline"]["drive"]["e"], "drive-bot@test.iam.gserviceaccount.com")

    def test_healthy_scan_has_no_issues(self):
        result = scan.Scan(self.params()).run()
        self.assertEqual(result["issues"], [])
        self.assertEqual(result["nodes"]["igsystem"]["web"]["s"], "ok")
        self.assertEqual(result["nodes"]["igsystem"]["worker"]["s"], "ok")
        self.assertEqual(result["nodes"]["content-pipeline"]["portal"]["s"], "ok")
        self.assertEqual(result["nodes"]["content-pipeline"]["pm"]["s"], "desconhecido")
        self.assertEqual(set(result["offsets"]), set(scan.LOGS))

    def test_failed_run_with_no_calls_is_attention(self):
        make_ig_db(os.path.join(self.root, "ig.db"), run_status="failed", run_error=None,
                   stats='{"igCalls": 0, "failedModels": 14}', total=0, failed=0)
        result = scan.Scan(self.params()).run()
        worker = next(i for i in result["issues"] if i["k"] == "igsystem:worker:run_failed")
        self.assertEqual(worker["sev"], "atencao")
        self.assertIn("nenhuma chamada", worker["m"])

    def test_usd_uses_brazilian_grouping(self):
        self.assertEqual(scan.usd(1318.05), "US$ 1.318,05")

    def test_tikhub_origin_ignores_the_instagram_path(self):
        self.assertEqual(scan.tikhub_origin("https://api.tikhub.io/api/v1/instagram"), "https://api.tikhub.io")
        self.assertEqual(scan.tikhub_origin(None), "https://api.tikhub.io")

    def test_invalid_grant_in_run_stats(self):
        make_ig_db(os.path.join(self.root, "ig.db"), run_status="failed", run_error=None,
                   stats='{"models":[{"error":"invalid_grant: account not found"}]}', total=0, failed=0)
        result = scan.Scan(self.params()).run()
        worker = next(i for i in result["issues"] if i["k"] == "igsystem:worker:run_failed")
        self.assertEqual(worker["sev"], "atencao")
        self.assertIn("Google", worker["m"])
        self.assertEqual(result["nodes"]["igsystem"]["sheets"]["s"], "falha")

    def test_invalid_grant_marks_sheets_as_failing(self):
        make_ig_db(os.path.join(self.root, "ig.db"), run_status="failed",
                   run_error="invalid_grant: Invalid grant: account not found", total=0, failed=0)
        result = scan.Scan(self.params()).run()
        keys = {i["k"] for i in result["issues"]}
        self.assertIn("igsystem:sheets:invalid_grant", keys)
        self.assertEqual(result["nodes"]["igsystem"]["sheets"]["s"], "falha")

    def test_high_failure_rate_points_to_tikhub(self):
        make_ig_db(os.path.join(self.root, "ig.db"), failed=90, total=100, snapshots=0)
        result = scan.Scan(self.params()).run()
        self.assertEqual(result["nodes"]["igsystem"]["tikhub"]["s"], "falha")
        keys = {i["k"] for i in result["issues"]}
        self.assertIn("igsystem:tikhub:run_failures", keys)
        self.assertIn("igsystem:tikhub:no_reels", keys)

    def test_down_services_and_missing_processes(self):
        ROUTES["/api"] = (500, "")
        ROUTES.pop("/legacy")
        result = scan.Scan(self.params(procs=[])).run()
        cp = result["nodes"]["content-pipeline"]
        self.assertEqual(cp["api"]["s"], "falha")
        self.assertEqual(cp["tun"]["s"], "falha")
        self.assertEqual(cp["watchdog"]["s"], "falha")
        self.assertEqual(result["nodes"]["igsystem"]["worker"]["s"], "falha")

    def test_cp_database_signals(self):
        make_cp_dbs(self.root, failed_batches=3, push_uncertain=1, phone_checked_ago=3600)
        result = scan.Scan(self.params()).run()
        keys = {i["k"] for i in result["issues"]}
        self.assertIn("content-pipeline:washer:batch_gpu", keys)
        self.assertIn("content-pipeline:farm:push_uncertain", keys)
        self.assertIn("content-pipeline:farmext:stale", keys)

    def test_logs_only_read_new_lines_and_detect_reset(self):
        first = scan.Scan(self.params()).run()
        with open(self.logs["cp/portal"], "a") as fh:
            fh.write('127.0.0.1 - - "GET /api/pack-availability HTTP/1.1" 502 -\n' * 4)
        with open(self.logs["ig/worker"], "a") as fh:
            fh.write("[worker] [Some Model] FAILED: invalid_grant: account not found user@example.com\n")
        second = scan.Scan(self.params(offsets=first["offsets"])).run()
        issues = {i["k"]: i for i in second["issues"]}
        self.assertEqual(issues["content-pipeline:portal:log_502"]["n"], 4)
        ev = issues["igsystem:sheets:log_google"]["ev"]
        self.assertNotIn("example.com", ev)
        self.assertNotIn("Some Model", ev)

        open(self.logs["cp/api"], "w").close()
        offsets = dict(second["offsets"], **{"cp/api": 10_000})
        third = scan.Scan(self.params(offsets=offsets)).run()
        self.assertIn("content-pipeline:watchdog:logs_reset", {i["k"] for i in third["issues"]})

    def test_noise_is_ignored(self):
        first = scan.Scan(self.params()).run()
        with open(self.logs["cp/shipping"], "a") as fh:
            fh.write("ERROR Pending build abc: 4 pack shortage\n" * 50)
        second = scan.Scan(self.params(offsets=first["offsets"])).run()
        self.assertEqual(second["issues"], [])


class MergeTests(unittest.TestCase):
    def base_state(self):
        return {"version": 1, "updatedAt": "2026-12-17T17:00:00-03:00", "scans": [], "nodes": {},
                "incidents": [], "offsets": {}}

    def scan_with(self, at, issues, hourly=True):
        return {"at": at, "dur": 30.0, "hourly": hourly,
                "nodes": {"igsystem": {"web": {"s": "falha" if issues else "ok", "m": "x"}}, "content-pipeline": {}},
                "issues": issues, "offsets": {"ig/web": 10}}

    def test_dedupe_and_auto_close(self):
        issue = {"k": "igsystem:web:down", "sys": "igsystem", "node": "web", "sev": "falha", "m": "caiu", "n": 0}
        state = merge.merge(self.base_state(), self.scan_with("2026-12-17T17:30:00-03:00", [issue]))
        state = merge.merge(state, self.scan_with("2026-12-17T18:00:00-03:00", [issue]))
        self.assertEqual(len(state["incidents"]), 1)
        self.assertTrue(state["incidents"][0]["open"])
        self.assertEqual(state["incidents"][0]["lastSeen"], "2026-12-17T18:00:00-03:00")

        state = merge.merge(state, self.scan_with("2026-12-17T18:30:00-03:00", []))
        self.assertTrue(state["incidents"][0]["open"])
        state = merge.merge(state, self.scan_with("2026-12-17T19:00:00-03:00", []))
        self.assertFalse(state["incidents"][0]["open"])
        self.assertEqual(state["incidents"][0]["resolvedAt"], "2026-12-17T19:00:00-03:00")

        state = merge.merge(state, self.scan_with("2026-12-17T19:30:00-03:00", [issue]))
        self.assertEqual(len(state["incidents"]), 2)
        self.assertEqual(len(state["scans"]), 5)
        self.assertEqual(state["scans"][-1]["statuses"]["igsystem:web"], "falha")

    def test_log_counts_accumulate(self):
        issue = {"k": "content-pipeline:portal:log_502", "sys": "content-pipeline", "node": "portal",
                 "sev": "atencao", "m": "502", "n": 4}
        state = merge.merge(self.base_state(), self.scan_with("2026-12-17T17:30:00-03:00", [issue]))
        state = merge.merge(state, self.scan_with("2026-12-17T18:00:00-03:00", [dict(issue, n=3)]))
        self.assertEqual(state["incidents"][0]["count"], 7)

    def test_hourly_incident_survives_non_hourly_scans(self):
        issue = {"k": "igsystem:tikhub:low_balance", "sys": "igsystem", "node": "tikhub", "sev": "atencao",
                 "m": "saldo", "n": 0, "h": True}
        state = merge.merge(self.base_state(), self.scan_with("2026-12-17T17:30:00-03:00", [issue]))
        for at in ("2026-12-17T18:00:00-03:00", "2026-12-17T18:30:00-03:00", "2026-12-17T19:00:00-03:00"):
            state = merge.merge(state, self.scan_with(at, [], hourly=False))
        self.assertTrue(state["incidents"][0]["open"])

    def test_seed_incidents_close_when_not_seen(self):
        seed_path = os.path.join(os.path.dirname(__file__), "..", "..", "dashboard", "src", "data", "seed-state.json")
        with open(seed_path, encoding="utf-8") as fh:
            state = json.load(fh)
        before = sum(1 for i in state["incidents"] if i["open"])
        for at in ("2026-12-17T18:00:00-03:00", "2026-12-17T18:30:00-03:00"):
            state = merge.merge(copy.deepcopy(state), self.scan_with(at, []))
        after = sum(1 for i in state["incidents"] if i["open"])
        self.assertGreater(before, 0)
        self.assertEqual(after, 0)


if __name__ == "__main__":
    unittest.main()
