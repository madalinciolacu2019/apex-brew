import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const acc = await prisma.loyaltyAccount.findUnique({ where: { userId: user.id } });
  return NextResponse.json({
    success: true,
    tier: acc?.tier || 'ROOKIE',
    points: acc?.points || 0,
  });
}
