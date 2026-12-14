import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, getCurrentUser, requireStaff } from '@/lib/auth';
import { createReservationSchema, updateReservationAdminSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp, sanitizeText } from '@/lib/security-core';

function buildWindow(date: string, startTime: string, durationMin: number) {
  const [h, m] = startTime.split(':').map(Number);
  const startAt = new Date(`${date}T${startTime}:00`);
  const endAt = new Date(startAt.getTime() + durationMin * 60 * 1000);
  const endHours = String(Math.floor((h * 60 + m + durationMin) / 60) % 24).padStart(2, '0');
  const endMins = String((h * 60 + m + durationMin) % 60).padStart(2, '0');
  return { startAt, endAt, endTime: `${endHours}:${endMins}` };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const mode = searchParams.get('mode') || 'availability'; // availability | mine | admin
    const locationId = searchParams.get('locationId') || undefined;
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];
    const startTime = searchParams.get('time') || '19:00';
    const guests = Number(searchParams.get('guests') || '2');
    const preferredZone = searchParams.get('preferredZone') || 'ANY';
    const bookingType = searchParams.get('bookingType') || 'STANDARD';

    if (mode === 'mine') {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ reservations: [] });
      }
      const reservations = await prisma.reservation.findMany({
        where: {
          OR: [{ userId: user.id }, { customerEmail: user.email }],
        },
        include: {
          location: { select: { id: true, name: true, shortName: true, address: true } },
          table: { select: { id: true, code: true, name: true, zone: true, capacity: true } },
          orders: { select: { id: true, orderNumber: true, status: true, totalRon: true } },
        },
        orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
      });
      return NextResponse.json({ reservations });
    }

    if (mode === 'admin') {
      await requireStaff();
      const statusFilter = searchParams.get('status') || undefined;
      const dateFilter = searchParams.get('dateFilter') || undefined;

      const [reservations, tables, waitlist] = await Promise.all([
        prisma.reservation.findMany({
          where: {
            ...(locationId ? { locationId } : {}),
            ...(statusFilter && statusFilter !== 'ALL' ? { status: statusFilter } : {}),
            ...(dateFilter ? { date: dateFilter } : {}),
          },
          include: {
            location: { select: { id: true, name: true, shortName: true } },
            table: true,
            orders: { select: { id: true, orderNumber: true, status: true, totalRon: true } },
          },
          orderBy: [{ date: 'desc' }, { startTime: 'asc' }],
        }),
        locationId
          ? prisma.table.findMany({
              where: { locationId, isActive: true },
              orderBy: { code: 'asc' },
            })
          : Promise.resolve([]),
        prisma.waitlistEntry.findMany({
          where: locationId ? { locationId } : {},
          orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
          take: 50,
        }),
      ]);

      return NextResponse.json({ reservations, tables, waitlist });
    }

    // Public floor-plan availability check
    let targetLocation = locationId
      ? await prisma.location.findUnique({ where: { id: locationId } })
      : await prisma.location.findFirst({ where: { isPrimary: true, isActive: true } });

    if (!targetLocation) {
      targetLocation = await prisma.location.findFirst({ where: { isActive: true } });
    }
    if (!targetLocation) {
      return NextResponse.json({ tables: [], location: null });
    }

    const durationMin = Number(searchParams.get('durationMin')) || targetLocation.reservationDurationMin || 90;
    const { startAt, endAt, endTime } = buildWindow(date, startTime, durationMin);

    const [tables, overlapping] = await Promise.all([
      prisma.table.findMany({
        where: { locationId: targetLocation.id, isActive: true },
        orderBy: { code: 'asc' },
      }),
      prisma.reservation.findMany({
        where: {
          locationId: targetLocation.id,
          status: { in: ['PENDING', 'APPROVED'] },
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
        select: { id: true, tableId: true, startTime: true, endTime: true, status: true },
      }),
    ]);

    const bookedTableIds = new Set(overlapping.map((r) => r.tableId));

    const enrichedTables = tables.map((t) => {
      const fitsParty = t.capacity >= guests;
      const isConflict = bookedTableIds.has(t.id);
      const isAvailable = !t.isBlocked && !isConflict && fitsParty;

      // Smart Table Recommendation Scoring (lower is better fit)
      let score = 1000;
      if (isAvailable) {
        const leftoverSeats = t.capacity - guests;
        score = leftoverSeats * 15; // Prefer snug fit so large group booths stay open
        if (preferredZone !== 'ANY' && t.zone === preferredZone) score -= 60;
        if (bookingType === 'VIP' && (t.isVip || t.zone === 'VIP_PADDOCK')) score -= 80;
        if (bookingType === 'SIMULATOR' && (t.hasSimulator || t.zone === 'SIMULATOR_BAY')) score -= 80;
        if (bookingType === 'GROUP' && t.capacity >= 6) score -= 50;
        if (preferredZone === 'WINDOW_PANORAMA' && t.isWindow) score -= 45;
      }

      return {
        ...t,
        fitsParty,
        isConflict,
        isAvailable,
        recommendationScore: score,
        unavailableReason: t.isBlocked
          ? t.blockReason || 'Blocked by floor manager'
          : isConflict
          ? 'Reserved during selected time window'
          : !fitsParty
          ? `Max ${t.capacity} guests`
          : null,
      };
    });

    const availableRanked = enrichedTables
      .filter((t) => t.isAvailable)
      .sort((a, b) => a.recommendationScore - b.recommendationScore);

    const recommendedTableId = availableRanked[0]?.id || null;
    const recommendedReason = availableRanked[0]
      ? `Optimal match for ${guests} guest(s)${
          availableRanked[0].isVip
            ? ' • VIP Suite'
            : availableRanked[0].hasSimulator
            ? ' • Racing Simulator Seating'
            : availableRanked[0].isWindow
            ? ' • Window Panorama View'
            : ''
        } (capacity ${availableRanked[0].capacity})`
      : null;

    return NextResponse.json({
      location: targetLocation,
      window: { date, startTime, endTime, durationMin },
      tables: enrichedTables.map((t) => ({
        ...t,
        isRecommended: t.id === recommendedTableId,
        qrOrderPath: `/menu?location=${encodeURIComponent(targetLocation.slug)}&table=${encodeURIComponent(t.code)}`,
      })),
      recommendedTableId,
      recommendedReason,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[GET /api/v1/reservations]', err);
    return NextResponse.json({ error: 'Failed to check table availability.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`reservation:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many booking requests. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();

    // Admin / Staff creating a new floor-plan table with automatic QR routing
    if (raw.entity === 'table') {
      await requireStaff();
      const locationId = sanitizeText(String(raw.locationId || ''));
      const code = sanitizeText(String(raw.code || '')).toUpperCase().slice(0, 12);
      const name = sanitizeText(String(raw.name || '')).slice(0, 80);
      const zone = [
        'WINDOW_PANORAMA',
        'INTERIOR_LOUNGE',
        'PITWALL_TERRACE',
        'SIMULATOR_BAY',
        'VIP_PADDOCK',
      ].includes(raw.zone)
        ? raw.zone
        : 'INTERIOR_LOUNGE';
      const capacity = Math.min(30, Math.max(1, Number(raw.capacity) || 4));
      const shape = ['ROUND', 'RECT', 'BOOTH', 'VIP'].includes(raw.shape) ? raw.shape : 'RECT';
      const posX = Math.min(92, Math.max(8, Number(raw.posX) || 50));
      const posY = Math.min(92, Math.max(8, Number(raw.posY) || 50));

      if (!locationId || !code || !name) {
        return NextResponse.json(
          { error: 'Location, table code, and table name are required.' },
          { status: 400 }
        );
      }

      const createdTable = await prisma.table.create({
        data: {
          locationId,
          code,
          name,
          zone,
          capacity,
          shape,
          posX,
          posY,
          isWindow: zone === 'WINDOW_PANORAMA' || Boolean(raw.isWindow),
          hasSimulator: zone === 'SIMULATOR_BAY' || Boolean(raw.hasSimulator),
          isVip: zone === 'VIP_PADDOCK' || Boolean(raw.isVip),
        },
      });
      return NextResponse.json({ table: createdTable }, { status: 201 });
    }

    const parsed = createReservationSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid reservation request.' },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const data = parsed.data;

    const created = await prisma.$transaction(async (tx) => {
      const location = await tx.location.findUnique({ where: { id: data.locationId } });
      if (!location || !location.isActive) {
        throw new Error('Selected location is not available.');
      }

      const table = await tx.table.findFirst({
        where: { id: data.tableId, locationId: location.id, isActive: true },
      });
      if (!table) {
        throw new Error('Selected table does not exist at this location.');
      }
      if (table.isBlocked) {
        throw new Error(`Table ${table.code} is currently blocked.`);
      }
      if (data.guests > table.capacity) {
        throw new Error(`Table ${table.code} accommodates up to ${table.capacity} guests.`);
      }

      const durationMin = data.durationMin || location.reservationDurationMin || 90;
      const { startAt, endAt, endTime } = buildWindow(data.date, data.startTime, durationMin);

      // Conflict check inside transaction prevents double bookings
      const conflict = await tx.reservation.findFirst({
        where: {
          tableId: table.id,
          status: { in: ['PENDING', 'APPROVED'] },
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
      });

      if (conflict) {
        const conflictErr = new Error(
          `Table ${table.code} is already booked between ${conflict.startTime} and ${conflict.endTime}. Please choose another table or time.`
        );
        (conflictErr as Error & { status?: number }).status = 409;
        throw conflictErr;
      }

      const reservationCode = `RES-${Math.floor(1000 + Math.random() * 9000)}`;

      const reservation = await tx.reservation.create({
        data: {
          reservationCode,
          locationId: location.id,
          tableId: table.id,
          userId: user?.id ?? null,
          customerName: data.customerName,
          customerEmail: data.customerEmail,
          customerPhone: data.customerPhone,
          guests: data.guests,
          date: data.date,
          startTime: data.startTime,
          endTime,
          startAt,
          endAt,
          durationMin,
          bookingType: data.guests >= 6 && data.bookingType === 'STANDARD' ? 'GROUP' : data.bookingType,
          eventId: data.eventId ?? null,
          status: 'APPROVED',
          specialRequests: data.specialRequests ?? null,
        },
        include: {
          location: { select: { id: true, name: true, shortName: true, address: true } },
          table: { select: { id: true, code: true, name: true, zone: true, capacity: true } },
        },
      });

      await tx.notification.create({
        data: {
          userId: user?.id ?? null,
          recipientEmail: data.customerEmail,
          locationId: location.id,
          type: 'RESERVATION',
          title: `Reservation Confirmed (${reservationCode})`,
          message: `Table ${table.code} (${table.name}) reserved for ${data.guests} guests on ${data.date} at ${data.startTime} (${location.shortName}).`,
          linkUrl: user ? '/account' : '/reservations',
        },
      });

      return reservation;
    });

    return NextResponse.json({ reservation: created }, { status: 201 });
  } catch (err) {
    const status = (err as Error & { status?: number })?.status || 400;
    const msg = err instanceof Error ? err.message : 'Could not complete reservation.';
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const raw = await request.json();

    // Allow staff/admin to block/unblock or edit a floor-plan table
    if (raw.entity === 'table') {
      await requireStaff();
      const tableId = String(raw.tableId || '');
      const updateData: Record<string, unknown> = {};

      if (typeof raw.isBlocked === 'boolean') {
        const blockReason = raw.blockReason ? sanitizeText(String(raw.blockReason)) : null;
        updateData.isBlocked = raw.isBlocked;
        updateData.blockReason = raw.isBlocked ? blockReason || 'Reserved by floor host' : null;
      }
      if (typeof raw.name === 'string' && raw.name.trim()) {
        updateData.name = sanitizeText(raw.name.trim()).slice(0, 80);
      }
      if (typeof raw.capacity === 'number' && raw.capacity >= 1 && raw.capacity <= 30) {
        updateData.capacity = Math.round(raw.capacity);
      }
      if (
        typeof raw.zone === 'string' &&
        ['WINDOW_PANORAMA', 'INTERIOR_LOUNGE', 'PITWALL_TERRACE', 'SIMULATOR_BAY', 'VIP_PADDOCK'].includes(raw.zone)
      ) {
        updateData.zone = raw.zone;
      }
      if (typeof raw.posX === 'number') {
        updateData.posX = Math.min(92, Math.max(8, raw.posX));
      }
      if (typeof raw.posY === 'number') {
        updateData.posY = Math.min(92, Math.max(8, raw.posY));
      }
      if (typeof raw.isActive === 'boolean') {
        updateData.isActive = raw.isActive;
      }

      const updatedTable = await prisma.table.update({
        where: { id: tableId },
        data: updateData,
      });
      return NextResponse.json({ table: updatedTable });
    }

    // Customer cancelling own reservation OR staff updating any reservation
    const currentUser = await getCurrentUser();
    const reservationId = String(raw.id || '');
    if (!reservationId) {
      return NextResponse.json({ error: 'Reservation id required.' }, { status: 400 });
    }

    const existing = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: { table: true, location: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Reservation not found.' }, { status: 404 });
    }

    const isStaffUser = currentUser && ['ADMIN', 'MANAGER', 'KITCHEN', 'STAFF'].includes(currentUser.role);
    const isOwner =
      currentUser &&
      (existing.userId === currentUser.id || existing.customerEmail === currentUser.email);

    if (!isStaffUser) {
      if (!isOwner || raw.status !== 'CANCELLED') {
        return NextResponse.json({ error: 'Unauthorized action.' }, { status: 403 });
      }
      const cancelled = await prisma.reservation.update({
        where: { id: reservationId },
        data: { status: 'CANCELLED' },
      });
      return NextResponse.json({ reservation: cancelled });
    }

    const parsed = updateReservationAdminSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid reservation update.' },
        { status: 400 }
      );
    }

    const upd = parsed.data;
    const nextDate = upd.date ?? existing.date;
    const nextStart = upd.startTime ?? existing.startTime;
    const nextDuration = upd.durationMin ?? existing.durationMin;
    const nextTableId = upd.tableId ?? existing.tableId;
    const { startAt, endAt, endTime } = buildWindow(nextDate, nextStart, nextDuration);

    if (upd.status !== 'CANCELLED' && upd.status !== 'REJECTED') {
      const conflict = await prisma.reservation.findFirst({
        where: {
          id: { not: reservationId },
          tableId: nextTableId,
          status: { in: ['PENDING', 'APPROVED'] },
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
      });
      if (conflict) {
        return NextResponse.json(
          { error: `Schedule conflict with reservation ${conflict.reservationCode} (${conflict.startTime}-${conflict.endTime}).` },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.reservation.update({
      where: { id: reservationId },
      data: {
        ...(upd.status ? { status: upd.status } : {}),
        tableId: nextTableId,
        date: nextDate,
        startTime: nextStart,
        endTime,
        startAt,
        endAt,
        durationMin: nextDuration,
        ...(upd.guests ? { guests: upd.guests } : {}),
        ...(upd.adminNotes !== undefined ? { adminNotes: upd.adminNotes ?? null } : {}),
      },
      include: {
        location: { select: { id: true, name: true, shortName: true } },
        table: true,
      },
    });

    if (upd.status && existing.userId) {
      await prisma.notification.create({
        data: {
          userId: existing.userId,
          locationId: existing.locationId,
          type: 'RESERVATION',
          title: `Reservation ${existing.reservationCode} — ${upd.status}`,
          message: `Your table reservation on ${updated.date} at ${updated.startTime} is now ${upd.status}.`,
          linkUrl: '/account',
        },
      });
    }

    return NextResponse.json({ reservation: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/reservations]', err);
    return NextResponse.json({ error: 'Could not update reservation.' }, { status: 500 });
  }
}
