import "server-only";

const WINDOW_MS = 5 * 60_000;
const MAX_FAILS = 12;
const buckets = new Map<string, { fails: number; reset: number }>();

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

export function adminLoginAllowed(request: Request): boolean {
  const key = clientKey(request);
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now > bucket.reset) return true;
  return bucket.fails < MAX_FAILS;
}

export function recordAdminLoginFailure(request: Request): void {
  const key = clientKey(request);
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now > bucket.reset) {
    buckets.set(key, { fails: 1, reset: now + WINDOW_MS });
    return;
  }
  bucket.fails += 1;
}

export function clearAdminLoginFailures(request: Request): void {
  buckets.delete(clientKey(request));
}