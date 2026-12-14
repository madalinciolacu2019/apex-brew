export interface NetworkConnectionProfile {
  isOnline: boolean;
  effectiveType: string | null;
  saveData: boolean;
  quality: 'online' | 'slow' | 'offline';
}

interface NetworkInformationLike {
  effectiveType?: string;
  saveData?: boolean;
  rtt?: number;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

function getNetworkInformation(): NetworkInformationLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  return nav.connection || nav.mozConnection || nav.webkitConnection || null;
}

/**
 * Reads current browser network capabilities (Wi-Fi, 4G, 5G, etc.).
 * NEVER blocks or restricts requests based on connection type — mobile data and Wi-Fi
 * are treated equally as full online connectivity.
 */
export function readConnectionProfile(): NetworkConnectionProfile {
  const isOnline =
    typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
      ? navigator.onLine
      : true;
  if (!isOnline) {
    return {
      isOnline: false,
      effectiveType: null,
      saveData: false,
      quality: 'offline',
    };
  }

  const info = getNetworkInformation();
  const effectiveType = typeof info?.effectiveType === 'string' ? info.effectiveType : null;
  const saveData = Boolean(info?.saveData);
  const rtt = typeof info?.rtt === 'number' ? info.rtt : 0;

  const isSlow =
    effectiveType === 'slow-2g' ||
    effectiveType === '2g' ||
    (rtt > 0 && rtt >= 1200);

  return {
    isOnline: true,
    effectiveType,
    saveData,
    quality: isSlow ? 'slow' : 'online',
  };
}

/**
 * Subscribes to online/offline transitions AND mobile Wi-Fi <-> 4G/5G handover events.
 */
export function subscribeNetworkChanges(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);

  const info = getNetworkInformation();
  info?.addEventListener?.('change', onChange);

  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
    info?.removeEventListener?.('change', onChange);
  };
}

export interface ResilientFetchOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
  retryable?: boolean;
  fetchImpl?: typeof fetch;
}

const TRANSIENT_HTTP_STATUSES = new Set([408, 425, 502, 503, 504]);

function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isAbortError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.name === 'AbortError' || /aborted|timeout/i.test(err.message))
  );
}

/**
 * Network-resilient fetch wrapper for Wi-Fi, 4G, 5G, and Wi-Fi <-> cellular handovers.
 * - Automatically retries transient socket drops, timeouts, and 502/503/504 ONLY for safe
 *   idempotent methods (GET/HEAD) or when `retryable: true` is explicitly passed.
 * - Never auto-retries POST/PUT/PATCH/DELETE mutations by default to prevent duplicate orders
 *   or reservations.
 */
export async function resilientFetch(
  input: RequestInfo | URL,
  options: ResilientFetchOptions = {}
): Promise<Response> {
  const {
    timeoutMs,
    retries,
    retryable,
    fetchImpl = fetch,
    signal: callerSignal,
    method = 'GET',
    ...restInit
  } = options;

  const upperMethod = method.toUpperCase();
  const canRetry =
    typeof retryable === 'boolean'
      ? retryable
      : upperMethod === 'GET' || upperMethod === 'HEAD';

  const profile = readConnectionProfile();
  const effectiveTimeoutMs = timeoutMs ?? (profile.quality === 'slow' ? 18000 : 12000);
  const maxRetries = canRetry ? (retries ?? 2) : 0;

  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (callerSignal?.aborted) {
      throw new DOMException('Request aborted by caller', 'AbortError');
    }

    const timeoutController = new AbortController();
    const timer = setTimeout(() => timeoutController.abort(), effectiveTimeoutMs);

    const onCallerAbort = () => timeoutController.abort();
    callerSignal?.addEventListener('abort', onCallerAbort, { once: true });

    try {
      const response = await fetchImpl(input, {
        ...restInit,
        method: upperMethod,
        signal: timeoutController.signal,
      });

      if (TRANSIENT_HTTP_STATUSES.has(response.status) && attempt < maxRetries) {
        await delayMs((attempt === 0 ? 400 : 1000) + Math.floor(Math.random() * 180));
        continue;
      }

      return response;
    } catch (err) {
      lastError = err;
      if (callerSignal?.aborted) {
        throw err;
      }

      // Retry transient network drops (Wi-Fi <-> 4G/5G switch) or timeouts on safe requests
      const transientFailure =
        err instanceof TypeError || isAbortError(err) || (err instanceof Error && /fetch|network|reset|socket/i.test(err.message));

      if (!transientFailure || attempt >= maxRetries) {
        throw err;
      }

      await delayMs((attempt === 0 ? 400 : 1000) + Math.floor(Math.random() * 180));
    } finally {
      clearTimeout(timer);
      callerSignal?.removeEventListener('abort', onCallerAbort);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to reach server over current network connection.');
}
