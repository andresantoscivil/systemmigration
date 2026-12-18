import "server-only";

import { advisorMessages } from "./i18n/advisor-messages";
import type { MonitorLocale } from "./locale-types";

const WAIT_MS = 90_000;
const POLL_MS = 800;

interface SessionStart {
  ok: boolean;
  sessionId?: string;
  continuationToken?: string;
  message?: string;
}

interface EventsJson {
  events?: Array<{ type?: string; data?: { text?: string; finishReason?: string } }>;
}

/** Hosted alias base, sem `/v1/session` no final. */
export function normalizeAdvisorBase(raw: string): string {
  let base = raw.trim().replace(/\/+$/, "");
  base = base.replace(/\/v1\/session\/?$/i, "");
  return base;
}

function advisorBase(): string {
  const raw = process.env.MONITOR_ADVISOR_AGENT_URL?.trim();
  if (!raw) return "";
  return normalizeAdvisorBase(raw);
}

function authHeaders(): HeadersInit {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const alias = process.env.MONITOR_ADVISOR_BEARER?.trim();
  if (alias) headers["X-Agent-Alias-Token"] = alias;
  return headers;
}

export function friendlyAdvisorError(
  message: string | undefined,
  status: number,
  locale: MonitorLocale = "pt",
): string {
  const msg = advisorMessages(locale);
  const raw = (message ?? "").trim();
  if (/not found/i.test(raw) || status === 404) return msg.notReachable;
  if (status === 401 || status === 403) return msg.tokenRejected;
  if (status === 409) return msg.busy;
  if (/Route POST/i.test(raw)) return msg.badUrl;
  if (raw.length > 0 && raw.length < 200 && !raw.includes("agent-sdk")) return raw;
  return msg.generic;
}

export async function probeAdvisorHealth(locale: MonitorLocale = "pt"): Promise<{ ok: boolean; error?: string }> {
  const base = advisorBase();
  const msg = advisorMessages(locale);
  if (!base) return { ok: false, error: msg.urlMissing };
  try {
    const res = await fetch(`${base}/v1/info`, {
      headers: authHeaders(),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      return { ok: false, error: friendlyAdvisorError(await res.text(), res.status, locale) };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: msg.network };
  }
}

function extractReply(events: EventsJson["events"]): string {
  if (!events?.length) return "";
  const parts: string[] = [];
  for (const ev of events) {
    if (ev.type === "message.completed" && ev.data?.text) {
      parts.push(ev.data.text.trim());
    }
  }
  return parts.join("\n\n").trim();
}

async function waitForReply(base: string, sessionId: string): Promise<string> {
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    const res = await fetch(`${base}/v1/session/${encodeURIComponent(sessionId)}/events?format=json`, {
      headers: authHeaders(),
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) {
      const body = (await res.json()) as EventsJson;
      const text = extractReply(body.events);
      if (text) return text;
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
  return "";
}

export async function advisorChat(
  message: string,
  continuationToken?: string,
  sessionId?: string,
  locale: MonitorLocale = "pt",
) {
  const base = advisorBase();
  const msg = advisorMessages(locale);
  if (!base) {
    return { ok: false as const, error: msg.notConfigured };
  }

  const title = locale === "en" ? msg.sessionTitleEn : msg.sessionTitle;

  let start: SessionStart;
  if (sessionId && continuationToken) {
    const res = await fetch(`${base}/v1/session/${encodeURIComponent(sessionId)}`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ message, continuationToken }),
      signal: AbortSignal.timeout(20_000),
    });
    start = (await res.json()) as SessionStart;
    if (!res.ok || !start.ok) {
      return {
        ok: false as const,
        error: friendlyAdvisorError(start.message ?? (await res.text().catch(() => "")), res.status, locale),
      };
    }
  } else {
    const res = await fetch(`${base}/v1/session`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ message, title }),
      signal: AbortSignal.timeout(20_000),
    });
    const bodyText = await res.text();
    try {
      start = JSON.parse(bodyText) as SessionStart;
    } catch {
      start = { ok: false, message: bodyText };
    }
    if (!res.ok || !start.ok || !start.sessionId) {
      return { ok: false as const, error: friendlyAdvisorError(start.message ?? bodyText, res.status, locale) };
    }
  }

  const sid = start.sessionId ?? sessionId!;
  const reply = await waitForReply(base, sid);
  if (!reply) {
    return { ok: false as const, error: msg.timeout };
  }
  return {
    ok: true as const,
    reply,
    sessionId: sid,
    continuationToken: start.continuationToken,
  };
}