import json
import os
import shutil
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from node_help_export import node_help_source_path, write_node_help_detail  # noqa: E402
from team_crypto import NODE_HELP_DETAIL_FILENAME, decrypt_team_blob  # noqa: E402

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))


class NodeHelpExportTest(unittest.TestCase):
    def test_roundtrip(self) -> None:
        source = node_help_source_path(REPO_ROOT)
        self.assertTrue(os.path.isfile(source), source)
        with tempfile.TemporaryDirectory() as tmp:
            help_dir = os.path.join(tmp, "monitor", "help")
            os.makedirs(help_dir, exist_ok=True)
            shutil.copy(source, os.path.join(help_dir, "node-help-team.json"))
            state_path = os.path.join(tmp, "monitor", "data", "state.json")
            os.makedirs(os.path.dirname(state_path), exist_ok=True)
            with open(state_path, "w", encoding="utf-8") as fh:
                json.dump({"version": 1}, fh)
            secret = "test-secret-node-help"
            self.assertTrue(write_node_help_detail(state_path, secret))
            enc_path = os.path.join(os.path.dirname(state_path), NODE_HELP_DETAIL_FILENAME)
            self.assertTrue(os.path.isfile(enc_path))
            with open(enc_path, encoding="utf-8") as fh:
                blob = fh.read()
            out = decrypt_team_blob(blob, secret)
            self.assertEqual(out.get("version"), 1)
            self.assertIn("igsystem:worker", out.get("pt", {}))


if __name__ == "__main__":
    unittest.main()