import "server-only";

import { unstable_cache } from "next/cache";
import { detailStateEncryptionKey } from "./app-secrets";
import { serviceAccountExtraEn } from "./i18n/help-en";
import type { MonitorLocale } from "./locale-types";
import type { NodeHelp } from "./node-help-types";
import { NODE_HELP_DETAIL_PATH, decryptTeamState } from "./team-state-crypto";
import type { NodeState, SystemId } from "./types";

const DEFAULT_REPO = "andresantoscivil/systemmigration";
const DEFAULT_REF = "cursor/monitor-data-136a";
const REVALIDATE_SEC = 3600;

type TeamHelpBundle = {
  version: number;
  pt: Record<string, NodeHelp>;
  en: Record<string, NodeHelp>;
};

function isTeamHelpBundle(value: unknown): value is TeamHelpBundle {
  if (!value || typeof value !== "object") return false;
  const v = value as TeamHelpBundle;
  return v.version === 1 && typeof v.pt === "object" && typeof v.en === "object";
}

const fetchTeamHelpBundle = unstable_cache(
  async (repo: string, ref: string, secret: string): Promise<TeamHelpBundle | null> => {
    const url = `https://raw.githubusercontent.com/${repo}/${ref}/${NODE_HELP_DETAIL_PATH}`;
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "hive-monitor" },
        next: { revalidate: REVALIDATE_SEC },
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) return null;
      const blob = await res.text();
      const data = await decryptTeamState(blob, secret);
      if (!isTeamHelpBundle(data)) return null;
      return data;
    } catch {
      return null;
    }
  },
  ["hive-monitor-node-help-bundle"],
  { revalidate: REVALIDATE_SEC },
);

export async function getTeamNodeHelp(
  system: SystemId,
  nodeId: string,
  nodeState?: NodeState,
  locale: MonitorLocale = "pt",
): Promise<NodeHelp | null> {
  const secret = detailStateEncryptionKey();
  if (!secret) return null;
  const repo = process.env.MONITOR_DATA_REPO?.trim() || DEFAULT_REPO;
  const ref = process.env.MONITOR_DATA_REF?.trim() || DEFAULT_REF;
  const bundle = await fetchTeamHelpBundle(repo, ref, secret);
  if (!bundle) return null;

  const key = `${system}:${nodeId}`;
  const src = locale === "en" ? bundle.en : bundle.pt;
  const base = src[key];
  if (!base) return null;
  const copy = { ...base };
  if (nodeState?.saEmail && (nodeId === "sheets" || nodeId === "drive")) {
    copy.extra =
      locale === "en" ? serviceAccountExtraEn(nodeState.saEmail) : `Conta de serviço (e-mail): ${nodeState.saEmail}`;
  }
  return copy;
}