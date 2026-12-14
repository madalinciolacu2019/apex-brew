import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { AuthError, getCurrentUser, requireAdmin } from '@/lib/auth';
import {
  createAdminSupportTicket,
  recordSupportAudit,
  redactSensitiveContent,
} from '@/lib/accountSupportService';
import { getClientIp, sanitizeText } from '@/lib/security-core';

const updateTicketAdminSchema = z.object({
  id: z.string().trim().min(1),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_ON_USER', 'RESOLVED', 'CLOSED']).optional(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).optional(),
  adminNotes: z
    .string()
    .max(2000)
    .transform((v) => sanitizeText(redactSensitiveContent(v)))
    .optional(),
  resolutionSummary: z
    .string()
    .max(2000)
    .transform((v) => sanitizeText(redactSensitiveContent(v)))
    .optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const scope = searchParams.get('scope') || 'admin';

    if (scope === 'mine') {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
      }
      const tickets = await prisma.supportTicket.findMany({
        where: {
          OR: [{ userId: user.id }, { contactEmail: user.email.toLowerCase() }],
        },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          ticketNumber: true,
          category: true,
          priority: true,
          status: true,
          subject: true,
          problemDescription: true,
          resolutionSummary: true,
          createdAt: true,
          updatedAt: true,
          resolvedAt: true,
        },
      });
      return NextResponse.json({ tickets });
    }

    await requireAdmin();

    const status = searchParams.get('status') || undefined;
    const priority = searchParams.get('priority') || undefined;
    const category = searchParams.get('category') || undefined;
    const q = searchParams.get('q')?.trim() || undefined;

    const [tickets, allCounts, recentAudits] = await Promise.all([
      prisma.supportTicket.findMany({
        where: {
          ...(status && status !== 'ALL' ? { status } : {}),
          ...(priority && priority !== 'ALL' ? { priority } : {}),
          ...(category && category !== 'ALL' ? { category } : {}),
          ...(q
            ? {
                OR: [
                  { ticketNumber: { contains: q } },
                  { contactEmail: { contains: q } },
                  { contactName: { contains: q } },
                  { subject: { contains: q } },
                  { accountIdentifier: { contains: q } },
                ],
              }
            : {}),
        },
        include: {
          assignedTo: { select: { id: true, fullName: true, username: true } },
        },
        orderBy: [{ createdAt: 'desc' }],
        take: 150,
      }),
      prisma.supportTicket.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      prisma.supportAuditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    ]);

    const summary = {
      total: allCounts.reduce((acc, c) => acc + c._count._all, 0),
      open: allCounts.find((c) => c.status === 'OPEN')?._count._all ?? 0,
      inProgress: allCounts.find((c) => c.status === 'IN_PROGRESS')?._count._all ?? 0,
      waitingOnUser: allCounts.find((c) => c.status === 'WAITING_ON_USER')?._count._all ?? 0,
      resolved:
        (allCounts.find((c) => c.status === 'RESOLVED')?._count._all ?? 0) +
        (allCounts.find((c) => c.status === 'CLOSED')?._count._all ?? 0),
    };

    return NextResponse.json({ tickets, summary, recentAudits });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Failed to load support tickets.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const currentUser = await getCurrentUser();
    const body = await request.json().catch(() => ({}));

    const result = await createAdminSupportTicket({
      input: {
        ...body,
        source: 'MANUAL_FORM',
      },
      currentUser,
      ipAddress: ip,
      userAgent: request.headers.get('user-agent') || undefined,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ ticket: result.ticket }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Could not create support ticket.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const ip = getClientIp(request);
    const raw = await request.json().catch(() => ({}));
    const parsed = updateTicketAdminSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid ticket update.' },
        { status: 400 }
      );
    }

    const { id, status, priority, adminNotes, resolutionSummary } = parsed.data;

    const existing = await prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Support ticket not found.' }, { status: 404 });
    }

    const isResolving = status === 'RESOLVED' || status === 'CLOSED';

    const updated = await prisma.supportTicket.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(priority ? { priority } : {}),
        ...(adminNotes !== undefined ? { adminNotes } : {}),
        ...(resolutionSummary !== undefined ? { resolutionSummary } : {}),
        assignedToId: existing.assignedToId ?? admin.id,
        ...(isResolving && !existing.resolvedAt ? { resolvedAt: new Date() } : {}),
      },
      include: {
        assignedTo: { select: { id: true, fullName: true, username: true } },
      },
    });

    if (existing.userId && (status || resolutionSummary)) {
      await prisma.notification.create({
        data: {
          userId: existing.userId,
          type: 'SYSTEM',
          title: `Support Ticket ${existing.ticketNumber} Updated (${updated.status})`,
          message:
            resolutionSummary ||
            `An administrator updated your support ticket "${existing.subject}" to ${updated.status}.`,
          linkUrl: '/support',
        },
      });
    }

    await recordSupportAudit({
      action: 'ADMIN_TICKET_UPDATE',
      actorUserId: admin.id,
      targetIdentifier: existing.ticketNumber,
      ipAddress: ip,
      metadata: {
        status: updated.status,
        priority: updated.priority,
      },
    });

    return NextResponse.json({ ticket: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Failed to update support ticket.' }, { status: 500 });
  }
}
