'use client';

import React, { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter, usePathname } from 'next/navigation';

// Public website, menu, guest checkout, reservations, racing experience, and contact are open to all visitors.
// Only account-specific, staff, and admin areas require authentication.
const PROTECTED_PREFIXES = ['/admin', '/kitchen', '/account', '/profile', '/dashboard'];

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const requiresAuth = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  useEffect(() => {
    if (loading) return;
    if (requiresAuth && !user) {
      router.replace(`/auth?next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, requiresAuth, user, pathname, router]);

  if (requiresAuth && loading) {
    return (
      <main className="min-h-screen bg-[#07070b] flex flex-col items-center justify-center p-8">
        <div className="w-12 h-12 border-2 border-racing-red border-t-transparent rounded-full animate-spin mb-4" />
        <p className="font-orbitron text-xs tracking-[0.25em] text-white/70 uppercase">
          Verifying Session...
        </p>
      </main>
    );
  }

  if (requiresAuth && !user) {
    return null;
  }

  return <>{children}</>;
}
