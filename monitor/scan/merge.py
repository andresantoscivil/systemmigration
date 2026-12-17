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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--state", required=True)
    ap.add_argument("--scan", required=True)
    ap.add_argument("--seed")
    args = ap.parse_args()

    if os.path.exists(args.state):
        with open(args.state, encoding="utf-8") as fh:
            state = json.load(fh)
    elif args.seed:
        with open(args.seed, encoding="utf-8") as fh:
            state = json.load(fh)
    else:
        sys.exit("state file missing and no --seed given")

    with open(args.scan, encoding="utf-8") as fh:
        scan = json.load(fh)

    merged = merge(state, scan)
    os.makedirs(os.path.dirname(os.path.abspath(args.state)), exist_ok=True)
    with open(args.state, "w", encoding="utf-8") as fh:
        json.dump(merged, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print(merged["scans"][-1]["summary"])


if __name__ == "__main__":
    main()
