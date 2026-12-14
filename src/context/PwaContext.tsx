'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  NetworkConnectionProfile,
  readConnectionProfile,
  resilientFetch,
  subscribeNetworkChanges,
} from '@/lib/networkClient';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type PwaUpdateStatus = 'idle' | 'available' | 'updating' | 'error';

interface PwaContextType {
  isOnline: boolean;
  connectionQuality: 'online' | 'slow' | 'offline';
  effectiveType: string | null;
  saveData: boolean;
  networkEpoch: number;
  reconnectedBanner: boolean;
  isStandalone: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  canPromptInstall: boolean;
  installGuideOpen: boolean;
  updateAvailable: boolean;
  updateStatus: PwaUpdateStatus;
  updateError: string | null;
  updateDeferred: boolean;
  isCriticalFlowActive: boolean;
  activeFlowLabel: string | null;
  pendingReloadAfterFlow: boolean;
  currentVersion: string | null;
  availableVersion: string | null;
  latestServerVersion: string | null;
  releaseHighlights: string[];
  bannerDismissed: boolean;
  openInstallGuide: () => void;
  closeInstallGuide: () => void;
  triggerInstall: () => Promise<void>;
  dismissInstallBanner: () => void;
  applyAppUpdate: () => Promise<void>;
  deferUpdateLater: () => void;
  reopenUpdateModal: () => void;
  dismissUpdateToast: () => void;
  checkForAppUpdateNow: () => Promise<boolean>;
  clearCachesOnLogout: () => void;
  beginCriticalFlow: (flowId: string, label: string) => void;
  endCriticalFlow: (flowId: string) => void;
}

const DISMISS_STORAGE_KEY = 'coffeexf1_pwa_install_dismissed_at';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const DEFER_UPDATE_KEY = 'coffeexf1_update_deferred_until';
const DEFER_COOLDOWN_MS = 30 * 60 * 1000;
const LAST_RELOAD_AT_KEY = 'coffeexf1_last_update_reload_at';
const RELOAD_LOOP_WINDOW_MS = 10_000;

const DEFAULT_HIGHLIGHTS = [
  'Improved performance',
  'Bug fixes',
  'New features',
  'Better mobile experience',
];

const PwaContext = createContext<PwaContextType | undefined>(undefined);

const SERVER_NET_SNAPSHOT: NetworkConnectionProfile = {
  isOnline: true,
  effectiveType: null,
  saveData: false,
  quality: 'online',
};

let cachedNetSnapshot: NetworkConnectionProfile = SERVER_NET_SNAPSHOT;

function getNetworkSnapshot(): NetworkConnectionProfile {
  if (typeof navigator === 'undefined') return SERVER_NET_SNAPSHOT;
  const fresh = readConnectionProfile();
  if (
    fresh.isOnline === cachedNetSnapshot.isOnline &&
    fresh.effectiveType === cachedNetSnapshot.effectiveType &&
    fresh.saveData === cachedNetSnapshot.saveData &&
    fresh.quality === cachedNetSnapshot.quality
  ) {
    return cachedNetSnapshot;
  }
  cachedNetSnapshot = fresh;
  return cachedNetSnapshot;
}

function subscribeStandalone(cb: () => void) {
  const mql = window.matchMedia('(display-mode: standalone)');
  mql.addEventListener('change', cb);
  window.addEventListener('appinstalled', cb);
  return () => {
    mql.removeEventListener('change', cb);
    window.removeEventListener('appinstalled', cb);
  };
}

function getStandaloneSnapshot() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function subscribeClientMount() {
  return () => {};
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const netProfile = useSyncExternalStore(
    subscribeNetworkChanges,
    getNetworkSnapshot,
    () => SERVER_NET_SNAPSHOT
  );

  const isOnline = netProfile.isOnline;
  const connectionQuality = netProfile.quality;
  const effectiveType = netProfile.effectiveType;
  const saveData = netProfile.saveData;

  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false
  );

  const isIOS = useSyncExternalStore(
    subscribeClientMount,
    () =>
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !(window as Window & { MSStream?: unknown }).MSStream,
    () => false
  );
  const isAndroid = useSyncExternalStore(
    subscribeClientMount,
    () => /Android/i.test(navigator.userAgent),
    () => false
  );

  const [networkEpoch, setNetworkEpoch] = useState(0);
  const [reconnectedBanner, setReconnectedBanner] = useState(false);
  const [canPromptInstall, setCanPromptInstall] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);

  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<PwaUpdateStatus>('idle');
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateDeferred, setUpdateDeferred] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const until = Number(sessionStorage.getItem(DEFER_UPDATE_KEY) || '0');
      return Number.isFinite(until) && until > Date.now();
    } catch {
      return false;
    }
  });
  const [currentVersion, setCurrentVersion] = useState<string | null>(null);
  const [availableVersion, setAvailableVersion] = useState<string | null>(null);
  const [latestServerVersion, setLatestServerVersion] = useState<string | null>(null);
  const [releaseHighlights, setReleaseHighlights] = useState<string[]>(DEFAULT_HIGHLIGHTS);
  const [isCriticalFlowActive, setIsCriticalFlowActive] = useState(false);
  const [activeFlowLabel, setActiveFlowLabel] = useState<string | null>(null);
  const [pendingReloadAfterFlow, setPendingReloadAfterFlow] = useState(false);

  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
      if (!raw) return false;
      const elapsed = Date.now() - Number(raw);
      return Number.isFinite(elapsed) && elapsed < DISMISS_COOLDOWN_MS;
    } catch {
      return false;
    }
  });

  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const baselineVersionRef = useRef<string | null>(null);
  const reloadingRef = useRef(false);
  const wasOfflineRef = useRef(false);
  const reconnectTimerRef = useRef<number | null>(null);
  const activeFlowsRef = useRef<Map<string, string>>(new Map());
  const pendingReloadRef = useRef(false);

  const markUpdateDetected = useCallback((newDisplayVer?: string | null, highlights?: string[]) => {
    setUpdateAvailable(true);
    setUpdateStatus((prev) => (prev === 'updating' ? 'updating' : 'available'));
    setUpdateError(null);
    if (newDisplayVer) {
      setAvailableVersion(newDisplayVer);
    }
    if (Array.isArray(highlights) && highlights.length > 0) {
      setReleaseHighlights(highlights);
    }
    try {
      const deferUntil = Number(sessionStorage.getItem(DEFER_UPDATE_KEY) || '0');
      if (Number.isFinite(deferUntil) && deferUntil <= Date.now()) {
        sessionStorage.removeItem(DEFER_UPDATE_KEY);
        setUpdateDeferred(false);
      }
    } catch {
      // ignore
    }
  }, []);

  const checkServerVersion = useCallback(
    async (isInitial = false): Promise<boolean> => {
      try {
        const res = await resilientFetch('/api/pwa/version', {
          cache: 'no-store',
          timeoutMs: 8000,
          retries: 1,
        });
        if (!res.ok) return false;
        const data = await res.json();
        const rawVer = typeof data.version === 'string' ? data.version : null;
        const dispVer =
          typeof data.displayVersion === 'string' ? data.displayVersion : rawVer;
        if (!rawVer) return false;

        setLatestServerVersion(dispVer);
        if (Array.isArray(data.highlights) && data.highlights.length > 0) {
          setReleaseHighlights(data.highlights);
        }

        if (!baselineVersionRef.current) {
          baselineVersionRef.current = rawVer;
          setCurrentVersion(dispVer);
          return false;
        }

        if (!isInitial && rawVer !== baselineVersionRef.current) {
          markUpdateDetected(dispVer, data.highlights);
          return true;
        }
        return false;
      } catch {
        return false;
      }
    },
    [markUpdateDetected]
  );

  const checkForAppUpdateNow = useCallback(async (): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
    try {
      await registrationRef.current?.update();
      if (registrationRef.current?.waiting && navigator.serviceWorker?.controller) {
        markUpdateDetected(latestServerVersion || 'New Service Worker');
        return true;
      }
    } catch {
      // Ignore SW check errors when network fluctuates
    }
    return checkServerVersion(false);
  }, [checkServerVersion, latestServerVersion, markUpdateDetected]);

  // Track Wi-Fi <-> 4G/5G handovers and offline -> online recoveries
  useEffect(() => {
    const handleNetworkTransition = () => {
      const profile = readConnectionProfile();
      if (!profile.isOnline) {
        wasOfflineRef.current = true;
        setReconnectedBanner(false);
        return;
      }

      setNetworkEpoch((n) => n + 1);

      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        setReconnectedBanner(true);
        if (reconnectTimerRef.current !== null) {
          window.clearTimeout(reconnectTimerRef.current);
        }
        reconnectTimerRef.current = window.setTimeout(() => {
          setReconnectedBanner(false);
        }, 4200);
      }
    };

    const unsubscribe = subscribeNetworkChanges(handleNetworkTransition);
    return () => {
      unsubscribe();
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      setCanPromptInstall(true);
    };

    const handleAppInstalled = () => {
      deferredPromptRef.current = null;
      setCanPromptInstall(false);
      setInstallGuideOpen(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let cancelled = false;
    let pollTimer: number | null = null;

    const triggerGuardedReload = () => {
      if (reloadingRef.current) return;
      try {
        const lastReload = Number(sessionStorage.getItem(LAST_RELOAD_AT_KEY) || '0');
        if (Number.isFinite(lastReload) && Date.now() - lastReload < RELOAD_LOOP_WINDOW_MS) {
          // Guard against accidental update reload loops
          sessionStorage.removeItem(LAST_RELOAD_AT_KEY);
          setUpdateStatus('idle');
          return;
        }
        sessionStorage.setItem(LAST_RELOAD_AT_KEY, String(Date.now()));
        sessionStorage.removeItem(DEFER_UPDATE_KEY);
      } catch {
        // ignore storage errors
      }
      reloadingRef.current = true;
      window.location.reload();
    };

    const handleControllerChange = () => {
      // Never interrupt an active order, checkout, or reservation submission
      if (activeFlowsRef.current.size > 0) {
        pendingReloadRef.current = true;
        setPendingReloadAfterFlow(true);
        markUpdateDetected(latestServerVersion || 'New Build');
        return;
      }
      triggerGuardedReload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    const registerAndWatch = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        });
        if (cancelled) return;
        registrationRef.current = reg;

        if (reg.waiting && navigator.serviceWorker.controller) {
          markUpdateDetected('New Build');
        }

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              markUpdateDetected(latestServerVersion || 'New Build');
            }
          });
        });

        await checkServerVersion(true);
      } catch {
        await checkServerVersion(true);
      }
    };

    registerAndWatch();

    const runAutoCheck = async () => {
      if (!navigator.onLine) return;
      try {
        await registrationRef.current?.update();
      } catch {
        // ignore SW update check error when temporarily offline
      }
      await checkServerVersion(false);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runAutoCheck();
      }
    };

    const onFocus = () => {
      runAutoCheck();
    };

    const onOnline = () => {
      runAutoCheck();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    pollTimer = window.setInterval(runAutoCheck, 5 * 60 * 1000);

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
      }
    };
  }, [checkServerVersion, latestServerVersion, markUpdateDetected]);

  const openInstallGuide = useCallback(() => {
    setInstallGuideOpen(true);
  }, []);

  const closeInstallGuide = useCallback(() => {
    setInstallGuideOpen(false);
  }, []);

  const dismissInstallBanner = useCallback(() => {
    setBannerDismissed(true);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  }, []);

  const triggerInstall = useCallback(async () => {
    const promptEvt = deferredPromptRef.current;
    if (promptEvt) {
      try {
        await promptEvt.prompt();
        const choice = await promptEvt.userChoice;
        if (choice.outcome === 'accepted') {
          deferredPromptRef.current = null;
          setCanPromptInstall(false);
          setInstallGuideOpen(false);
          return;
        }
      } catch {
        // Fall through to instruction modal if browser blocks prompt
      }
    }
    setInstallGuideOpen(true);
  }, []);

  const applyAppUpdate = useCallback(async () => {
    if (updateStatus === 'updating') return;

    if (activeFlowsRef.current.size > 0) {
      setUpdateStatus('error');
      setUpdateError(
        'Your active order or reservation is protected. Finish or submit it first — then tap Update Now.'
      );
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setUpdateStatus('error');
      setUpdateError(
        'Cannot activate update while offline. Your current version remains active — reconnect via Wi-Fi or mobile data and tap Update Now.'
      );
      return;
    }

    // Prevent reload loops if an update reload happened < 10 seconds ago
    try {
      const lastReload = Number(sessionStorage.getItem(LAST_RELOAD_AT_KEY) || '0');
      if (Number.isFinite(lastReload) && Date.now() - lastReload < RELOAD_LOOP_WINDOW_MS) {
        sessionStorage.removeItem(LAST_RELOAD_AT_KEY);
        setUpdateStatus('idle');
        setUpdateAvailable(false);
        return;
      }
    } catch {
      // ignore
    }

    setUpdateStatus('updating');
    setUpdateError(null);

    try {
      // Pre-flight check BEFORE invalidating any working caches
      const preflight = await fetch('/api/pwa/version', { cache: 'no-store' });
      const htmlPreflight = await fetch('/', { cache: 'reload' });
      if (!preflight.ok || !htmlPreflight.ok) {
        throw new Error('New version failed pre-flight health check');
      }
    } catch {
      setUpdateStatus('error');
      setUpdateError(
        'Update download interrupted by a weak signal. Your working version was preserved — please tap Update Now to retry.'
      );
      return;
    }

    const reg = registrationRef.current;

    const clearCachesViaSw = async (worker: ServiceWorker | null | undefined) => {
      if (!worker) return;
      await new Promise<void>((resolve) => {
        const channel = new MessageChannel();
        const timeout = window.setTimeout(resolve, 800);
        channel.port1.onmessage = () => {
          window.clearTimeout(timeout);
          resolve();
        };
        worker.postMessage({ type: 'CLEAR_RUNTIME_CACHES' }, [channel.port2]);
      });
    };

    try {
      sessionStorage.setItem(LAST_RELOAD_AT_KEY, String(Date.now()));
      sessionStorage.removeItem(DEFER_UPDATE_KEY);
    } catch {
      // ignore
    }

    await clearCachesViaSw(navigator.serviceWorker?.controller || reg?.active);

    if (reg?.waiting) {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      window.setTimeout(() => {
        if (!reloadingRef.current) {
          reloadingRef.current = true;
          window.location.reload();
        }
      }, 1400);
      return;
    }

    reloadingRef.current = true;
    window.location.reload();
  }, [updateStatus]);

  const deferUpdateLater = useCallback(() => {
    setUpdateDeferred(true);
    setUpdateError(null);
    setUpdateStatus('available');
    try {
      sessionStorage.setItem(DEFER_UPDATE_KEY, String(Date.now() + DEFER_COOLDOWN_MS));
    } catch {
      // ignore
    }
  }, []);

  const reopenUpdateModal = useCallback(() => {
    setUpdateDeferred(false);
    setUpdateError(null);
    try {
      sessionStorage.removeItem(DEFER_UPDATE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const dismissUpdateToast = useCallback(() => {
    deferUpdateLater();
  }, [deferUpdateLater]);

  const clearCachesOnLogout = useCallback(() => {
    try {
      navigator.serviceWorker?.controller?.postMessage({ type: 'CLEAR_AUTH_CACHES' });
    } catch {
      // ignore
    }
  }, []);

  const syncFlowState = useCallback(() => {
    const entries = Array.from(activeFlowsRef.current.values());
    const active = entries.length > 0;
    setIsCriticalFlowActive(active);
    setActiveFlowLabel(active ? entries[entries.length - 1] : null);
  }, []);

  const beginCriticalFlow = useCallback(
    (flowId: string, label: string) => {
      activeFlowsRef.current.set(flowId, label);
      syncFlowState();
    },
    [syncFlowState]
  );

  const endCriticalFlow = useCallback(
    (flowId: string) => {
      if (!activeFlowsRef.current.has(flowId)) return;
      activeFlowsRef.current.delete(flowId);
      syncFlowState();
      if (activeFlowsRef.current.size === 0 && pendingReloadRef.current) {
        // Reveal update banner safely instead of silently interrupting confirmation views
        setUpdateDeferred(false);
      }
    },
    [syncFlowState]
  );

  return (
    <PwaContext.Provider
      value={{
        isOnline,
        connectionQuality,
        effectiveType,
        saveData,
        networkEpoch,
        reconnectedBanner,
        isStandalone,
        isIOS,
        isAndroid,
        canPromptInstall,
        installGuideOpen,
        updateAvailable,
        updateStatus,
        updateError,
        updateDeferred,
        isCriticalFlowActive,
        activeFlowLabel,
        pendingReloadAfterFlow,
        currentVersion,
        availableVersion,
        latestServerVersion,
        releaseHighlights,
        bannerDismissed,
        openInstallGuide,
        closeInstallGuide,
        triggerInstall,
        dismissInstallBanner,
        applyAppUpdate,
        deferUpdateLater,
        reopenUpdateModal,
        dismissUpdateToast,
        checkForAppUpdateNow,
        clearCachesOnLogout,
        beginCriticalFlow,
        endCriticalFlow,
      }}
    >
      {children}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error('usePwa must be used inside PwaProvider');
  }
  return ctx;
}
