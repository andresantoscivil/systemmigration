"""Public-safe monitor state for GitHub (matches dashboard redactMonitorState)."""

from __future__ import annotations

import copy
from typing import Any

SYSTEMS = ("igsystem", "content-pipeline")


def to_public_state(state: dict[str, Any]) -> dict[str, Any]:
    """Strip incidents, evidence paths, and detailed alert text for anonymous readers."""
    out = copy.deepcopy(state)
    nodes: dict[str, dict[str, dict[str, str]]] = {}
    for system in SYSTEMS:
        nodes[system] = {}
        for node_id, n in (state.get("nodes", {}).get(system) or {}).items():
            status = n.get("status", "desconhecido")
            msg = n.get("msg", "")
            if status in ("falha", "atencao"):
                msg = "Há um alerta neste componente; abra com login da equipe ou use a janelinha no Windows."
            elif status == "desconhecido":
                msg = "Sem leitura recente."
            nodes[system][node_id] = {
                "status": status,
                "msg": msg,
                "checkedAt": n.get("checkedAt", ""),
            }

    scans = []
    for s in state.get("scans", []):
        summary = s.get("summary", "")
        if "falha" in summary or "aten" in summary:
            summary = "Há alertas abertos (detalhe restrito)."
        scans.append({**s, "summary": summary})

    out["nodes"] = nodes
    out["incidents"] = []
    out["offsets"] = {}
    out["scans"] = scans
    return out