import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, getCurrentUser, requireAdmin } from '@/lib/auth';
import { eventInputSchema, eventReservationSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/security-core';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const locationId = searchParams.get('locationId') || undefined;
    const includeInactive = searchParams.get('includeInactive') === 'true';
    const mode = searchParams.get('mode') || 'public'; // public | mine | admin

    if (mode === 'mine') {
      const user = await getCurrentUser();
      if (!user) return NextResponse.json({ reservations: [] });
      const reservations = await prisma.eventReservation.findMany({
        where: {
          OR: [{ userId: user.id }, { guestEmail: user.email }],
        },
        include: {
          event: {
            include: { location: { select: { id: true, name: true, shortName: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json({ reservations });
    }

    const events = await prisma.event.findMany({
      where: {
        ...(locationId ? { locationId } : {}),
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: {
        location: { select: { id: true, name: true, shortName: true, address: true } },
        reservations:
          mode === 'admin'
            ? { orderBy: { createdAt: 'desc' } }
            : { where: { status: 'CONFIRMED' }, select: { seats: true } },
      },
      orderBy: { eventDate: 'asc' },
    });

    const mapped = events.map((ev) => {
      const confirmedSeats = ev.reservations.reduce((acc, r) => {
        if ('status' in r && r.status !== 'CONFIRMED') return acc;
        return acc + r.seats;
      }, 0);
      const remainingSeats = Math.max(0, ev.totalSeats - confirmedSeats);

      return {
        ...ev,
        confirmedSeats,
        remainingSeats,
      };
    });

    return NextResponse.json({ events: mapped });
  } catch (err) {
    console.error('[GET /api/v1/events]', err);
    return NextResponse.json({ error: 'Failed to load events.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`events:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();

    // Customer reserving seats for an event
    if (raw.action === 'reserve') {
      const parsedRes = eventReservationSchema.safeParse(raw);
      if (!parsedRes.success) {
        return NextResponse.json(
          { error: parsedRes.error.issues[0]?.message || 'Invalid event seat booking.' },
          { status: 400 }
        );
      }

      const user = await getCurrentUser();
      const d = parsedRes.data;

      const reservation = await prisma.$transaction(async (tx) => {
        const event = await tx.event.findUnique({
          where: { id: d.eventId },
          include: {
            location: true,
            reservations: { where: { status: 'CONFIRMED' }, select: { seats: true } },
          },
        });
        if (!event || !event.isActive) {
          throw new Error('This event is no longer available.');
        }

        const booked = event.reservations.reduce((s, r) => s + r.seats, 0);
        const remaining = event.totalSeats - booked;
        if (d.seats > remaining) {
          throw new Error(
            remaining <= 0
              ? 'This event is sold out.'
              : `Only ${remaining} seat(s) left for this event.`
          );
        }

        const confirmationCode = `EV-${Math.floor(1000 + Math.random() * 9000)}`;

        const created = await tx.eventReservation.create({
          data: {
            confirmationCode,
            eventId: event.id,
            userId: user?.id ?? null,
            guestName: d.guestName,
            guestEmail: d.guestEmail,
            guestPhone: d.guestPhone,
            seats: d.seats,
            status: 'CONFIRMED',
            notes: d.notes ?? null,
          },
          include: { event: true },
        });

        await tx.notification.create({
          data: {
            userId: user?.id ?? null,
            recipientEmail: d.guestEmail,
            locationId: event.locationId,
            type: 'EVENT',
            title: `Event Seats Reserved (${confirmationCode})`,
            message: `${d.seats} seat(s) confirmed for "${event.title}" at ${event.location.shortName}.`,
            linkUrl: '/racing-experience',
          },
        });

        return created;
      });

      return NextResponse.json({ reservation }, { status: 201 });
    }

    // Admin creating a new event
    await requireAdmin();
    const parsed = eventInputSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid event data.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const slug = `${d.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;

    const created = await prisma.event.create({
      data: {
        slug,
        locationId: d.locationId,
        title: d.title,
        subtitle: d.subtitle ?? null,
        description: d.description,
        category: d.category,
        circuitName: d.circuitName ?? null,
        eventDate: new Date(d.eventDate),
        imageUrl: d.imageUrl,
        totalSeats: d.totalSeats,
        priceRon: d.priceRon,
        isFeatured: d.isFeatured,
        isRaceWeekend: d.isRaceWeekend,
        isActive: d.isActive,
      },
      include: { location: { select: { id: true, name: true, shortName: true } } },
    });

    return NextResponse.json({ event: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : 'Event operation failed.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();

    if (raw.entity === 'eventReservation') {
      const updatedRes = await prisma.eventReservation.update({
        where: { id: String(raw.id) },
        data: { status: String(raw.status) },
      });
      return NextResponse.json({ reservation: updatedRes });
    }

    const updatedEvent = await prisma.event.update({
      where: { id: String(raw.id) },
      data: {
        ...(typeof raw.isActive === 'boolean' ? { isActive: raw.isActive } : {}),
        ...(typeof raw.isFeatured === 'boolean' ? { isFeatured: raw.isFeatured } : {}),
        ...(typeof raw.isRaceWeekend === 'boolean' ? { isRaceWeekend: raw.isRaceWeekend } : {}),
        ...(typeof raw.totalSeats === 'number' ? { totalSeats: raw.totalSeats } : {}),
        ...(typeof raw.title === 'string' ? { title: raw.title.trim() } : {}),
      },
    });
    return NextResponse.json({ event: updatedEvent });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/events]', err);
    return NextResponse.json({ error: 'Could not update event.' }, { status: 500 });
  }
}
