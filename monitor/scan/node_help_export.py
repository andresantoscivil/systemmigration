"""Write encrypted team node-help for the public dashboard (paths and secret names)."""

from __future__ import annotations

import json
import os

from team_crypto import NODE_HELP_DETAIL_FILENAME, encrypt_team_blob


def repo_root_from_state_path(state_path: str) -> str:
    state_dir = os.path.dirname(os.path.abspath(state_path))
    return os.path.abspath(os.path.join(state_dir, "..", ".."))


def node_help_source_path(repo_root: str) -> str:
    return os.path.join(repo_root, "monitor", "help", "node-help-team.json")


def write_node_help_detail(state_path: str, detail_secret: str | None) -> bool:
    """Encrypt monitor/help/node-help-team.json → monitor/data/node-help-detail.enc."""
    if not detail_secret or not detail_secret.strip():
        return False
    repo_root = repo_root_from_state_path(state_path)
    source = node_help_source_path(repo_root)
    if not os.path.isfile(source):
        return False
    with open(source, encoding="utf-8") as fh:
        bundle = json.load(fh)
    if not isinstance(bundle, dict) or bundle.get("version") != 1:
        raise ValueError("node-help-team.json: expected version 1 object")
    state_dir = os.path.dirname(os.path.abspath(state_path))
    os.makedirs(state_dir, exist_ok=True)
    out_path = os.path.join(state_dir, NODE_HELP_DETAIL_FILENAME)
    with open(out_path, "w", encoding="utf-8") as fh:
        fh.write(encrypt_team_blob(bundle, detail_secret))
        fh.write("\n")
    return True