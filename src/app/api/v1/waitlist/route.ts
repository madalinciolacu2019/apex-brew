import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, getCurrentUser, requireStaff } from '@/lib/auth';
import { waitlistCreateSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/security-core';

export async function GET(request: NextRequest) {
  try {
    const scope = request.nextUrl.searchParams.get('scope') || 'mine';
    const locationId = request.nextUrl.searchParams.get('locationId') || undefined;
    const date = request.nextUrl.searchParams.get('date') || undefined;

    if (scope === 'staff') {
      await requireStaff();
      const entries = await prisma.waitlistEntry.findMany({
        where: {
          ...(locationId ? { locationId } : {}),
          ...(date ? { requestedDate: date } : {}),
        },
        include: { location: { select: { id: true, shortName: true } } },
        orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
        take: 100,
      });
      return NextResponse.json({ waitlist: entries });
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ waitlist: [] });
    }

    const entries = await prisma.waitlistEntry.findMany({
      where: {
        OR: [{ userId: user.id }, { customerEmail: user.email }],
      },
      include: { location: { select: { id: true, shortName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });

    return NextResponse.json({ waitlist: entries });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[GET /api/v1/waitlist]', err);
    return NextResponse.json({ error: 'Failed to load waiting list.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`waitlist:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many waitlist requests. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();
    const parsed = waitlistCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid waitlist details.' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const user = await getCurrentUser();

    const duplicate = await prisma.waitlistEntry.findFirst({
      where: {
        locationId: data.locationId,
        customerEmail: data.customerEmail,
        requestedDate: data.requestedDate,
        requestedTime: data.requestedTime,
        status: 'WAITING',
      },
    });
    if (duplicate) {
      return NextResponse.json({ entry: duplicate, duplicatePrevented: true });
    }

    const waitlistCode = `WL-${Math.floor(1000 + Math.random() * 9000)}`;
    const entry = await prisma.waitlistEntry.create({
      data: {
        waitlistCode,
        locationId: data.locationId,
        userId: user?.id ?? null,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        guests: data.guests,
        preferredZone: data.preferredZone,
        requestedDate: data.requestedDate,
        requestedTime: data.requestedTime,
        notes: data.notes ?? null,
        status: 'WAITING',
      },
      include: { location: { select: { id: true, shortName: true } } },
    });

    await prisma.notification.create({
      data: {
        userId: user?.id ?? null,
        recipientEmail: data.customerEmail,
        locationId: data.locationId,
        type: 'RESERVATION',
        title: `Waiting List Confirmed (${waitlistCode})`,
        message: `Party of ${data.guests} queued for ${data.requestedDate} around ${data.requestedTime} (${data.preferredZone}).`,
        linkUrl: '/reservations',
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/v1/waitlist]', err);
    return NextResponse.json({ error: 'Could not join waiting list.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireStaff();
    const raw = await request.json();
    const id = String(raw.id || '');
    const status = String(raw.status || '');
    if (!id || !['WAITING', 'NOTIFIED', 'SEATED', 'CANCELLED'].includes(status)) {
      return NextResponse.json({ error: 'Valid waitlist id and status required.' }, { status: 400 });
    }

    const updated = await prisma.waitlistEntry.update({
      where: { id },
      data: {
        status,
        ...(status === 'NOTIFIED' ? { notifiedAt: new Date() } : {}),
      },
    });

    if (updated.userId && status === 'NOTIFIED') {
      await prisma.notification.create({
        data: {
          userId: updated.userId,
          locationId: updated.locationId,
          type: 'RESERVATION',
          title: `Table Available! (${updated.waitlistCode})`,
          message: `A table for ${updated.guests} guests is now ready at our host desk.`,
          linkUrl: '/reservations',
        },
      });
    }

    return NextResponse.json({ entry: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/waitlist]', err);
    return NextResponse.json({ error: 'Failed to update waitlist entry.' }, { status: 500 });
  }
}
