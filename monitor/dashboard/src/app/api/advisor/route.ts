import { connection } from "next/server";
import { requireIdentity, requireTeamRole } from "../../../../cursor/identity";
import { advisorChat } from "@/lib/advisor-client";

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const buckets = new Map<string, { n: number; reset: number }>();

function allow(caller: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(caller);
  if (!bucket || now > bucket.reset) {
    buckets.set(caller, { n: 1, reset: now + WINDOW_MS });
    return true;
  }
  if (bucket.n >= MAX_PER_WINDOW) return false;
  bucket.n += 1;
  return true;
}

export async function POST(request: Request) {
  await connection();
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const role = requireTeamRole(identity, ["member", "admin"]);
  if (role instanceof Response) return role;
  const caller = identity.kind === "person" ? `user:${identity.userId}` : "service";
  if (!allow(caller)) {
    return Response.json({ ok: false, error: "Muitas perguntas seguidas. Espere um minuto." }, { status: 429 });
  }

  let body: { message?: string; sessionId?: string; continuationToken?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ ok: false, error: "Corpo inválido." }, { status: 400 });
  }

  const message = body.message?.trim();
  if (!message || message.length > 4000) {
    return Response.json({ ok: false, error: message ? "Mensagem longa demais." : "Mensagem vazia." }, { status: 400 });
  }

  const result = await advisorChat(message, body.continuationToken, body.sessionId);
  if (!result.ok) {
    return Response.json(result, { status: 503 });
  }
  return Response.json(result);
}