import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, requireAdmin } from '@/lib/auth';
import { computeTier, generateMemberCode } from '@/lib/loyalty';
import { sanitizeText } from '@/lib/security-core';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const q = request.nextUrl.searchParams.get('q')?.trim() || '';

    const users = await prisma.user.findMany({
      where: {
        role: { name: 'CUSTOMER' },
        ...(q
          ? {
              OR: [
                { fullName: { contains: q } },
                { email: { contains: q } },
                { username: { contains: q } },
                { phone: { contains: q } },
              ],
            }
          : {}),
      },
      include: {
        loyaltyAccount: {
          include: {
            transactions: {
              orderBy: { createdAt: 'desc' },
              take: 10,
            },
          },
        },
        orders: {
          where: { status: { not: 'CANCELLED' } },
          select: {
            id: true,
            orderNumber: true,
            totalRon: true,
            status: true,
            orderMode: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            reservations: true,
            favoriteProducts: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    const customers = users.map((u) => {
      const totalSpentRon = Number(
        u.orders.reduce((sum, o) => sum + o.totalRon, 0).toFixed(2)
      );
      return {
        id: u.id,
        username: u.username,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone,
        birthday: u.birthday,
        isActive: u.isActive,
        createdAt: u.createdAt,
        ordersCount: u.orders.length,
        totalSpentRon,
        reservationsCount: u._count.reservations,
        favoritesCount: u._count.favoriteProducts,
        recentOrders: u.orders.slice(0, 5),
        loyalty: u.loyaltyAccount,
      };
    });

    return NextResponse.json({ customers });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[GET /api/v1/customers]', err);
    return NextResponse.json({ error: 'Failed to load customers.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    if (!userId) {
      return NextResponse.json({ error: 'userId is required.' }, { status: 400 });
    }

    if (typeof body.isActive === 'boolean') {
      await prisma.user.update({
        where: { id: userId },
        data: { isActive: body.isActive },
      });
    }

    if (typeof body.pointsDelta === 'number' && body.pointsDelta !== 0) {
      const delta = Math.round(body.pointsDelta);
      const reason =
        sanitizeText(String(body.reason || '')).slice(0, 140) ||
        `Manual Paddock Pass adjustment by ${admin.fullName}`;

      await prisma.$transaction(async (tx) => {
        let acc = await tx.loyaltyAccount.findUnique({ where: { userId } });
        if (!acc) {
          acc = await tx.loyaltyAccount.create({
            data: {
              userId,
              memberCode: generateMemberCode(),
              points: 0,
              lifetimePoints: 0,
              tier: 'ROOKIE',
            },
          });
        }

        const rule = await tx.loyaltyRule.findUnique({ where: { id: 'default' } });
        const nextPoints = Math.max(0, acc.points + delta);
        const nextLifetime = delta > 0 ? acc.lifetimePoints + delta : acc.lifetimePoints;
        const nextTier = rule ? computeTier(nextLifetime, rule) : acc.tier;

        await tx.loyaltyAccount.update({
          where: { id: acc.id },
          data: {
            points: nextPoints,
            lifetimePoints: nextLifetime,
            tier: nextTier,
          },
        });

        await tx.loyaltyTransaction.create({
          data: {
            loyaltyAccountId: acc.id,
            type: 'ADJUSTMENT',
            points: delta,
            description: reason,
          },
        });

        await tx.notification.create({
          data: {
            userId,
            type: 'LOYALTY',
            title:
              delta > 0
                ? `+${delta} Paddock Pass Points Credited`
                : `${delta} Paddock Pass Points Adjusted`,
            message: reason,
            linkUrl: '/paddock-pass',
          },
        });
      });
    }

    return NextResponse.json({ updated: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/customers]', err);
    return NextResponse.json({ error: 'Could not update customer.' }, { status: 500 });
  }
}
