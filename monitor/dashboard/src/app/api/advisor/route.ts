import { connection } from "next/server";
import { requireIdentity, requireTeamRole } from "../../../../cursor/identity";
import { advisorChat } from "@/lib/advisor-client";

export async function POST(request: Request) {
  await connection();
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const role = requireTeamRole(identity, ["member", "admin"]);
  if (role instanceof Response) return role;

  let body: { message?: string; sessionId?: string; continuationToken?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ ok: false, error: "Corpo inválido." }, { status: 400 });
  }

  const message = body.message?.trim();
  if (!message) {
    return Response.json({ ok: false, error: "Mensagem vazia." }, { status: 400 });
  }

  const result = await advisorChat(message, body.continuationToken, body.sessionId);
  if (!result.ok) {
    return Response.json(result, { status: 503 });
  }
  return Response.json(result);
}