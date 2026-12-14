import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, requireAdmin } from '@/lib/auth';
import { contactMessageSchema } from '@/lib/validators';
import { checkRateLimit, getClientIp, sanitizeText } from '@/lib/security-core';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = request.nextUrl;
    const category = searchParams.get('category') || undefined;
    const status = searchParams.get('status') || undefined;
    const locationId = searchParams.get('locationId') || undefined;

    const messages = await prisma.contactMessage.findMany({
      where: {
        ...(category && category !== 'ALL' ? { enquiryCategory: category } : {}),
        ...(status && status !== 'ALL' ? { status } : {}),
        ...(locationId ? { locationId } : {}),
      },
      include: {
        location: { select: { id: true, name: true, shortName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return NextResponse.json({ messages });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[GET /api/v1/contact]', err);
    return NextResponse.json({ error: 'Failed to load contact enquiries.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`contact:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many messages sent. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();
    const parsed = contactMessageSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please complete all required fields.' },
        { status: 400 }
      );
    }

    const saved = await prisma.contactMessage.create({
      data: {
        locationId: parsed.data.locationId ?? null,
        enquiryCategory: parsed.data.enquiryCategory ?? 'GENERAL',
        companyName: parsed.data.companyName ?? null,
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone ?? null,
        subject: parsed.data.subject,
        message: parsed.data.message,
        attachmentUrl: parsed.data.attachmentUrl ?? null,
        attachmentName: parsed.data.attachmentName ?? null,
      },
    });

    const isCorporateChannel = parsed.data.enquiryCategory !== 'GENERAL';

    await prisma.notification.create({
      data: {
        locationId: parsed.data.locationId ?? null,
        type: 'SYSTEM',
        title: `[${parsed.data.enquiryCategory}] ${parsed.data.subject}`,
        message: `From ${parsed.data.name}${parsed.data.companyName ? ` (${parsed.data.companyName})` : ''} — ${parsed.data.email}`,
        linkUrl: isCorporateChannel ? '/admin/partnerships' : '/admin',
      },
    });

    return NextResponse.json({ message: saved }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/v1/contact]', err);
    return NextResponse.json({ error: 'Failed to send message.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!id) {
      return NextResponse.json({ error: 'Contact message id is required.' }, { status: 400 });
    }

    const allowedStatuses = ['NEW', 'READ', 'IN_REVIEW', 'REPLIED', 'ARCHIVED'];
    const data: Record<string, unknown> = {};

    if (typeof body.status === 'string' && allowedStatuses.includes(body.status)) {
      data.status = body.status;
    }
    if (typeof body.internalNotes === 'string') {
      data.internalNotes = sanitizeText(body.internalNotes).slice(0, 1500) || null;
    }

    const updated = await prisma.contactMessage.update({
      where: { id },
      data,
    });

    return NextResponse.json({ message: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/contact]', err);
    return NextResponse.json({ error: 'Failed to update contact enquiry.' }, { status: 500 });
  }
}
