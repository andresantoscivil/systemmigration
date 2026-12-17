import copy
import json
import os
import unittest

from public_export import to_public_state


class PublicExportTest(unittest.TestCase):
    def test_strips_incidents_and_sensitive_node_fields(self):
        seed = os.path.join(
            os.path.dirname(__file__),
            "..",
            "..",
            "dashboard",
            "src",
            "data",
            "seed-state.json",
        )
        with open(seed, encoding="utf-8") as fh:
            full = json.load(fh)
        public = to_public_state(full)
        self.assertEqual(public["incidents"], [])
        self.assertEqual(public["offsets"], {})
        for sys, nodes in public["nodes"].items():
            for _nid, n in nodes.items():
                self.assertNotIn("saEmail", n)
        raw = copy.deepcopy(full)
        raw["nodes"]["igsystem"]["web"] = {
            "status": "falha",
            "msg": "detalhe secreto",
            "checkedAt": "2026-12-17T12:00:00-03:00",
            "saEmail": "x@y.z",
        }
        pub = to_public_state(raw)
        self.assertIn("login da equipe", pub["nodes"]["igsystem"]["web"]["msg"])
        self.assertNotIn("saEmail", pub["nodes"]["igsystem"]["web"])


if __name__ == "__main__":
    unittest.main()