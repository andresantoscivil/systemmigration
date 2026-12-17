#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="$ROOT/../dashboard/public/janelinha"
mkdir -p "$OUT"
python3 - "$ROOT" "$OUT" <<'PY'
from pathlib import Path
import sys
import zipfile

root = Path(sys.argv[1])
out = Path(sys.argv[2])
names = ("HiveMonitor.ps1", "Abrir-Janelinha.vbs", "README.txt")


def to_crlf(data: bytes) -> bytes:
    if data.startswith(b"\xef\xbb\xbf"):
        data = data[3:]
    return data.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")


def to_win_ps1(data: bytes) -> bytes:
    return b"\xef\xbb\xbf" + to_crlf(data)


def zip_payload(name: str, raw: bytes) -> bytes:
    # VBScript rejects a UTF-8 BOM (error 800A0408 at line 1).
    if name.endswith(".vbs"):
        return to_crlf(raw)
    if name.endswith(".ps1"):
        return to_win_ps1(raw)
    return to_crlf(raw)


files = {}
for name in names:
    raw = (root / name).read_bytes()
    files[name] = zip_payload(name, raw)
    (out / name).write_bytes(raw)

zpath = out / "hive-janelinha.zip"
with zipfile.ZipFile(zpath, "w", compression=zipfile.ZIP_DEFLATED) as zf:
    for name, data in files.items():
        info = zipfile.ZipInfo(filename=name)
        info.date_time = (2026, 12, 17, 0, 0, 0)
        info.external_attr = 0o644 << 16
        info.compress_type = zipfile.ZIP_DEFLATED
        zf.writestr(info, data)
stale_cmd = out / "Abrir-Janelinha.cmd"
if stale_cmd.is_file():
    stale_cmd.unlink()
print(f"Wrote {zpath} and loose files")
PY