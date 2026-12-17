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
  const token = process.env.MONITOR_GITHUB_TOKEN?.trim() ?? "";
  if (token === "") {
    return { state: seed as MonitorState, source: "seed" };
  }
  const repo = process.env.MONITOR_DATA_REPO?.trim() || DEFAULT_REPO;
  const ref = process.env.MONITOR_DATA_REF?.trim() || DEFAULT_REF;
  const url = `https://api.github.com/repos/${repo}/contents/${STATE_PATH}?ref=${encodeURIComponent(ref)}`;
  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/vnd.github.raw+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "hive-monitor",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      return { state: seed as MonitorState, source: "seed", error: `GitHub respondeu ${res.status}` };
    }
    const data: unknown = await res.json();
    if (!isMonitorState(data)) {
      return { state: seed as MonitorState, source: "seed", error: "state.json em formato inesperado" };
    }
    return { state: data, source: "github" };
  } catch {
    return { state: seed as MonitorState, source: "seed", error: "Não foi possível falar com o GitHub" };
  }
}
