'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  LifeBuoy,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import AccountSupportChat from '@/components/AccountSupportChat';
import { useAuth } from '@/context/AuthContext';

export default function SupportPage() {
  const { user } = useAuth();
  const [myTickets, setMyTickets] = useState<any[]>([]);

  const loadMyTickets = useCallback(async () => {
    if (!user) {
      setMyTickets([]);
      return;
    }
    try {
      const res = await fetch('/api/v1/support-tickets?scope=mine', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setMyTickets(data.tickets || []);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    loadMyTickets();
  }, [loadMyTickets]);

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-racing-red/15 border border-racing-red/40 text-racing-red font-orbitron text-[11px] font-bold uppercase tracking-widest mb-3">
              <LifeBuoy size={14} />
              <span>Account Security &amp; Recovery Desk</span>
            </div>
            <h1 className="font-orbitron text-3xl sm:text-5xl font-black uppercase tracking-tight">
              AI Account Support
            </h1>
            <p className="text-sm text-white/65 max-w-2xl mt-2 leading-relaxed">
              Real-time AI technical assistance connected to our restricted recovery tools for login troubleshooting, password resets, account lockouts, and administrator escalations.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/auth/reset-password"
              className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-orbitron font-bold uppercase tracking-wider inline-flex items-center gap-2"
            >
              <KeyRound size={14} className="text-racing-red" />
              <span>Reset Password</span>
            </Link>
            {!user ? (
              <Link
                href="/auth"
                className="px-4 py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white text-xs font-orbitron font-bold uppercase tracking-wider"
              >
                Sign In / Register
              </Link>
            ) : (
              <Link
                href="/account"
                className="px-4 py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white text-xs font-orbitron font-bold uppercase tracking-wider"
              >
                My Account
              </Link>
            )}
          </div>
        </header>

        {/* Main Grid: Chat + Security Guarantees & Ticket History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            <AccountSupportChat />
          </div>

          <aside className="lg:col-span-4 space-y-6">
            {/* Security Policy Card */}
            <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
              <div className="flex items-center gap-2 font-orbitron text-xs font-bold uppercase tracking-wider text-racing-red">
                <ShieldCheck size={16} />
                <span>Zero-Trust Recovery Guardrails</span>
              </div>
              <ul className="space-y-3 text-xs text-white/70 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <Lock size={14} className="text-racing-red shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Never share passwords:</strong> Our AI specialist and staff will never request your password or authentication cookies.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock size={14} className="text-racing-red shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">30-minute single-use links:</strong> Password reset tokens are SHA-256 hashed and expire automatically after 30 minutes.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldAlert size={14} className="text-racing-red shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Admin-reviewed lockouts:</strong> Disabled accounts cannot be unlocked automatically by AI and are escalated via verified tickets.
                  </span>
                </li>
              </ul>
            </section>

            {/* User's Submitted Support Tickets (when authenticated) */}
            {user && (
              <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-orbitron text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                    <Ticket size={15} className="text-racing-red" />
                    <span>Your Support Tickets</span>
                  </h2>
                  <button
                    type="button"
                    onClick={loadMyTickets}
                    className="text-[11px] font-mono text-racing-red hover:underline cursor-pointer"
                  >
                    Refresh
                  </button>
                </div>

                {myTickets.length === 0 ? (
                  <p className="text-xs text-white/50">
                    No escalated support tickets on your account.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {myTickets.slice(0, 5).map((tk) => (
                      <div
                        key={tk.id}
                        className="p-3.5 rounded-2xl bg-black/50 border border-white/10 space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-orbitron font-bold text-white">{tk.ticketNumber}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-mono text-[10px] uppercase ${
                              tk.status === 'RESOLVED' || tk.status === 'CLOSED'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {tk.status}
                          </span>
                        </div>
                        <p className="text-white/80 font-medium">{tk.subject}</p>
                        {tk.resolutionSummary && (
                          <p className="text-emerald-300/90 text-[11px] pt-1 flex items-start gap-1">
                            <CheckCircle2 size={12} className="shrink-0 mt-0.5" />
                            <span>Admin Resolution: {tk.resolutionSummary}</span>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
