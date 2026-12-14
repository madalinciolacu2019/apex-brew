'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

const CHUNK_RECOVER_KEY = 'coffeexf1_chunk_recover_at';
const CHUNK_COOLDOWN_MS = 15_000;

function isChunkLoadFailure(error: Error | null | undefined): boolean {
  const msg = `${error?.name || ''} ${error?.message || ''}`;
  return (
    /ChunkLoadError/i.test(msg) ||
    /Loading chunk [\w-]+ failed/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg)
  );
}

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const chunkMismatch = isChunkLoadFailure(error);

  useEffect(() => {
    if (!chunkMismatch || typeof window === 'undefined') return;
    try {
      const last = Number(sessionStorage.getItem(CHUNK_RECOVER_KEY) || '0');
      if (Number.isFinite(last) && Date.now() - last < CHUNK_COOLDOWN_MS) {
        return;
      }
      sessionStorage.setItem(CHUNK_RECOVER_KEY, String(Date.now()));
      window.location.reload();
    } catch {
      // ignore storage errors
    }
  }, [chunkMismatch]);

  return (
    <main className="min-h-screen bg-[#06070c] text-white flex items-center justify-center px-4 py-16">
      <section
        role="alert"
        className="w-full max-w-md rounded-3xl bg-zinc-900/95 border border-racing-red/50 p-6 sm:p-8 shadow-2xl space-y-5 text-center"
      >
        <div className="w-12 h-12 rounded-2xl bg-racing-red/20 border border-racing-red/40 text-racing-red mx-auto flex items-center justify-center">
          <AlertTriangle size={22} />
        </div>

        <div className="space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-widest text-racing-red">
            {chunkMismatch ? 'New Release Detected' : 'Temporary View Error'}
          </div>
          <h1 className="font-orbitron text-lg font-black uppercase tracking-wider text-white">
            {chunkMismatch
              ? 'Loading Updated Coffee x F1 Version'
              : 'Something Paused on This Screen'}
          </h1>
          <p className="text-xs text-white/70 leading-relaxed">
            {chunkMismatch
              ? 'A newer production build is active. Reload safely to sync the latest assets — your account session and unsent drafts stay intact.'
              : 'Your sign-in session, reservations, and orders remain safe. Retry loading this screen or return home.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => (chunkMismatch ? window.location.reload() : reset())}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw size={14} />
            <span>{chunkMismatch ? 'Reload Latest' : 'Try Again'}</span>
          </button>

          <Link
            href="/"
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-orbitron text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
          >
            <Home size={14} />
            <span>Home</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
