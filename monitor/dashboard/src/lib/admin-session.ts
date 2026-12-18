import "server-only";

import { createHmac, createHash, timingSafeEqual } from "crypto";

export const ADMIN_COOKIE_NAME = "hive_monitor_admin";
const VERSION = "v1";
const TTL_SEC = 7 * 24 * 3600;

function sign(exp: number, secret: string): string {
  return createHmac("sha256", secret).update(`${VERSION}:${exp}`).digest("base64url");
}

export function mintAdminSessionToken(secret: string): string {
  const exp = Math.floor(Date.now() / 1000) + TTL_SEC;
  return `${VERSION}.${exp}.${sign(exp, secret)}`;
}

export function verifyAdminSessionToken(token: string | undefined, secret: string): boolean {
  if (!token?.trim() || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== VERSION) return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = sign(exp, secret);
  const a = Buffer.from(parts[2]);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function safePasswordMatch(candidate: string, expected: string): boolean {
  if (!expected) return false;
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function readCookie(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    if (trimmed.slice(0, eq) === name) {
      return decodeURIComponent(trimmed.slice(eq + 1));
    }
  }
  return undefined;
}

export function readAdminCookieFromHeaders(headers: Headers): string | undefined {
  return readCookie(headers.get("cookie"), ADMIN_COOKIE_NAME);
}

export function adminCookieOptions(): string {
  const maxAge = TTL_SEC;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function clearAdminCookieOptions(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}