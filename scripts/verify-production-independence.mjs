import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

function readText(relPath) {
  return fs.readFileSync(path.join(rootDir, relPath), 'utf8');
}

function collectFiles(dir, exts) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

console.log('\n=== COFFEE x F1 — PRODUCTION INDEPENDENCE VERIFICATION ===\n');

// 1. Scan src/ for forbidden hardcoded local/tunnel/antigravity/legacy URLs
const srcFiles = collectFiles(path.join(rootDir, 'src'), ['.ts', '.tsx', '.js', '.jsx']);
const forbiddenPatterns = [
  { label: 'hardcoded localhost URL', regex: /https?:\/\/localhost(?::\d+)?/i },
  { label: 'hardcoded 127.0.0.1 URL', regex: /https?:\/\/127\.0\.0\.1(?::\d+)?/i },
  { label: 'hardcoded 192.168 LAN IP', regex: /192\.168\.\d+\.\d+/ },
  { label: 'temporary trycloudflare URL', regex: /https?:\/\/[^\s'"]*trycloudflare\.com/i },
  { label: 'temporary lhr.life URL', regex: /https?:\/\/[^\s'"]*lhr\.life/i },
  { label: 'antigravity preview URL', regex: /https?:\/\/[^\s'"]*antigravity/i },
  { label: 'legacy f1xrestaurant.apexbrews URL', regex: /f1xrestaurant\.apexbrews\.com/i },
  { label: 'legacy apexbrews.com URL fallback', regex: /https?:\/\/(?:www\.)?apexbrews\.com/i },
];

const exemptions = new Set([
  'src/lib/siteConfig.ts', // Holds canonical dev fallback & local/temporary hostname blocklists
]);

const violations = [];
for (const absPath of srcFiles) {
  const relPath = path.relative(rootDir, absPath).replace(/\\/g, '/');
  if (exemptions.has(relPath) || relPath.startsWith('src/__tests__/')) {
    continue;
  }

  const content = fs.readFileSync(absPath, 'utf8');
  // In aiSupportAgent.ts, localhost is explicitly gated to non-production dev only
  const filteredContent =
    relPath === 'src/lib/aiSupportAgent.ts'
      ? content
          .split('\n')
          .filter((line) => !line.includes("configuredHost || 'http://127.0.0.1:11434'"))
          .join('\n')
      : content;

  for (const { label, regex } of forbiddenPatterns) {
    if (regex.test(filteredContent)) {
      violations.push(`${relPath}: matched ${label}`);
    }
  }
}

assert.equal(
  violations.length,
  0,
  `Found forbidden local/tunnel/legacy URLs in src/:\n - ${violations.join('\n - ')}`
);
console.log('✓ Zero hardcoded localhost, LAN IP, tunnel, Antigravity, or legacy URLs in runtime src/');

// 2. Verify capacitor.config.ts has no hardcoded local server IP or dev URL
const capConfig = readText('capacitor.config.ts');
assert.ok(!/192\.168\.|localhost|trycloudflare|antigravity/i.test(capConfig), 'capacitor.config.ts must not contain local dev URLs');
console.log('✓ capacitor.config.ts is clean of local IPs and dev URLs');

// 3. Verify aiSupportAgent.ts refuses implicit 127.0.0.1 fallback in production
const aiAgent = readText('src/lib/aiSupportAgent.ts');
assert.ok(
  aiAgent.includes("process.env.NODE_ENV === 'production'") &&
    aiAgent.includes('if (!configuredHost && process.env.NODE_ENV === \'production\')'),
  'aiSupportAgent.ts must guard against implicit 127.0.0.1 Ollama probing in production'
);
console.log('✓ aiSupportAgent.ts blocks implicit 127.0.0.1 loopback in NODE_ENV=production');

// 4. Verify Dockerfile injects NEXT_PUBLIC_SITE_URL at build time and monitors /api/health
const dockerfile = readText('Dockerfile');
assert.ok(dockerfile.includes('ARG NEXT_PUBLIC_SITE_URL'), 'Dockerfile missing ARG NEXT_PUBLIC_SITE_URL');
assert.ok(dockerfile.includes('ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL'), 'Dockerfile must expose NEXT_PUBLIC_SITE_URL to next build');
assert.ok(dockerfile.includes('/api/health'), 'Dockerfile HEALTHCHECK must probe /api/health');
console.log('✓ Dockerfile bakes NEXT_PUBLIC_SITE_URL build args & checks /api/health');

// 5. Verify docker-compose.yml passes build args & persists data/uploads
const compose = readText('docker-compose.yml');
assert.ok(compose.includes('NEXT_PUBLIC_SITE_URL: ${NEXT_PUBLIC_SITE_URL}'), 'docker-compose.yml must pass NEXT_PUBLIC_SITE_URL build arg');
assert.ok(compose.includes('coffeexf1_data:/app/data'), 'docker-compose.yml must persist database volume');
assert.ok(compose.includes('coffeexf1_uploads:/app/public/uploads'), 'docker-compose.yml must persist uploads volume');
assert.ok(compose.includes('caddy:'), 'docker-compose.yml must configure independent Caddy reverse proxy');
console.log('✓ docker-compose.yml passes build.args, Caddy HTTPS & persistent data/uploads volumes');

// 6. Verify .dockerignore excludes local dev secrets and dev.db
const dockerignore = readText('.dockerignore');
for (const expected of ['.env', '.env.local', 'prisma/dev.db']) {
  assert.ok(dockerignore.includes(expected), `.dockerignore missing ${expected}`);
}
console.log('✓ .dockerignore prevents local .env/.env.local/dev.db from entering production builds');

// 7. Verify .env.production.example leaves LOCAL_OPENAI_HOST empty and enforces secure cookies
const envProd = readText('.env.production.example');
assert.ok(/^LOCAL_OPENAI_HOST=$/m.test(envProd), '.env.production.example must leave LOCAL_OPENAI_HOST empty');
assert.ok(/^FORCE_SECURE_COOKIES=true$/m.test(envProd), '.env.production.example must enforce FORCE_SECURE_COOKIES=true');
console.log('✓ .env.production.example enforces secure production defaults without localhost dependencies');

// 8. Verify Docker entrypoint respects dynamic PORT, PostgreSQL & SQLite migrations without deleting user data
const entrypoint = readText('scripts/docker-entrypoint.sh');
assert.ok(entrypoint.includes('prisma migrate deploy'), 'docker-entrypoint.sh must run prisma migrate deploy for sqlite');
assert.ok(entrypoint.includes('prisma db push'), 'docker-entrypoint.sh must support postgresql schema sync');
assert.ok(entrypoint.includes('${PORT:-5173}'), 'docker-entrypoint.sh must respect dynamic PORT');
assert.ok(!entrypoint.includes('\r\n'), 'scripts/docker-entrypoint.sh must use Unix LF line endings');
console.log('✓ scripts/docker-entrypoint.sh supports dynamic PORT, SQLite + PostgreSQL sync, and LF line endings');

// 9. Verify .sh setup/update scripts use LF line endings
for (const shScript of ['scripts/vps-setup.sh', 'scripts/vps-update.sh']) {
  const txt = readText(shScript);
  assert.ok(!txt.includes('\r\n'), `${shScript} must use Unix LF line endings`);
}
console.log('✓ scripts/vps-setup.sh and scripts/vps-update.sh use clean Unix LF line endings');

// 10. Verify separated PostgreSQL compose, cloud blueprints, error boundaries, and security headers
for (const reqFile of [
  'docker-compose.prod.yml',
  'prisma/schema.postgresql.prisma',
  'render.yaml',
  'fly.toml',
  'src/app/error.tsx',
  'src/app/global-error.tsx',
]) {
  assert.ok(fs.existsSync(path.join(rootDir, reqFile)), `Missing required production file: ${reqFile}`);
}
const nextConfig = readText('next.config.ts');
assert.ok(!fs.existsSync(path.join(rootDir, 'next.config.mjs')), 'Remove duplicate next.config.mjs so next.config.ts is not shadowed');
assert.ok(nextConfig.includes('poweredByHeader: false'), 'next.config.ts must disable x-powered-by');
assert.ok(nextConfig.includes('Strict-Transport-Security'), 'next.config.ts must configure HSTS in production');
assert.ok(nextConfig.includes('Permissions-Policy'), 'next.config.ts must configure Permissions-Policy');
console.log('✓ Separated hosting stack (PostgreSQL/Render/Fly.io), error boundaries & production security headers verified\n');

console.log('ALL 10 PRODUCTION INDEPENDENCE CHECKS PASSED!\n');
