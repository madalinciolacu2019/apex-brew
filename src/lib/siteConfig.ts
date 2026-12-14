export const TEMPORARY_OR_LOCAL_HOSTS = [
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  'trycloudflare.com',
  'lhr.life',
  'localhost.run',
  'ngrok-free.app',
  'ngrok.io',
  'antigravity.dev',
  'antigravity.google',
] as const;

const PLACEHOLDER_HOSTNAMES = new Set(['app.yourdomain.com', 'yourdomain.com', 'example.com']);

/**
 * Detects loopback and RFC1918 / link-local IPv4 hostnames.
 */
export function isPrivateIpHostname(hostname: string): boolean {
  const clean = hostname.trim().replace(/^\[|\]$/g, '').toLowerCase();
  if (!clean) return false;
  if (clean === '::1' || clean === 'localhost') return true;

  const ipv4Match = clean.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4Match) return false;

  const octets = ipv4Match.slice(1).map((n) => Number(n));
  if (octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return false;

  const [a, b] = octets;
  if (a === 127 || a === 10 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT internal range
  return false;
}

/**
 * Returns true if the URL or hostname points to localhost, a LAN IP,
 * a temporary dev tunnel, or an Antigravity preview host.
 */
export function isLocalOrTemporaryHost(urlOrHost: string): boolean {
  const raw = (urlOrHost || '').trim();
  if (!raw) return true;

  let hostname = raw.toLowerCase();
  if (raw.includes('://')) {
    try {
      hostname = new URL(raw).hostname.toLowerCase();
    } catch {
      return true;
    }
  } else {
    hostname = hostname.split('/')[0]?.split(':')[0] || hostname;
  }

  hostname = hostname.replace(/^\[|\]$/g, '');
  if (!hostname) return true;
  if (isPrivateIpHostname(hostname)) return true;
  if (hostname.endsWith('.local') || hostname.endsWith('.internal')) return true;

  return TEMPORARY_OR_LOCAL_HOSTS.some(
    (tmp) => hostname === tmp || hostname.endsWith(`.${tmp}`)
  );
}

/**
 * Resolves the canonical public application URL from NEXT_PUBLIC_SITE_URL.
 * Falls back to http://localhost:5173 strictly for local development convenience.
 */
export function getCanonicalSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // fall back below if env var is malformed
    }
  }

  return 'http://localhost:5173';
}

/**
 * Returns the active runtime origin on the client, or canonical configured URL on the server.
 */
export function getRuntimeOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return getCanonicalSiteUrl();
}

export type AiSupportMode = 'OPENAI_CLOUD' | 'SELF_HOSTED_LLM' | 'ADMIN_TICKET_FALLBACK';

export interface ProductionReadinessReport {
  siteUrl: string;
  isPermanentHttpsUrl: boolean;
  isLocalOrTemporaryOrigin: boolean;
  sessionSecretReady: boolean;
  aiSupportMode: AiSupportMode;
  databaseProvider: 'sqlite' | 'postgresql';
  warnings: string[];
}

/**
 * Inspects server runtime configuration for 24/7 production independence
 * without exposing any credentials, API keys, or database paths.
 */
export function getProductionReadinessReport(): ProductionReadinessReport {
  const siteUrl = getCanonicalSiteUrl();
  let parsedHostname = '';
  try {
    parsedHostname = new URL(siteUrl).hostname.toLowerCase();
  } catch {
    parsedHostname = '';
  }

  const isLocalOrTemporaryOrigin = isLocalOrTemporaryHost(siteUrl);
  const isPlaceholderHost = PLACEHOLDER_HOSTNAMES.has(parsedHostname);
  const isPermanentHttpsUrl =
    siteUrl.startsWith('https://') && !isLocalOrTemporaryOrigin && !isPlaceholderHost;

  const secret = (process.env.SESSION_SECRET || '').trim();
  const sessionSecretReady =
    secret.length >= 32 &&
    !secret.includes('REPLACE_WITH') &&
    !secret.includes('local-dev-secret') &&
    !secret.includes('change-in-production');

  const openAiKey = (process.env.OPENAI_API_KEY || '').trim();
  const localOpenAiHost = (process.env.LOCAL_OPENAI_HOST || '').trim();
  const isProd = process.env.NODE_ENV === 'production';

  let aiSupportMode: AiSupportMode = 'ADMIN_TICKET_FALLBACK';
  if (openAiKey) {
    aiSupportMode = 'OPENAI_CLOUD';
  } else if (localOpenAiHost && (!isProd || !isLocalOrTemporaryHost(localOpenAiHost))) {
    aiSupportMode = 'SELF_HOSTED_LLM';
  }

  const dbUrl = (process.env.DATABASE_URL || '').trim().toLowerCase();
  const databaseProvider: 'sqlite' | 'postgresql' =
    dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')
      ? 'postgresql'
      : 'sqlite';

  const warnings: string[] = [];
  if (isLocalOrTemporaryOrigin || isPlaceholderHost) {
    warnings.push(
      'NEXT_PUBLIC_SITE_URL points to a local, temporary, or placeholder host. Set a permanent HTTPS domain for production.'
    );
  } else if (!siteUrl.startsWith('https://')) {
    warnings.push('NEXT_PUBLIC_SITE_URL must use https:// in production for PWA installation and secure cookies.');
  }

  if (!sessionSecretReady) {
    warnings.push('SESSION_SECRET is missing, short, or still using a development/placeholder value.');
  }

  if (localOpenAiHost && isProd && isLocalOrTemporaryHost(localOpenAiHost)) {
    warnings.push(
      'LOCAL_OPENAI_HOST points to a local/loopback address in production; set OPENAI_API_KEY or a reachable server-side LLM host.'
    );
  }

  return {
    siteUrl,
    isPermanentHttpsUrl,
    isLocalOrTemporaryOrigin,
    sessionSecretReady,
    aiSupportMode,
    databaseProvider,
    warnings,
  };
}
