# Multi-stage Dockerfile for Coffee x F1 24/7 Production VPS (SQLite + PWA)
FROM node:20-bookworm-slim AS deps
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

FROM node:20-bookworm-slim AS builder
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_SITE_URL=https://app.yourdomain.com
ARG NEXT_PUBLIC_DEFAULT_CURRENCY=RON
ARG NEXT_PUBLIC_DEFAULT_LOCATION=constanta-flagship
ARG DB_PROVIDER=sqlite

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL="file:/tmp/build.db"
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_DEFAULT_CURRENCY=$NEXT_PUBLIC_DEFAULT_CURRENCY
ENV NEXT_PUBLIC_DEFAULT_LOCATION=$NEXT_PUBLIC_DEFAULT_LOCATION
ENV DB_PROVIDER=$DB_PROVIDER

RUN if [ "$DB_PROVIDER" = "postgresql" ]; then cp prisma/schema.postgresql.prisma prisma/schema.prisma; fi && \
    ./node_modules/.bin/prisma generate && \
    npm run build

FROM node:20-bookworm-slim AS runner
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates curl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

ARG DB_PROVIDER=sqlite

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=5173
ENV HOSTNAME="0.0.0.0"
ENV DB_PROVIDER=$DB_PROVIDER

RUN groupadd --system --gid 1001 nodejs && useradd --system --uid 1001 --gid nodejs nextjs

RUN mkdir -p /app/data /app/public/uploads/products && chown -R nextjs:nodejs /app/data /app/public/uploads

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts/docker-entrypoint.sh /app/scripts/docker-entrypoint.sh

RUN chmod +x /app/scripts/docker-entrypoint.sh

USER nextjs

EXPOSE 5173

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD sh -c 'curl -fsS "http://127.0.0.1:${PORT:-5173}/api/health" >/dev/null || exit 1'

CMD ["/app/scripts/docker-entrypoint.sh"]
