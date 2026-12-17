#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="$ROOT/../dashboard/public/janelinha"
mkdir -p "$OUT"
cp "$ROOT/HiveMonitor.ps1" "$ROOT/Abrir-Janelinha.cmd" "$ROOT/README.txt" "$OUT/"
cd "$ROOT"
zip -j -q "$OUT/hive-janelinha.zip" HiveMonitor.ps1 Abrir-Janelinha.cmd README.txt
echo "Wrote $OUT/hive-janelinha.zip and loose files"