'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { resilientFetch, subscribeNetworkChanges } from '@/lib/networkClient';

export type PlatformRole = 'ADMIN' | 'MANAGER' | 'KITCHEN' | 'STAFF' | 'CUSTOMER' | 'CEO' | 'EMPLOYEE';

export interface PlatformUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phone: string | null;
  birthday: string | null;
  preferences?: Record<string, unknown>;
  role: 'ADMIN' | 'MANAGER' | 'KITCHEN' | 'STAFF' | 'CUSTOMER';
  locationId: string | null;
  loyalty: {
    memberCode: string;
    points: number;
    lifetimePoints: number;
    tier: string;
  } | null;
  // Backward compatibility metadata for existing pages
  user_metadata: {
    full_name: string;
    role: string;
    is_vip: boolean;
    [key: string]: any;
  };
}

interface AuthContextType {
  user: PlatformUser | null;
  session: { user: PlatformUser; access_token: string } | null;
  loading: boolean;
  role: PlatformRole;
  unreadNotifications: number;
  mfaVerified: boolean;
  verifyMfa: (code: string) => boolean;
  signIn: (identifier: string, password: string, remember?: boolean) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName: string, remember?: boolean, username?: string, phone?: string, birthday?: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUserMetadata: (metadata: Record<string, unknown>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function enrichUser(raw: Omit<PlatformUser, 'user_metadata'> | null): PlatformUser | null {
  if (!raw) return null;
  return {
    ...raw,
    user_metadata: {
      full_name: raw.fullName,
      role: raw.role,
      is_vip: raw.loyalty?.tier === 'CHAMPION' || raw.loyalty?.tier === 'LEGEND',
    },
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PlatformUser | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mfaVerified, setMfaVerified] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await resilientFetch('/api/auth/me', { cache: 'no-store' });
      if (!res.ok) {
        setUser(null);
        setUnreadNotifications(0);
        return;
      }
      const data = await res.json();
      setUser(enrichUser(data.user));
      setUnreadNotifications(data.unreadNotifications || 0);
    } catch {
      // Keep current in-memory auth state if temporarily offline; auto-syncs on reconnect
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Re-sync session cleanly when switching Wi-Fi <-> 4G/5G or regaining signal
  useEffect(() => {
    return subscribeNetworkChanges(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        refreshUser();
      }
    });
  }, [refreshUser]);

  const signIn = async (identifier: string, password: string, remember = true) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password, remember }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { error: data.error || 'Invalid credentials.' };
      }
      setUser(enrichUser(data.user));
      return { error: null };
    } catch {
      return { error: 'Network error during sign in.' };
    }
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    _remember = true,
    username?: string,
    phone?: string,
    birthday?: string
  ) => {
    try {
      const derivedUsername =
        username?.trim() ||
        email
          .split('@')[0]
          .replace(/[^a-zA-Z0-9_.-]/g, '')
          .slice(0, 24) + Math.floor(10 + Math.random() * 89);

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: derivedUsername,
          email,
          password,
          fullName,
          phone,
          birthday,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { error: data.error || 'Registration failed.' };
      }
      setUser(enrichUser(data.user));
      return { error: null };
    } catch {
      return { error: 'Network error during registration.' };
    }
  };

  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    try {
      navigator.serviceWorker?.controller?.postMessage({ type: 'CLEAR_AUTH_CACHES' });
    } catch {
      // ignore
    }
    setUser(null);
    setUnreadNotifications(0);
  };

  const updateUserMetadata = async (metadata: Record<string, unknown>) => {
    if (!user) return;
    await fetch('/api/auth/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: (metadata.full_name as string) || user.fullName,
        phone: (metadata.phone as string) ?? user.phone ?? undefined,
        birthday: (metadata.birthday as string) ?? user.birthday ?? undefined,
        preferences: metadata,
      }),
    }).catch(() => {});
    await refreshUser();
  };

  const verifyMfa = (code: string) => {
    const ok = code.trim().length >= 4;
    if (ok) setMfaVerified(true);
    return ok;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session: user ? { user, access_token: 'cookie-session' } : null,
        loading,
        role: user?.role || 'CUSTOMER',
        unreadNotifications,
        mfaVerified,
        verifyMfa,
        signIn,
        signUp,
        signOut,
        refreshUser,
        updateUserMetadata,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
