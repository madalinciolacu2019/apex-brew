#!/bin/sh
set -e

mkdir -p /app/data /app/public/uploads/products

IS_POSTGRES=0
case "${DATABASE_URL:-}" in
  postgres://*|postgresql://*) IS_POSTGRES=1 ;;
esac
if [ "${DB_PROVIDER:-sqlite}" = "postgresql" ]; then
  IS_POSTGRES=1
fi

if [ "$IS_POSTGRES" = "1" ]; then
  echo "[Coffee x F1] Waiting for dedicated PostgreSQL database..."
  ATTEMPTS=0
  until ./node_modules/.bin/prisma db push --skip-generate --accept-data-loss=false >/dev/null 2>&1; do
    ATTEMPTS=$((ATTEMPTS + 1))
    if [ "$ATTEMPTS" -ge 15 ]; then
      echo "[Coffee x F1] Running final schema sync check..."
      ./node_modules/.bin/prisma db push --skip-generate
      break
    fi
    sleep 2
  done
  echo "[Coffee x F1] PostgreSQL schema verified."
else
  echo "[Coffee x F1] Running Prisma SQLite database migrations..."
  ./node_modules/.bin/prisma migrate deploy
fi

if [ "${AUTO_SEED_IF_EMPTY:-true}" = "true" ]; then
  echo "[Coffee x F1] Checking if initial demo/catalog data needs seeding..."
  NEEDS_SEED=$(node -e "
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    prisma.role.count()
      .then((c) => { console.log(c === 0 ? 'yes' : 'no'); return prisma.\$disconnect(); })
      .catch(() => { console.log('no'); process.exit(0); });
  ")
  if [ "$NEEDS_SEED" = "yes" ]; then
    echo "[Coffee x F1] Empty database detected — seeding initial catalog and roles..."
    node ./node_modules/tsx/dist/cli.mjs prisma/seed.ts
  else
    echo "[Coffee x F1] Existing database detected — preserving production data."
  fi
fi

APP_PORT="${PORT:-5173}"
echo "[Coffee x F1] Starting Next.js production server on 0.0.0.0:${APP_PORT}..."
exec node ./node_modules/next/dist/bin/next start -H 0.0.0.0 -p "${APP_PORT}"
