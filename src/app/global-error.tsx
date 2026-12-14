'use client';

import React from 'react';
import { RefreshCw } from 'lucide-react';

export default function GlobalErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#06070c] text-white flex items-center justify-center px-4 py-16 font-sans">
        <main className="w-full max-w-md rounded-3xl bg-zinc-900 border border-white/15 p-6 sm:p-8 text-center space-y-5 shadow-2xl">
          <div className="font-mono text-[11px] uppercase tracking-widest text-[#e10600]">
            Coffee x F1 Recovery
          </div>
          <h1 className="text-lg font-black uppercase tracking-wider">
            App Refresh Required
          </h1>
          <p className="text-xs text-white/70 leading-relaxed">
            An unexpected screen error occurred. Your account session, reservations, and orders are safely preserved on our server.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => reset()}
              className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Retry View
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-[#e10600] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw size={14} />
              <span>Reload App</span>
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
