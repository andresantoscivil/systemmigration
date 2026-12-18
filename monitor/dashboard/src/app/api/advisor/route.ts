import { connection } from "next/server";
import { requireIdentity, requireTeamRole } from "../../../../cursor/identity";
import { readAdminCookieFromHeaders } from "@/lib/admin-session";
import { advisorChat } from "@/lib/advisor-client";
import { advisorMessages } from "@/lib/i18n/advisor-messages";
import { parseLocale } from "@/lib/locale-types";
import { resolveViewAccess } from "@/lib/viewer-access";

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
  const access = await resolveViewAccess(request.headers);
  if (!access.fullDetail) {
    const locale = parseLocale(null);
    return Response.json({ ok: false, error: advisorMessages(locale).teamRequired }, { status: 403 });
  }

  let caller: string;
  if (access.access === "admin") {
    const cookie = readAdminCookieFromHeaders(request.headers) ?? "anon";
    caller = `admin:${cookie.slice(0, 16)}`;
  } else {
    const identity = await requireIdentity(request);
    if (identity instanceof Response) return identity;
    const role = requireTeamRole(identity, ["member", "admin"]);
    if (role instanceof Response) return role;
    caller = identity.kind === "person" ? `user:${identity.userId}` : "service";
  }

  let body: { message?: string; sessionId?: string; continuationToken?: string; locale?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    const locale = parseLocale(null);
    return Response.json({ ok: false, error: advisorMessages(locale).badBody }, { status: 400 });
  }

  const locale = parseLocale(body.locale);
  const adv = advisorMessages(locale);

  if (!allow(caller)) {
    return Response.json({ ok: false, error: adv.rateLimit }, { status: 429 });
  }

  const message = body.message?.trim();
  if (!message || message.length > 4000) {
    return Response.json({ ok: false, error: message ? adv.messageTooLong : adv.messageEmpty }, { status: 400 });
  }

  const result = await advisorChat(message, body.continuationToken, body.sessionId, locale);
  if (!result.ok) {
    return Response.json(result, { status: 503 });
  }
  return Response.json(result);
}