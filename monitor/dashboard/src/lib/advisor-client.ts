import "server-only";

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

export function friendlyAdvisorError(message: string | undefined, status: number): string {
  const raw = (message ?? "").trim();
  if (/not found/i.test(raw) || status === 404) {
    return "O assessor não está acessível nessa URL. Em App Secrets, use a base do agente (termina no ID), sem /v1/session.";
  }
  if (status === 401 || status === 403) {
    return "Token do assessor recusado. Confira MONITOR_ADVISOR_BEARER nas App Secrets.";
  }
  if (status === 409) {
    return "O assessor ainda está ocupado. Espere alguns segundos e tente de novo.";
  }
  if (/Route POST/i.test(raw)) {
    return "URL do assessor incorreta. Ajuste MONITOR_ADVISOR_AGENT_URL (base do deploy, sem path extra).";
  }
  if (raw.length > 0 && raw.length < 200 && !raw.includes("agent-sdk")) {
    return raw;
  }
  return "Não foi possível falar com o assessor agora. Tente de novo em instantes.";
}

export async function probeAdvisorHealth(): Promise<{ ok: boolean; error?: string }> {
  const base = advisorBase();
  if (!base) return { ok: false, error: "MONITOR_ADVISOR_AGENT_URL ausente." };
  try {
    const res = await fetch(`${base}/v1/info`, {
      headers: authHeaders(),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      return { ok: false, error: friendlyAdvisorError(await res.text(), res.status) };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Assessor inacessível na rede." };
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

export async function advisorChat(message: string, continuationToken?: string, sessionId?: string) {
  const base = advisorBase();
  if (!base) {
    return { ok: false as const, error: "O assessor ainda não foi configurado (MONITOR_ADVISOR_AGENT_URL)." };
  }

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
      return { ok: false as const, error: friendlyAdvisorError(start.message ?? (await res.text().catch(() => "")), res.status) };
    }
  } else {
    const res = await fetch(`${base}/v1/session`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ message, title: "Hive mapa — incidente" }),
      signal: AbortSignal.timeout(20_000),
    });
    const bodyText = await res.text();
    try {
      start = JSON.parse(bodyText) as SessionStart;
    } catch {
      start = { ok: false, message: bodyText };
    }
    if (!res.ok || !start.ok || !start.sessionId) {
      return { ok: false as const, error: friendlyAdvisorError(start.message ?? bodyText, res.status) };
    }
  }

  const sid = start.sessionId ?? sessionId!;
  const reply = await waitForReply(base, sid);
  if (!reply) {
    return { ok: false as const, error: "O assessor demorou demais para responder. Tente de novo." };
  }
  return {
    ok: true as const,
    reply,
    sessionId: sid,
    continuationToken: start.continuationToken,
  };
}