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

function advisorBase(): string {
  const base = process.env.MONITOR_ADVISOR_AGENT_URL?.trim();
  if (!base) return "";
  return base.replace(/\/$/, "");
}

function authHeaders(): HeadersInit {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const bearer = process.env.MONITOR_ADVISOR_BEARER?.trim() || process.env.CURSOR_API_KEY?.trim();
  if (bearer) headers.authorization = `Bearer ${bearer}`;
  return headers;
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
    return { ok: false as const, error: "O assessor ainda não foi publicado (MONITOR_ADVISOR_AGENT_URL)." };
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
      return { ok: false as const, error: start.message ?? `Assessor respondeu ${res.status}` };
    }
  } else {
    const res = await fetch(`${base}/v1/session`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ message, title: "Hive mapa — incidente" }),
      signal: AbortSignal.timeout(20_000),
    });
    start = (await res.json()) as SessionStart;
    if (!res.ok || !start.ok || !start.sessionId) {
      return { ok: false as const, error: start.message ?? `Assessor respondeu ${res.status}` };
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