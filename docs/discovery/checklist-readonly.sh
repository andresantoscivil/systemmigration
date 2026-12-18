#!/usr/bin/env bash
# Read-only discovery helpers — run ON THE SERVER by the self-hosted worker.
# Output is meant for human/agent review. Redact secrets before committing.
set -euo pipefail

section() { echo ""; echo "========== $* =========="; }

section "HOST"
uname -a
command -v lsb_release >/dev/null && lsb_release -a || true
uptime
df -h
free -h 2>/dev/null || true

section "LISTENING PORTS (ss)"
ss -tlnp 2>/dev/null || netstat -tlnp 2>/dev/null || true

section "SYSTEMD RUNNING (unit files, short)"
systemctl list-units --type=service --state=running --no-pager 2>/dev/null | head -80 || true

section "DOCKER"
if command -v docker >/dev/null 2>&1; then
  docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}\t{{.Status}}' 2>/dev/null || true
else
  echo "docker not installed or not accessible"
fi

section "COMPOSE FILES (find, maxdepth 4)"
find /var/www /opt /home /srv -maxdepth 4 -name 'docker-compose*.yml' -o -name 'compose*.yaml' 2>/dev/null | head -50 || true

section "NGINX SITES ENABLED"
ls -la /etc/nginx/sites-enabled 2>/dev/null || echo "no nginx sites-enabled"

section "CRON (current user)"
crontab -l 2>/dev/null || echo "no crontab for current user"

section "GIT REPOS (shallow find)"
find /var/www /opt /home /srv -maxdepth 3 -type d -name .git 2>/dev/null | head -30 | while read -r g; do
  d="$(dirname "$g")"
  echo "--- $d ---"
  git -C "$d" remote -v 2>/dev/null | head -2 || true
  git -C "$d" rev-parse --abbrev-ref HEAD 2>/dev/null || true
  git -C "$d" log -1 --oneline 2>/dev/null || true
done

echo ""
echo "DONE. Remove any line that contains secret values before sharing."