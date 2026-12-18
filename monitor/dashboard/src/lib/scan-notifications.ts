import { worst } from "./format";
import type { MonitorLocale } from "./locale-types";
import { translateScanText } from "./translate-scan";
import type { Incident, ScanRecord, Status } from "./types";

const TZ = "America/Sao_Paulo";

export type ScanNotificationKind = "night" | "recent";

export interface ScanNotification {
  id: string;
  kind: ScanNotificationKind;
  title: string;
  periodLabel: string;
  at: string;
  body: string;
  bullets: string[];
  severity: Status;
}

function intlLocale(locale: MonitorLocale): string {
  return locale === "en" ? "en-US" : "pt-BR";
}

/** BRT wall clock as epoch ms (fixed UTC−3, no DST). */
export function brtInstant(year: number, month: number, day: number, hour: number, minute = 0): number {
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00-03:00`;
  return new Date(iso).getTime();
}

function brtCalendar(nowMs: number): { y: number; m: number; d: number; h: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hour12: false,
    })
      .formatToParts(new Date(nowMs))
      .map((p) => [p.type, p.value]),
  ) as Record<string, string>;
  return {
    y: Number(parts.year),
    m: Number(parts.month),
    d: Number(parts.day),
    h: Number(parts.hour),
  };
}

function addDays(y: number, m: number, d: number, delta: number): { y: number; m: number; d: number } {
  const t = Date.UTC(y, m - 1, d + delta);
  const dt = new Date(t);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

/** Last completed night window 22:00 → 08:00 BRT (end exclusive at 08:00). */
export function lastCompletedNightWindow(nowMs: number): { startMs: number; endMs: number } | null {
  const { y, m, d, h } = brtCalendar(nowMs);
  if (h < 8) return null;
  const endDay = { y, m, d };
  const startDay = addDays(y, m, d, -1);
  const startMs = brtInstant(startDay.y, startDay.m, startDay.d, 22, 0);
  const endMs = brtInstant(endDay.y, endDay.m, endDay.d, 8, 0);
  return { startMs, endMs };
}

function scanTimeMs(iso: string): number {
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? -1 : t;
}

function scansInRange(scans: ScanRecord[], startMs: number, endMs: number): ScanRecord[] {
  return scans.filter((s) => {
    const t = scanTimeMs(s.at);
    return t >= startMs && t < endMs;
  });
}

function periodLabel(startMs: number, endMs: number, locale: MonitorLocale): string {
  const fmt = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const a = fmt.format(new Date(startMs));
  const b = fmt.format(new Date(endMs));
  return locale === "en" ? `${a} – ${b}` : `${a} – ${b}`;
}

function worstInScan(scan: ScanRecord): Status {
  return worst(Object.values(scan.statuses ?? {}));
}

function uniqueSummaries(scans: ScanRecord[], locale: MonitorLocale, restricted: boolean): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of scans) {
    let text = s.summary.trim();
    if (restricted && (text.includes("detalhe restrito") || text.includes("alertas abertos"))) {
      text = locale === "en" ? "Open alerts (details restricted)." : "Há alertas abertos (detalhe restrito).";
    } else {
      text = translateScanText(text, locale);
    }
    if (text === "Tudo normal." || text === "All clear.") continue;
    if (seen.has(text)) continue;
    seen.add(text);
    out.push(text);
  }
  return out.slice(0, 6);
}

function incidentsInRange(incidents: Incident[], startMs: number, endMs: number): Incident[] {
  return incidents.filter((i) => {
    const t = scanTimeMs(i.firstSeen);
    return t >= startMs && t < endMs;
  });
}

export function buildNightNotification(
  scans: ScanRecord[],
  incidents: Incident[],
  nowMs: number,
  locale: MonitorLocale,
  restricted: boolean,
  titles: { night: string; nightInProgress: string },
): ScanNotification | null {
  const window = lastCompletedNightWindow(nowMs);
  if (!window) return null;

  const inNight = scansInRange(scans, window.startMs, window.endMs);
  if (inNight.length === 0) return null;

  const severities = inNight.map(worstInScan);
  const severity = worst(severities);
  const summaries = uniqueSummaries(inNight, locale, restricted);
  const opened = incidentsInRange(incidents, window.startMs, window.endMs);

  const count = inNight.length;
  const scanLabel =
    locale === "en"
      ? `${count} scan${count === 1 ? "" : "s"} every 30 min`
      : `${count} varredura${count === 1 ? "" : "s"} (de 30 em 30 min)`;

  let body: string;
  if (severity === "ok" && summaries.length === 0) {
    body =
      locale === "en"
        ? `Quiet night: ${scanLabel}, nothing new stood out.`
        : `Madrugada tranquila: ${scanLabel}, nada de relevante.`;
  } else if (severity === "falha") {
    body =
      locale === "en"
        ? `Night with failures: ${scanLabel}. Check the open problems list.`
        : `Madrugada com falha: ${scanLabel}. Vale olhar a lista de problemas abertos.`;
  } else {
    body =
      locale === "en"
        ? `Night with warnings: ${scanLabel}.`
        : `Madrugada com atenções: ${scanLabel}.`;
  }

  const bullets: string[] = [...summaries];
  if (!restricted && opened.length > 0) {
    const cap = 4;
    for (const inc of opened.slice(0, cap)) {
      bullets.push(translateScanText(inc.summary, locale));
    }
    if (opened.length > cap) {
      bullets.push(
        locale === "en"
          ? `+${opened.length - cap} more issue(s) opened overnight.`
          : `+${opened.length - cap} outro(s) alerta(s) abriram na madrugada.`,
      );
    }
  }

  return {
    id: `night-${window.endMs}`,
    kind: "night",
    title: titles.night,
    periodLabel: periodLabel(window.startMs, window.endMs, locale),
    at: new Date(window.endMs).toISOString(),
    body,
    bullets,
    severity,
  };
}

export function buildRecentScanNotifications(
  scans: ScanRecord[],
  locale: MonitorLocale,
  restricted: boolean,
  limit = 8,
): ScanNotification[] {
  const recent = scans.slice(-limit).reverse();
  return recent.map((scan) => {
    const severity = worstInScan(scan);
    let body = scan.summary.trim();
    if (restricted && body.includes("alertas")) {
      body = locale === "en" ? "Open alerts (details restricted)." : "Há alertas abertos (detalhe restrito).";
    } else if (severity === "ok") {
      body = locale === "en" ? "All clear on this scan." : "Tudo normal nesta varredura.";
    } else {
      body = translateScanText(body, locale);
    }
    return {
      id: `scan-${scan.at}`,
      kind: "recent",
      title: locale === "en" ? "Scan" : "Varredura",
      periodLabel: new Intl.DateTimeFormat(intlLocale(locale), {
        timeZone: TZ,
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date(scan.at)),
      at: scan.at,
      body,
      bullets: scan.durationSec
        ? [
            locale === "en"
              ? `Took ${scan.durationSec} s`
              : `Durou ${scan.durationSec} s`,
          ]
        : [],
      severity,
    };
  });
}

export function buildScanNotifications(
  scans: ScanRecord[],
  incidents: Incident[],
  nowMs: number,
  locale: MonitorLocale,
  restricted: boolean,
  titles: { night: string; recentSection: string },
): ScanNotification[] {
  const night = buildNightNotification(scans, incidents, nowMs, locale, restricted, {
    night: titles.night,
    nightInProgress: titles.night,
  });
  const recent = buildRecentScanNotifications(scans, locale, restricted);
  const out: ScanNotification[] = [];
  if (night) out.push(night);
  out.push(...recent);
  return out;
}