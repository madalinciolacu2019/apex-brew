import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, requireAdmin, requireStaff } from '@/lib/auth';
import { inventoryCreateSchema, inventoryUpdateSchema } from '@/lib/validators';

export async function GET(request: NextRequest) {
  try {
    await requireStaff();
    const locationId = request.nextUrl.searchParams.get('locationId') || undefined;

    const items = await prisma.inventoryItem.findMany({
      where: locationId ? { locationId } : {},
      include: {
        location: { select: { id: true, name: true, shortName: true } },
        productUsages: {
          include: {
            product: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    const enriched = items.map((item) => ({
      ...item,
      isLowStock: item.stockQuantity <= item.minStockLevel,
    }));

    return NextResponse.json({
      items: enriched,
      lowStockCount: enriched.filter((i) => i.isLowStock).length,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[GET /api/v1/inventory]', err);
    return NextResponse.json({ error: 'Failed to load inventory.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();
    const parsed = inventoryCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid inventory item.' },
        { status: 400 }
      );
    }

    const item = await prisma.inventoryItem.create({
      data: parsed.data,
      include: { location: { select: { id: true, name: true, shortName: true } } },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[POST /api/v1/inventory]', err);
    return NextResponse.json({ error: 'Could not create inventory item.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();
    const id = String(raw.id || '');
    if (!id) {
      return NextResponse.json({ error: 'Inventory item id required.' }, { status: 400 });
    }

    const parsed = inventoryUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid stock values.' },
        { status: 400 }
      );
    }

    const updated = await prisma.inventoryItem.update({
      where: { id },
      data: {
        ...parsed.data,
        lastRestockedAt: new Date(),
      },
      include: { location: { select: { id: true, name: true, shortName: true } } },
    });

    return NextResponse.json({
      item: {
        ...updated,
        isLowStock: updated.stockQuantity <= updated.minStockLevel,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/inventory]', err);
    return NextResponse.json({ error: 'Could not update inventory.' }, { status: 500 });
  }
}
