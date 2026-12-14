'use client';

import React, { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, role, loading } = useAuth();
  const router = useRouter();

  const isAllowed = role === 'ADMIN' || role === 'MANAGER' || role === 'CEO';

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/auth?next=/admin');
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="p-12 text-center text-white/60 font-orbitron text-xs tracking-widest uppercase">
        Verifying Race Control Authorization...
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (!isAllowed) {
    return (
      <div className="max-w-lg mx-auto my-16 p-8 rounded-2xl bg-zinc-900/90 border border-red-500/30 text-center space-y-4">
        <ShieldAlert className="mx-auto text-racing-red" size={36} />
        <h1 className="font-orbitron text-lg font-bold uppercase tracking-wider text-white">
          Administrator Clearance Required
        </h1>
        <p className="text-sm text-white/60">
          Your account ({user.email}) has role <span className="font-mono text-white">{role}</span>. Only ADMIN and MANAGER roles can access Race Control Administration.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          {(role === 'KITCHEN' || role === 'STAFF') && (
            <Link
              href="/kitchen"
              className="px-4 py-2.5 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase tracking-wider"
            >
              Open Kitchen Dashboard
            </Link>
          )}
          <Link
            href="/"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-orbitron text-xs font-bold uppercase tracking-wider"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
