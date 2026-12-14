import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { createSession, verifyPassword } from '@/lib/auth';
import { loginSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/security-core';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`login:${ip}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid credentials format.' },
        { status: 400 }
      );
    }

    const { identifier, password, remember } = parsed.data;
    const lowered = identifier.toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: lowered }, { username: lowered }],
      },
      include: {
        role: true,
        loyaltyAccount: true,
        employeeProfile: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'Invalid username/email or password.' }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: 'This account has been disabled. Please contact an administrator.' },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid username/email or password.' }, { status: 401 });
    }

    await createSession(user.id, {
      ipAddress: ip,
      userAgent: request.headers.get('user-agent') || undefined,
      remember,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        birthday: user.birthday,
        role: user.role.name,
        locationId: user.employeeProfile?.locationId ?? null,
        loyalty: user.loyaltyAccount
          ? {
              memberCode: user.loyaltyAccount.memberCode,
              points: user.loyaltyAccount.points,
              lifetimePoints: user.loyaltyAccount.lifetimePoints,
              tier: user.loyaltyAccount.tier,
            }
          : null,
      },
    });
  } catch (err) {
    console.error('[POST /api/auth/login]', err);
    return NextResponse.json({ error: 'Failed to sign in.' }, { status: 500 });
  }
}
