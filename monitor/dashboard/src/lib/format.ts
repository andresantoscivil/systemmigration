import type { Incident, Status } from "./types";

const TZ = "America/Sao_Paulo";

export function formatBRT(iso: string, withDate = true): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const opts: Intl.DateTimeFormatOptions = withDate
    ? { timeZone: TZ, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }
    : { timeZone: TZ, hour: "2-digit", minute: "2-digit" };
  return new Intl.DateTimeFormat("pt-BR", opts).format(d).replace(",", "");
}

export function minutesSince(iso: string, now: number): number {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return Infinity;
  return Math.max(0, Math.round((now - t) / 60_000));
}

export function relative(iso: string, now: number): string {
  const m = minutesSince(iso, now);
  if (!Number.isFinite(m)) return "—";
  if (m < 1) return "agora";
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `há ${h} h${m % 60 ? ` ${m % 60} min` : ""}`;
  const d = Math.floor(h / 24);
  return `há ${d} dia${d > 1 ? "s" : ""}`;
}

export function duration(sec: number): string {
  if (!sec) return "—";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m ? `${m}m${s.toString().padStart(2, "0")}s` : `${s}s`;
}

export const STATUS_LABEL: Record<Status, string> = {
  ok: "Normal",
  atencao: "Atenção",
  falha: "Falha",
  desconhecido: "Sem dado",
};

export const STATUS_COLOR: Record<Status, string> = {
  ok: "#34d399",
  atencao: "#fbbf24",
  falha: "#fb7185",
  desconhecido: "#94a3b8",
};

const RANK: Record<Status, number> = { falha: 3, atencao: 2, desconhecido: 1, ok: 0 };

export function worst(statuses: Status[]): Status {
  return statuses.reduce<Status>((acc, s) => (RANK[s] > RANK[acc] ? s : acc), "ok");
}

export function sortIncidents(list: Incident[]): Incident[] {
  return [...list].sort((a, b) => {
    if (a.open !== b.open) return a.open ? -1 : 1;
    if (a.severity !== b.severity) return a.severity === "falha" ? -1 : 1;
    return b.lastSeen.localeCompare(a.lastSeen);
  });
}
