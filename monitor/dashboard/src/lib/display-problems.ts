import { worst } from "./format";
import type { MonitorLocale } from "./locale-types";
import type { Incident, NodeState, Status, SystemId } from "./types";

const PROBLEM: Status[] = ["falha", "atencao"];

function severityToStatus(sev: Incident["severity"]): Status {
  return sev;
}

export function openIncidentsOnNode(
  incidents: Incident[],
  system: SystemId,
  nodeId: string,
): Incident[] {
  return incidents.filter((i) => i.open && i.system === system && i.node === nodeId);
}

/** Status shown on map and counters; merges scan node state with open incidents when detail is available. */
export function displayStatusForNode(
  nodeState: NodeState | undefined,
  nodeIncidents: Incident[],
  fullDetail: boolean,
): Status {
  const raw = nodeState?.status ?? "desconhecido";
  if (!fullDetail || nodeIncidents.length === 0) {
    return raw;
  }
  const fromIncidents = nodeIncidents.map((i) => severityToStatus(i.severity));
  return worst([raw, ...fromIncidents]);
}

export interface NodeDisplay {
  status: Status;
  /** When true, balloon status comes from an open incident while the last scan left the node untested. */
  fromOpenIncident: boolean;
  hourlyOnly: boolean;
}

export function nodeDisplay(
  nodeState: NodeState | undefined,
  incidents: Incident[],
  system: SystemId,
  nodeId: string,
  fullDetail: boolean,
): NodeDisplay {
  const nodeIncidents = openIncidentsOnNode(incidents, system, nodeId);
  const raw = nodeState?.status ?? "desconhecido";
  const status = displayStatusForNode(nodeState, nodeIncidents, fullDetail);
  const fromOpenIncident = fullDetail && nodeIncidents.length > 0 && status !== raw && isProblemStatus(status);
  const hourlyOnly =
    fromOpenIncident && raw === "desconhecido" && nodeIncidents.some((i) => i.hourly);
  return {
    status,
    fromOpenIncident,
    hourlyOnly,
  };
}

export function systemProblemCounts(
  nodes: Record<string, NodeState> | undefined,
  incidents: Incident[],
  system: SystemId,
  fullDetail: boolean,
): { status: Status; falhas: number; atencoes: number } {
  const ids = new Set([
    ...Object.keys(nodes ?? {}),
    ...incidents.filter((i) => i.open && i.system === system).map((i) => i.node),
  ]);
  let falhas = 0;
  let atencoes = 0;
  const statuses: Status[] = [];
  for (const nodeId of ids) {
    const nd = nodeDisplay(nodes?.[nodeId], incidents, system, nodeId, fullDetail);
    statuses.push(nd.status);
    if (nd.status === "falha") falhas += 1;
    else if (nd.status === "atencao") atencoes += 1;
  }
  return { status: worst(statuses.length ? statuses : ["ok"]), falhas, atencoes };
}

export function incidentHourlyLabel(lastSeen: string, locale: MonitorLocale): string {
  const d = new Date(lastSeen);
  if (Number.isNaN(d.getTime())) return "";
  const time = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
  return locale === "en"
    ? `Token check on hourly scans (:30); last at ${time}`
    : `Teste na varredura horária (:30); último às ${time}`;
}

export function isProblemStatus(status: Status): boolean {
  return PROBLEM.includes(status);
}