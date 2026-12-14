import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, getCurrentUser, requireAdmin, requireUser } from '@/lib/auth';
import { loyaltyRuleSchema, rewardInputSchema } from '@/lib/validators';
import { computeTier, generateMemberCode } from '@/lib/loyalty';

export async function GET() {
  try {
    const user = await getCurrentUser();
    const [rule, rewards] = await Promise.all([
      prisma.loyaltyRule.findUnique({ where: { id: 'default' } }),
      prisma.reward.findMany({
        where: { isActive: true },
        orderBy: { pointsCost: 'asc' },
      }),
    ]);

    if (!user) {
      return NextResponse.json({
        account: null,
        rule,
        rewards,
      });
    }

    let account = await prisma.loyaltyAccount.findUnique({
      where: { userId: user.id },
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 30,
        },
      },
    });

    if (!account) {
      account = await prisma.loyaltyAccount.create({
        data: {
          userId: user.id,
          memberCode: generateMemberCode(),
          points: 0,
          lifetimePoints: 0,
          tier: 'ROOKIE',
        },
        include: { transactions: true },
      });
    }

    return NextResponse.json({
      account,
      rule,
      rewards,
      birthday: user.birthday,
    });
  } catch (err) {
    console.error('[GET /api/v1/loyalty]', err);
    return NextResponse.json({ error: 'Failed to load Paddock Pass loyalty data.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();

    // Customer claiming annual birthday bonus
    if (raw.action === 'claim-birthday') {
      const user = await requireUser();
      if (!user.birthday) {
        return NextResponse.json(
          { error: 'Add your birthday in your Account Profile first to claim your annual birthday reward.' },
          { status: 400 }
        );
      }

      const currentYear = new Date().getFullYear();
      const result = await prisma.$transaction(async (tx) => {
        const acc = await tx.loyaltyAccount.findUnique({ where: { userId: user.id } });
        if (!acc) throw new Error('Loyalty account not found.');

        if (acc.birthdayRewardClaimedYear === currentYear) {
          throw new Error(`You have already claimed your ${currentYear} Birthday Reward.`);
        }

        const rule = await tx.loyaltyRule.findUnique({ where: { id: 'default' } });
        const bonus = rule?.birthdayBonusPoints ?? 150;
        const nextLifetime = acc.lifetimePoints + bonus;
        const nextTier = rule ? computeTier(nextLifetime, rule) : acc.tier;

        const updated = await tx.loyaltyAccount.update({
          where: { id: acc.id },
          data: {
            points: { increment: bonus },
            lifetimePoints: nextLifetime,
            tier: nextTier,
            birthdayRewardClaimedYear: currentYear,
          },
        });

        await tx.loyaltyTransaction.create({
          data: {
            loyaltyAccountId: acc.id,
            type: 'BIRTHDAY',
            points: bonus,
            description: `${currentYear} Paddock Pass Birthday Bonus`,
          },
        });

        await tx.notification.create({
          data: {
            userId: user.id,
            type: 'LOYALTY',
            title: `Happy Birthday! +${bonus} Paddock Pass Points`,
            message: `Your annual Birthday Podium bonus has been credited to your account.`,
            linkUrl: '/paddock-pass',
          },
        });

        return updated;
      });

      return NextResponse.json({ account: result });
    }

    // Admin creating a new redeemable reward
    await requireAdmin();
    const parsed = rewardInputSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid reward configuration.' },
        { status: 400 }
      );
    }

    const reward = await prisma.reward.create({ data: parsed.data });
    return NextResponse.json({ reward }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : 'Could not complete loyalty action.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();

    if (raw.entity === 'reward') {
      const id = String(raw.id || '');
      const updated = await prisma.reward.update({
        where: { id },
        data: {
          ...(typeof raw.isActive === 'boolean' ? { isActive: raw.isActive } : {}),
          ...(typeof raw.pointsCost === 'number' ? { pointsCost: raw.pointsCost } : {}),
          ...(typeof raw.valueRon === 'number' ? { valueRon: raw.valueRon } : {}),
          ...(typeof raw.name === 'string' ? { name: raw.name.trim() } : {}),
        },
      });
      return NextResponse.json({ reward: updated });
    }

    const parsed = loyaltyRuleSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid loyalty rules.' },
        { status: 400 }
      );
    }

    const rule = await prisma.loyaltyRule.upsert({
      where: { id: 'default' },
      update: parsed.data,
      create: { id: 'default', ...parsed.data },
    });

    return NextResponse.json({ rule });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/loyalty]', err);
    return NextResponse.json({ error: 'Failed to update loyalty settings.' }, { status: 500 });
  }
}
