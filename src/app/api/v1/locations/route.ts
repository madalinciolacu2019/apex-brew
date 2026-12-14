import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, requireAdmin } from '@/lib/auth';
import { sanitizeText } from '@/lib/security-core';

export async function GET() {
  try {
    const locations = await prisma.location.findMany({
      where: { isActive: true },
      orderBy: [{ isPrimary: 'desc' }, { name: 'asc' }],
      include: {
        prepStations: {
          where: { isActive: true },
          orderBy: { code: 'asc' },
        },
        _count: {
          select: {
            tables: true,
            events: true,
            employees: true,
            inventoryItems: true,
            prepStations: true,
            orders: true,
            reservations: true,
          },
        },
      },
    });

    return NextResponse.json({
      locations: locations.map((loc) => ({
        ...loc,
        openingHoursParsed: (() => {
          try {
            return JSON.parse(loc.openingHours);
          } catch {
            return {};
          }
        })(),
        paymentMethodsParsed: (() => {
          try {
            const parsed = JSON.parse(loc.paymentMethodsJson || '[]');
            return Array.isArray(parsed) && parsed.length > 0
              ? parsed
              : ['PAY_AT_LOCATION', 'CASH_AT_COLLECTION'];
          } catch {
            return ['PAY_AT_LOCATION', 'CASH_AT_COLLECTION'];
          }
        })(),
      })),
    });
  } catch (err) {
    console.error('[GET /api/v1/locations]', err);
    return NextResponse.json({ error: 'Failed to load locations.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const {
      locationId,
      raceWeekendMode,
      reservationDurationMin,
      deliveryEnabled,
      deliveryFeeRon,
      deliveryMinOrderRon,
      deliveryRadiusKm,
      paymentMethods,
    } = body;

    if (!locationId || typeof locationId !== 'string') {
      return NextResponse.json({ error: 'locationId is required.' }, { status: 400 });
    }

    const validPaymentMethods = Array.isArray(paymentMethods)
      ? paymentMethods.filter((m) => ['PAY_AT_LOCATION', 'CASH_AT_COLLECTION'].includes(m))
      : undefined;

    const updated = await prisma.location.update({
      where: { id: locationId },
      data: {
        ...(typeof raceWeekendMode === 'boolean' ? { raceWeekendMode } : {}),
        ...(typeof reservationDurationMin === 'number' && reservationDurationMin >= 45 && reservationDurationMin <= 240
          ? { reservationDurationMin }
          : {}),
        ...(typeof deliveryEnabled === 'boolean' ? { deliveryEnabled } : {}),
        ...(typeof deliveryFeeRon === 'number' && deliveryFeeRon >= 0 && deliveryFeeRon <= 200
          ? { deliveryFeeRon }
          : {}),
        ...(typeof deliveryMinOrderRon === 'number' && deliveryMinOrderRon >= 0 && deliveryMinOrderRon <= 2000
          ? { deliveryMinOrderRon }
          : {}),
        ...(typeof deliveryRadiusKm === 'number' && deliveryRadiusKm >= 1 && deliveryRadiusKm <= 100
          ? { deliveryRadiusKm }
          : {}),
        ...(validPaymentMethods && validPaymentMethods.length > 0
          ? { paymentMethodsJson: JSON.stringify(validPaymentMethods) }
          : {}),
      },
    });

    return NextResponse.json({ location: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/locations]', err);
    return NextResponse.json({ error: 'Failed to update location.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const name = sanitizeText(body.name);
    const shortName = sanitizeText(body.shortName || body.city);
    const slug = sanitizeText(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    const type = ['CAFE', 'RESTAURANT', 'HYBRID'].includes(body.type) ? body.type : 'RESTAURANT';
    const address = sanitizeText(body.address);
    const city = sanitizeText(body.city);
    const phone = sanitizeText(body.phone || '+40 21 000 0000');
    const email = sanitizeText(body.email || 'contact@apexpaddock.ro');

    if (!name || !address || !city) {
      return NextResponse.json({ error: 'Name, address, and city are required.' }, { status: 400 });
    }

    const created = await prisma.$transaction(async (tx) => {
      const loc = await tx.location.create({
        data: {
          slug,
          name,
          shortName: shortName || city,
          type,
          address,
          city,
          phone,
          email,
          openingHours: JSON.stringify({
            monday: '08:00 - 22:00',
            tuesday: '08:00 - 22:00',
            wednesday: '08:00 - 22:00',
            thursday: '08:00 - 23:00',
            friday: '08:00 - 23:30',
            saturday: '09:00 - 23:30',
            sunday: '09:00 - 22:00',
          }),
        },
      });

      // Seed default floor tables & link existing products
      const allProducts = await tx.product.findMany({ select: { id: true } });
      if (allProducts.length > 0) {
        await tx.locationProduct.createMany({
          data: allProducts.map((p) => ({
            locationId: loc.id,
            productId: p.id,
            isAvailable: true,
          })),
        });
      }

      await tx.table.createMany({
        data: [
          { locationId: loc.id, code: 'W1', name: 'Window Panorama 01', zone: 'WINDOW_PANORAMA', capacity: 2, isWindow: true, posX: 20, posY: 22, shape: 'ROUND' },
          { locationId: loc.id, code: 'T1', name: 'Lounge Table 01', zone: 'INTERIOR_LOUNGE', capacity: 2, posX: 25, posY: 45, shape: 'ROUND' },
          { locationId: loc.id, code: 'T2', name: 'Lounge Table 02', zone: 'INTERIOR_LOUNGE', capacity: 4, posX: 55, posY: 45, shape: 'RECT' },
          { locationId: loc.id, code: 'SIM1', name: 'Telemetry Sim Pod 01', zone: 'SIMULATOR_BAY', capacity: 2, hasSimulator: true, posX: 78, posY: 45, shape: 'SIM' },
          { locationId: loc.id, code: 'VIP1', name: 'Paddock Booth VIP', zone: 'VIP_PADDOCK', capacity: 6, isVip: true, posX: 45, posY: 75, shape: 'VIP' },
        ],
      });

      await tx.preparationStation.createMany({
        data: [
          { locationId: loc.id, code: 'COFFEE_BAR', name: 'Specialty Espresso & Telemetry Bar', stationType: 'COFFEE_BAR', targetSlaMin: 5 },
          { locationId: loc.id, code: 'KITCHEN', name: 'Paddock Hot Bistro Pass', stationType: 'KITCHEN', targetSlaMin: 14 },
          { locationId: loc.id, code: 'PASTRY_BAR', name: 'Artisan Pastry & Cold Plating', stationType: 'PASTRY_BAR', targetSlaMin: 6 },
        ],
      });

      return loc;
    });

    return NextResponse.json({ location: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[POST /api/v1/locations]', err);
    return NextResponse.json({ error: 'Could not create location.' }, { status: 500 });
  }
}
