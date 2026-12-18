import "server-only";
import { unstable_cache } from "next/cache";
import seed from "@/data/seed-state.json";
import { detailStateEncryptionKey } from "./app-secrets";
import { adminPasswordConfigured, resolveViewAccess } from "./viewer-access";
import { redactMonitorState, stripSensitiveFields } from "./redact";
import { DETAIL_STATE_PATH, decryptTeamState } from "./team-state-crypto";
import type { MonitorState, StatePayload } from "./types";

const DEFAULT_REPO = "andresantoscivil/systemmigration";
const DEFAULT_REF = "cursor/monitor-data-136a";
const STATE_PATH = "monitor/data/state.json";
const REVALIDATE_SEC = 60;

function isMonitorState(value: unknown): value is MonitorState {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<MonitorState>;
  return v.version === 1 && typeof v.updatedAt === "string" && Array.isArray(v.incidents) && typeof v.nodes === "object";
}

const fetchDetailState = unstable_cache(
  async (repo: string, ref: string, secret: string): Promise<MonitorState | null> => {
    const url = `https://raw.githubusercontent.com/${repo}/${ref}/${DETAIL_STATE_PATH}`;
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "hive-monitor" },
        next: { revalidate: REVALIDATE_SEC },
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) return null;
      const blob = await res.text();
      const data = await decryptTeamState(blob, secret);
      if (!isMonitorState(data)) return null;
      return data;
    } catch {
      return null;
    }
  },
  ["hive-monitor-detail-state"],
  { revalidate: REVALIDATE_SEC },
);

const fetchLiveState = unstable_cache(
  async (repo: string, ref: string): Promise<{ state: MonitorState | null; error?: string }> => {
    const url = `https://raw.githubusercontent.com/${repo}/${ref}/${STATE_PATH}`;
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "hive-monitor" },
        next: { revalidate: REVALIDATE_SEC },
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        return { state: null, error: `o arquivo ao vivo respondeu ${res.status}` };
      }
      const data: unknown = await res.json();
      if (!isMonitorState(data)) {
        return { state: null, error: "state.json em formato inesperado" };
      }
      return { state: data };
    } catch {
      return { state: null, error: "não foi possível ler o arquivo ao vivo" };
    }
  },
  ["hive-monitor-live-state"],
  { revalidate: REVALIDATE_SEC },
);

function shapeForClient(state: MonitorState, fullDetail: boolean): MonitorState {
  const base = fullDetail ? stripSensitiveFields(state) : redactMonitorState(stripSensitiveFields(state));
  return base;
}

function toHeaders(request?: Request | Headers): Headers {
  if (!request) return new Headers();
  return request instanceof Headers ? request : request.headers;
}

export async function loadState(request?: Request | Headers): Promise<StatePayload> {
  const headers = toHeaders(request);
  const { fullDetail, access } = await resolveViewAccess(headers);

  const repo = process.env.MONITOR_DATA_REPO?.trim() || DEFAULT_REPO;
  const ref = process.env.MONITOR_DATA_REF?.trim() || DEFAULT_REF;

  const live = await fetchLiveState(repo, ref);
  const meta = {
    restricted: !fullDetail,
    access,
    adminLoginAvailable: adminPasswordConfigured(),
  };

  if (live.state) {
    let merged = live.state;
    const detailKey = detailStateEncryptionKey();
    if (fullDetail && detailKey) {
      const detailed = await fetchDetailState(repo, ref, detailKey);
      if (detailed) merged = detailed;
    }
    return {
      state: shapeForClient(merged, fullDetail),
      source: "github",
      error: live.error,
      ...meta,
    };
  }

  const fallback = seed as MonitorState;
  return {
    state: fullDetail ? fallback : redactMonitorState(fallback),
    source: "seed",
    error: live.error,
    ...meta,
  };
}