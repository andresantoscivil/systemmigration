import { connection } from "next/server";
import {
  adminLoginAllowed,
  clearAdminLoginFailures,
  recordAdminLoginFailure,
} from "@/lib/admin-auth-rate";
import { adminGuestPassword } from "@/lib/app-secrets";
import {
  ADMIN_COOKIE_NAME,
  adminCookieOptions,
  clearAdminCookieOptions,
  mintAdminSessionToken,
  safePasswordMatch,
} from "@/lib/admin-session";

export async function POST(request: Request) {
  await connection();
  const expected = adminGuestPassword();
  if (!expected) {
    return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  if (!adminLoginAllowed(request)) {
    return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  let body: { password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ ok: false, error: "invalid_body" }, { status: 400 });
  }

  const password = body.password ?? "";
  if (!password || password.length > 256) {
    return Response.json({ ok: false, error: "invalid_password" }, { status: 400 });
  }

  if (!safePasswordMatch(password, expected)) {
    recordAdminLoginFailure(request);
    return Response.json({ ok: false, error: "wrong_password" }, { status: 401 });
  }

  clearAdminLoginFailures(request);
  const token = mintAdminSessionToken(expected);
  return Response.json(
    { ok: true },
    {
      headers: {
        "Set-Cookie": `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; ${adminCookieOptions()}`,
      },
    },
  );
}

export async function DELETE() {
  await connection();
  return Response.json(
    { ok: true },
    {
      headers: {
        "Set-Cookie": `${ADMIN_COOKIE_NAME}=; ${clearAdminCookieOptions()}`,
      },
    },
  );
}