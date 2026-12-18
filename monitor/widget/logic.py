"""Regras da janelinha do Windows (testáveis em Linux)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Mapping, Sequence

STALE_MIN = 40
REPEAT_MIN = 60
SYSTEMS = ("igsystem", "content-pipeline")
LABELS = {"igsystem": "IGSystem", "content-pipeline": "Pipeline"}
MONITOR_MAP_BASE = "https://spam-checker.apps.grok.bot"


def monitor_map_url(system: str, base: str | None = None) -> str:
    root = (base or MONITOR_MAP_BASE).rstrip("/")
    return f"{root}/?system={system}"


SYSTEM_URLS = {
    "igsystem": monitor_map_url("igsystem"),
    "content-pipeline": monitor_map_url("content-pipeline"),
}
STATE_URL = (
    "https://raw.githubusercontent.com/andresantoscivil/systemmigration/"
    "cursor/monitor-data-136a/monitor/data/state.json"
)
PROBLEM_STATUS = frozenset({"falha", "atencao"})


def parse_iso(iso: str) -> datetime | None:
    if not iso:
        return None
    try:
        return datetime.fromisoformat(iso.replace("Z", "+00:00"))
    except ValueError:
        return None


def minutes_since(iso: str, now: datetime) -> float:
    dt = parse_iso(iso)
    if dt is None:
        return float("inf")
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    return max(0.0, (now - dt).total_seconds() / 60.0)


def is_stale(updated_at: str, now: datetime) -> bool:
    return minutes_since(updated_at, now) > STALE_MIN


def open_incidents_for(state: Mapping[str, Any], system: str) -> list[dict[str, Any]]:
    out = []
    for inc in state.get("incidents") or []:
        if not inc.get("open"):
            continue
        if inc.get("system") != system:
            continue
        out.append(inc)
    out.sort(key=lambda i: (0 if i.get("severity") == "falha" else 1, i.get("lastSeen") or ""))
    return out


def node_has_problem(state: Mapping[str, Any], system: str) -> bool:
    nodes = (state.get("nodes") or {}).get(system) or {}
    for node in nodes.values():
        if node.get("status") in PROBLEM_STATUS:
            return True
    return False


def problem_count(state: Mapping[str, Any], system: str) -> tuple[int, int, int]:
    """Returns (falhas, atencoes, total) — desconhecido is not counted."""
    nodes = (state.get("nodes") or {}).get(system) or {}
    falhas = sum(1 for n in nodes.values() if n.get("status") == "falha")
    atencoes = sum(1 for n in nodes.values() if n.get("status") == "atencao")
    return falhas, atencoes, falhas + atencoes


def count_problem_nodes(state: Mapping[str, Any], system: str) -> int:
    nodes = (state.get("nodes") or {}).get(system) or {}
    return sum(1 for node in nodes.values() if node.get("status") in PROBLEM_STATUS)


def compress_system_messages(messages: list[str], problem_node_count: int) -> list[str]:
    if not messages:
        return messages
    trimmed = [str(m).strip() for m in messages if str(m).strip()]
    generic_prefixes = ("Há um alerta neste componente", "There is an alert on this component")
    if problem_node_count > 0 and trimmed and all(any(t.startswith(p) for p in generic_prefixes) for t in trimmed):
        if problem_node_count == 1:
            return ["1 componente em alerta (detalhe no mapa com senha de visitante)."]
        return [f"{problem_node_count} componentes em alerta (detalhe no mapa com senha de visitante)."]
    seen: set[str] = set()
    out: list[str] = []
    for t in trimmed:
        if t in seen:
            continue
        seen.add(t)
        out.append(t)
    return out


def system_light(state: Mapping[str, Any], system: str, now: datetime) -> dict[str, Any]:
    updated = str(state.get("updatedAt") or "")
    stale = is_stale(updated, now)
    label = LABELS[system]
    incidents = open_incidents_for(state, system)
    problem_node_count = count_problem_nodes(state, system)
    falhas, atencoes, total_problems = problem_count(state, system)
    red = stale or bool(incidents) or problem_node_count > 0

    messages: list[str] = []
    if stale:
        messages.append("A monitoração parou de atualizar (sem varredura recente).")
    for inc in incidents:
        summary = str(inc.get("summary") or "").strip()
        if summary:
            messages.append(summary)
    if not messages and red and problem_node_count > 0:
        nodes = (state.get("nodes") or {}).get(system) or {}
        for node in nodes.values():
            if node.get("status") in PROBLEM_STATUS:
                msg = str(node.get("msg") or STATUS_LABEL.get(node.get("status"), "")).strip()
                if msg:
                    messages.append(msg)
    if not messages and red:
        messages.append("Há um problema aberto neste sistema.")

    messages = compress_system_messages(messages, problem_node_count)

    return {
        "system": system,
        "label": label,
        "red": red,
        "stale": stale,
        "messages": messages,
        "incidents": incidents,
        "falhas": falhas,
        "atencoes": atencoes,
        "problemCount": total_problems,
        "url": SYSTEM_URLS.get(system, ""),
    }


def lights_for_state(state: Mapping[str, Any], now: datetime | None = None) -> dict[str, dict[str, Any]]:
    now = now or datetime.now(timezone.utc)
    return {sid: system_light(state, sid, now) for sid in SYSTEMS}


def popup_text(light: Mapping[str, Any]) -> str:
    msgs = light.get("messages") or []
    if not msgs:
        return "Tudo normal."
    return "\n".join(f"• {m}" for m in msgs)


def hover_status_line(light: Mapping[str, Any]) -> str:
    stale = bool(light.get("stale"))
    falhas = int(light.get("falhas") or 0)
    atencoes = int(light.get("atencoes") or 0)
    if stale:
        return "Sem varredura recente"
    if falhas > 0:
        line = f"{falhas} falha(s)"
        if atencoes > 0:
            line += f", {atencoes} atenção(ões)"
        return line
    if atencoes > 0:
        return f"{atencoes} atenção(ões)"
    return "Tudo normal"


def hover_summary(light: Mapping[str, Any]) -> dict[str, Any]:
    """Balão rápido no hover da janelinha: título, status e linhas de detalhe."""
    msgs = [str(m).strip() for m in (light.get("messages") or []) if str(m).strip()]
    lines = msgs if msgs else ["Tudo normal."]
    return {
        "title": str(light.get("label") or ""),
        "status": hover_status_line(light),
        "lines": lines,
    }


def notification_plan(
    state: Mapping[str, Any],
    last_notified: Mapping[str, str],
    now: datetime | None = None,
    repeat_min: int = REPEAT_MIN,
) -> tuple[list[dict[str, str]], dict[str, str]]:
    """Retorna toasts a enviar e o mapa atualizado id -> iso do último aviso."""
    now = now or datetime.now(timezone.utc)
    now_iso = now.isoformat()
    updated = str(state.get("updatedAt") or "")
    out: list[dict[str, str]] = []
    new_map = dict(last_notified)

    def maybe_notify(key: str, title: str, body: str) -> None:
        prev = last_notified.get(key)
        if not prev:
            out.append({"key": key, "title": title, "body": body})
            new_map[key] = now_iso
            return
        prev_dt = parse_iso(prev)
        if prev_dt is None:
            out.append({"key": key, "title": title, "body": body})
            new_map[key] = now_iso
            return
        if prev_dt.tzinfo is None:
            prev_dt = prev_dt.replace(tzinfo=timezone.utc)
        delta_min = (now - prev_dt).total_seconds() / 60.0
        if delta_min >= repeat_min:
            out.append({"key": key, "title": title, "body": body})
            new_map[key] = now_iso

    if is_stale(updated, now):
        maybe_notify(
            "stale:monitor",
            "Hive Monitor",
            "Sem varredura recente: o mapa pode estar desatualizado.",
        )

    open_keys = set()
    for inc in state.get("incidents") or []:
        if not inc.get("open"):
            continue
        iid = str(inc.get("id") or inc.get("key") or "")
        if not iid:
            continue
        open_keys.add(iid)
        sys_label = LABELS.get(str(inc.get("system")), "Hive")
        body = str(inc.get("summary") or "Problema aberto.").strip()
        maybe_notify(iid, f"{sys_label} — atenção", body)

    for key in list(new_map):
        if key.startswith("stale:"):
            if not is_stale(updated, now):
                del new_map[key]
            continue
        if key not in open_keys:
            del new_map[key]

    return out, new_map


STATUS_LABEL = {
    "ok": "Normal",
    "atencao": "Atenção",
    "falha": "Falha",
    "desconhecido": "Sem dado",
}