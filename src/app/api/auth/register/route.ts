import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { createSession, hashPassword } from '@/lib/auth';
import { registerSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/security-core';
import { generateMemberCode } from '@/lib/loyalty';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`register:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many registration attempts. Retry in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();
    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration details.' },
        { status: 400 }
      );
    }

    const { username, email, password, fullName, phone, birthday } = parsed.data;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existing) {
      return NextResponse.json(
        {
          error:
            existing.email === email
              ? 'An account with this email already exists.'
              : 'That username is already taken.',
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const created = await prisma.$transaction(async (tx) => {
      let customerRole = await tx.role.findUnique({ where: { name: 'CUSTOMER' } });
      if (!customerRole) {
        customerRole = await tx.role.create({
          data: {
            name: 'CUSTOMER',
            description: 'Registered café guest & Paddock Pass member',
            permissions: '["profile:own","orders:own","reservations:own","loyalty:own"]',
          },
        });
      }

      const rule = await tx.loyaltyRule.findUnique({ where: { id: 'default' } });
      const welcomeBonus = rule?.welcomeBonusPoints ?? 50;

      let memberCode = generateMemberCode();
      for (let i = 0; i < 5; i++) {
        const collision = await tx.loyaltyAccount.findUnique({ where: { memberCode } });
        if (!collision) break;
        memberCode = generateMemberCode();
      }

      const user = await tx.user.create({
        data: {
          username,
          email,
          passwordHash,
          fullName,
          phone: phone ?? null,
          birthday: birthday ?? null,
          roleId: customerRole.id,
          loyaltyAccount: {
            create: {
              memberCode,
              points: welcomeBonus,
              lifetimePoints: welcomeBonus,
              tier: 'ROOKIE',
              transactions:
                welcomeBonus > 0
                  ? {
                      create: {
                        type: 'BONUS',
                        points: welcomeBonus,
                        description: 'Paddock Pass Welcome Bonus',
                      },
                    }
                  : undefined,
            },
          },
          notifications: {
            create: {
              type: 'LOYALTY',
              title: 'Welcome to APEX Paddock Pass',
              message: `Your account is active with ${welcomeBonus} welcome points (${memberCode}).`,
              linkUrl: '/paddock-pass',
            },
          },
        },
        include: {
          role: true,
          loyaltyAccount: true,
        },
      });

      return user;
    });

    await createSession(created.id, {
      ipAddress: ip,
      userAgent: request.headers.get('user-agent') || undefined,
      remember: true,
    });

    return NextResponse.json(
      {
        user: {
          id: created.id,
          username: created.username,
          email: created.email,
          fullName: created.fullName,
          phone: created.phone,
          birthday: created.birthday,
          role: created.role.name,
          locationId: null,
          loyalty: created.loyaltyAccount
            ? {
                memberCode: created.loyaltyAccount.memberCode,
                points: created.loyaltyAccount.points,
                lifetimePoints: created.loyaltyAccount.lifetimePoints,
                tier: created.loyaltyAccount.tier,
              }
            : null,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[POST /api/auth/register]', err);
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
