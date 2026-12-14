'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LifeBuoy,
  ShieldCheck,
} from 'lucide-react';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const [identifier, setIdentifier] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not initiate password reset.');
      } else {
        setSuccess(
          data.message ||
            'If an active account matches that identifier, password reset instructions have been sent.'
        );
      }
    } catch {
      setError('Network error while requesting password reset.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/password-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not reset password.');
      } else {
        setSuccess(data.message || 'Password updated! You may now sign in.');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch {
      setError('Network error while resetting password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-20 px-4 flex items-center justify-center">
      <div className="w-full max-w-lg rounded-3xl bg-zinc-900/90 border border-white/10 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/auth"
            className="inline-flex items-center gap-1.5 text-xs font-orbitron uppercase tracking-wider text-white/60 hover:text-white"
          >
            <ArrowLeft size={14} />
            Back to Sign In
          </Link>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-racing-red">
            <ShieldCheck size={13} />
            Secure Recovery
          </span>
        </div>

        <div>
          <h1 className="font-orbitron text-2xl font-black uppercase">
            {token ? 'Set New Password' : 'Account Password Recovery'}
          </h1>
          <p className="text-xs text-white/65 mt-1 leading-relaxed">
            {token
              ? 'Choose a strong new password of at least 8 characters. Active sessions on other devices will be signed out automatically.'
              : 'Enter your registered email address or username to receive a single-use 30-minute recovery link.'}
          </p>
        </div>

        <div aria-live="polite">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs flex items-start gap-2.5">
              <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs space-y-2">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
              {token && (
                <Link
                  href="/auth"
                  className="inline-block mt-1 px-4 py-2 rounded-lg bg-emerald-500 text-black font-orbitron text-[11px] font-bold uppercase"
                >
                  Proceed to Sign In →
                </Link>
              )}
            </div>
          )}
        </div>

        {!token ? (
          <form onSubmit={handleRequestLink} className="space-y-4">
            <div>
              <label htmlFor="rst-identifier" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                Username or Registered Email *
              </label>
              <input
                id="rst-identifier"
                type="text"
                required
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="driver or driver@apexpaddock.ro"
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[50px] py-3.5 px-6 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-55 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <KeyRound size={15} />
              <span>{submitting ? 'Dispatching Recovery Link...' : 'Send Recovery Instructions'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmReset} className="space-y-4">
            <div>
              <label htmlFor="rst-new-pwd" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                New Password (min 8 characters) *
              </label>
              <div className="relative">
                <input
                  id="rst-new-pwd"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full min-h-[48px] px-4 pr-12 py-3 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-white/55 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="rst-confirm-pwd" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                Confirm New Password *
              </label>
              <input
                id="rst-confirm-pwd"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[50px] py-3.5 px-6 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-55 text-white font-orbitron text-xs font-black uppercase tracking-widest cursor-pointer"
            >
              {submitting ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/60">
          <span>Account locked or lost email access?</span>
          <Link
            href="/support"
            className="text-racing-red hover:underline font-semibold inline-flex items-center gap-1"
          >
            <LifeBuoy size={13} />
            Ask AI Account Support →
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#07070b] flex items-center justify-center text-white font-orbitron text-xs uppercase tracking-widest">
          Loading Account Recovery...
        </main>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
