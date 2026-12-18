import { getTeamNodeHelp } from "@/lib/node-help.server";
import { parseLocale } from "@/lib/locale-types";
import type { SystemId } from "@/lib/types";
import { resolveViewAccess } from "@/lib/viewer-access";

export async function GET(request: Request) {
  const access = await resolveViewAccess(request.headers);
  if (!access.fullDetail) {
    return Response.json({ ok: false, error: "restricted" }, { status: 403 });
  }

  const url = new URL(request.url);
  const system = url.searchParams.get("system") as SystemId | null;
  const nodeId = url.searchParams.get("nodeId");
  const saEmail = url.searchParams.get("saEmail") ?? undefined;
  const locale = parseLocale(url.searchParams.get("locale"));
  if (!system || !nodeId || (system !== "igsystem" && system !== "content-pipeline")) {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  const help = await getTeamNodeHelp(
    system,
    nodeId,
    saEmail
      ? { status: "ok", msg: "", checkedAt: "", saEmail }
      : undefined,
    locale,
  );
  if (!help) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  return Response.json({ ok: true, help }, { headers: { "Cache-Control": "private, no-store" } });
}