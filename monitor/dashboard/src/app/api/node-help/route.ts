import { getIdentity } from "../../../../cursor/identity";
import { getTeamNodeHelp } from "@/lib/node-help.server";
import { parseLocale } from "@/lib/locale-types";
import type { SystemId } from "@/lib/types";

function viewerSeesTeamDetail(identity: Awaited<ReturnType<typeof getIdentity>>): boolean {
  if (!identity.verified) return false;
  if ("simulated" in identity && identity.simulated) return true;
  if (identity.kind !== "person") return false;
  if (identity.appVisibility === "private") return true;
  if (identity.appVisibility === "team") {
    return identity.teamRole === "member" || identity.teamRole === "admin";
  }
  return false;
}

export async function GET(request: Request) {
  const identity = await getIdentity(request);
  if (!viewerSeesTeamDetail(identity)) {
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

  const help = getTeamNodeHelp(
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