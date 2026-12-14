#!/usr/bin/env bash
set -euo pipefail

echo "=============================================================="
echo "  Coffee x F1 — 24/7 Production VPS Setup (Docker + Caddy)"
echo "=============================================================="

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker not found. Installing Docker Engine & Compose plugin..."
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER" || true
fi

if [ ! -f ".env.production" ]; then
  cp .env.production.example .env.production
  GENERATED_SECRET=$(openssl rand -hex 32)
  sed -i "s/REPLACE_WITH_64_CHAR_RANDOM_HEX_SECRET/${GENERATED_SECRET}/" .env.production
  echo ""
  echo "Created .env.production from .env.production.example with a fresh SESSION_SECRET."
  echo "Please edit .env.production and set your real APP_DOMAIN and NEXT_PUBLIC_SITE_URL:"
  echo "  nano .env.production"
  echo "Then re-run: ./scripts/vps-setup.sh"
  exit 0
fi

APP_DOMAIN_VAL=$(grep -E '^APP_DOMAIN=' .env.production | cut -d '=' -f2- | tr -d '"\r ')
SITE_URL_VAL=$(grep -E '^NEXT_PUBLIC_SITE_URL=' .env.production | cut -d '=' -f2- | tr -d '"\r ')
SECRET_VAL=$(grep -E '^SESSION_SECRET=' .env.production | cut -d '=' -f2- | tr -d '"\r ')

if [ -z "$APP_DOMAIN_VAL" ] || [ "$APP_DOMAIN_VAL" = "app.yourdomain.com" ]; then
  echo "ERROR: Please set your actual domain in .env.production (APP_DOMAIN & NEXT_PUBLIC_SITE_URL) first."
  exit 1
fi

case "$SITE_URL_VAL" in
  https://*) ;;
  *)
    echo "ERROR: NEXT_PUBLIC_SITE_URL in .env.production must start with https:// for permanent mobile PWA installation."
    exit 1
    ;;
esac

if [ -z "$SECRET_VAL" ] || echo "$SECRET_VAL" | grep -q "REPLACE_WITH"; then
  echo "ERROR: Please generate a real SESSION_SECRET in .env.production (openssl rand -hex 32)."
  exit 1
fi

echo "Building and launching Coffee x F1 + Caddy automatic HTTPS for https://${APP_DOMAIN_VAL} ..."
docker compose --env-file .env.production up -d --build

echo ""
echo "=============================================================="
echo "  SUCCESS! Coffee x F1 is now running 24/7 at:"
echo "  https://${APP_DOMAIN_VAL}"
echo ""
echo "  Permanent QR Installer Page:"
echo "  https://${APP_DOMAIN_VAL}/install-app"
echo "=============================================================="
