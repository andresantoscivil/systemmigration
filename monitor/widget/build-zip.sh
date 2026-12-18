#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="$ROOT/../dashboard/public/janelinha"
mkdir -p "$OUT"

python3 "$ROOT/package_assets.py" "$ROOT"

python3 - "$ROOT" "$OUT" <<'PY'
import json
import sys
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(sys.argv[1]).parents[2]))
from monitor.widget.logic import SYSTEM_URLS

root = Path(sys.argv[1])
out = Path(sys.argv[2])
urls_path = root / "system-urls.json"
urls_path.write_text(json.dumps(SYSTEM_URLS, indent=2) + "\n", encoding="utf-8")
(out / "system-urls.json").write_bytes(urls_path.read_bytes())

names = (
    "HiveMonitor.ps1",
    "README.txt",
    "system-urls.json",
    "hive-monitor.ico",
    "HiveMonitor.lnk",
    "Iniciar-HiveMonitor.vbs",
)


def to_crlf(data: bytes) -> bytes:
    if data.startswith(b"\xef\xbb\xbf"):
        data = data[3:]
    return data.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")


def to_win_ps1(data: bytes) -> bytes:
    return b"\xef\xbb\xbf" + to_crlf(data)


def zip_payload(name: str, raw: bytes) -> bytes:
    if name.endswith(".vbs"):
        return to_crlf(raw)
    if name.endswith(".ps1"):
        return to_win_ps1(raw)
    if name.endswith(".txt"):
        return to_crlf(raw)
    return raw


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

for stale in (
    "Abrir-Janelinha.cmd",
    "Abrir-Janelinha.vbs",
    "Hive Monitor.lnk",
):
    p = out / stale
    if p.is_file():
        p.unlink()
print(f"Wrote {zpath} and loose files")
PY