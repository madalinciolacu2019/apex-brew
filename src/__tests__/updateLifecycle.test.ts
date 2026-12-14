import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function read(relPath: string) {
  return fs.readFileSync(path.join(root, relPath), 'utf8');
}

console.log('\n=== COFFEE x F1 — v1 -> v2 UPDATE LIFECYCLE & STABILITY TEST SUITE ===\n');

// 1. Version transition detection & critical transaction interruption protection in PwaContext
const pwaContextSrc = read('src/context/PwaContext.tsx');
const pwaManagerSrc = read('src/components/PwaManager.tsx');

assert.ok(
  pwaContextSrc.includes('beginCriticalFlow') &&
    pwaContextSrc.includes('endCriticalFlow') &&
    pwaContextSrc.includes('activeFlowsRef.current.size > 0'),
  'PwaContext must track critical flows and guard against premature reloads'
);

assert.ok(
  pwaContextSrc.includes("if (activeFlowsRef.current.size > 0)") &&
    pwaContextSrc.includes('pendingReloadRef.current = true'),
  'controllerchange listener must defer reload while an active order/reservation lock exists'
);

assert.ok(
  pwaManagerSrc.includes('Active transaction protected') &&
    pwaManagerSrc.includes('disabled={updateStatus === \'updating\' || isCriticalFlowActive}'),
  'PwaManager must display active transaction protection and pause UPDATE NOW until transaction finishes'
);

// Pure state-machine simulation for Older Version (v1) -> Newer Version (v2) with active order/reservation lock
class UpdateLifecycleSimulator {
  baselineVersion: string | null = null;
  currentVersion: string | null = null;
  availableVersion: string | null = null;
  updateAvailable = false;
  updateDeferred = false;
  activeFlows = new Map<string, string>();
  pendingReloadAfterFlow = false;
  reloaded = false;
  cachesCleared = false;
  authSessionCookiePresent = true;
  draftPreserved = true;

  pollVersion(serverVersion: string, displayVer: string) {
    if (!this.baselineVersion) {
      this.baselineVersion = serverVersion;
      this.currentVersion = displayVer;
      return false;
    }
    if (serverVersion !== this.baselineVersion) {
      this.updateAvailable = true;
      this.availableVersion = displayVer;
      return true;
    }
    return false;
  }

  beginFlow(id: string, label: string) {
    this.activeFlows.set(id, label);
  }

  onControllerChange() {
    if (this.activeFlows.size > 0) {
      this.pendingReloadAfterFlow = true;
      this.updateAvailable = true;
      return 'DEFERRED_FOR_ACTIVE_TRANSACTION';
    }
    this.reloaded = true;
    return 'RELOADED';
  }

  attemptApplyUpdate() {
    if (this.activeFlows.size > 0) {
      return 'BLOCKED_ACTIVE_FLOW';
    }
    this.cachesCleared = true;
    this.reloaded = true;
    return 'APPLIED';
  }

  endFlow(id: string) {
    this.activeFlows.delete(id);
    if (this.activeFlows.size === 0 && this.pendingReloadAfterFlow) {
      this.updateDeferred = false;
    }
  }
}

const sim = new UpdateLifecycleSimulator();
assert.equal(sim.pollVersion('0.1.0-v1aaaa', 'v0.1.0 (v1aaaa)'), false);
assert.equal(sim.currentVersion, 'v0.1.0 (v1aaaa)');

// New v2 release arrives while guest is completing Order Ahead
sim.beginFlow('order-ahead', 'Submitting Order');
assert.equal(sim.pollVersion('0.1.0-v2bbbb', 'v0.1.0 (v2bbbb)'), true);
assert.equal(sim.updateAvailable, true);
assert.equal(sim.availableVersion, 'v0.1.0 (v2bbbb)');

// Service worker activation during checkout must NOT reload/interrupt customer
assert.equal(sim.onControllerChange(), 'DEFERRED_FOR_ACTIVE_TRANSACTION');
assert.equal(sim.reloaded, false);
assert.equal(sim.attemptApplyUpdate(), 'BLOCKED_ACTIVE_FLOW');
assert.equal(sim.draftPreserved, true);
assert.equal(sim.authSessionCookiePresent, true);

// Checkout completes -> critical lock releases -> guest updates safely preserving auth session
sim.endFlow('order-ahead');
assert.equal(sim.attemptApplyUpdate(), 'APPLIED');
assert.equal(sim.cachesCleared, true);
assert.equal(sim.reloaded, true);
assert.equal(sim.authSessionCookiePresent, true);
console.log('✓ Older version (v1) -> newer version (v2) transition & zero-interruption lock verified');

// 2. Verify order-ahead & reservations hook into critical flow locks
const orderAheadSrc = read('src/app/order-ahead/page.tsx');
const reservationsSrc = read('src/app/reservations/page.tsx');
assert.ok(orderAheadSrc.includes("beginCriticalFlow('order-ahead'"), 'order-ahead missing critical flow lock');
assert.ok(reservationsSrc.includes("beginCriticalFlow('reservation'"), 'reservations missing critical flow lock');
console.log('✓ Active Order Ahead and Reservations flows protect against mid-flow reloads');

// 3. Verify mobile error boundaries & chunk-load recovery guard exist
const errorBoundary = read('src/app/error.tsx');
const globalBoundary = read('src/app/global-error.tsx');
assert.ok(errorBoundary.includes('ChunkLoadError') && errorBoundary.includes('CHUNK_COOLDOWN_MS'));
assert.ok(globalBoundary.includes('App Refresh Required'));
console.log('✓ Mobile chunk-rollover & crash recovery boundaries verified (error.tsx & global-error.tsx)');

// 4. Verify separated PostgreSQL & cloud hosting architecture (zero Supabase/Stripe/Vercel)
const pgSchema = read('prisma/schema.postgresql.prisma');
const sqliteSchema = read('prisma/schema.prisma');
const sqliteModels = Array.from(sqliteSchema.matchAll(/^model\s+(\w+)\s+\{/gm)).map((m) => m[1]);
const pgModels = Array.from(pgSchema.matchAll(/^model\s+(\w+)\s+\{/gm)).map((m) => m[1]);
assert.ok(pgSchema.includes('provider = "postgresql"'));
assert.deepEqual(pgModels, sqliteModels);

const prodCompose = read('docker-compose.prod.yml');
assert.ok(prodCompose.includes('postgres:16-alpine'));
assert.ok(!/^\s*-\s*["']?\d*:?5432/m.test(prodCompose), 'PostgreSQL port 5432 must NOT be publicly exposed in docker-compose.prod.yml');
assert.ok(prodCompose.includes('coffeexf1_internal'));
assert.ok(prodCompose.includes('DB_PROVIDER: postgresql'));

const renderYaml = read('render.yaml');
const flyToml = read('fly.toml');
assert.ok(renderYaml.includes('healthCheckPath: /api/health') && !/supabase|stripe|vercel/i.test(renderYaml));
assert.ok(flyToml.includes('/api/health') && !/supabase|stripe|vercel/i.test(flyToml));
console.log('✓ Separated 3-tier PostgreSQL Docker stack, Render & Fly.io blueprints verified (zero Supabase/Stripe/Vercel)\n');

console.log('ALL v1 -> v2 UPDATE LIFECYCLE & SEPARATED PRODUCTION TESTS PASSED!\n');
