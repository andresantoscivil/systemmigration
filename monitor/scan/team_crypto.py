"""Encrypt full monitor state for team-only server decrypt (AES-256-GCM)."""

from __future__ import annotations

import base64
import hashlib
import json
import os
from typing import Any

try:
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
except ImportError:  # pragma: no cover
    AESGCM = None  # type: ignore

TEAM_STATE_FILENAME = "state-team.enc"
DETAIL_STATE_FILENAME = "state-detail.enc"
NODE_HELP_DETAIL_FILENAME = "node-help-detail.enc"


def _derive_key(secret: str) -> bytes:
    return hashlib.sha256(secret.encode("utf-8")).digest()


def encrypt_team_blob(state: dict[str, Any], secret: str) -> str:
    if not secret.strip():
        raise ValueError("encryption secret is empty")
    if AESGCM is None:
        raise RuntimeError("cryptography package required for team state encrypt")
    key = _derive_key(secret.strip())
    aes = AESGCM(key)
    nonce = os.urandom(12)
    plaintext = json.dumps(state, ensure_ascii=False).encode("utf-8")
    ciphertext = aes.encrypt(nonce, plaintext, None)
    return base64.b64encode(nonce + ciphertext).decode("ascii")


def decrypt_team_blob(blob: str, secret: str) -> dict[str, Any]:
    if AESGCM is None:
        raise RuntimeError("cryptography package required for team state decrypt")
    raw = base64.b64decode(blob.strip().encode("ascii"))
    nonce, data = raw[:12], raw[12:]
    key = _derive_key(secret.strip())
    plaintext = AESGCM(key).decrypt(nonce, data, None)
    return json.loads(plaintext.decode("utf-8"))