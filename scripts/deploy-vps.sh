#!/usr/bin/env bash
# Run on the VPS from the repo root (e.g. ~/telegrambot).
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_DIR"

echo "==> Pull latest code"
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  git pull origin main
else
  echo "Not a git repo — skipping pull"
fi

if [[ ! -f .env ]]; then
  echo "ERROR: .env missing. Copy .env.example to .env and set secrets first."
  exit 1
fi

echo "==> Rebuild and restart"
docker compose stop backend miniapp || true
docker compose build --no-cache backend miniapp
docker compose up -d --force-recreate db backend miniapp

sleep 4

echo "==> Health check"
MINI_APP_URL="${MINI_APP_URL:-https://tg.dvn.nagapoollay.com}"
set -a
# shellcheck disable=SC1091
source .env
set +a
MINI_APP_URL="${MINI_APP_URL:-https://tg.dvn.nagapoollay.com}"

HEALTH=$(curl -sS "${MINI_APP_URL}/api/health" 2>/dev/null || true)
if [[ -z "$HEALTH" ]]; then
  HEALTH=$(curl -skS --resolve tg.dvn.nagapoollay.com:443:127.0.0.1 \
    "https://tg.dvn.nagapoollay.com/api/health" 2>/dev/null || true)
fi

echo "$HEALTH"
docker compose ps
docker compose logs backend --tail 20
