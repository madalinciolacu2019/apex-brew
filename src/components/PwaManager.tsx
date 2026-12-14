'use client';

import React, { useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  PlusSquare,
  RefreshCw,
  Share,
  ShieldCheck,
  Signal,
  Smartphone,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { usePwa } from '@/context/PwaContext';

export default function PwaManager() {
  const {
    isOnline,
    connectionQuality,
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
    closeInstallGuide,
    triggerInstall,
    dismissInstallBanner,
    applyAppUpdate,
    deferUpdateLater,
  } = usePwa();

  const [slowDismissed, setSlowDismissed] = React.useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (installGuideOpen && !dialog.open) {
      dialog.showModal();
    } else if (!installGuideOpen && dialog.open) {
      dialog.close();
    }
  }, [installGuideOpen]);

  const showFloatingInstallPrompt =
    !isStandalone && !bannerDismissed && (canPromptInstall || isIOS);

  const showUpdateCard = updateAvailable && !updateDeferred;
  const resolvedNewVer = availableVersion || latestServerVersion || 'New Version';

  return (
    <>
      {/* Offline Connection Notice */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[calc(5.75rem+env(safe-area-inset-top,0px))] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-amber-950/95 border border-amber-500/50 text-amber-100 px-4 py-2.5 shadow-2xl backdrop-blur-xl flex items-center gap-3 text-xs"
        >
          <WifiOff size={16} className="text-amber-400 shrink-0" />
          <span className="leading-snug">
            No internet connection — cached public pages stay viewable. Live orders, reservations, and sign-in resume automatically when Wi-Fi or mobile data reconnects.
          </span>
        </div>
      )}

      {/* Back Online Reconnected Pill */}
      {isOnline && reconnectedBanner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[calc(5.75rem+env(safe-area-inset-top,0px))] left-1/2 -translate-x-1/2 z-50 w-auto max-w-md rounded-2xl bg-emerald-950/95 border border-emerald-500/50 text-emerald-100 px-4 py-2 shadow-2xl backdrop-blur-xl flex items-center gap-2 text-xs"
        >
          <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
          <span className="font-medium">Connection restored — syncing latest Coffee x F1 data</span>
        </div>
      )}

      {/* Weak Mobile Connection Notice */}
      {isOnline && !reconnectedBanner && connectionQuality === 'slow' && !slowDismissed && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[calc(5.75rem+env(safe-area-inset-top,0px))] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md rounded-2xl bg-zinc-900/95 border border-white/15 text-white/85 px-4 py-2 shadow-2xl backdrop-blur-xl flex items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Signal size={14} className="text-amber-400 shrink-0" />
            <span className="truncate">
              Weak cellular connection detected — extended timeouts &amp; data-saver mode active.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSlowDismissed(true)}
            aria-label="Dismiss slow network notice"
            className="p-1 rounded-lg text-white/50 hover:text-white cursor-pointer shrink-0"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Premium Coffee x F1 Smart Update Notification */}
      {showUpdateCard && (
        <section
          role="dialog"
          aria-live="polite"
          aria-labelledby="pwa-update-title"
          className="fixed top-[calc(5.85rem+env(safe-area-inset-top,0px))] right-4 z-[60] w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-[#0a0a11]/98 border border-racing-red/60 text-white shadow-[0_18px_48px_rgba(225,6,0,0.28)] backdrop-blur-xl overflow-hidden"
        >
          <div className="h-[3px] w-full bg-gradient-to-r from-racing-red via-red-500 to-racing-red" />
          <div className="p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-racing-red/20 border border-racing-red/45 flex items-center justify-center text-racing-red shrink-0">
                  {updateStatus === 'updating' ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Sparkles size={17} />
                  )}
                </div>
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-racing-red">
                    COFFEE X F1 UPDATE AVAILABLE
                  </div>
                  <h2
                    id="pwa-update-title"
                    className="font-orbitron text-xs sm:text-sm font-black uppercase tracking-wider text-white mt-0.5"
                  >
                    A new version of Coffee x F1 is ready.
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={deferUpdateLater}
                disabled={updateStatus === 'updating'}
                aria-label="Remind me later about this update"
                className="p-1.5 rounded-xl text-white/50 hover:text-white hover:bg-white/10 cursor-pointer disabled:opacity-40"
              >
                <X size={14} />
              </button>
            </div>

            {/* Version Diff Pill */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/60 border border-white/10 font-mono text-[11px]">
              <span className="text-white/55 truncate">
                Current: <strong className="text-white/85">{currentVersion || 'Active'}</strong>
              </span>
              <span className="text-racing-red font-bold shrink-0">→</span>
              <span className="text-[#00d2be] truncate">
                New: <strong>{resolvedNewVer}</strong>
              </span>
            </div>

            <ul className="space-y-1 text-xs text-white/75 pl-1">
              {releaseHighlights.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-racing-red shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {updateStatus === 'updating' && (
              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full w-2/3 bg-gradient-to-r from-racing-red to-amber-400 animate-pulse rounded-full" />
                </div>
                <p className="font-mono text-[10px] text-white/65">
                  Verifying &amp; activating new release (keeping your session &amp; drafts safe)...
                </p>
              </div>
            )}

            {isCriticalFlowActive && (
              <div
                role="status"
                className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-100 text-[11px] flex items-start gap-2"
              >
                <ShieldCheck size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Active transaction protected ({activeFlowLabel || 'Order / Reservation'}). Coffee x F1 will not reload until you finish.
                </span>
              </div>
            )}

            {!isCriticalFlowActive && pendingReloadAfterFlow && updateStatus !== 'updating' && (
              <div
                role="status"
                className="p-2.5 rounded-xl bg-[#00d2be]/15 border border-[#00d2be]/40 text-cyan-100 text-[11px] flex items-start gap-2"
              >
                <CheckCircle2 size={14} className="text-[#00d2be] shrink-0 mt-0.5" />
                <span>Your transaction is safe — tap Update Now whenever you are ready to refresh.</span>
              </div>
            )}

            {updateStatus === 'error' && updateError && (
              <div
                role="alert"
                className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-100 text-[11px] flex items-start gap-2"
              >
                <AlertTriangle size={14} className="text-amber-400 shrink-0 mt-0.5" />
                <span>{updateError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={applyAppUpdate}
                disabled={updateStatus === 'updating' || isCriticalFlowActive}
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-60 text-white font-orbitron text-[10px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(225,6,0,0.3)]"
              >
                <RefreshCw size={12} className={updateStatus === 'updating' ? 'animate-spin' : ''} />
                <span>
                  {updateStatus === 'updating'
                    ? 'Updating...'
                    : isCriticalFlowActive
                      ? 'Finish Flow'
                      : 'UPDATE NOW'}
                </span>
              </button>
              <button
                type="button"
                onClick={deferUpdateLater}
                disabled={updateStatus === 'updating'}
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white font-orbitron text-[10px] font-bold uppercase tracking-wider cursor-pointer"
              >
                UPDATE LATER
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Subtle Non-Nagging Floating Install Prompt */}
      {showFloatingInstallPrompt && (
        <aside
          aria-label="Install Coffee x F1 mobile app"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-5 right-4 z-40 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-[#0d0d15]/95 border border-white/15 p-3.5 shadow-2xl backdrop-blur-xl flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Image
              src="/icons/icon-192x192.png"
              alt="Coffee x F1 icon"
              width={40}
              height={40}
              className="w-10 h-10 rounded-xl border border-white/15 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-orbitron text-xs font-black uppercase text-white truncate">
                Coffee x F1 App
              </div>
              <p className="text-[11px] text-white/65 truncate">
                {canPromptInstall
                  ? 'Install once — automatic updates included'
                  : 'Add to iPhone Home Screen'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={triggerInstall}
              className="px-3 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
            >
              <Download size={12} />
              <span>Install</span>
            </button>
            <button
              type="button"
              onClick={dismissInstallBanner}
              aria-label="Dismiss install banner"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </aside>
      )}

      {/* Native <dialog> Install Coffee x F1 Instructions Modal */}
      <dialog
        ref={dialogRef}
        onClose={closeInstallGuide}
        aria-labelledby="pwa-install-dialog-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-3xl bg-[#0b0b12] text-white border border-white/15 p-0 shadow-2xl"
      >
        <div className="h-[3px] w-full bg-gradient-to-r from-racing-red via-red-500 to-racing-red" />
        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <Image
                src="/icons/icon-192x192.png"
                alt="Coffee x F1"
                width={48}
                height={48}
                className="w-12 h-12 rounded-2xl border border-white/15 shrink-0"
              />
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-racing-red">
                  Permanent Mobile App • Auto-Updated
                </span>
                <h1
                  id="pwa-install-dialog-title"
                  className="font-orbitron text-lg font-black uppercase tracking-wider text-white"
                >
                  Install Coffee x F1
                </h1>
              </div>
            </div>
            <button
              type="button"
              onClick={closeInstallGuide}
              aria-label="Close install instructions"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <p className="text-xs text-white/75 leading-relaxed">
            Install Coffee x F1 once to your Home Screen. Whenever the website is updated, the app notifies you and updates cleanly with one tap — never requiring you to uninstall or re-scan a QR code.
          </p>

          {canPromptInstall && (
            <button
              type="button"
              onClick={triggerInstall}
              className="w-full min-h-[48px] py-3 px-5 rounded-2xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_24px_rgba(225,6,0,0.35)]"
            >
              <Download size={16} />
              <span>Install Coffee x F1 App Now</span>
            </button>
          )}

          {/* Platform-Specific Clear Steps */}
          <div className="space-y-3">
            {/* iPhone / iPad Safari Guide */}
            <div
              className={`rounded-2xl p-4 border space-y-2 ${
                isIOS
                  ? 'bg-racing-red/10 border-racing-red/50'
                  : 'bg-zinc-900/75 border-white/10'
              }`}
            >
              <div className="font-orbitron text-xs font-bold uppercase text-white flex items-center gap-2">
                <Smartphone size={14} className="text-racing-red" />
                <span>iPhone &amp; iPad (Safari)</span>
              </div>
              <ol className="text-xs text-white/75 space-y-1.5 list-decimal pl-4">
                <li>
                  Tap the <strong className="text-white inline-flex items-center gap-1"><Share size={12} /> Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll and tap <strong className="text-white inline-flex items-center gap-1"><PlusSquare size={12} /> Add to Home Screen</strong>.
                </li>
                <li>
                  Confirm the name <strong className="text-white">Coffee x F1</strong> and tap <strong className="text-white">Add</strong>.
                </li>
              </ol>
            </div>

            {/* Android / Desktop Chrome / Edge Guide */}
            <div
              className={`rounded-2xl p-4 border space-y-2 ${
                isAndroid || canPromptInstall
                  ? 'bg-emerald-500/10 border-emerald-500/35'
                  : 'bg-zinc-900/75 border-white/10'
              }`}
            >
              <div className="font-orbitron text-xs font-bold uppercase text-white flex items-center gap-2">
                <Download size={14} className="text-emerald-400" />
                <span>Android &amp; Chrome / Edge</span>
              </div>
              <ol className="text-xs text-white/75 space-y-1.5 list-decimal pl-4">
                <li>Tap <strong className="text-white">Install</strong> above if shown, or open the browser menu (<strong className="text-white">⋮</strong>).</li>
                <li>Select <strong className="text-white">Install app</strong> or <strong className="text-white">Add to Home screen</strong>.</li>
                <li>Launch <strong className="text-white">Coffee x F1</strong> from your app drawer cleanly without browser bars.</li>
              </ol>
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex items-center gap-2.5 text-[11px] text-white/65">
            <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
            <span>
              Preserves your session, Paddock Pass loyalty, reservations, and Order Ahead across automatic updates.
            </span>
          </div>
        </div>
      </dialog>
    </>
  );
}
