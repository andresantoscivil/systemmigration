#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="$ROOT/../dashboard/public/janelinha"
mkdir -p "$OUT"
cd "$ROOT"
zip -j -q "$OUT/hive-janelinha.zip" HiveMonitor.ps1 Abrir-Janelinha.cmd README.txt
echo "Wrote $OUT/hive-janelinha.zip"