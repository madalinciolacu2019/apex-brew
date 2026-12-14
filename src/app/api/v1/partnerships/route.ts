import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, requireAdmin } from '@/lib/auth';
import {
  corporateProfileUpdateSchema,
  partnershipAdminUpdateSchema,
  partnershipApplicationSchema,
  partnershipOpportunitySchema,
} from '@/lib/validators';
import { checkRateLimit, getClientIp } from '@/lib/security-core';

const DEFAULT_CORPORATE_PROFILE = {
  id: 'default',
  brandName: 'APEX Paddock Hospitality Group',
  legalEntityName: 'APEX Paddock Hospitality S.R.L.',
  tagline: 'Specialty Coffee, Precision Culinary Craft & Contemporary Motorsport Culture',
  overview:
    'APEX Paddock Café & Bistro is an independently operated specialty coffee and contemporary motorsport hospitality concept headquartered in Romania.',
  vision:
    'To establish Eastern Europe’s benchmark specialty coffee and motorsport culture hospitality destinations powered by verifiable quality, sustainable operations, and community road-safety engagement.',
  mission:
    'Deliver precision specialty coffee extraction, scratch culinary craft, and immersive race-day social hospitality while operating transparently and responsibly.',
  businessConcept:
    'Hybrid specialty café, all-day bistro, interactive racing simulator lounge, and curated motorsport watch-party venue operating across multi-location urban hubs.',
  motorsportConnection:
    'Inspired by race engineering discipline, telemetry precision, and grand prix spectator culture — built with 100% original creative direction and independent hospitality IP.',
  currentOperations:
    'Operating flagship hospitality venues in Constanța and București with multi-station barista and bistro kitchens, digital table ordering, and Paddock Pass loyalty.',
  expansionStrategy:
    'Disciplined phased expansion into high-footfall urban technology and university hubs across Romania and Central-Eastern Europe through company-operated flagships and strategic brand collaborations.',
  targetAudience:
    'Specialty coffee enthusiasts, motorsport fans, urban professionals, technology communities, sim-racing competitors, and corporate event hosts.',
  marketingStrategy:
    'Community-led race weekend watch parties, simulator time-trial leagues, Paddock Pass digital loyalty tiers, and direct B2B corporate hospitality activations.',
  partnershipProposals:
    'Custom brand activations, specialty roaster collaborations, simulator hardware showcases, road-safety educational workshops, and licensed event screenings.',
  corporateEmail: 'partnerships@apexpaddock.ro',
  licensingEmail: 'licensing@apexpaddock.ro',
  pressEmail: 'press@apexpaddock.ro',
  corporatePhone: '+40 241 550 911',
  headquartersAddress: 'Bulevardul Tomis 65, Constanța, Romania',
  legalDisclaimer:
    'LEGAL & TRADEMARK COMPLIANCE NOTICE: APEX Paddock Café & Bistro (APEX Paddock Hospitality S.R.L.) is an independently owned and operated hospitality business. This platform and its venues are NOT officially affiliated with, endorsed by, sponsored by, or licensed by Formula 1, Formula One Licensing B.V., the Fédération Internationale de l’Automobile (FIA), or any championship team unless explicitly announced under a formal written agreement.',
  socialReachNote: 'Only verified opt-in loyalty members and live platform records are reported.',
  verifiedSocialFollowers: null as number | null,
  mediaKitVersion: '2026.1',
};

async function computeVerifiedCorporateImpact() {
  const [
    orders,
    reservationsCount,
    events,
    loyaltyCount,
    locations,
    sustainabilityCount,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { status: { not: 'CANCELLED' } },
      select: { userId: true, customerEmail: true },
    }),
    prisma.reservation.count({
      where: { status: { in: ['PENDING', 'APPROVED', 'COMPLETED'] } },
    }),
    prisma.event.findMany({
      where: { isActive: true },
      include: {
        reservations: {
          where: { status: 'CONFIRMED' },
          select: { seats: true },
        },
      },
    }),
    prisma.loyaltyAccount.count(),
    prisma.location.findMany({
      where: { isActive: true },
      select: { id: true, name: true, shortName: true, city: true, address: true, type: true },
      orderBy: [{ isPrimary: 'desc' }, { name: 'asc' }],
    }),
    prisma.sustainabilityInitiative.count({
      where: { isPublished: true },
    }),
  ]);

  const customerFreq = new Map<string, number>();
  for (const o of orders) {
    const key = (o.userId || o.customerEmail || '').toLowerCase();
    if (!key) continue;
    customerFreq.set(key, (customerFreq.get(key) || 0) + 1);
  }
  const uniqueCustomers = customerFreq.size;
  const repeatCustomers = Array.from(customerFreq.values()).filter((n) => n >= 2).length;
  const customerRetentionPct =
    uniqueCustomers > 0 ? Number(((repeatCustomers / uniqueCustomers) * 100).toFixed(1)) : 0;

  const eventAttendeesConfirmed = events.reduce(
    (sum, ev) => sum + ev.reservations.reduce((s, r) => s + r.seats, 0),
    0
  );

  // Verified guest visits = verified dine-in/pickup orders + verified table/event bookings recorded in SQLite
  const verifiedCustomerVisits = orders.length + reservationsCount + eventAttendeesConfirmed;

  return {
    verifiedOrders: orders.length,
    verifiedReservations: reservationsCount,
    verifiedCustomerVisits,
    eventsHosted: events.length,
    eventAttendeesConfirmed,
    loyaltyMembers: loyaltyCount,
    uniqueCustomers,
    repeatCustomers,
    customerRetentionPct,
    activeLocationsCount: locations.length,
    sustainabilityInitiativesCount: sustainabilityCount,
    locations,
  };
}

export async function GET(request: NextRequest) {
  try {
    const scope = request.nextUrl.searchParams.get('scope') || 'public';
    const format = request.nextUrl.searchParams.get('format') || 'json';

    const [storedProfile, opportunities, verifiedImpact] = await Promise.all([
      prisma.corporateProfile.findUnique({ where: { id: 'default' } }),
      prisma.partnershipOpportunity.findMany({
        where: scope === 'admin' ? {} : { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
      computeVerifiedCorporateImpact(),
    ]);

    const profile = storedProfile || DEFAULT_CORPORATE_PROFILE;

    if (scope === 'admin' || scope === 'export') {
      await requireAdmin();

      const [applications, contactSubmissions] = await Promise.all([
        prisma.partnershipApplication.findMany({
          include: {
            communications: {
              orderBy: { createdAt: 'desc' },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.contactMessage.findMany({
          orderBy: { createdAt: 'desc' },
          take: 150,
        }),
      ]);

      const pipelineSummary = {
        total: applications.length,
        INBOUND: applications.filter((a) => a.pipelineStage === 'INBOUND').length,
        QUALIFICATION: applications.filter((a) => a.pipelineStage === 'QUALIFICATION').length,
        PROPOSAL: applications.filter((a) => a.pipelineStage === 'PROPOSAL').length,
        LEGAL_REVIEW: applications.filter((a) => a.pipelineStage === 'LEGAL_REVIEW').length,
        ACTIVE_PARTNER: applications.filter((a) => a.pipelineStage === 'ACTIVE_PARTNER').length,
        CLOSED: applications.filter((a) => a.pipelineStage === 'CLOSED').length,
      };

      if (scope === 'export' && format === 'csv') {
        const rows: string[] = [
          'Section,Metric / Reference,Category / Stage,Status,Value / Organization',
          `Verified Impact,Verified Customer Visits,Platform SQLite,VERIFIED,${verifiedImpact.verifiedCustomerVisits}`,
          `Verified Impact,Completed & Active Orders,Platform SQLite,VERIFIED,${verifiedImpact.verifiedOrders}`,
          `Verified Impact,Table Reservations,Platform SQLite,VERIFIED,${verifiedImpact.verifiedReservations}`,
          `Verified Impact,Events Hosted,Platform SQLite,VERIFIED,${verifiedImpact.eventsHosted}`,
          `Verified Impact,Confirmed Event Attendees,Platform SQLite,VERIFIED,${verifiedImpact.eventAttendeesConfirmed}`,
          `Verified Impact,Paddock Pass Loyalty Members,Platform SQLite,VERIFIED,${verifiedImpact.loyaltyMembers}`,
          `Verified Impact,Customer Retention Rate (%),Platform SQLite,VERIFIED,${verifiedImpact.customerRetentionPct}`,
          `Verified Impact,Published Sustainability Initiatives,Platform SQLite,VERIFIED,${verifiedImpact.sustainabilityInitiativesCount}`,
          `Verified Impact,Verified Social Reach,Admin Configured,${profile.verifiedSocialFollowers !== null ? 'VERIFIED' : 'NOT_CONFIGURED'},${profile.verifiedSocialFollowers ?? 'N/A'}`,
        ];

        for (const app of applications) {
          const safeCompany = app.companyName.replace(/,/g, ' ');
          rows.push(
            `Partnership Application,${app.referenceCode},${app.partnershipCategory} (${app.pipelineStage}),${app.status},${safeCompany}`
          );
        }

        const dateStr = new Date().toISOString().split('T')[0];
        return new NextResponse(rows.join('\n'), {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="apex-corporate-impact-pipeline-${dateStr}.csv"`,
          },
        });
      }

      return NextResponse.json({
        profile,
        opportunities,
        verifiedImpact,
        applications,
        pipelineSummary,
        contactSubmissions,
      });
    }

    return NextResponse.json({
      profile,
      opportunities,
      verifiedImpact,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[GET /api/v1/partnerships]', err);
    return NextResponse.json({ error: 'Failed to load corporate partnerships data.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();

    // Admin creating a new partnership opportunity card
    if (raw.entity === 'opportunity') {
      await requireAdmin();
      const parsedOpp = partnershipOpportunitySchema.safeParse(raw);
      if (!parsedOpp.success) {
        return NextResponse.json(
          { error: parsedOpp.error.issues[0]?.message || 'Invalid opportunity fields.' },
          { status: 400 }
        );
      }

      const slugBase = parsedOpp.data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const slug = `${slugBase}-${Date.now().toString().slice(-4)}`;

      const createdOpp = await prisma.partnershipOpportunity.create({
        data: {
          slug,
          category: parsedOpp.data.category,
          title: parsedOpp.data.title,
          subtitle: parsedOpp.data.subtitle,
          description: parsedOpp.data.description,
          deliverables: parsedOpp.data.deliverables,
          collaborationStatus: parsedOpp.data.collaborationStatus,
          partnerName:
            parsedOpp.data.collaborationStatus === 'CONFIRMED_PARTNER'
              ? parsedOpp.data.partnerName ?? null
              : null,
          isActive: parsedOpp.data.isActive,
        },
      });

      return NextResponse.json({ opportunity: createdOpp }, { status: 201 });
    }

    // Public partnership application submission
    const ip = getClientIp(request);
    const rl = checkRateLimit(`partnership-apply:${ip}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many applications submitted. Please wait ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const parsed = partnershipApplicationSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please complete all required application fields.' },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Prevent accidental rapid duplicate submission within 5 minutes
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    const recentDup = await prisma.partnershipApplication.findFirst({
      where: {
        businessEmail: data.businessEmail,
        companyName: data.companyName,
        partnershipCategory: data.partnershipCategory,
        createdAt: { gte: fiveMinAgo },
      },
    });
    if (recentDup) {
      return NextResponse.json(
        {
          application: recentDup,
          duplicatePrevented: true,
          message: 'Your partnership proposal has already been registered.',
        },
        { status: 200 }
      );
    }

    const referenceCode = `PRT-${Math.floor(100000 + Math.random() * 900000)}`;

    const created = await prisma.$transaction(async (tx) => {
      const app = await tx.partnershipApplication.create({
        data: {
          referenceCode,
          companyName: data.companyName,
          contactPerson: data.contactPerson,
          businessEmail: data.businessEmail,
          phone: data.phone ?? null,
          organizationType: data.organizationType,
          partnershipCategory: data.partnershipCategory,
          proposedCollab: data.proposedCollab,
          estimatedBudget: data.estimatedBudget,
          message: data.message,
          attachmentUrl: data.attachmentUrl ?? null,
          attachmentName: data.attachmentName ?? null,
          status: 'NEW',
          pipelineStage: 'INBOUND',
          communications: {
            create: {
              authorName: 'System Intake',
              channel: 'STATUS_CHANGE',
              subject: 'Partnership Application Submitted',
              summary: `Inbound ${data.partnershipCategory} proposal received from ${data.contactPerson} (${data.companyName}).`,
            },
          },
        },
        include: { communications: true },
      });

      await tx.notification.create({
        data: {
          type: 'SYSTEM',
          title: `New Partnership Proposal (${referenceCode})`,
          message: `${data.companyName} — ${data.partnershipCategory} (${data.estimatedBudget})`,
          linkUrl: '/admin/partnerships',
        },
      });

      return app;
    });

    return NextResponse.json({ application: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[POST /api/v1/partnerships]', err);
    return NextResponse.json({ error: 'Failed to submit partnership application.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const raw = await request.json();

    // 1. Update Corporate Profile & Media Kit Content
    if (raw.entity === 'profile') {
      const parsedProfile = corporateProfileUpdateSchema.safeParse(raw);
      if (!parsedProfile.success) {
        return NextResponse.json(
          { error: parsedProfile.error.issues[0]?.message || 'Invalid corporate profile fields.' },
          { status: 400 }
        );
      }

      const updatedProfile = await prisma.corporateProfile.upsert({
        where: { id: 'default' },
        update: {
          ...parsedProfile.data,
          socialReachNote: parsedProfile.data.socialReachNote ?? null,
          verifiedSocialFollowers: parsedProfile.data.verifiedSocialFollowers ?? null,
        },
        create: {
          id: 'default',
          ...parsedProfile.data,
          socialReachNote: parsedProfile.data.socialReachNote ?? null,
          verifiedSocialFollowers: parsedProfile.data.verifiedSocialFollowers ?? null,
        },
      });

      return NextResponse.json({ profile: updatedProfile });
    }

    // 2. Update Partnership Opportunity card (e.g. OPEN_OPPORTUNITY vs CONFIRMED_PARTNER)
    if (raw.entity === 'opportunity') {
      const id = typeof raw.id === 'string' ? raw.id.trim() : '';
      if (!id) {
        return NextResponse.json({ error: 'Opportunity id is required.' }, { status: 400 });
      }
      const parsedOpp = partnershipOpportunitySchema.safeParse(raw);
      if (!parsedOpp.success) {
        return NextResponse.json(
          { error: parsedOpp.error.issues[0]?.message || 'Invalid opportunity payload.' },
          { status: 400 }
        );
      }

      const updatedOpp = await prisma.partnershipOpportunity.update({
        where: { id },
        data: {
          category: parsedOpp.data.category,
          title: parsedOpp.data.title,
          subtitle: parsedOpp.data.subtitle,
          description: parsedOpp.data.description,
          deliverables: parsedOpp.data.deliverables,
          collaborationStatus: parsedOpp.data.collaborationStatus,
          partnerName:
            parsedOpp.data.collaborationStatus === 'CONFIRMED_PARTNER'
              ? parsedOpp.data.partnerName ?? null
              : null,
          isActive: parsedOpp.data.isActive,
        },
      });

      return NextResponse.json({ opportunity: updatedOpp });
    }

    // 3. Update Partnership Application status, pipeline stage, internal notes, or communication history
    const parsedApp = partnershipAdminUpdateSchema.safeParse(raw);
    if (!parsedApp.success) {
      return NextResponse.json(
        { error: parsedApp.error.issues[0]?.message || 'Invalid application update payload.' },
        { status: 400 }
      );
    }

    const existing = await prisma.partnershipApplication.findUnique({
      where: { id: parsedApp.data.id },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    }

    const updatedApp = await prisma.$transaction(async (tx) => {
      const logsToCreate: Array<{
        authorName: string;
        channel: string;
        subject: string;
        summary: string;
      }> = [];

      if (
        (parsedApp.data.status && parsedApp.data.status !== existing.status) ||
        (parsedApp.data.pipelineStage && parsedApp.data.pipelineStage !== existing.pipelineStage)
      ) {
        const nextStatus = parsedApp.data.status || existing.status;
        const nextStage = parsedApp.data.pipelineStage || existing.pipelineStage;
        logsToCreate.push({
          authorName: admin.fullName,
          channel: 'STATUS_CHANGE',
          subject: `Pipeline updated to ${nextStage} (${nextStatus})`,
          summary: `Status changed from ${existing.status}/${existing.pipelineStage} to ${nextStatus}/${nextStage}.`,
        });
      }

      if (parsedApp.data.communicationLog) {
        logsToCreate.push({
          authorName: admin.fullName,
          channel: parsedApp.data.communicationLog.channel,
          subject: parsedApp.data.communicationLog.subject,
          summary: parsedApp.data.communicationLog.summary,
        });
      }

      return tx.partnershipApplication.update({
        where: { id: existing.id },
        data: {
          ...(parsedApp.data.status ? { status: parsedApp.data.status } : {}),
          ...(parsedApp.data.pipelineStage ? { pipelineStage: parsedApp.data.pipelineStage } : {}),
          ...(parsedApp.data.internalNotes !== undefined
            ? { internalNotes: parsedApp.data.internalNotes ?? null }
            : {}),
          ...(parsedApp.data.assignedTo !== undefined
            ? { assignedTo: parsedApp.data.assignedTo ?? null }
            : {}),
          ...(logsToCreate.length > 0
            ? {
                communications: {
                  create: logsToCreate,
                },
              }
            : {}),
        },
        include: {
          communications: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    });

    return NextResponse.json({ application: updatedApp });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/partnerships]', err);
    return NextResponse.json({ error: 'Failed to update partnership record.' }, { status: 500 });
  }
}
