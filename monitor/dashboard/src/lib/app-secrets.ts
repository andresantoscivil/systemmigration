import "server-only";

/** Public-app guest gate (personal App Secret). Legacy name accepted during migration. */
export function adminGuestPassword(): string | undefined {
  const v = process.env.ADMIN_PASSWORD?.trim() || process.env.MONITOR_ADMIN_PASSWORD?.trim();
  return v || undefined;
}

/** Decrypts monitor/data/state-detail.enc for team + guest full detail (personal App Secret). */
export function detailStateEncryptionKey(): string | undefined {
  const v = process.env.MONITOR_DETAIL_ENCRYPTION_KEY?.trim();
  return v || undefined;
}