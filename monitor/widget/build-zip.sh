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


def to_win(data: bytes) -> bytes:
    if data.startswith(b"\xef\xbb\xbf"):
        data = data[3:]
    data = data.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
    return b"\xef\xbb\xbf" + data


files = {}
for name in names:
    raw = (root / name).read_bytes()
    files[name] = to_win(raw)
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