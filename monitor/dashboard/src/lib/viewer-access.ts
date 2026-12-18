import "server-only";

import { getIdentity } from "../../cursor/identity";
import { adminGuestPassword } from "./app-secrets";
import { readAdminCookieFromHeaders, verifyAdminSessionToken } from "./admin-session";
import type { ViewAccess } from "./types";

function viewerSeesFullDetailAsTeam(identity: Awaited<ReturnType<typeof getIdentity>>): boolean {
  if (!identity.verified) return false;
  if ("simulated" in identity && identity.simulated) return true;
  if (identity.kind !== "person") return false;
  if (identity.appVisibility === "private") return true;
  if (identity.appVisibility === "team") {
    return identity.teamRole === "member" || identity.teamRole === "admin";
  }
  return false;
}

export async function resolveViewAccess(headers: Headers): Promise<{
  fullDetail: boolean;
  access: ViewAccess;
}> {
  const identity = await getIdentity(headers);
  if (viewerSeesFullDetailAsTeam(identity)) {
    return { fullDetail: true, access: "team" };
  }
  const adminPassword = adminGuestPassword();
  const cookie = readAdminCookieFromHeaders(headers);
  if (adminPassword && verifyAdminSessionToken(cookie, adminPassword)) {
    return { fullDetail: true, access: "admin" };
  }
  return { fullDetail: false, access: "public" };
}

export function adminPasswordConfigured(): boolean {
  return Boolean(adminGuestPassword());
}