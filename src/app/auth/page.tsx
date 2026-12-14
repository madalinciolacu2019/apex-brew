'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Flag, KeyRound, ShieldCheck, UserPlus, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const { user, signIn, signUp, refreshUser } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthday, setBirthday] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')) {
        router.replace(nextPath);
      } else if (user.role === 'ADMIN' || user.role === 'MANAGER') {
        router.replace('/admin');
      } else if (user.role === 'KITCHEN' || user.role === 'STAFF') {
        router.replace('/kitchen');
      } else {
        router.replace('/account');
      }
    }
  }, [user, nextPath, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError('You are currently offline. Please connect via Wi-Fi or mobile data to sign in.');
      return;
    }

    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await signIn(identifier, password, true);
        if (res.error) {
          setError(res.error);
        } else {
          await refreshUser();
        }
      } else {
        const res = await signUp(email, password, fullName, true, username, phone, birthday);
        if (res.error) {
          setError(res.error);
        } else {
          setSuccessMsg('Account created with 50 Paddock Pass welcome points! Redirecting...');
          await refreshUser();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoId: string, demoPass: string) => {
    setMode('login');
    setError(null);
    setIdentifier(demoId);
    setPassword(demoPass);
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-20 px-4 flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.14),transparent_50%)] pointer-events-none" />

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        {/* Brand & Paddock Pass Pitch */}
        <section className="lg:col-span-5 rounded-3xl bg-zinc-900/70 border border-white/10 p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-racing-red/15 border border-racing-red/30 text-racing-red text-[11px] font-orbitron font-bold uppercase tracking-widest mb-6">
              <Flag size={13} />
              <span>APEX Paddock Access</span>
            </div>
            <h1 className="font-orbitron text-2xl sm:text-3xl font-black uppercase tracking-tight leading-tight mb-4">
              {mode === 'login' ? 'Sign In to Your Paddock Pass' : 'Join Paddock Pass Loyalty'}
            </h1>
            <p className="text-sm text-white/65 leading-relaxed mb-6">
              Manage table reservations, Order Ahead pickups, dine-in pre-orders, and earn points on every RON spent across all APEX Café &amp; Bistro locations.
            </p>

            <ul className="space-y-3 text-xs text-white/75">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={15} className="text-racing-red shrink-0" />
                <span>50 welcome points immediately upon registration</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={15} className="text-racing-red shrink-0" />
                <span>4 Tiers: Rookie, Driver, Champion &amp; Legend rewards</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={15} className="text-racing-red shrink-0" />
                <span>Guest checkout also available anytime without signing in</span>
              </li>
            </ul>
          </div>

          {/* Local Development Quick-Login Credentials */}
          <div className="mt-8 pt-6 border-t border-white/10">
            <p className="font-orbitron text-[10px] uppercase tracking-widest text-white/50 mb-3 flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-racing-red" />
              Quick Demo Credentials (Local Dev)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('admin', 'ApexAdmin2026!')}
                className="text-left px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
              >
                <div className="font-orbitron text-[10px] font-bold text-racing-red">ADMIN / RACE CONTROL</div>
                <div className="font-mono text-[11px] text-white/75">admin • ApexAdmin2026!</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('kitchen', 'ApexKitchen2026!')}
                className="text-left px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
              >
                <div className="font-orbitron text-[10px] font-bold text-amber-400">KITCHEN &amp; BARISTA PASS</div>
                <div className="font-mono text-[11px] text-white/75">kitchen • ApexKitchen2026!</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('driver', 'ApexDriver2026!')}
                className="text-left px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
              >
                <div className="font-orbitron text-[10px] font-bold text-emerald-400">CUSTOMER (CHAMPION TIER)</div>
                <div className="font-mono text-[11px] text-white/75">driver • ApexDriver2026!</div>
              </button>
            </div>
          </div>
        </section>

        {/* Form Card */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-7 rounded-3xl bg-zinc-900/90 border border-white/10 p-6 sm:p-8 shadow-2xl"
        >
          <div className="flex gap-2 p-1 rounded-2xl bg-black/50 border border-white/10 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
                mode === 'login' ? 'bg-racing-red text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              <KeyRound size={14} />
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
                mode === 'register' ? 'bg-racing-red text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              <UserPlus size={14} />
              Create Account
            </button>
          </div>

          <div aria-live="polite">
            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs flex items-start gap-2.5">
                <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            {successMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'login' ? (
              <div>
                <label htmlFor="auth-identifier" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                  Username or Email *
                </label>
                <input
                  id="auth-identifier"
                  name="identifier"
                  type="text"
                  required
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="admin or driver@apexpaddock.ro"
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-fullname" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      id="reg-fullname"
                      name="fullName"
                      type="text"
                      required
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alexandru Popescu"
                      className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-username" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                      Username *
                    </label>
                    <input
                      id="reg-username"
                      name="username"
                      type="text"
                      required
                      minLength={3}
                      autoComplete="username"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="alex.popescu"
                      className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.ro"
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-phone" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      id="reg-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+40 744 000 000"
                      className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-birthday" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                      Birthday (Annual Reward)
                    </label>
                    <input
                      id="reg-birthday"
                      name="birthday"
                      type="date"
                      autoComplete="bday"
                      value={birthday}
                      onChange={(e) => setBirthday(e.target.value)}
                      className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-password" className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  Password *
                </label>
                {mode === 'login' ? (
                  <Link href="/auth/reset-password" className="text-[11px] text-racing-red hover:underline font-medium">
                    Forgot password?
                  </Link>
                ) : (
                  <span id="pwd-hint" className="text-[11px] text-white/45">
                    Minimum 8 characters
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 4}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  aria-describedby="pwd-hint"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••••••"
                  className="w-full min-h-[48px] px-4 pr-12 py-3 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-white/50 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[50px] py-3.5 px-6 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-60 text-white font-orbitron text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_24px_rgba(225,6,0,0.35)]"
            >
              <span>{submitting ? 'Logging In...' : mode === 'login' ? 'Log In' : 'Create Account & Claim 50 Pts'}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-white/10 space-y-3 text-xs text-white/60">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <span>Trouble signing in or account locked?</span>
              <Link href="/support" className="text-racing-red hover:underline font-orbitron text-[11px] font-bold uppercase tracking-wider">
                Ask AI Account Support →
              </Link>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>Ordering without an account?</span>
              <Link href="/order-ahead" className="text-racing-red hover:underline font-semibold">
                Continue to Guest Order Ahead →
              </Link>
            </div>
          </div>
        </motion.section>
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#07070b] flex items-center justify-center text-white font-orbitron text-xs uppercase tracking-widest">
          Loading Authentication...
        </main>
      }
    >
      <AuthFormContent />
    </Suspense>
  );
}
