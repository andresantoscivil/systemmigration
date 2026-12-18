"""Merge one scan.py result into monitor/data/state.json.

    python merge.py --state path/to/state.json --scan scan.json [--seed seed-state.json]

Incidents are keyed by "<system>:<node>:<code>". A repeated issue updates the open incident;
an open incident closes after CLOSE_AFTER consecutive scans without it. Hourly-only incidents
are not counted as missing in scans that skipped the hourly checks.
"""

import argparse
import json
import os
import sys

from node_help_export import write_node_help_detail
from public_export import to_public_state
from team_crypto import (
    DETAIL_STATE_FILENAME,
    TEAM_STATE_FILENAME,
    decrypt_team_blob,
    encrypt_team_blob,
)

HISTORY = 48
CLOSE_AFTER = 2
SYSTEMS = ("igsystem", "content-pipeline")


def summarize(statuses):
    falhas = sum(1 for s in statuses.values() if s == "falha")
    atencoes = sum(1 for s in statuses.values() if s == "atencao")
    if not falhas and not atencoes:
        return "Tudo normal."
    parts = []
    if falhas:
        parts.append(f"{falhas} falha{'s' if falhas > 1 else ''}")
    if atencoes:
        parts.append(f"{atencoes} {'atenções' if atencoes > 1 else 'atenção'}")
    return " e ".join(parts) + "."


def merge(state, scan):
    at = scan["at"]
    hourly = bool(scan.get("hourly"))

    for system in SYSTEMS:
        state["nodes"].setdefault(system, {})
        for node_id, res in scan.get("nodes", {}).get(system, {}).items():
            entry = {"status": res["s"], "msg": res["m"], "checkedAt": at}
            if res.get("e"):
                entry["saEmail"] = res["e"]
            state["nodes"][system][node_id] = entry

    seen = set()
    by_key = {}
    for inc in state["incidents"]:
        if inc.get("open"):
            by_key[inc.get("key", inc["id"])] = inc

    for issue in scan.get("issues", []):
        key = issue["k"]
        if key in seen:
            existing = by_key[key]
            existing["count"] += max(issue.get("n", 0), 0)
            continue
        seen.add(key)
        inc = by_key.get(key)
        if inc:
            inc["lastSeen"] = at
            inc["count"] = inc.get("count", 1) + max(issue.get("n", 0), 0)
            inc["summary"] = issue["m"]
            if issue.get("ev"):
                inc["evidence"] = issue["ev"]
            if issue["sev"] == "falha":
                inc["severity"] = "falha"
            inc["missedScans"] = 0
        else:
            inc = {
                "id": key if not any(i["id"] == key for i in state["incidents"]) else f"{key}@{at}",
                "key": key,
                "system": issue["sys"],
                "node": issue["node"],
                "severity": issue["sev"],
                "firstSeen": at,
                "lastSeen": at,
                "count": max(issue.get("n", 0), 1),
                "summary": issue["m"],
                "open": True,
                "missedScans": 0,
            }
            if issue.get("ev"):
                inc["evidence"] = issue["ev"]
            if issue.get("h"):
                inc["hourly"] = True
            state["incidents"].append(inc)
            by_key[key] = inc

    for key, inc in by_key.items():
        if key in seen:
            continue
        if inc.get("hourly") and not hourly:
            continue
        inc["missedScans"] = inc.get("missedScans", 0) + 1
        if inc["missedScans"] >= CLOSE_AFTER:
            inc["open"] = False
            inc["resolvedAt"] = at

    statuses = {
        f"{system}:{node_id}": ns["status"]
        for system in SYSTEMS
        for node_id, ns in state["nodes"].get(system, {}).items()
    }
    state["scans"].append({
        "at": at,
        "durationSec": scan.get("dur", 0),
        "summary": summarize(statuses),
        "statuses": statuses,
    })
    state["scans"] = state["scans"][-HISTORY:]
    state["offsets"] = {**state.get("offsets", {}), **scan.get("offsets", {})}
    state["updatedAt"] = at

    closed = [i for i in state["incidents"] if not i.get("open")]
    if len(closed) > 200:
        closed.sort(key=lambda i: i.get("resolvedAt", ""))
        drop = {id(i) for i in closed[: len(closed) - 200]}
        state["incidents"] = [i for i in state["incidents"] if id(i) not in drop]
    return state


def _state_dir(state_path: str) -> str:
    return os.path.dirname(os.path.abspath(state_path))


def load_full_state(
    state_path: str,
    team_secret: str | None,
    detail_secret: str | None,
) -> dict:
    state_dir = _state_dir(state_path)
    detail_path = os.path.join(state_dir, DETAIL_STATE_FILENAME)
    if detail_secret and os.path.exists(detail_path):
        with open(detail_path, encoding="utf-8") as fh:
            return decrypt_team_blob(fh.read(), detail_secret)
    team_path = os.path.join(state_dir, TEAM_STATE_FILENAME)
    if team_secret and os.path.exists(team_path):
        with open(team_path, encoding="utf-8") as fh:
            return decrypt_team_blob(fh.read(), team_secret)
    if os.path.exists(state_path):
        with open(state_path, encoding="utf-8") as fh:
            return json.load(fh)
    return {}


def write_public_and_team(
    full: dict,
    state_path: str,
    team_secret: str | None,
    detail_secret: str | None,
) -> None:
    state_dir = _state_dir(state_path)
    os.makedirs(state_dir, exist_ok=True)
    public = to_public_state(full)
    with open(state_path, "w", encoding="utf-8") as fh:
        json.dump(public, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    if team_secret:
        team_path = os.path.join(state_dir, TEAM_STATE_FILENAME)
        with open(team_path, "w", encoding="utf-8") as fh:
            fh.write(encrypt_team_blob(full, team_secret))
            fh.write("\n")
    if detail_secret:
        detail_path = os.path.join(state_dir, DETAIL_STATE_FILENAME)
        with open(detail_path, "w", encoding="utf-8") as fh:
            fh.write(encrypt_team_blob(full, detail_secret))
            fh.write("\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--state", required=True, help="Public state.json path (redacted on write)")
    ap.add_argument("--scan", required=True)
    ap.add_argument("--seed")
    args = ap.parse_args()

    team_secret = os.environ.get("MONITOR_STATE_ENCRYPTION_KEY", "").strip() or None
    detail_secret = os.environ.get("MONITOR_DETAIL_ENCRYPTION_KEY", "").strip() or None
    state = load_full_state(args.state, team_secret, detail_secret)
    if not state:
        if args.seed:
            with open(args.seed, encoding="utf-8") as fh:
                state = json.load(fh)
        else:
            sys.exit("state file missing and no --seed given")

    with open(args.scan, encoding="utf-8") as fh:
        scan = json.load(fh)

    merged = merge(state, scan)
    write_public_and_team(merged, args.state, team_secret, detail_secret)
    if write_node_help_detail(args.state, detail_secret):
        print("node-help-detail.enc updated")
    print(merged["scans"][-1]["summary"])


if __name__ == "__main__":
    main()
