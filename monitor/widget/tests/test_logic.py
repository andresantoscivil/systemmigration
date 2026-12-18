import unittest
from datetime import datetime, timedelta, timezone

from monitor.widget.logic import (
    REPEAT_MIN,
    SYSTEM_URLS,
    compress_system_messages,
    hover_status_line,
    hover_summary,
    lights_for_state,
    notification_plan,
    popup_text,
    problem_count,
    system_light,
)

BRT = timezone(timedelta(hours=-3))


def sample_state(**overrides):
    base = {
        "version": 1,
        "updatedAt": datetime.now(BRT).isoformat(),
        "nodes": {
            "igsystem": {"sheets": {"status": "ok", "msg": "Ok."}},
            "content-pipeline": {"api": {"status": "ok", "msg": "Ok."}},
        },
        "incidents": [],
        "scans": [],
    }
    base.update(overrides)
    return base


class WidgetLogicTests(unittest.TestCase):
    def test_hover_summary_ok(self):
        now = datetime.now(BRT)
        lights = lights_for_state(sample_state(), now)
        summary = hover_summary(lights["igsystem"])
        self.assertEqual(summary["title"], "IGSystem")
        self.assertEqual(summary["status"], "Tudo normal")
        self.assertEqual(summary["lines"], ["Tudo normal."])

    def test_hover_status_with_failures(self):
        now = datetime.now(BRT)
        state = sample_state(
            nodes={
                "igsystem": {
                    "sheets": {"status": "falha", "msg": "Planilha parou."},
                    "worker": {"status": "atencao", "msg": "Worker lento."},
                },
                "content-pipeline": {"api": {"status": "ok", "msg": "Ok."}},
            }
        )
        light = system_light(state, "igsystem", now)
        self.assertEqual(hover_status_line(light), "1 falha(s), 1 atenção(ões)")
        summary = hover_summary(light)
        self.assertIn("Planilha", summary["lines"][0])

    def test_system_urls_open_live_map(self):
        for sid, url in SYSTEM_URLS.items():
            self.assertIn("?system=", url, sid)
            self.assertIn(sid, url, sid)
        self.assertIn("grok.bot", SYSTEM_URLS["igsystem"])

    def test_green_when_all_ok(self):
        now = datetime.now(BRT)
        lights = lights_for_state(sample_state(), now)
        self.assertFalse(lights["igsystem"]["red"])
        self.assertFalse(lights["content-pipeline"]["red"])
        self.assertEqual(popup_text(lights["igsystem"]), "Tudo normal.")

    def test_red_on_open_incident(self):
        now = datetime.now(BRT)
        state = sample_state(
            incidents=[
                {
                    "id": "ig:ship:wait",
                    "system": "content-pipeline",
                    "open": True,
                    "severity": "atencao",
                    "summary": "1 shipment esperando estoque.",
                    "lastSeen": now.isoformat(),
                }
            ]
        )
        lights = lights_for_state(state, now)
        self.assertFalse(lights["igsystem"]["red"])
        self.assertTrue(lights["content-pipeline"]["red"])
        self.assertIn("shipment", popup_text(lights["content-pipeline"]))

    def test_problem_count_ignores_desconhecido(self):
        now = datetime.now(BRT)
        state = sample_state(
            nodes={
                "igsystem": {
                    "sheets": {"status": "falha", "msg": "x"},
                    "worker": {"status": "atencao", "msg": "y"},
                    "pm": {"status": "desconhecido", "msg": "z"},
                },
                "content-pipeline": {"api": {"status": "ok", "msg": "Ok."}},
            }
        )
        self.assertEqual(problem_count(state, "igsystem"), (1, 1, 2))
        light = system_light(state, "igsystem", now)
        self.assertEqual(light["problemCount"], 2)

    def test_desconhecido_alone_not_red(self):
        now = datetime.now(BRT)
        state = sample_state(
            nodes={
                "igsystem": {"x": {"status": "desconhecido", "msg": "Parado."}},
                "content-pipeline": {"y": {"status": "ok", "msg": "Ok."}},
            }
        )
        self.assertFalse(system_light(state, "igsystem", now)["red"])

    def test_stale_marks_red_with_message(self):
        old = datetime.now(BRT) - timedelta(minutes=50)
        now = datetime.now(BRT)
        state = sample_state(updatedAt=old.isoformat())
        lights = lights_for_state(state, now)
        self.assertTrue(lights["igsystem"]["stale"])
        self.assertTrue(lights["igsystem"]["red"])
        self.assertIn("parou de atualizar", lights["igsystem"]["messages"][0].lower())

    def test_notify_new_incident_once(self):
        now = datetime.now(BRT)
        state = sample_state(
            incidents=[
                {
                    "id": "ig:sheets:grant",
                    "system": "igsystem",
                    "open": True,
                    "severity": "falha",
                    "summary": "Chave do Google recusada.",
                    "lastSeen": now.isoformat(),
                }
            ]
        )
        toasts, updated = notification_plan(state, {}, now)
        self.assertEqual(len(toasts), 1)
        self.assertEqual(updated["ig:sheets:grant"], now.isoformat())
        toasts2, _ = notification_plan(state, updated, now)
        self.assertEqual(len(toasts2), 0)

    def test_repeat_after_hour(self):
        now = datetime.now(BRT)
        state = sample_state(
            incidents=[
                {
                    "id": "ig:sheets:grant",
                    "system": "igsystem",
                    "open": True,
                    "severity": "falha",
                    "summary": "Chave do Google recusada.",
                    "lastSeen": now.isoformat(),
                }
            ]
        )
        past = now - timedelta(minutes=REPEAT_MIN + 1)
        toasts, updated = notification_plan(state, {"ig:sheets:grant": past.isoformat()}, now)
        self.assertEqual(len(toasts), 1)
        self.assertIn("Google", toasts[0]["body"])

    def test_clears_notify_key_when_resolved(self):
        now = datetime.now(BRT)
        state = sample_state(incidents=[])
        _, updated = notification_plan(state, {"ig:sheets:grant": now.isoformat()}, now)
        self.assertNotIn("ig:sheets:grant", updated)

    def test_compress_redacted_popup_messages(self):
        generic = "Há um alerta neste componente; abra com login da equipe ou use a janelinha no Windows."
        out = compress_system_messages([generic, generic, generic], 3)
        self.assertEqual(len(out), 1)
        self.assertIn("3 componentes", out[0])

    def test_system_light_collapses_generic_ig_messages(self):
        now = datetime.now(BRT)
        generic = "Há um alerta neste componente; abra com login da equipe ou use a janelinha no Windows."
        state = sample_state(
            nodes={
                "igsystem": {
                    "worker": {"status": "atencao", "msg": generic},
                    "mls": {"status": "atencao", "msg": generic},
                    "sheets": {"status": "falha", "msg": generic},
                },
                "content-pipeline": {"api": {"status": "ok", "msg": "Ok."}},
            }
        )
        light = system_light(state, "igsystem", now)
        self.assertEqual(len(light["messages"]), 1)
        self.assertIn("3 componentes", light["messages"][0])


if __name__ == "__main__":
    unittest.main()