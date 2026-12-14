import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies, headers } from 'next/headers';
import prisma from '@/lib/db';

export const SESSION_COOKIE_NAME = 'apex_session';
const SESSION_DURATION_DAYS = 14;

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || 'apex-paddock-local-dev-secret-change-in-production-2026';
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, 12);
}

export async function verifyPassword(plainPassword: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

function signToken(rawToken: string): string {
  const hmac = crypto.createHmac('sha256', getSessionSecret()).update(rawToken).digest('hex');
  return `${rawToken}.${hmac}`;
}

function verifySignedToken(cookieValue: string): string | null {
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return null;
  const [rawToken, providedHmac] = parts;
  if (!rawToken || !providedHmac) return null;

  const expectedHmac = crypto.createHmac('sha256', getSessionSecret()).update(rawToken).digest('hex');
  const a = Buffer.from(providedHmac, 'utf8');
  const b = Buffer.from(expectedHmac, 'utf8');
  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;
  return rawToken;
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phone: string | null;
  birthday: string | null;
  preferences: Record<string, unknown>;
  role: 'ADMIN' | 'MANAGER' | 'KITCHEN' | 'STAFF' | 'CUSTOMER';
  permissions: string[];
  locationId: string | null;
  loyalty: {
    memberCode: string;
    points: number;
    lifetimePoints: number;
    tier: string;
  } | null;
}

export async function createSession(
  userId: string,
  options?: { ipAddress?: string; userAgent?: string; remember?: boolean }
): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const days = options?.remember === false ? 1 : SESSION_DURATION_DAYS;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      ipAddress: options?.ipAddress ?? null,
      userAgent: options?.userAgent ?? null,
      expiresAt,
    },
  });

  const hdrs = await headers();
  const forwardedProto = hdrs.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  const originHeader = hdrs.get('origin') || '';
  const isHttps =
    forwardedProto === 'https' ||
    originHeader.startsWith('https://') ||
    process.env.FORCE_SECURE_COOKIES === 'true';

  const signed = signToken(rawToken);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, signed, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    expires: expiresAt,
  });

  return signed;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(SESSION_COOKIE_NAME);
  if (cookie?.value) {
    const raw = verifySignedToken(cookie.value);
    if (raw) {
      const tokenHash = hashSessionToken(raw);
      await prisma.session.deleteMany({ where: { tokenHash } }).catch(() => {});
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies();
    const cookie = cookieStore.get(SESSION_COOKIE_NAME);
    if (!cookie?.value) return null;

    const rawToken = verifySignedToken(cookie.value);
    if (!rawToken) return null;

    const tokenHash = hashSessionToken(rawToken);
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            role: true,
            loyaltyAccount: true,
            employeeProfile: true,
          },
        },
      },
    });

    if (!session) return null;
    if (session.expiresAt.getTime() <= Date.now() || !session.user.isActive) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
      return null;
    }

    const u = session.user;
    let parsedPermissions: string[] = [];
    try {
      parsedPermissions = JSON.parse(u.role.permissions || '[]');
    } catch {
      parsedPermissions = [];
    }

    let parsedPrefs: Record<string, unknown> = {};
    try {
      parsedPrefs = JSON.parse(u.preferences || '{}');
    } catch {
      parsedPrefs = {};
    }

    return {
      id: u.id,
      username: u.username,
      email: u.email,
      fullName: u.fullName,
      phone: u.phone,
      birthday: u.birthday,
      preferences: parsedPrefs,
      role: (u.role.name as AuthenticatedUser['role']) || 'CUSTOMER',
      permissions: parsedPermissions,
      locationId: u.employeeProfile?.locationId ?? null,
      loyalty: u.loyaltyAccount
        ? {
            memberCode: u.loyaltyAccount.memberCode,
            points: u.loyaltyAccount.points,
            lifetimePoints: u.loyaltyAccount.lifetimePoints,
            tier: u.loyaltyAccount.tier,
          }
        : null,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError('Authentication required.', 401);
  }
  return user;
}

export async function requireStaff(): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (!['ADMIN', 'MANAGER', 'KITCHEN', 'STAFF'].includes(user.role)) {
    throw new AuthError('Staff authorization required.', 403);
  }
  return user;
}

export async function requireAdmin(): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (!['ADMIN', 'MANAGER'].includes(user.role)) {
    throw new AuthError('Administrator authorization required.', 403);
  }
  return user;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}
