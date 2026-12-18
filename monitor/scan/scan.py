"""Read-only health scan of the Hive server (IGsystem + Content Pipeline).

Runs on the server with the embedded interpreter, fed through stdin so nothing is written to disk:
    python - <base64-json-params>
Params (all optional): {"offsets": {logKey: bytes}, "hourly": bool, "paths": {...}, "procs": [...]}
Prints one compact JSON document on stdout. Never prints secret values or account names.
"""

import base64
import json
import os
import re
import sqlite3
import subprocess
import sys
import time
import urllib.error
import urllib.request
from urllib.parse import urlsplit
from datetime import datetime, timedelta, timezone

BRT = timezone(timedelta(hours=-3))
IG = "igsystem"
CP = "content-pipeline"

DEFAULT_PATHS = {
    "ig_public": "https://instagram.hivemarketingspace.com/login",
    "ig_local": "http://127.0.0.1:3200/login",
    "ig_tunnel_ready": "http://127.0.0.1:20304/ready",
    "ig_db": r"C:\Hive\igsystem\data\igsystem.db",
    "ig_env": r"C:\Hive\igsystem\.env",
    "ig_google_sa": r"C:\Hive\igsystem\secrets\google-service-account.json",
    "cp_public": "https://pipeline.hivemarketingspace.com/",
    "cp_api": "http://127.0.0.1:8865/health",
    "cp_portal": "http://127.0.0.1:8871/health",
    "cp_ship": "http://127.0.0.1:8873/health",
    "cp_farm": "http://127.0.0.1:8867/health",
    "cp_pm": "http://127.0.0.1:8870/health",
    "cp_auto": "http://127.0.0.1:8872/health",
    "cp_legacy_ready": "http://127.0.0.1:20303/ready",
    "cp_new_ready": "http://127.0.0.1:20301/ready",
    "cp_pipeline_db": r"C:\Hive\content-pipeline\pipeline.db",
    "cp_shipping_db": r"C:\Hive\content-pipeline\shipping-packs.sqlite3",
    "cp_farm_db": r"C:\Hive\content-pipeline\farm-bridge.db",
    "cp_google_env": r"C:\Hive\content-pipeline\google-service-account.env",
    "tikhub_default_base": "https://api.tikhub.io",
}

LOGS = {
    "ig/worker": (IG, r"C:\Hive\igsystem\logs\worker.log"),
    "ig/web": (IG, r"C:\Hive\igsystem\logs\web.log"),
    "ig/tunnel": (IG, r"C:\Hive\igsystem\logs\tunnel.log"),
    "cp/api": (CP, r"C:\Hive\content-pipeline\logs\api.log"),
    "cp/portal": (CP, r"C:\Hive\content-pipeline\logs\portal.err.log"),
    "cp/shipping": (CP, r"C:\Hive\content-pipeline\logs\shipping.log"),
    "cp/farm": (CP, r"C:\Hive\content-pipeline\logs\farm.log"),
    "cp/watchdog": (CP, r"C:\Hive\content-pipeline\logs\watchdog.log"),
    "cp/legacy": (CP, r"C:\Hive\hive-tunnels\hive-legacy.log"),
    "cp/newtunnel": (CP, r"C:\Hive\hive-tunnels\hive-pipeline.log"),
}

MAX_LOG_READ = 2 * 1024 * 1024


class Scan:
    def __init__(self, params):
        self.params = params
        self.paths = {**DEFAULT_PATHS, **params.get("paths", {})}
        self.logs = {k: (s, params.get("logs", {}).get(k, p)) for k, (s, p) in LOGS.items()}
        self.prev_offsets = params.get("offsets", {})
        self.hourly = bool(params.get("hourly"))
        self.nodes = {IG: {}, CP: {}}
        self.issues = []
        self.offsets = {}
        self.now = time.time()
        self._procs = params.get("procs")

    # ---- result helpers -------------------------------------------------
    def node(self, system, node_id, status, msg, **extra):
        prev = self.nodes[system].get(node_id) or {}
        rank = {"ok": 0, "desconhecido": 1, "atencao": 2, "falha": 3}
        merged = dict(prev)
        merged.update({k: v for k, v in extra.items() if v})
        if not prev or rank[status] >= rank[prev.get("s", "ok")]:
            merged["s"] = status
            merged["m"] = msg
        self.nodes[system][node_id] = merged

    def issue(self, system, node_id, code, sev, msg, evidence=None, n=0, hourly=False):
        self.issues.append({
            "k": f"{system}:{node_id}:{code}",
            "sys": system,
            "node": node_id,
            "sev": sev,
            "m": msg,
            "ev": sanitize(evidence) if evidence else None,
            "n": n,
            "h": hourly,
        })
        self.node(system, node_id, sev, msg)

    def guarded(self, system, node_id, fn):
        try:
            fn()
        except Exception as exc:  # each check must not break the scan
            self.node(system, node_id, "desconhecido", f"Não consegui verificar ({type(exc).__name__}).")

    # ---- primitives -----------------------------------------------------
    def procs(self):
        if self._procs is None:
            self._procs = list_processes()
        return self._procs

    def has_proc(self, pattern):
        p = pattern.lower().replace("\\", "/")
        return any(p in (c or "").lower().replace("\\", "/") for c in self.procs())

    # ---- IGsystem -------------------------------------------------------
    def check_ig(self):
        self.guarded(IG, "cloudflare", lambda: self.http_node(IG, "cloudflare", self.paths["ig_public"], public=True))
        self.guarded(IG, "web", self.ig_web)
        self.guarded(IG, "cloudflared", lambda: self.tunnel_node(IG, "cloudflared", self.paths["ig_tunnel_ready"], "Túnel"))
        self.guarded(IG, "watchdog", lambda: self.watchdog_node(IG))
        self.guarded(IG, "worker", self.ig_runs)
        self.guarded(IG, "db", self.ig_db)
        self._annotate_ig_sheets_email()
        if self.hourly:
            self.guarded(IG, "sheets", self.ig_google)
            self.guarded(IG, "tikhub", self.ig_tikhub)
        self._tie_run_to_google()

    def ig_web(self):
        code, _ = http_get(self.paths["ig_local"])
        alive = self.has_proc("next start -p 3200")
        if code and code < 500:
            self.node(IG, "web", "ok", "Site respondendo em 127.0.0.1:3200.")
        elif not alive:
            self.issue(IG, "web", "down", "falha", "O processo do site não está rodando; o watchdog deve religar em até 30 s.")
        else:
            self.issue(IG, "web", "http", "falha", f"O site local não respondeu ({code or 'sem resposta'}).")

    def ig_runs(self):
        db = ro(self.paths["ig_db"])
        try:
            last = db.execute(
                "SELECT id, kind, status, started_at, finished_at, heartbeat_at, error FROM runs ORDER BY id DESC LIMIT 1"
            ).fetchone()
            sched = db.execute(
                "SELECT id, status, started_at, finished_at, error, stats FROM runs WHERE kind = 'scheduled' ORDER BY id DESC LIMIT 1"
            ).fetchone()
            worker_alive = self.has_proc("src/worker/index.ts")
            if not worker_alive:
                self.issue(IG, "worker", "down", "falha", "O processo do worker não está rodando: nenhuma coleta vai acontecer.")
            if last and last[2] == "running":
                hb_min = minutes_since_ms(last[5] or last[3], self.now)
                done, failed, total = item_counts(db, last[0])
                if hb_min > 5:
                    self.issue(IG, "worker", "stalled", "falha", f"A run #{last[0]} está travada: sem sinal de vida há {hb_min} min.")
                else:
                    self.node(IG, "worker", "ok", f"Run #{last[0]} em andamento: {done + failed}/{total} contas ({failed} com falha).")
            elif worker_alive:
                self.node(IG, "worker", "ok", "Worker vivo e aguardando a próxima run.")

            if sched:
                rid, status, started, finished, error, stats = sched
                age_h = minutes_since_ms(started, self.now) / 60
                if age_h > 26:
                    self.issue(IG, "worker", "no_daily_run", "atencao", f"Nenhuma coleta agendada nas últimas {int(age_h)} h.")
                if status == "failed":
                    err = error or ""
                    google = "invalid_grant" in err or "invalid_grant" in (stats or "") or "account not found" in err
                    if google:
                        self.issue(IG, "sheets", "invalid_grant", "falha",
                                   "A chave do Google foi recusada (invalid_grant): a coleta diária não consegue ler as planilhas.",
                                   (err or "invalid_grant")[:160])
                        self.issue(IG, "worker", "run_failed", "atencao",
                                   f"A run agendada #{rid} falhou e não coletou nada: a chave do Google foi recusada.",
                                   (err or "invalid_grant")[:160])
                    else:
                        calls = _stat(stats, "igCalls")
                        if calls == 0:
                            self.issue(IG, "worker", "run_failed", "atencao",
                                       f"A run agendada #{rid} falhou sem fazer nenhuma chamada ao Instagram.", err[:160] or None)
                        else:
                            self.issue(IG, "worker", "run_failed", "falha", f"A run agendada #{rid} falhou.", err[:160] or None)
                elif status in ("partial", "succeeded"):
                    done, failed, total = item_counts(db, rid)
                    rate = failed / total if total else 0
                    top = top_errors(db, rid)
                    if rate >= 0.2 and top:
                        tik = sum(c for e, c in top if "tikhub" in e.lower() or "instagram" in e.lower() or "HTTP 4" in e)
                        node_id = "tikhub" if tik >= top[0][1] else "worker"
                        sev = "falha" if rate >= 0.5 else "atencao"
                        self.issue(IG, node_id, "run_failures", sev,
                                   f"A run #{rid} terminou com {failed} de {total} contas falhando ({round(rate * 100)}%).",
                                   top[0][0][:160])
                    elif self.nodes[IG].get("tikhub") is None:
                        self.node(IG, "tikhub", "ok", f"Última coleta: {done} de {total} contas lidas.")
                    if status != "running" and started and minutes_since_ms(finished or started, self.now) < 20 * 60:
                        self.ig_snapshots(db)
            missing = db.execute(
                "SELECT count(*) FROM accounts WHERE status = 'active' AND link_check = 'missing'"
            ).fetchone()
            if missing and missing[0]:
                self.issue(IG, "mls", "lander_missing", "atencao",
                           f"{missing[0]} contas ativas sem lander encontrado no mylocalsocials.")
            else:
                self.node(IG, "mls", "ok", "Landers encontrados para as contas ativas.")
        finally:
            db.close()

    def ig_snapshots(self, db):
        today = datetime.now(BRT).strftime("%Y-%m-%d")
        n = db.execute(
            "SELECT count(*) FROM reel_snapshots WHERE id > (SELECT max(id) - 60000 FROM reel_snapshots) AND stat_date = ?",
            (today,),
        ).fetchone()[0]
        if n < 1000:
            self.issue(IG, "tikhub", "no_reels", "falha" if n == 0 else "atencao",
                       f"A coleta de hoje gravou só {n} registros de reels (normal: 11 a 15 mil): o feed de reels pode estar quebrado.")

    def ig_db(self):
        size = os.path.getsize(self.paths["ig_db"])
        wal = self.paths["ig_db"] + "-wal"
        wal_size = os.path.getsize(wal) if os.path.exists(wal) else 0
        db = ro(self.paths["ig_db"])
        try:
            db.execute("SELECT count(*) FROM runs").fetchone()
        finally:
            db.close()
        if wal_size > 512 * 1024 * 1024:
            self.issue(IG, "db", "wal", "atencao", f"O arquivo WAL está grande ({mb(wal_size)}); o banco pode estar sem checkpoint.")
        else:
            self.node(IG, "db", "ok", f"Banco legível, {mb(size)} (WAL {mb(wal_size)}).")

    def _annotate_ig_sheets_email(self):
        try:
            with open(self.paths["ig_google_sa"], encoding="utf-8-sig") as fh:
                email = (json.load(fh).get("client_email") or "").strip()
        except OSError:
            email = ""
        if not email:
            return
        if "sheets" not in self.nodes[IG]:
            self.node(IG, "sheets", "desconhecido", "Conta Google Sheets (sem teste de token nesta varredura).", e=email)
        else:
            self.nodes[IG]["sheets"]["e"] = email

    def ig_google(self):
        with open(self.paths["ig_google_sa"], encoding="utf-8-sig") as fh:
            info = json.load(fh)
        email = (info.get("client_email") or "").strip()
        if email:
            self.nodes[IG].setdefault("sheets", {"s": "desconhecido", "m": ""})
            self.nodes[IG]["sheets"]["e"] = email
        ok, detail = google_token(info, "https://www.googleapis.com/auth/spreadsheets.readonly")
        if ok:
            self.node(IG, "sheets", "ok", "A chave do Google foi aceita: as planilhas podem ser lidas.")
        else:
            self.issue(IG, "sheets", "invalid_grant" if "invalid_grant" in detail else "token", "falha",
                       "A chave do Google foi recusada: a coleta diária não consegue ler as planilhas.", detail, hourly=True)

    def ig_tikhub(self):
        env = read_env(self.paths["ig_env"])
        key = env.get("TIKHUB_KEY", "")
        # TIKHUB_BASE_URL in the app already includes /api/v1/instagram, so keep only the host.
        base = tikhub_origin(env.get("TIKHUB_BASE_URL") or self.paths["tikhub_default_base"])
        if not key:
            self.node(IG, "tikhub", "desconhecido", "Chave da TikHub não encontrada no .env.")
            return
        code, body = http_get(f"{base}/api/v1/tikhub/user/get_user_info", headers={"Authorization": f"Bearer {key}"}, timeout=15)
        if code != 200:
            self.issue(IG, "tikhub", "account", "falha", f"A conta da TikHub não respondeu como esperado (HTTP {code}).", hourly=True)
            return
        data = json.loads(body)
        balance = find_key(data, "balance")
        status = find_key(data, "api_key_status")
        disabled = find_key(data, "account_disabled")
        if disabled is True or (status is not None and status != 1):
            self.issue(IG, "tikhub", "key_inactive", "falha", "A chave da TikHub está inativa ou a conta foi bloqueada.", hourly=True)
        elif isinstance(balance, (int, float)) and balance < 100:
            self.issue(IG, "tikhub", "low_balance", "atencao" if balance >= 20 else "falha",
                       f"Saldo da TikHub baixo: {usd(balance)}.", hourly=True)
        elif self.nodes[IG].get("tikhub", {}).get("s") in (None, "ok"):
            bal = usd(balance) if isinstance(balance, (int, float)) else "saldo não informado"
            self.node(IG, "tikhub", "ok", f"Conta TikHub ativa, {bal}.")

    def _tie_run_to_google(self):
        """The failed run's text does not mention Google; the token check in the same scan does."""
        grant = next((i for i in self.issues if i["k"] == "igsystem:sheets:invalid_grant"), None)
        run = next((i for i in self.issues if i["k"] == "igsystem:worker:run_failed"), None)
        if not grant or not run or "Google" in run["m"]:
            return
        run["sev"] = "atencao"
        run["m"] = run["m"].rstrip(".") + ": a chave do Google foi recusada."
        if grant.get("ev"):
            run["ev"] = grant["ev"]
        self.nodes[IG]["worker"] = {"s": "atencao", "m": run["m"]}

    # ---- Content Pipeline ----------------------------------------------
    def check_cp(self):
        self.guarded(CP, "cf", lambda: self.http_node(CP, "cf", self.paths["cp_public"], public=True))
        for node_id, key, label in (("api", "cp_api", "Pipeline API"), ("ship", "cp_ship", "Shipping"),
                                    ("farm", "cp_farm", "Farm Bridge"), ("portal", "cp_portal", "Portal")):
            self.guarded(CP, node_id, lambda n=node_id, k=key, l=label: self.service_node(n, k, l))
        for node_id, key, label in (("pm", "cp_pm", "pack_manage"), ("auto", "cp_auto", "automation")):
            self.guarded(CP, node_id, lambda n=node_id, k=key, l=label: self.stopped_node(n, k, l))
        self.guarded(CP, "tun", lambda: self.tunnel_node(CP, "tun", self.paths["cp_legacy_ready"], "Túnel legado"))
        self.guarded(CP, "tunNew", self.cp_new_tunnel)
        self.guarded(CP, "watchdog", lambda: self.watchdog_node(CP))
        self.guarded(CP, "pdb", self.cp_batches)
        self.guarded(CP, "sdb", self.cp_shipping)
        self.guarded(CP, "fdb", self.cp_farm)
        self._annotate_cp_drive_email()
        if self.hourly:
            self.guarded(CP, "drive", self.cp_google)

    def service_node(self, node_id, key, label):
        code, _ = http_get(self.paths[key])
        if code and (code < 400 or (node_id == "portal" and code in (301, 302, 303, 307, 401))):
            self.node(CP, node_id, "ok", f"{label} respondendo.")
        else:
            self.issue(CP, node_id, "down", "falha", f"{label} não respondeu ({code or 'sem resposta'}); o watchdog deve religar em até 30 s.")

    def stopped_node(self, node_id, key, label):
        code, _ = http_get(self.paths[key], timeout=3)
        if code and code < 500:
            self.node(CP, node_id, "ok", f"{label} voltou a responder.")
        else:
            self.node(CP, node_id, "desconhecido", f"{label} continua parado (esperado).")

    def cp_new_tunnel(self):
        code, body = http_get(self.paths["cp_new_ready"], timeout=4)
        if code == 200:
            self.node(CP, "tunNew", "desconhecido", "Túnel novo conectado, aguardando a troca de DNS.")
        else:
            self.node(CP, "tunNew", "atencao", "Túnel novo desconectado (não leva tráfego ainda).")

    def cp_batches(self):
        db = ro(self.paths["cp_pipeline_db"])
        try:
            since = self.now - 24 * 3600
            rows = db.execute(
                "SELECT status, json_extract(data, '$.error') FROM batches WHERE created > ? ", (since,)
            ).fetchall()
            failed = [(e or "") for s, e in rows if s == "failed"]
            partial = sum(1 for s, _ in rows if s == "partial")
            self.node(CP, "pdb", "ok", f"Banco legível ({mb(os.path.getsize(self.paths['cp_pipeline_db']))}).")
            self.node(CP, "api", "ok", f"{len(rows)} batches nas últimas 24 h.")
            groups = {}
            for err in failed:
                low = err.lower()
                if "s3" in low or "404" in low or "not found" in low:
                    code = ("erp", "s3")
                elif "30" in low and ("second" in low or "segund" in low or "duration" in low or "long" in low):
                    code = ("washer", "duration")
                elif "timeout" in low or "reset" in low or "ssl" in low or "upload" in low:
                    code = ("washer", "upload")
                elif "gpu" in low or "runpod" in low or "render" in low or "ffmpeg" in low:
                    code = ("washer", "gpu")
                else:
                    code = ("washer", "other")
                groups.setdefault(code, []).append(err)
            labels = {
                ("washer", "gpu"): ("falhou porque a GPU do washer não subiu ou o render falhou", "falharam porque a GPU do washer não subiu ou o render falhou"),
                ("washer", "upload"): ("falhou no envio do vídeo ao washer (timeout ou conexão)", "falharam no envio do vídeo ao washer (timeout ou conexão)"),
                ("washer", "duration"): ("foi recusado por vídeo acima de 30 s", "foram recusados por vídeo acima de 30 s"),
                ("washer", "other"): ("falhou no washer", "falharam no washer"),
                ("erp", "s3"): ("falhou porque o vídeo original sumiu do ERP (404)", "falharam porque o vídeo original sumiu do ERP (404)"),
            }
            for (node_id, code), errs in groups.items():
                n = len(errs)
                verb = labels[(node_id, code)][0 if n == 1 else 1]
                noun = "batch" if n == 1 else "batches"
                self.issue(CP, node_id, f"batch_{code}", "atencao", f"{n} {noun} {verb} nas últimas 24 h.", errs[0][:160])
            if not groups:
                self.node(CP, "washer", "ok", f"Nenhum batch falhou nas últimas 24 h ({partial} parciais).")
                self.node(CP, "erp", "ok", "Nenhum vídeo original faltando nas últimas 24 h.")
        finally:
            db.close()

    def cp_shipping(self):
        db = ro(self.paths["cp_shipping_db"])
        try:
            self.node(CP, "sdb", "ok", f"Banco legível ({mb(os.path.getsize(self.paths['cp_shipping_db']))}).")
            ready = db.execute("SELECT count(*) FROM shipments WHERE status = 'ready'").fetchone()[0]
            errs = db.execute(
                "SELECT count(*), max(last_error) FROM shipping_upload_jobs WHERE last_error IS NOT NULL AND updated > ?",
                (self.now - 24 * 3600,),
            ).fetchone()
            if errs[0]:
                self.issue(CP, "drive", "upload_errors", "atencao", f"{errs[0]} uploads para o Drive tiveram erro nas últimas 24 h.", errs[1])
            else:
                self.node(CP, "drive", "ok", "Uploads para o Drive sem erro nas últimas 24 h.")
            pend = db.execute("SELECT count(*), min(created), max(last_error) FROM pending_builds").fetchone()
            if pend[0] and pend[1] and (self.now - pend[1]) > 6 * 3600:
                hours = int((self.now - pend[1]) / 3600)
                noun = "shipment" if pend[0] == 1 else "shipments"
                self.issue(CP, "ship", "pending_build", "atencao",
                           f"{pend[0]} {noun} esperando estoque há {hours} h.", pend[2])
            else:
                self.node(CP, "ship", "ok", f"{ready} shipments prontos para entrega.")
        finally:
            db.close()

    def cp_farm(self):
        db = ro(self.paths["cp_farm_db"])
        try:
            self.node(CP, "fdb", "ok", f"Banco legível ({mb(os.path.getsize(self.paths['cp_farm_db']))}).")
            day = self.now - 24 * 3600
            uncertain = db.execute(
                "SELECT count(*) FROM deliveries WHERE status NOT IN ('delivered', 'upload_failed')"
            ).fetchone()[0]
            failed = db.execute(
                "SELECT count(*), max(error) FROM deliveries WHERE status = 'upload_failed' AND updated > ?", (day,)
            ).fetchone()
            if uncertain:
                self.issue(CP, "farm", "push_uncertain", "atencao",
                           f"{uncertain} entrega(s) sem confirmação da farm: conferir se o telefone recebeu o link.")
            if failed[0]:
                self.issue(CP, "farm", "delivery_failed", "atencao", f"{failed[0]} entrega(s) falharam nas últimas 24 h.", failed[1])
            active = db.execute("SELECT count(*), max(checked) FROM phone_activity WHERE last_drop > ?", (day,)).fetchone()
            last_check = db.execute("SELECT max(checked) FROM phone_activity").fetchone()[0]
            if last_check and (self.now - last_check) > 15 * 60:
                mins = int((self.now - last_check) / 60)
                self.issue(CP, "farmext", "stale", "atencao",
                           f"O painel da farm não é consultado há {mins} min: o cookie de acesso pode ter expirado.")
            elif active[0] == 0:
                self.issue(CP, "farmext", "no_posts", "falha", "Nenhum telefone postou nas últimas 24 h.")
            else:
                self.node(CP, "farmext", "ok", f"{active[0]} telefones postaram nas últimas 24 h.")
        finally:
            db.close()

    def _annotate_cp_drive_email(self):
        env = read_env(self.paths["cp_google_env"])
        email = (env.get("GOOGLE_SA_CLIENT_EMAIL") or "").strip()
        if not email:
            return
        if "drive" not in self.nodes[CP]:
            self.node(CP, "drive", "desconhecido", "Conta Google Drive (sem teste de token nesta varredura).", e=email)
        else:
            self.nodes[CP]["drive"]["e"] = email

    def cp_google(self):
        env = read_env(self.paths["cp_google_env"])
        email = (env.get("GOOGLE_SA_CLIENT_EMAIL") or "").strip()
        if email:
            self.node(CP, "drive", self.nodes[CP].get("drive", {}).get("s", "desconhecido"),
                      self.nodes[CP].get("drive", {}).get("m", "Google Drive."), e=email)
        info = {
            "type": "service_account",
            "client_email": env.get("GOOGLE_SA_CLIENT_EMAIL", ""),
            "private_key": env.get("GOOGLE_SA_PRIVATE_KEY", "").replace("\\n", "\n"),
            "token_uri": "https://oauth2.googleapis.com/token",
        }
        ok, detail = google_token(info, "https://www.googleapis.com/auth/drive.readonly")
        if not ok:
            self.issue(CP, "drive", "token", "falha", "A chave do Google Drive foi recusada: uploads e entregas vão parar.", detail, hourly=True)

    # ---- shared ---------------------------------------------------------
    def http_node(self, system, node_id, url, public=False):
        code, _ = http_get(url, timeout=12)
        if code and code < 500:
            self.node(system, node_id, "ok", "O endereço público respondeu normalmente.")
        else:
            reason = "sem resposta" if not code else f"HTTP {code}"
            self.issue(system, node_id, "public_down", "falha", f"O endereço público não está abrindo ({reason}).")

    def tunnel_node(self, system, node_id, url, label):
        code, body = http_get(url, timeout=4)
        conns = None
        try:
            conns = json.loads(body).get("readyConnections") if code == 200 else None
        except Exception:
            pass
        if code == 200 and (conns is None or conns > 0):
            self.node(system, node_id, "ok", f"{label} conectado" + (f" ({conns} conexões)." if conns else "."))
        else:
            self.issue(system, node_id, "down", "falha", f"{label} desconectado: o site fica fora do ar até o watchdog religar.")

    def watchdog_node(self, system):
        if self.has_proc("watchdog.py"):
            self.node(system, "watchdog", "ok", "Watchdog rodando.")
        else:
            self.issue(system, "watchdog", "down", "falha", "O watchdog não está rodando: se algo cair, ninguém religa.")

    # ---- logs -----------------------------------------------------------
    def check_logs(self):
        for key, (system, path) in self.logs.items():
            try:
                self.read_log(key, system, path)
            except FileNotFoundError:
                pass
            except Exception:
                pass

    def read_log(self, key, system, path):
        size = os.path.getsize(path)
        self.offsets[key] = size
        if key not in self.prev_offsets:
            return
        start = self.prev_offsets[key]
        reset = size < start
        if reset:
            start = 0
        if reset and key.startswith("cp/") and key not in ("cp/legacy", "cp/newtunnel"):
            self.issue(CP, "watchdog", "logs_reset", "atencao", "Os logs do Content Pipeline foram reiniciados (RESTART_STACK ou reinício manual).")
        start = max(start, size - MAX_LOG_READ)
        if size == start:
            return
        with open(path, "rb") as fh:
            fh.seek(start)
            text = fh.read(size - start).decode("utf-8", errors="replace")
        lines = text.splitlines()
        for rule in LOG_RULES.get(key, []):
            hits = [ln for ln in lines if rule["re"].search(ln) and not (rule.get("ignore") and rule["ignore"].search(ln))]
            if len(hits) >= rule.get("min", 1):
                self.issue(system, rule["node"], rule["code"], rule["sev"], rule["msg"].format(n=len(hits)), hits[-1], n=len(hits))

    def run(self):
        t0 = time.time()
        self.check_ig()
        self.check_cp()
        self.check_logs()
        return {
            "v": 1,
            "at": datetime.now(BRT).isoformat(timespec="seconds"),
            "dur": round(time.time() - t0, 1),
            "hourly": self.hourly,
            "nodes": self.nodes,
            "issues": self.issues,
            "offsets": self.offsets,
        }


def rule(node, code, sev, pattern, msg, ignore=None, min_hits=1):
    return {"node": node, "code": code, "sev": sev, "re": re.compile(pattern, re.I),
            "ignore": re.compile(ignore, re.I) if ignore else None, "msg": msg, "min": min_hits}


LOG_RULES = {
    "ig/worker": [
        rule("sheets", "log_google", "falha", r"invalid_grant|googleapis|sheet.*(fail|error)", "{n} erro(s) de Google Sheets no log do worker."),
        rule("tikhub", "log_tikhub", "atencao", r"tikhub|refusing every request|fetch_user_", "{n} erro(s) da TikHub no log do worker.", min_hits=5),
        rule("mls", "log_mls", "atencao", r"Landing page not found|mylocalsocials.*(fail|error)", "{n} lander(s) do mylocalsocials não encontrados."),
        rule("erp", "log_erp", "atencao", r"(alias|erp).*(fail|error|40\d|50\d)", "{n} erro(s) do Alias ERP no log do worker."),
        rule("worker", "log_crash", "falha", r"Traceback|Unhandled|uncaught|FATAL|SqliteError|SQLITE_BUSY", "O worker registrou {n} erro(s) graves."),
    ],
    "ig/web": [
        rule("web", "log_error", "atencao", r"\berror\b|unhandled|EADDRINUSE", "O site registrou {n} erro(s).",
             ignore=r'does not work with "output: standalone"|MaxListeners'),
    ],
    "ig/tunnel": [
        rule("cloudflared", "log_error", "atencao", r"\bERR\b", "O túnel registrou {n} erro(s) de conexão.",
             ignore=r"context canceled|Retrying connection|Serve tunnel error.*retry", min_hits=10),
    ],
    "cp/api": [
        rule("api", "log_5xx", "atencao", r'" 5\d\d |Traceback|\bERROR\b', "A Pipeline API registrou {n} erro(s)."),
        rule("washer", "log_washer", "atencao", r"(variant|washer|runpod).*(fail|error|timeout)", "{n} erro(s) de comunicação com o washer."),
    ],
    "cp/portal": [
        rule("portal", "log_502", "atencao", r'" 50[234] ', "O portal devolveu {n} erro(s) 5xx (algum serviço interno não respondeu)."),
        rule("portal", "log_crash", "falha", r"Traceback", "O portal registrou {n} exceção(ões).", ignore=r"SyntaxWarning"),
    ],
    "cp/shipping": [
        rule("drive", "log_drive", "atencao", r"HttpError|googleapiclient.*error", "{n} erro(s) do Google Drive no shipping."),
        rule("ship", "log_crash", "atencao", r"Traceback|\bERROR\b", "O shipping registrou {n} erro(s).",
             ignore=r"Pending build|pack shortage|HttpError"),
    ],
    "cp/farm": [
        rule("farmext", "log_conn", "atencao", r"Connection(Error|Refused|Reset)|Max retries|timed out|401|403",
             "{n} falha(s) ao falar com o painel da farm."),
        rule("farm", "log_uncertain", "atencao", r"push_uncertain", "{n} entrega(s) ficaram sem confirmação."),
        rule("farm", "log_crash", "atencao", r"Traceback", "A Farm Bridge registrou {n} exceção(ões)."),
    ],
    "cp/watchdog": [
        rule("watchdog", "restart", "atencao", r"not running - starting it|starting it", "O watchdog precisou religar {n} serviço(s): algo caiu."),
        rule("watchdog", "log_crash", "falha", r"Traceback|pass failed", "O watchdog registrou {n} erro(s)."),
    ],
    "cp/legacy": [
        rule("tun", "aborts", "atencao", r"context canceled", "{n} requisições abortadas no túnel legado (lentidão no portal).", min_hits=20),
        rule("tun", "log_error", "atencao", r"\bERR\b", "O túnel legado registrou {n} erro(s) de conexão.", ignore=r"context canceled", min_hits=10),
    ],
    "cp/newtunnel": [
        rule("tunNew", "log_error", "atencao", r"\bERR\b", "O túnel novo registrou {n} erro(s).", min_hits=10),
    ],
}


# ---- helpers ------------------------------------------------------------
class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


_OPENER = urllib.request.build_opener(_NoRedirect)


def http_get(url, headers=None, timeout=6):
    req = urllib.request.Request(url, headers={"User-Agent": "hive-monitor/1", **(headers or {})})
    try:
        with _OPENER.open(req, timeout=timeout) as res:
            return res.status, res.read(200_000).decode("utf-8", errors="replace")
    except urllib.error.HTTPError as exc:
        return exc.code, ""
    except Exception:
        return None, ""


def ro(path):
    if not os.path.exists(path):
        raise FileNotFoundError(path)
    uri = "file:" + path.replace("\\", "/") + "?mode=ro"
    db = sqlite3.connect(uri, uri=True, timeout=5)
    db.execute("PRAGMA query_only = ON")
    return db


def item_counts(db, run_id):
    rows = dict(db.execute("SELECT status, count(*) FROM run_items WHERE run_id = ? GROUP BY status", (run_id,)).fetchall())
    total = sum(rows.values())
    return rows.get("done", 0), rows.get("failed", 0), total


def top_errors(db, run_id):
    return db.execute(
        "SELECT substr(error, 1, 120) AS e, count(*) FROM run_items WHERE run_id = ? AND status = 'failed' "
        "GROUP BY e ORDER BY 2 DESC LIMIT 3",
        (run_id,),
    ).fetchall()


def minutes_since_ms(ms, now):
    if not ms:
        return 10 ** 6
    return int((now - ms / 1000) / 60)


def usd(amount):
    text = f"{amount:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"US$ {text}"


def _stat(stats, key):
    try:
        data = json.loads(stats) if stats else {}
    except (TypeError, ValueError):
        return None
    return data.get(key) if isinstance(data, dict) else None


def tikhub_origin(base):
    """Account endpoints live on the host. The app's TIKHUB_BASE_URL includes /api/v1/instagram."""
    if not base:
        return "https://api.tikhub.io"
    parts = urlsplit(base if "://" in base else "https://" + base)
    if not parts.netloc:
        return "https://api.tikhub.io"
    return f"{parts.scheme}://{parts.netloc}"


def mb(n):
    return f"{n / 1024 / 1024:,.0f} MB".replace(",", ".")


def read_env(path):
    out = {}
    with open(path, encoding="utf-8-sig") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def find_key(obj, key):
    if isinstance(obj, dict):
        if key in obj:
            return obj[key]
        for v in obj.values():
            r = find_key(v, key)
            if r is not None:
                return r
    elif isinstance(obj, list):
        for v in obj:
            r = find_key(v, key)
            if r is not None:
                return r
    return None


def google_token(info, scope):
    try:
        from google.auth.transport.requests import Request
        from google.oauth2 import service_account
    except ImportError:
        return True, "google-auth indisponível"
    try:
        creds = service_account.Credentials.from_service_account_info(info, scopes=[scope])
        creds.refresh(Request())
        return True, ""
    except Exception as exc:
        text = str(exc)
        if "invalid_grant" in text:
            return False, "invalid_grant: " + ("account not found" if "account not found" in text else "chave recusada")
        return False, type(exc).__name__


def list_processes():
    if os.name == "nt":
        cmd = ["powershell", "-NoProfile", "-Command",
               "Get-CimInstance Win32_Process | ForEach-Object { $_.CommandLine }"]
    else:
        cmd = ["ps", "-eo", "args"]
    out = subprocess.run(cmd, capture_output=True, text=True, timeout=20, errors="replace").stdout
    return [ln.strip() for ln in out.splitlines() if ln.strip()]


_SANITIZERS = [
    (re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+"), "<email>"),
    (re.compile(r"(?i)(bearer|token|key|secret|password|cookie)[=: ]+\S+"), r"\1=<redigido>"),
    (re.compile(r"\b[A-Za-z0-9_\-]{32,}\b"), "<id>"),
    (re.compile(r"(https?://[^\s?]+)\?\S+"), r"\1?…"),
    (re.compile(r"@[A-Za-z0-9_.]{2,30}"), "@<conta>"),
    (re.compile(r"\[(?!worker\]|watchdog\])[^\]\n]{1,40}\]"), "[<modelo>]"),
]


def sanitize(text):
    if text is None:
        return None
    s = str(text).strip()
    for pat, rep in _SANITIZERS:
        s = pat.sub(rep, s)
    return s[:180]


def main(argv):
    params = {}
    if len(argv) > 1 and argv[1]:
        params = json.loads(base64.b64decode(argv[1]).decode("utf-8"))
    result = Scan(params).run()
    sys.stdout.write(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
    sys.stdout.write("\n")


if __name__ == "__main__":
    main(sys.argv)
