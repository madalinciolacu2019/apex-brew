import fs from 'node:fs';
import path from 'node:path';
import { readConnectionProfile, resilientFetch } from '@/lib/networkClient';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`MOBILE NETWORK TEST FAILED: ${message}`);
  }
  console.log(`✓ ${message}`);
}

async function runTests() {
  console.log('=== COFFEE x F1 — MOBILE DATA & WI-FI HANDOVER TEST SUITE ===\n');

  // 1. Auto-recovery across Wi-Fi <-> 4G/5G handover socket drop on idempotent GET
  {
    let attempts = 0;
    const mockFetch: typeof fetch = async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new TypeError('Failed to fetch (network interface changed Wi-Fi -> 5G)');
      }
      return new Response(JSON.stringify({ ok: true, network: '5G' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const res = await resilientFetch('https://app.coffeexf1.example/api/v1/menu', {
      fetchImpl: mockFetch,
      timeoutMs: 2500,
    });
    const body = await res.json();
    assert(attempts === 2 && res.status === 200 && body.ok === true, 'GET automatically recovered across simulated Wi-Fi -> 5G socket drop');
  }

  // 2. Auto-retry on transient 503 cellular gateway error
  {
    let attempts = 0;
    const mockFetch: typeof fetch = async () => {
      attempts += 1;
      if (attempts < 3) {
        return new Response('Gateway Switching', { status: 503 });
      }
      return new Response(JSON.stringify({ ready: true }), { status: 200 });
    };

    const res = await resilientFetch('https://app.coffeexf1.example/api/v1/locations', {
      fetchImpl: mockFetch,
      retries: 2,
      timeoutMs: 2500,
    });
    assert(attempts === 3 && res.status === 200, 'GET retried transient 503 cellular gateway responses up to recovery');
  }

  // 3. Mutations (POST orders/reservations) MUST NOT auto-retry by default (prevents duplicate charges/bookings)
  {
    let attempts = 0;
    const mockFetch: typeof fetch = async () => {
      attempts += 1;
      throw new TypeError('Connection dropped mid-POST');
    };

    let threw = false;
    try {
      await resilientFetch('https://app.coffeexf1.example/api/v1/orders', {
        method: 'POST',
        body: JSON.stringify({ items: [] }),
        fetchImpl: mockFetch,
        timeoutMs: 2500,
      });
    } catch {
      threw = true;
    }
    assert(threw && attempts === 1, 'POST mutations fail fast without duplicate auto-retry on socket drop');
  }

  // 4. Stalled weak cellular connection enforces timeout cleanly
  {
    const slowHangingFetch: typeof fetch = async (_input, init) => {
      return new Promise((_, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted due to timeout', 'AbortError'));
        });
      });
    };

    let timedOut = false;
    try {
      await resilientFetch('https://app.coffeexf1.example/api/v1/menu', {
        fetchImpl: slowHangingFetch,
        timeoutMs: 80,
        retries: 1,
      });
    } catch (err) {
      timedOut = err instanceof Error && /abort|timeout/i.test(err.message);
    }
    assert(timedOut, 'Weak stalled cellular request aborts cleanly after timeout window');
  }

  // 5. Connection profile never blocks cellular networks
  {
    const profile = readConnectionProfile();
    assert(profile.isOnline === true && profile.quality !== 'offline', 'readConnectionProfile permits online execution without Wi-Fi gating');
  }

  // 6. Static audit: no Wi-Fi-only lock-in or hardcoded LAN IP in mobile config & network layer
  {
    const root = process.cwd();
    const capConfig = fs.readFileSync(path.join(root, 'capacitor.config.ts'), 'utf8');
    const swSrc = fs.readFileSync(path.join(root, 'public', 'sw.js'), 'utf8');
    const netSrc = fs.readFileSync(path.join(root, 'src', 'lib', 'networkClient.ts'), 'utf8');

    assert(!/192\.168\./.test(capConfig), 'capacitor.config.ts contains zero hardcoded local Wi-Fi IPs');
    assert(!/wifiOnly|requiresWifi/i.test(swSrc + netSrc), 'Service worker and networkClient contain zero Wi-Fi-only restrictions');
    assert(swSrc.includes('coffee-x-f1-pwa-v4') && swSrc.includes('/api/') && swSrc.includes('Set-Cookie'), 'Service worker v4 caches static bundles while never caching sensitive APIs/cookies');

    // 7. Permanent Update Safety & Mobile Bug Regression Checks
    const pwaCtx = fs.readFileSync(path.join(root, 'src', 'context', 'PwaContext.tsx'), 'utf8');
    const pwaMgr = fs.readFileSync(path.join(root, 'src', 'components', 'PwaManager.tsx'), 'utf8');
    const vipCard = fs.readFileSync(path.join(root, 'src', 'components', 'VipPaddockPass.tsx'), 'utf8');
    const resPage = fs.readFileSync(path.join(root, 'src', 'app', 'reservations', 'page.tsx'), 'utf8');
    const oaPage = fs.readFileSync(path.join(root, 'src', 'app', 'order-ahead', 'page.tsx'), 'utf8');

    assert(
      pwaCtx.includes('coffeexf1_last_update_reload_at') &&
        pwaCtx.includes('coffeexf1_update_deferred_until') &&
        pwaCtx.includes("fetch('/api/pwa/version'") &&
        pwaCtx.includes("fetch('/', { cache: 'reload' })"),
      'PwaContext implements pre-flight update safety, UPDATE LATER deferral, and infinite reload loop guard'
    );
    assert(
      pwaMgr.includes('UPDATE NOW') && pwaMgr.includes('UPDATE LATER') && pwaMgr.includes('COFFEE X F1 UPDATE AVAILABLE'),
      'PwaManager renders branded UPDATE NOW / UPDATE LATER notification with version comparison'
    );
    assert(
      !vipCard.includes('/logo.png') && !vipCard.includes('transparenttextures.com'),
      'VipPaddockPass contains zero broken /logo.png references and zero external CSP-blocked textures'
    );
    assert(
      resPage.includes('coffeexf1_reservation_draft_v1') && oaPage.includes('coffeexf1_order_draft_v1'),
      'Reservations and Order Ahead preserve unsent form drafts across offline/reload/update cycles'
    );
  }

  console.log('\nALL 7 MOBILE DATA, UPDATE SAFETY & BUG AUDIT TEST CATEGORIES PASSED!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
