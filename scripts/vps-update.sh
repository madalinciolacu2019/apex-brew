#!/usr/bin/env bash
set -euo pipefail

echo "[Coffee x F1] Rebuilding and publishing latest production release..."
if command -v git >/dev/null 2>&1 && [ -d ".git" ]; then
  git pull --ff-only || true
fi

docker compose --env-file .env.production up -d --build
docker image prune -f >/dev/null 2>&1 || true

APP_DOMAIN_VAL=$(grep -E '^APP_DOMAIN=' .env.production 2>/dev/null | cut -d '=' -f2- | tr -d '"\r ' || true)
echo "[Coffee x F1] Verifying /api/health endpoint..."
sleep 4
if [ -n "$APP_DOMAIN_VAL" ] && [ "$APP_DOMAIN_VAL" != "app.yourdomain.com" ]; then
  curl -fsS "https://${APP_DOMAIN_VAL}/api/health" >/dev/null 2>&1 || echo "[Coffee x F1] Note: Caddy HTTPS may still be warming up; check 'docker compose logs -f'."
fi

echo "[Coffee x F1] Published! Installed smartphones will automatically detect the new BUILD_ID and notify to update without reinstalling."
