import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, requireAdmin } from '@/lib/auth';
import { sustainabilityInitiativeSchema } from '@/lib/validators';

export async function GET(request: NextRequest) {
  try {
    const scope = request.nextUrl.searchParams.get('scope') || 'public';
    if (scope === 'admin') {
      await requireAdmin();
    }

    const [initiatives, profile, locationsCount, eventsCount] = await Promise.all([
      prisma.sustainabilityInitiative.findMany({
        where: scope === 'admin' ? {} : { isPublished: true },
        include: {
          location: { select: { id: true, name: true, shortName: true, city: true } },
        },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
      prisma.corporateProfile.findUnique({
        where: { id: 'default' },
        select: { legalDisclaimer: true, brandName: true, corporateEmail: true },
      }),
      prisma.location.count({ where: { isActive: true } }),
      prisma.event.count({ where: { isActive: true } }),
    ]);

    return NextResponse.json({
      initiatives,
      verifiedContext: {
        activeLocationsCount: locationsCount,
        publishedInitiativesCount: initiatives.filter((i) => i.isPublished).length,
        activeCommunityEventsCount: eventsCount,
      },
      legalDisclaimer:
        profile?.legalDisclaimer ||
        'All sustainability indicators reflect verified internal operational logs, supplier invoices, and active venue programs.',
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[GET /api/v1/sustainability]', err);
    return NextResponse.json({ error: 'Failed to load sustainability initiatives.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();
    const parsed = sustainabilityInitiativeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid sustainability initiative fields.' },
        { status: 400 }
      );
    }

    const slugBase = parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${slugBase}-${Date.now().toString().slice(-4)}`;

    const created = await prisma.sustainabilityInitiative.create({
      data: {
        slug,
        category: parsed.data.category,
        title: parsed.data.title,
        summary: parsed.data.summary,
        evidenceBasis: parsed.data.evidenceBasis,
        metricLabel: parsed.data.metricLabel,
        metricValue: parsed.data.metricValue,
        targetValue: parsed.data.targetValue ?? null,
        progressPct: parsed.data.progressPct,
        status: parsed.data.status,
        reportPeriod: parsed.data.reportPeriod,
        locationId: parsed.data.locationId ?? null,
        isPublished: parsed.data.isPublished,
      },
    });

    return NextResponse.json({ initiative: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[POST /api/v1/sustainability]', err);
    return NextResponse.json({ error: 'Could not create sustainability initiative.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();
    const id = typeof raw.id === 'string' ? raw.id.trim() : '';
    if (!id) {
      return NextResponse.json({ error: 'Initiative id is required.' }, { status: 400 });
    }

    const parsed = sustainabilityInitiativeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid sustainability update payload.' },
        { status: 400 }
      );
    }

    const updated = await prisma.sustainabilityInitiative.update({
      where: { id },
      data: {
        category: parsed.data.category,
        title: parsed.data.title,
        summary: parsed.data.summary,
        evidenceBasis: parsed.data.evidenceBasis,
        metricLabel: parsed.data.metricLabel,
        metricValue: parsed.data.metricValue,
        targetValue: parsed.data.targetValue ?? null,
        progressPct: parsed.data.progressPct,
        status: parsed.data.status,
        reportPeriod: parsed.data.reportPeriod,
        locationId: parsed.data.locationId ?? null,
        isPublished: parsed.data.isPublished,
      },
    });

    return NextResponse.json({ initiative: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/sustainability]', err);
    return NextResponse.json({ error: 'Could not update sustainability initiative.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin();
    const id = request.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Initiative id is required.' }, { status: 400 });
    }

    await prisma.sustainabilityInitiative.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[DELETE /api/v1/sustainability]', err);
    return NextResponse.json({ error: 'Could not delete sustainability initiative.' }, { status: 500 });
  }
}
