import "server-only";
import { createHash } from "crypto";

/** Full monitor state for authorized viewers on public apps (personal encryption key). */
export const DETAIL_STATE_PATH = "monitor/data/state-detail.enc";

/** Team node help (paths, env names) — same key as state-detail.enc. */
export const NODE_HELP_DETAIL_PATH = "monitor/data/node-help-detail.enc";

function deriveKey(secret: string): Buffer {
  return createHash("sha256").update(secret.trim(), "utf8").digest();
}

export async function decryptTeamState(blob: string, secret: string): Promise<unknown> {
  const raw = Buffer.from(blob.trim(), "base64");
  if (raw.length < 13) throw new Error("team state blob too short");
  const nonce = raw.subarray(0, 12);
  const data = raw.subarray(12);
  const key = deriveKey(secret);
  const rawKey = new Uint8Array(key);
  const cryptoKey = await crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(nonce), tagLength: 128 },
    cryptoKey,
    new Uint8Array(data),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}