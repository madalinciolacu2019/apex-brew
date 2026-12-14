import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, requireStaff } from '@/lib/auth';
import { computeTier } from '@/lib/loyalty';

export async function POST(req: NextRequest) {
  try {
    await requireStaff();
    const { userId, points } = await req.json();
    const pts = Number(points);
    if (!userId || Number.isNaN(pts) || pts < 1 || pts > 10000) {
      return NextResponse.json({ error: 'Invalid userId or points' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const acc = await tx.loyaltyAccount.findUnique({ where: { userId: String(userId) } });
      if (!acc) throw new Error('Loyalty account not found');
      const rule = await tx.loyaltyRule.findUnique({ where: { id: 'default' } });
      const nextLifetime = acc.lifetimePoints + pts;
      const nextTier = rule ? computeTier(nextLifetime, rule) : acc.tier;

      const updated = await tx.loyaltyAccount.update({
        where: { id: acc.id },
        data: {
          points: { increment: pts },
          lifetimePoints: nextLifetime,
          tier: nextTier,
        },
      });

      await tx.loyaltyTransaction.create({
        data: {
          loyaltyAccountId: acc.id,
          type: 'ADJUSTMENT',
          points: pts,
          description: 'Manual Paddock Pass points adjustment by staff',
        },
      });

      return updated;
    });

    return NextResponse.json({ success: true, awarded: pts, newCredits: result.points });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Could not award points' }, { status: 400 });
  }
}
