'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Coffee, Compass, Home, Phone, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';

export default function OfflinePage() {
  const [reconnecting, setReconnecting] = useState(false);
  const [backOnline, setBackOnline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine
  );

  useEffect(() => {
    const onOnline = () => setBackOnline(true);
    const onOffline = () => setBackOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleRetry = () => {
    setReconnecting(true);
    window.location.reload();
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-24 px-4 sm:px-6 flex items-center justify-center">
      <div className="max-w-xl w-full rounded-3xl bg-zinc-900/90 border border-white/10 shadow-2xl overflow-hidden">
        <div className="h-[3px] w-full bg-gradient-to-r from-racing-red via-red-500 to-racing-red" />

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-racing-red/20 border border-racing-red/50 flex items-center justify-center text-racing-red shrink-0 shadow-[0_0_24px_rgba(225,6,0,0.3)]">
              <WifiOff size={26} />
            </div>
            <div>
              <div className="font-mono text-[11px] uppercase tracking-widest text-racing-red">
                Coffee x F1 • Telemetry Paused
              </div>
              <h1 className="font-orbitron text-xl sm:text-2xl font-black uppercase tracking-wider text-white mt-0.5">
                {backOnline ? 'Connection Restored' : 'You Are Currently Offline'}
              </h1>
            </div>
          </div>

          <p className="text-sm text-white/75 leading-relaxed">
            {backOnline
              ? 'Your internet connection is back online. Refresh to return to live ordering, table reservations, and synced Paddock Pass data.'
              : 'It looks like your device lost internet connectivity. Previously visited public Coffee x F1 pages can still be opened from offline storage below.'}
          </p>

          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-start gap-3 text-xs text-amber-100/90">
            <ShieldAlert size={18} className="text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-orbitron text-[11px] font-bold uppercase text-amber-300">
                Actions Requiring Internet Connection
              </div>
              <p className="leading-relaxed text-amber-100/80">
                Submitting Order Ahead requests, confirming table reservations, signing into customer or admin accounts, and chatting with AI Account Support require a live connection and will never be faked while offline.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRetry}
            disabled={reconnecting}
            className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-[0_0_24px_rgba(225,6,0,0.3)]"
          >
            <RefreshCw size={16} className={reconnecting ? 'animate-spin' : ''} />
            <span>{reconnecting ? 'Reconnecting...' : 'Retry Connection'}</span>
          </button>

          <div className="pt-2 border-t border-white/10 space-y-3">
            <div className="font-orbitron text-[11px] font-bold uppercase tracking-wider text-white/55">
              Cached Public Pages
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <Link
                href="/"
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-orbitron uppercase flex items-center justify-center gap-1.5 text-white/85"
              >
                <Home size={14} className="text-racing-red" />
                <span>Home</span>
              </Link>
              <Link
                href="/menu"
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-orbitron uppercase flex items-center justify-center gap-1.5 text-white/85"
              >
                <Coffee size={14} className="text-racing-red" />
                <span>Menu</span>
              </Link>
              <Link
                href="/about"
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-orbitron uppercase flex items-center justify-center gap-1.5 text-white/85"
              >
                <Compass size={14} className="text-racing-red" />
                <span>About</span>
              </Link>
              <Link
                href="/contact"
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-orbitron uppercase flex items-center justify-center gap-1.5 text-white/85"
              >
                <Phone size={14} className="text-racing-red" />
                <span>Contact</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
