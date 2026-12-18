"""One-off: re-write state-detail.enc from team ciphertext using env secrets."""

from __future__ import annotations

import os
import sys

from merge import load_full_state, write_public_and_team


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("usage: reencrypt_detail.py path/to/state.json")

    state_path = sys.argv[1]
    team = os.environ.get("MONITOR_STATE_ENCRYPTION_KEY", "").strip() or None
    detail = os.environ.get("MONITOR_DETAIL_ENCRYPTION_KEY", "").strip() or None
    if not team:
        sys.exit("MONITOR_STATE_ENCRYPTION_KEY missing in env")
    if not detail:
        sys.exit("MONITOR_DETAIL_ENCRYPTION_KEY missing in env")

    full = load_full_state(state_path, team, detail)
    if not full:
        full = load_full_state(state_path, team, None)
    if not full:
        sys.exit("could not load full state")

    write_public_and_team(full, state_path, team, detail)
    print("state-detail.enc rewritten")


if __name__ == "__main__":
    main()