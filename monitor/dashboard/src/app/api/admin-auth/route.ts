import { connection } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  adminCookieOptions,
  clearAdminCookieOptions,
  mintAdminSessionToken,
  safePasswordMatch,
} from "@/lib/admin-session";

export async function POST(request: Request) {
  await connection();
  const expected = process.env.MONITOR_ADMIN_PASSWORD?.trim();
  if (!expected) {
    return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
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
    return Response.json({ ok: false, error: "wrong_password" }, { status: 401 });
  }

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