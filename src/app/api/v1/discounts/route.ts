import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, getCurrentUser, requireAdmin } from '@/lib/auth';
import { discountInputSchema } from '@/lib/validators';
import { meetsTierRequirement } from '@/lib/loyalty';

export async function GET(request: NextRequest) {
  try {
    const scope = request.nextUrl.searchParams.get('scope') || 'customer';
    const locationId = request.nextUrl.searchParams.get('locationId') || undefined;

    if (scope === 'admin') {
      await requireAdmin();
      const discounts = await prisma.discount.findMany({
        where: locationId ? { OR: [{ locationId }, { locationId: null }] } : {},
        include: { location: { select: { id: true, shortName: true } } },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json({ discounts });
    }

    // Customer & personalized offers view
    const user = await getCurrentUser();
    const now = new Date();
    const userTier = user?.loyalty?.tier || 'ROOKIE';

    const allActive = await prisma.discount.findMany({
      where: {
        isActive: true,
        ...(locationId ? { OR: [{ locationId }, { locationId: null }] } : {}),
        AND: [
          { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        ],
      },
      orderBy: [{ isPersonalized: 'desc' }, { value: 'desc' }],
    });

    const eligible = allActive.filter((d) => {
      if (d.usageLimit && d.usedCount >= d.usageLimit) return false;
      if (!d.targetTier) return true;
      if (!user) return false;
      return meetsTierRequirement(userTier, d.targetTier);
    });

    return NextResponse.json({
      offers: eligible,
      userTier: user ? userTier : null,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[GET /api/v1/discounts]', err);
    return NextResponse.json({ error: 'Failed to load discounts.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();

    // Validate a discount code during checkout (works for both guests and signed-in members)
    if (raw.action === 'validate') {
      const code = String(raw.code || '').trim().toUpperCase();
      const subtotalRon = Number(raw.subtotalRon || 0);
      const locationId = raw.locationId ? String(raw.locationId) : undefined;

      if (!code) {
        return NextResponse.json({ valid: false, error: 'Please enter a discount code.' }, { status: 400 });
      }

      const discount = await prisma.discount.findUnique({ where: { code } });
      if (!discount || !discount.isActive) {
        return NextResponse.json({ valid: false, error: 'Discount code is invalid or inactive.' }, { status: 404 });
      }

      const now = new Date();
      if (discount.expiresAt && discount.expiresAt <= now) {
        return NextResponse.json({ valid: false, error: 'This discount code has expired.' }, { status: 400 });
      }
      if (discount.usageLimit && discount.usedCount >= discount.usageLimit) {
        return NextResponse.json({ valid: false, error: 'This discount code has reached its usage limit.' }, { status: 400 });
      }
      if (discount.locationId && locationId && discount.locationId !== locationId) {
        return NextResponse.json({ valid: false, error: 'This discount code applies to a different café location.' }, { status: 400 });
      }
      if (subtotalRon < discount.minOrderRon) {
        return NextResponse.json(
          { valid: false, error: `Minimum order of ${discount.minOrderRon} RON required for ${code}.` },
          { status: 400 }
        );
      }

      if (discount.targetTier) {
        const user = await getCurrentUser();
        const tier = user?.loyalty?.tier || null;
        if (!user || !tier || !meetsTierRequirement(tier, discount.targetTier)) {
          return NextResponse.json(
            { valid: false, error: `Code ${code} requires Paddock Pass ${discount.targetTier} tier.` },
            { status: 403 }
          );
        }
      }

      let amountRon =
        discount.discountType === 'PERCENTAGE'
          ? Number(((subtotalRon * discount.value) / 100).toFixed(2))
          : discount.value;
      if (discount.maxDiscountRon) {
        amountRon = Math.min(amountRon, discount.maxDiscountRon);
      }
      amountRon = Math.min(subtotalRon, amountRon);

      return NextResponse.json({
        valid: true,
        discount: {
          id: discount.id,
          code: discount.code,
          title: discount.title,
          discountType: discount.discountType,
          value: discount.value,
          calculatedDiscountRon: amountRon,
        },
      });
    }

    // Admin creating a new discount or personalized offer
    await requireAdmin();
    const parsed = discountInputSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid discount payload.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await prisma.discount.create({
      data: {
        code: d.code,
        title: d.title,
        description: d.description,
        discountType: d.discountType,
        value: d.value,
        minOrderRon: d.minOrderRon,
        maxDiscountRon: d.maxDiscountRon ?? null,
        targetTier: d.targetTier ?? null,
        locationId: d.locationId ?? null,
        usageLimit: d.usageLimit ?? null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        isPersonalized: d.isPersonalized,
        isActive: d.isActive,
      },
    });

    return NextResponse.json({ discount: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : 'Could not save discount.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();
    const id = String(raw.id || '');
    if (!id) {
      return NextResponse.json({ error: 'Discount id required.' }, { status: 400 });
    }

    const updated = await prisma.discount.update({
      where: { id },
      data: {
        ...(typeof raw.isActive === 'boolean' ? { isActive: raw.isActive } : {}),
        ...(typeof raw.value === 'number' && raw.value > 0 ? { value: raw.value } : {}),
        ...(typeof raw.minOrderRon === 'number' && raw.minOrderRon >= 0 ? { minOrderRon: raw.minOrderRon } : {}),
        ...(typeof raw.title === 'string' ? { title: raw.title.trim() } : {}),
      },
    });

    return NextResponse.json({ discount: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/discounts]', err);
    return NextResponse.json({ error: 'Failed to update discount.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin();
    const id = request.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Discount id required.' }, { status: 400 });
    }
    await prisma.discount.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Failed to delete discount.' }, { status: 500 });
  }
}
