import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { generateCorporateMediaKitPdf } from '@/lib/pdfMediaKit';

export async function GET() {
  try {
    const [
      storedProfile,
      locations,
      opportunities,
      sustainabilityInitiatives,
      ordersCount,
      reservationsCount,
      eventsCount,
      loyaltyCount,
    ] = await Promise.all([
      prisma.corporateProfile.findUnique({ where: { id: 'default' } }),
      prisma.location.findMany({
        where: { isActive: true },
        orderBy: [{ isPrimary: 'desc' }, { name: 'asc' }],
      }),
      prisma.partnershipOpportunity.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
      prisma.sustainabilityInitiative.findMany({
        where: { isPublished: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
      prisma.order.count({ where: { status: { not: 'CANCELLED' } } }),
      prisma.reservation.count({
        where: { status: { in: ['PENDING', 'APPROVED', 'COMPLETED'] } },
      }),
      prisma.event.count({ where: { isActive: true } }),
      prisma.loyaltyAccount.count(),
    ]);

    const brandName = storedProfile?.brandName || 'APEX Paddock Hospitality Group';
    const legalEntityName = storedProfile?.legalEntityName || 'APEX Paddock Hospitality S.R.L.';
    const tagline =
      storedProfile?.tagline ||
      'Specialty Coffee, Precision Culinary Craft & Contemporary Motorsport Culture';
    const versionLabel = storedProfile?.mediaKitVersion || '2026.1';
    const disclaimer =
      storedProfile?.legalDisclaimer ||
      'APEX Paddock Cafe & Bistro is an independently owned and operated hospitality business and is NOT affiliated with, endorsed by, or licensed by Formula 1 or the FIA unless explicitly established by formal written agreement.';

    const confirmedPartners = opportunities.filter(
      (o) => o.collaborationStatus === 'CONFIRMED_PARTNER'
    );
    const openOpportunities = opportunities.filter(
      (o) => o.collaborationStatus !== 'CONFIRMED_PARTNER'
    );

    const pdfBuffer = generateCorporateMediaKitPdf({
      title: `${brandName} - Corporate Media Kit`,
      subtitle: `${legalEntityName} | ${tagline}`,
      versionLabel,
      generatedAtIso: new Date().toISOString().split('T')[0],
      disclaimer,
      sections: [
        {
          heading: '1. Brand Identity & Company Introduction',
          paragraphs: [
            storedProfile?.overview ||
              'APEX Paddock Cafe & Bistro is an independently operated specialty coffee and contemporary motorsport hospitality group based in Romania.',
          ],
          keyValues: [
            { label: 'Operating Brand', value: brandName },
            { label: 'Legal Entity', value: legalEntityName },
            { label: 'Visual Identity System', value: 'Obsidian Black, Racing Red (#E10600), Graphite & Pure White' },
            { label: 'Headquarters', value: storedProfile?.headquartersAddress || 'Bulevardul Tomis 65, Constanta, Romania' },
          ],
        },
        {
          heading: '2. Corporate Vision & Mission',
          keyValues: [
            {
              label: 'Company Vision',
              value:
                storedProfile?.vision ||
                'Establish Eastern Europe benchmark specialty coffee and motorsport culture hospitality destinations.',
            },
            {
              label: 'Company Mission',
              value:
                storedProfile?.mission ||
                'Deliver precision specialty coffee extraction, scratch culinary craft, and immersive motorsport social hospitality.',
            },
          ],
        },
        {
          heading: '3. Business Model & Motorsport Connection',
          paragraphs: [
            storedProfile?.businessConcept ||
              'Multi-format specialty espresso bar, contemporary bistro kitchen, simulator time-trial lounge, and curated watch-party hospitality.',
            storedProfile?.motorsportConnection ||
              'Inspired by telemetry precision, pit-wall teamwork, and grand prix spectator culture using 100% original creative direction.',
          ],
        },
        {
          heading: '4. Target Audience & Marketing Strategy',
          keyValues: [
            {
              label: 'Target Audience',
              value:
                storedProfile?.targetAudience ||
                'Specialty coffee aficionados, motorsport enthusiasts, technology professionals, university communities, and corporate hospitality guests.',
            },
            {
              label: 'Marketing Strategy',
              value:
                storedProfile?.marketingStrategy ||
                'Paddock Pass digital loyalty tiers, community race watch parties, simulator tournaments, and B2B brand activations.',
            },
          ],
        },
        {
          heading: '5. Current Locations & Expansion Strategy',
          paragraphs: [
            storedProfile?.currentOperations ||
              'Active company-operated venues equipped with multi-station preparation passes and interactive table reservations.',
            storedProfile?.expansionStrategy ||
              'Phased expansion across major urban and university centers in Romania and Central-Eastern Europe.',
          ],
          bullets: locations.map(
            (loc) => `${loc.name} (${loc.type}) - ${loc.address}, ${loc.city} | Tel: ${loc.phone}`
          ),
        },
        {
          heading: '6. Verified Live Operational Indicators (Database Verified Only)',
          paragraphs: [
            'In strict accordance with corporate transparency standards, only real operational records stored in the platform database are reported below. No estimated or fabricated figures are included.',
          ],
          keyValues: [
            { label: 'Active Hospitality Venues', value: String(locations.length) },
            { label: 'Verified Non-Cancelled Orders', value: String(ordersCount) },
            { label: 'Verified Table Reservations', value: String(reservationsCount) },
            { label: 'Active Hosted Community Events', value: String(eventsCount) },
            { label: 'Registered Paddock Pass Loyalty Members', value: String(loyaltyCount) },
            ...(storedProfile?.verifiedSocialFollowers !== null &&
            storedProfile?.verifiedSocialFollowers !== undefined
              ? [
                  {
                    label: 'Verified Social Media Audience',
                    value: String(storedProfile.verifiedSocialFollowers),
                  },
                ]
              : []),
          ],
        },
        {
          heading: '7. Partnership Proposals & Open Collaboration Categories',
          paragraphs: [
            storedProfile?.partnershipProposals ||
              'Custom brand activations, specialty roaster collaborations, simulator hardware showcases, sustainability pilots, and formal licensing enquiries.',
          ],
          bullets: [
            ...openOpportunities.map(
              (o) => `[PROSPECTIVE OPPORTUNITY - ${o.category}] ${o.title}: ${o.subtitle}`
            ),
            ...confirmedPartners.map(
              (o) =>
                `[CONFIRMED PARTNER - ${o.category}] ${o.title}${o.partnerName ? ` (${o.partnerName})` : ''}: ${o.subtitle}`
            ),
          ],
        },
        {
          heading: '8. Evidence-Based Sustainability & Community Commitments',
          bullets:
            sustainabilityInitiatives.length > 0
              ? sustainabilityInitiatives.map(
                  (s) =>
                    `${s.title} (${s.metricLabel}: ${s.metricValue}) - Basis: ${s.evidenceBasis}`
                )
              : ['Operational waste reduction, reusable cup incentives, and community road-safety awareness workshops.'],
        },
        {
          heading: '9. Corporate Contact & Licensing Desk',
          keyValues: [
            {
              label: 'Corporate Partnerships',
              value: storedProfile?.corporateEmail || 'partnerships@apexpaddock.ro',
            },
            {
              label: 'Licensing & FIA / Motorsport Relations',
              value: storedProfile?.licensingEmail || 'licensing@apexpaddock.ro',
            },
            {
              label: 'Media & Press Desk',
              value: storedProfile?.pressEmail || 'press@apexpaddock.ro',
            },
            {
              label: 'Executive Telephone',
              value: storedProfile?.corporatePhone || '+40 241 550 911',
            },
            {
              label: 'Registered Office',
              value: storedProfile?.headquartersAddress || 'Bulevardul Tomis 65, Constanta, Romania',
            },
          ],
        },
      ],
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="APEX-Paddock-Corporate-Media-Kit.pdf"',
        'Content-Length': String(pdfBuffer.length),
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[GET /api/v1/corporate/media-kit]', err);
    return NextResponse.json({ error: 'Failed to generate PDF media kit.' }, { status: 500 });
  }
}
