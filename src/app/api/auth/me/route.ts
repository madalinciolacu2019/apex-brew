import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, getCurrentUser, requireUser } from '@/lib/auth';
import { updateProfileSchema } from '@/lib/validators';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });

  return NextResponse.json({ user, unreadNotifications });
}

export async function PATCH(request: NextRequest) {
  try {
    const current = await requireUser();
    const raw = await request.json();
    const parsed = updateProfileSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid profile data.' },
        { status: 400 }
      );
    }

    const { fullName, phone, birthday, preferences } = parsed.data;
    const mergedPrefs = preferences
      ? JSON.stringify({ ...current.preferences, ...preferences })
      : JSON.stringify(current.preferences);

    const updated = await prisma.user.update({
      where: { id: current.id },
      data: {
        fullName,
        phone: phone ?? null,
        birthday: birthday ?? null,
        preferences: mergedPrefs,
      },
      include: {
        role: true,
        loyaltyAccount: true,
        employeeProfile: true,
      },
    });

    return NextResponse.json({
      user: {
        id: updated.id,
        username: updated.username,
        email: updated.email,
        fullName: updated.fullName,
        phone: updated.phone,
        birthday: updated.birthday,
        preferences: JSON.parse(updated.preferences || '{}'),
        role: updated.role.name,
        locationId: updated.employeeProfile?.locationId ?? null,
        loyalty: updated.loyaltyAccount
          ? {
              memberCode: updated.loyaltyAccount.memberCode,
              points: updated.loyaltyAccount.points,
              lifetimePoints: updated.loyaltyAccount.lifetimePoints,
              tier: updated.loyaltyAccount.tier,
            }
          : null,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/auth/me]', err);
    return NextResponse.json({ error: 'Could not update profile.' }, { status: 500 });
  }
}
