import "server-only";
import seed from "@/data/seed-state.json";
import type { MonitorState, StatePayload } from "./types";

const DEFAULT_REPO = "andresantoscivil/systemmigration";
const DEFAULT_REF = "cursor/monitor-data-136a";
const STATE_PATH = "monitor/data/state.json";

function isMonitorState(value: unknown): value is MonitorState {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<MonitorState>;
  return v.version === 1 && typeof v.updatedAt === "string" && Array.isArray(v.incidents) && typeof v.nodes === "object";
}

export async function loadState(): Promise<StatePayload> {
  const repo = process.env.MONITOR_DATA_REPO?.trim() || DEFAULT_REPO;
  const ref = process.env.MONITOR_DATA_REF?.trim() || DEFAULT_REF;
  const url = `https://raw.githubusercontent.com/${repo}/${ref}/${STATE_PATH}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "hive-monitor" },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      return { state: seed as MonitorState, source: "seed", error: `o arquivo ao vivo respondeu ${res.status}` };
    }
    const data: unknown = await res.json();
    if (!isMonitorState(data)) {
      return { state: seed as MonitorState, source: "seed", error: "state.json em formato inesperado" };
    }
    return { state: data, source: "github" };
  } catch {
    return { state: seed as MonitorState, source: "seed", error: "não foi possível ler o arquivo ao vivo" };
  }
}
