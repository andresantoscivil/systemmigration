export type Status = "ok" | "atencao" | "falha" | "desconhecido";
export type SystemId = "igsystem" | "content-pipeline";

export interface NodeState {
  status: Status;
  msg: string;
  checkedAt: string;
  /** E-mail da conta de serviço Google (somente leitura da varredura). */
  saEmail?: string;
}

export interface Incident {
  id: string;
  key?: string;
  system: SystemId;
  node: string;
  severity: "falha" | "atencao";
  /** Present when the issue is only re-checked on hourly scans. */
  hourly?: boolean;
  firstSeen: string;
  lastSeen: string;
  count: number;
  summary: string;
  evidence?: string;
  open: boolean;
  resolvedAt?: string;
  missedScans?: number;
}

export interface ScanRecord {
  at: string;
  durationSec: number;
  summary: string;
  statuses: Record<string, Status>;
}

export interface MonitorState {
  version: 1;
  updatedAt: string;
  scans: ScanRecord[];
  nodes: Record<SystemId, Record<string, NodeState>>;
  incidents: Incident[];
  offsets: Record<string, number>;
}

export type ViewAccess = "team" | "admin" | "public";

export interface StatePayload {
  state: MonitorState;
  source: "github" | "seed";
  error?: string;
  /** Sem login da equipe: mapa com cores, sem texto de incidentes. */
  restricted?: boolean;
  access?: ViewAccess;
  /** Senha de visitante configurada (App Secret); útil para mostrar o formulário no modo public. */
  adminLoginAvailable?: boolean;
}
