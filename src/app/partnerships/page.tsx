'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  BarChart3,
  Building2,
  CheckCircle2,
  Compass,
  Download,
  FileText,
  Globe,
  Handshake,
  Leaf,
  Mail,
  MapPin,
  Paperclip,
  Phone,
  Send,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';

const CATEGORY_LABELS: Record<string, string> = {
  MOTORSPORT_ORG: 'Motorsport Organizations',
  FIA_INITIATIVE: 'FIA-Related Initiatives (Road Safety & Grassroots)',
  F1_LICENSING: 'Formula 1 Licensing Enquiries',
  EVENT_ORGANIZER: 'Racing Event Organizers',
  COFFEE_BEVERAGE: 'Coffee & Beverage Brands',
  TECHNOLOGY: 'Technology Companies',
  AUTOMOTIVE: 'Automotive Companies',
  SUSTAINABILITY: 'Sustainability Organizations',
  LOCAL_BUSINESS: 'Local Business Partners',
};

const ORG_TYPES = [
  'Motorsport Federation / Club',
  'Commercial Rights / Licensing Representative',
  'Automotive Manufacturer / Dealership Group',
  'Specialty Coffee Roaster / Beverage Producer',
  'Technology / Simulator Hardware Enterprise',
  'Event Promoter / Corporate Agency',
  'Sustainability NGO / Educational Organization',
  'Local Supplier / Regional Business',
];

const BUDGET_RANGES = [
  'Exploratory / Non-Monetary Community Collaboration',
  'Under 25,000 RON (Pilot / Single Event Activation)',
  '25,000 – 100,000 RON (Seasonal Venue Program)',
  '100,000 – 250,000 RON (Multi-Venue Annual Partnership)',
  '250,000+ RON (Strategic / Licensing / Flagship Co-Build)',
];

export default function CorporatePartnershipsPage() {
  const [profile, setProfile] = useState<any | null>(null);
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [verifiedImpact, setVerifiedImpact] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN_OPPORTUNITY' | 'CONFIRMED_PARTNER'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // Partnership Application Form state
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organizationType, setOrganizationType] = useState(ORG_TYPES[0]);
  const [partnershipCategory, setPartnershipCategory] = useState('CORPORATE_DEFAULT');
  const [selectedOppCat, setSelectedOppCat] = useState('TECHNOLOGY');
  const [proposedCollab, setProposedCollab] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState(BUDGET_RANGES[1]);
  const [message, setMessage] = useState('');

  // Presentation upload state
  const [uploading, setUploading] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    ok: boolean;
    text: string;
    referenceCode?: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/v1/partnerships', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          setProfile(data.profile || null);
          setOpportunities(data.opportunities || []);
          setVerifiedImpact(data.verifiedImpact || null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const confirmedCount = useMemo(
    () => opportunities.filter((o) => o.collaborationStatus === 'CONFIRMED_PARTNER').length,
    [opportunities]
  );
  const openCount = useMemo(
    () => opportunities.filter((o) => o.collaborationStatus !== 'CONFIRMED_PARTNER').length,
    [opportunities]
  );

  const filteredOpportunities = useMemo(() => {
    return opportunities.filter((o) => {
      if (statusFilter === 'CONFIRMED_PARTNER' && o.collaborationStatus !== 'CONFIRMED_PARTNER') {
        return false;
      }
      if (statusFilter === 'OPEN_OPPORTUNITY' && o.collaborationStatus === 'CONFIRMED_PARTNER') {
        return false;
      }
      if (categoryFilter !== 'ALL' && o.category !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [opportunities, statusFilter, categoryFilter]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/v1/corporate-upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || 'Document upload failed.');
        setAttachmentUrl(null);
        setAttachmentName(null);
      } else {
        setAttachmentUrl(data.url);
        setAttachmentName(data.originalName || file.name);
      }
    } catch {
      setUploadError('Network error while uploading presentation.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitResult(null);

    try {
      const res = await fetch('/api/v1/partnerships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          contactPerson,
          businessEmail,
          phone: phone || undefined,
          organizationType,
          partnershipCategory:
            partnershipCategory !== 'CORPORATE_DEFAULT' ? partnershipCategory : selectedOppCat,
          proposedCollab,
          estimatedBudget,
          message,
          attachmentUrl: attachmentUrl || undefined,
          attachmentName: attachmentName || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitResult({
          ok: false,
          text: data.error || 'Could not submit partnership application.',
        });
      } else {
        setSubmitResult({
          ok: true,
          referenceCode: data.application?.referenceCode,
          text: `Partnership proposal registered under reference ${data.application?.referenceCode}. Our Corporate Relations team will respond via ${businessEmail}.`,
        });
        setProposedCollab('');
        setMessage('');
        setAttachmentUrl(null);
        setAttachmentName(null);
      }
    } catch {
      setSubmitResult({
        ok: false,
        text: 'Network error while submitting partnership application.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-16">
        {/* 1. EXECUTIVE HERO & MEDIA KIT DOWNLOAD */}
        <section className="rounded-3xl bg-gradient-to-br from-zinc-900 via-[#0b0b12] to-black border border-white/15 p-8 sm:p-12 space-y-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-racing-red via-white/60 to-racing-red" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-racing-red/15 border border-racing-red/40 text-racing-red font-orbitron text-xs font-bold uppercase tracking-widest">
                <Handshake size={14} />
                <span>Corporate Relations &amp; Strategic Alliances</span>
              </div>

              <h1 className="font-orbitron text-3xl sm:text-5xl font-black uppercase tracking-tight leading-tight">
                {profile?.brandName || 'APEX Paddock Hospitality Group'}
              </h1>

              <p className="text-sm sm:text-base text-white/75 max-w-3xl leading-relaxed">
                {profile?.overview ||
                  'APEX Paddock Café & Bistro is an independently operated specialty coffee roastery, all-day contemporary bistro, and motorsport culture hospitality group based in Romania.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="/api/v1/corporate/media-kit"
                  download="APEX-Paddock-Corporate-Media-Kit.pdf"
                  className="px-6 py-3.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center gap-2 shadow-[0_0_26px_rgba(225,6,0,0.35)]"
                >
                  <Download size={15} />
                  <span>Download Corporate Media Kit (PDF)</span>
                </a>
                <a
                  href="#apply-partnership"
                  className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-orbitron text-xs font-bold uppercase tracking-widest"
                >
                  Submit Partnership Proposal
                </a>
                <Link
                  href="/sustainability"
                  className="px-5 py-3.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/35 text-emerald-200 font-orbitron text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                >
                  <Leaf size={14} />
                  <span>Sustainability &amp; Road Safety</span>
                </Link>
              </div>
            </div>

            {/* Corporate Quick Credentials Card */}
            <div className="lg:col-span-4 rounded-2xl bg-black/70 border border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="font-mono text-[11px] uppercase text-racing-red font-bold">
                  CORPORATE DOSSIER
                </span>
                <span className="font-mono text-[11px] text-white/50">
                  v{profile?.mediaKitVersion || '2026.1'}
                </span>
              </div>
              <dl className="space-y-2.5 text-xs">
                <div>
                  <dt className="text-white/45 font-mono uppercase text-[10px]">Operating Entity</dt>
                  <dd className="font-semibold text-white">
                    {profile?.legalEntityName || 'APEX Paddock Hospitality S.R.L.'}
                  </dd>
                </div>
                <div>
                  <dt className="text-white/45 font-mono uppercase text-[10px]">Headquarters</dt>
                  <dd className="text-white/80">
                    {profile?.headquartersAddress || 'Bulevardul Tomis 65, Constanța, România'}
                  </dd>
                </div>
                <div>
                  <dt className="text-white/45 font-mono uppercase text-[10px]">Partnerships Desk</dt>
                  <dd className="font-mono text-white">
                    {profile?.corporateEmail || 'partnerships@apexpaddock.ro'}
                  </dd>
                </div>
                <div>
                  <dt className="text-white/45 font-mono uppercase text-[10px]">Licensing &amp; Institutional</dt>
                  <dd className="font-mono text-white">
                    {profile?.licensingEmail || 'licensing@apexpaddock.ro'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Mandatory Legal & Brand Compliance Notice */}
          <div className="rounded-2xl bg-black/80 border border-white/15 p-4 sm:p-5 flex items-start gap-3.5 text-xs text-white/70">
            <ShieldAlert size={18} className="text-racing-red shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-orbitron text-[11px] font-bold uppercase text-white tracking-wider">
                Independent Operation &amp; Trademark Compliance Statement
              </div>
              <p className="leading-relaxed">
                {profile?.legalDisclaimer ||
                  'APEX Paddock Café & Bistro is an independently owned and operated hospitality business. We do not claim any official affiliation, endorsement, sponsorship, or license from Formula 1, Formula One Licensing B.V., the Fédération Internationale de l’Automobile (FIA), or any championship constructor unless formally established by written agreement.'}
              </p>
            </div>
          </div>
        </section>

        {/* 2. VISION, MISSION, BUSINESS CONCEPT & EXPANSION */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <article className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-3">
            <span className="font-mono text-[11px] text-racing-red uppercase">01 • VISION &amp; MISSION</span>
            <h2 className="font-orbitron text-lg font-bold uppercase">Corporate Vision</h2>
            <p className="text-xs text-white/70 leading-relaxed">
              {profile?.vision ||
                'Establish Eastern Europe’s benchmark specialty coffee and motorsport culture hospitality destinations powered by verifiable quality, sustainable operations, and community road-safety engagement.'}
            </p>
            <div className="pt-3 border-t border-white/10">
              <h3 className="font-orbitron text-xs font-bold uppercase text-white/85">Mission</h3>
              <p className="text-xs text-white/65 mt-1 leading-relaxed">
                {profile?.mission ||
                  'Deliver precision specialty coffee extraction, scratch culinary craft, and immersive race-day social hospitality while operating transparently and responsibly.'}
              </p>
            </div>
          </article>

          <article className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-3">
            <span className="font-mono text-[11px] text-racing-red uppercase">02 • CONCEPT &amp; MOTORSPORT DNA</span>
            <h2 className="font-orbitron text-lg font-bold uppercase">Business Concept</h2>
            <p className="text-xs text-white/70 leading-relaxed">
              {profile?.businessConcept ||
                'Hybrid specialty roastery café, contemporary bistro kitchen, simulator lounge, and curated watch-party hospitality venue.'}
            </p>
            <div className="pt-3 border-t border-white/10">
              <h3 className="font-orbitron text-xs font-bold uppercase text-white/85">
                Motorsport Connection
              </h3>
              <p className="text-xs text-white/65 mt-1 leading-relaxed">
                {profile?.motorsportConnection ||
                  'Inspired by race engineering discipline, telemetry precision, and spectator camaraderie — built entirely on original creative direction.'}
              </p>
            </div>
          </article>

          <article className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-3">
            <span className="font-mono text-[11px] text-racing-red uppercase">03 • OPERATIONS &amp; EXPANSION</span>
            <h2 className="font-orbitron text-lg font-bold uppercase">Current &amp; Future Footprint</h2>
            <p className="text-xs text-white/70 leading-relaxed">
              {profile?.currentOperations ||
                'Active multi-location café and bistro operations in Constanța and București with unified digital administration.'}
            </p>
            <div className="pt-3 border-t border-white/10">
              <h3 className="font-orbitron text-xs font-bold uppercase text-white/85">
                Expansion Strategy
              </h3>
              <p className="text-xs text-white/65 mt-1 leading-relaxed">
                {profile?.expansionStrategy ||
                  'Phased rollout into key urban and university centers across Romania and Central-Eastern Europe alongside strategic brand and hardware partners.'}
              </p>
            </div>
          </article>
        </section>

        {/* Active Locations Strip from Live DB */}
        {verifiedImpact?.locations?.length > 0 && (
          <section className="rounded-3xl bg-zinc-900/75 border border-white/10 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono text-xs text-racing-red uppercase">LIVE OPERATING FOOTPRINT</span>
                <h2 className="font-orbitron text-xl font-black uppercase mt-0.5">
                  Active Hospitality Venues ({verifiedImpact.locations.length})
                </h2>
              </div>
              <Link
                href="/reservations"
                className="text-xs font-orbitron uppercase text-racing-red hover:underline"
              >
                Inspect Venue Floor Plans →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {verifiedImpact.locations.map((loc: any) => (
                <div
                  key={loc.id}
                  className="p-4 rounded-2xl bg-black/50 border border-white/10 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="font-orbitron text-sm font-bold uppercase text-white flex items-center gap-2">
                      <MapPin size={14} className="text-racing-red" />
                      <span>{loc.name}</span>
                    </div>
                    <p className="text-xs text-white/60 pl-5">
                      {loc.address}, {loc.city}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/10 font-mono text-[10px] uppercase text-white/80 shrink-0">
                    {loc.type}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. VERIFIED IMPACT & ANALYTICS (100% REAL DATABASE METRICS ONLY) */}
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-xs text-racing-red uppercase tracking-widest">
                <BarChart3 size={14} />
                <span>VERIFIED PLATFORM TELEMETRY • ZERO ESTIMATED FIGURES</span>
              </div>
              <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase mt-1">
                Corporate Impact &amp; Verified Statistics
              </h2>
              <p className="text-xs text-white/60 mt-1 max-w-2xl">
                Every indicator below is computed live from verified transactional records in our application database. No unverified audience projections or external claims are displayed.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                label: 'Verified Guest Visits',
                value: loading ? '...' : verifiedImpact?.verifiedCustomerVisits ?? 0,
                note: 'Recorded orders, table bookings & event seats',
                icon: Users,
              },
              {
                label: 'Table Reservations',
                value: loading ? '...' : verifiedImpact?.verifiedReservations ?? 0,
                note: 'Confirmed & active venue table bookings',
                icon: Building2,
              },
              {
                label: 'Completed & Active Orders',
                value: loading ? '...' : verifiedImpact?.verifiedOrders ?? 0,
                note: 'Non-cancelled dine-in & order-ahead tickets',
                icon: TrendingUp,
              },
              {
                label: 'Events Hosted',
                value: loading ? '...' : verifiedImpact?.eventsHosted ?? 0,
                note: `${verifiedImpact?.eventAttendeesConfirmed ?? 0} confirmed guest seats`,
                icon: Compass,
              },
              {
                label: 'Paddock Pass Members',
                value: loading ? '...' : verifiedImpact?.loyaltyMembers ?? 0,
                note: 'Enrolled digital loyalty cardholders',
                icon: CheckCircle2,
              },
              {
                label: 'Customer Retention',
                value: loading ? '...' : `${verifiedImpact?.customerRetentionPct ?? 0}%`,
                note: `${verifiedImpact?.repeatCustomers ?? 0} repeat guests of ${verifiedImpact?.uniqueCustomers ?? 0}`,
                icon: TrendingUp,
              },
              {
                label: 'Verified Social Reach',
                value:
                  profile?.verifiedSocialFollowers !== null &&
                  profile?.verifiedSocialFollowers !== undefined
                    ? profile.verifiedSocialFollowers.toLocaleString('en-US')
                    : 'Direct Opt-In',
                note:
                  profile?.socialReachNote ||
                  'Only verified opt-in Paddock Pass members reported unless audited',
                icon: Globe,
              },
              {
                label: 'Sustainability Programs',
                value: loading ? '...' : verifiedImpact?.sustainabilityInitiativesCount ?? 0,
                note: 'Published evidence-backed venue initiatives',
                icon: Leaf,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-zinc-900/85 border border-white/10 p-5 space-y-2"
              >
                <div className="flex items-center justify-between text-white/50">
                  <span className="font-mono text-[10px] uppercase">{stat.label}</span>
                  <stat.icon size={15} className="text-racing-red" />
                </div>
                <div className="font-orbitron text-2xl sm:text-3xl font-black text-white">
                  {stat.value}
                </div>
                <p className="text-[11px] text-white/50 leading-snug">{stat.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. PARTNERSHIP OPPORTUNITIES (9 CATEGORIES — OPEN VS CONFIRMED CLEARLY SEPARATED) */}
        <section className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs text-racing-red uppercase tracking-widest">
                STRATEGIC COLLABORATION TRACKS
              </span>
              <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase mt-1">
                Partnership Opportunities &amp; Active Collaborations
              </h2>
              <p className="text-xs text-white/60 mt-1 max-w-2xl">
                We strictly distinguish prospective collaboration opportunities open for proposals from confirmed commercial or local supply partnerships.
              </p>
            </div>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                className={`px-3.5 py-2 rounded-xl font-orbitron text-xs font-bold uppercase cursor-pointer ${
                  statusFilter === 'ALL'
                    ? 'bg-racing-red text-white'
                    : 'bg-zinc-900 border border-white/10 text-white/65'
                }`}
              >
                All Tracks ({opportunities.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('OPEN_OPPORTUNITY')}
                className={`px-3.5 py-2 rounded-xl font-orbitron text-xs font-bold uppercase cursor-pointer ${
                  statusFilter === 'OPEN_OPPORTUNITY'
                    ? 'bg-amber-500 text-black'
                    : 'bg-zinc-900 border border-white/10 text-white/65'
                }`}
              >
                Open Opportunities ({openCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('CONFIRMED_PARTNER')}
                className={`px-3.5 py-2 rounded-xl font-orbitron text-xs font-bold uppercase cursor-pointer ${
                  statusFilter === 'CONFIRMED_PARTNER'
                    ? 'bg-emerald-500 text-black'
                    : 'bg-zinc-900 border border-white/10 text-white/65'
                }`}
              >
                Confirmed Supply Partners ({confirmedCount})
              </button>
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg font-mono text-[11px] uppercase cursor-pointer ${
                categoryFilter === 'ALL'
                  ? 'bg-white text-black font-bold'
                  : 'bg-zinc-900 border border-white/10 text-white/65 hover:text-white'
              }`}
            >
              All 9 Sectors
            </button>
            {Object.entries(CATEGORY_LABELS).map(([catKey, catLabel]) => (
              <button
                key={catKey}
                type="button"
                onClick={() => setCategoryFilter(catKey)}
                className={`px-3 py-1.5 rounded-lg font-mono text-[11px] uppercase cursor-pointer ${
                  categoryFilter === catKey
                    ? 'bg-white text-black font-bold'
                    : 'bg-zinc-900 border border-white/10 text-white/65 hover:text-white'
                }`}
              >
                {catLabel.split(' (')[0]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOpportunities.map((opp) => {
              const isConfirmed = opp.collaborationStatus === 'CONFIRMED_PARTNER';
              return (
                <article
                  key={opp.id}
                  className={`rounded-3xl p-6 border flex flex-col justify-between space-y-5 ${
                    isConfirmed
                      ? 'bg-emerald-950/20 border-emerald-500/40'
                      : 'bg-zinc-900/85 border-white/10 hover:border-racing-red/45'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-full font-orbitron text-[9px] font-bold uppercase tracking-wider ${
                          isConfirmed
                            ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                            : 'bg-amber-500/15 border border-amber-400/40 text-amber-200'
                        }`}
                      >
                        {isConfirmed
                          ? '● Confirmed Supply Partner'
                          : '○ Prospective Opportunity — Open'}
                      </span>
                    </div>

                    <div className="font-mono text-[10px] uppercase text-racing-red">
                      {CATEGORY_LABELS[opp.category] || opp.category}
                    </div>

                    <h3 className="font-orbitron text-base font-bold uppercase text-white leading-snug">
                      {opp.title}
                    </h3>
                    <p className="text-xs text-white/80 font-medium">{opp.subtitle}</p>
                    <p className="text-xs text-white/60 leading-relaxed">{opp.description}</p>

                    {isConfirmed && opp.partnerName && (
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-200 font-mono">
                        Active Partner Scope: {opp.partnerName}
                      </div>
                    )}

                    <div className="pt-2 border-t border-white/10">
                      <div className="font-mono text-[10px] uppercase text-white/45 mb-1.5">
                        Collaboration Scope &amp; Deliverables
                      </div>
                      <ul className="space-y-1 text-[11px] text-white/70">
                        {String(opp.deliverables || '')
                          .split('\n')
                          .filter(Boolean)
                          .map((line, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-racing-red">•</span>
                              <span>{line.replace(/^[-•]\s*/, '')}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  </div>

                  <a
                    href="#apply-partnership"
                    onClick={() => {
                      setPartnershipCategory(opp.category);
                      setSelectedOppCat(opp.category);
                      setProposedCollab(`Proposal regarding: ${opp.title}`);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-racing-red border border-white/15 hover:border-racing-red text-center font-orbitron text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    Submit Proposal for This Track
                  </a>
                </article>
              );
            })}
          </div>
        </section>

        {/* 5. CORPORATE MEDIA KIT OVERVIEW + PARTNERSHIP APPLICATION FORM */}
        <section
          id="apply-partnership"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start scroll-mt-28"
        >
          {/* Left: Media Kit Contents & Direct Contacts */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 sm:p-7 space-y-5">
              <div className="flex items-center gap-2.5 text-racing-red">
                <FileText size={20} />
                <span className="font-orbitron text-sm font-black uppercase">
                  Downloadable PDF Media Kit
                </span>
              </div>
              <p className="text-xs text-white/65 leading-relaxed">
                Generated dynamically from our live corporate profile and verified database metrics. Administrators can update every section directly in the Admin Partnerships console.
              </p>

              <ul className="space-y-2 text-xs text-white/75">
                {[
                  '1. Brand Identity & Company Introduction',
                  '2. Corporate Mission & Long-Term Vision',
                  '3. Multi-Format Business Model & Motorsport Inspiration',
                  '4. Target Audience & Community Marketing Strategy',
                  '5. Current Locations (Constanța & București) & Expansion',
                  '6. Verified Database Operational Indicators',
                  '7. Partnership Proposals (Open vs. Confirmed)',
                  '8. Evidence-Based Sustainability & Road Safety',
                  '9. Corporate, Licensing & Press Contact Details',
                ].map((sec) => (
                  <li key={sec} className="flex items-center gap-2">
                    <CheckCircle2 size={13} className="text-racing-red shrink-0" />
                    <span>{sec}</span>
                  </li>
                ))}
              </ul>

              <a
                href="/api/v1/corporate/media-kit"
                download="APEX-Paddock-Corporate-Media-Kit.pdf"
                className="w-full py-3.5 px-5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center justify-center gap-2"
              >
                <Download size={15} />
                <span>Download PDF Media Kit</span>
              </a>
            </div>

            <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-6 space-y-4">
              <h3 className="font-orbitron text-sm font-bold uppercase text-white">
                Direct Corporate Desks
              </h3>
              <ul className="space-y-3 text-xs text-white/75">
                <li className="flex items-center gap-2.5">
                  <Mail size={15} className="text-racing-red shrink-0" />
                  <span>Partnerships: {profile?.corporateEmail || 'partnerships@apexpaddock.ro'}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail size={15} className="text-racing-red shrink-0" />
                  <span>Licensing / FIA Relations: {profile?.licensingEmail || 'licensing@apexpaddock.ro'}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail size={15} className="text-racing-red shrink-0" />
                  <span>Press &amp; Media: {profile?.pressEmail || 'press@apexpaddock.ro'}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone size={15} className="text-racing-red shrink-0" />
                  <span>Executive Line: {profile?.corporatePhone || '+40 241 550 911'}</span>
                </li>
              </ul>
              <Link
                href="/contact"
                className="inline-block text-xs font-orbitron uppercase text-racing-red hover:underline pt-1"
              >
                Need Supplier, Media, or Event Routing? Open Corporate Contact Center →
              </Link>
            </div>
          </div>

          {/* Right: Partnership Application Form */}
          <form
            onSubmit={handleSubmitApplication}
            className="lg:col-span-7 rounded-3xl bg-zinc-900/90 border border-white/15 p-6 sm:p-8 space-y-5"
          >
            <div>
              <span className="font-mono text-xs uppercase text-racing-red">
                FORMAL PARTNERSHIP INTAKE
              </span>
              <h2 className="font-orbitron text-2xl font-black uppercase mt-1">
                Partnership Application System
              </h2>
              <p className="text-xs text-white/60 mt-1">
                Submit a commercial collaboration, hardware showcase, roastery co-brand, road-safety initiative, or formal licensing proposal. All submissions are saved securely in our corporate pipeline.
              </p>
            </div>

            {submitResult && (
              <div
                role="alert"
                className={`p-4 rounded-2xl border text-xs flex items-start gap-2.5 ${
                  submitResult.ok
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                    : 'bg-red-500/15 border-red-500/40 text-red-200'
                }`}
              >
                {submitResult.ok ? (
                  <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                )}
                <span>{submitResult.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pa-company" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Company / Organization Name *
                </label>
                <input
                  id="pa-company"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g., Alpine Simulators Europe S.R.L."
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="pa-person" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Contact Person &amp; Title *
                </label>
                <input
                  id="pa-person"
                  type="text"
                  required
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="e.g., Elena Dumitrescu — Head of Partnerships"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pa-email" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Business Email *
                </label>
                <input
                  id="pa-email"
                  type="email"
                  required
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder="name@organization.com"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="pa-phone" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Direct Phone
                </label>
                <input
                  id="pa-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+40 722 000 000"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pa-orgtype" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Organization Type *
                </label>
                <select
                  id="pa-orgtype"
                  value={organizationType}
                  onChange={(e) => setOrganizationType(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                >
                  {ORG_TYPES.map((ot) => (
                    <option key={ot} value={ot}>
                      {ot}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pa-cat" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Partnership Category *
                </label>
                <select
                  id="pa-cat"
                  value={
                    partnershipCategory !== 'CORPORATE_DEFAULT'
                      ? partnershipCategory
                      : selectedOppCat
                  }
                  onChange={(e) => {
                    setPartnershipCategory(e.target.value);
                    setSelectedOppCat(e.target.value);
                  }}
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pa-collab" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Proposed Collaboration Headline *
                </label>
                <input
                  id="pa-collab"
                  type="text"
                  required
                  minLength={5}
                  value={proposedCollab}
                  onChange={(e) => setProposedCollab(e.target.value)}
                  placeholder="e.g., 2026 Direct-Drive Rig Showcase & Tournament"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="pa-budget" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Estimated Collaboration Scope / Budget *
                </label>
                <select
                  id="pa-budget"
                  value={estimatedBudget}
                  onChange={(e) => setEstimatedBudget(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                >
                  {BUDGET_RANGES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="pa-message" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                Detailed Proposal &amp; Objectives *
              </label>
              <textarea
                id="pa-message"
                rows={4}
                required
                minLength={10}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Outline deliverables, target locations (Constanța / București), timeline, and brand compliance requirements..."
                className="w-full px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>

            {/* Presentation Attachment Upload */}
            <div className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-2">
              <label
                htmlFor="pa-attachment"
                className="flex items-center justify-between text-xs font-semibold uppercase text-white/85 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Paperclip size={14} className="text-racing-red" />
                  Company Presentation / Credentials Attachment (PDF, PPTX, DOCX, PNG, JPG — max 10 MB)
                </span>
              </label>
              <input
                id="pa-attachment"
                type="file"
                accept=".pdf,.pptx,.docx,.png,.jpg,.jpeg,.webp"
                onChange={handleFileUpload}
                className="block w-full text-xs text-white/70 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-white/10 file:text-white file:font-orbitron file:text-[11px] file:uppercase hover:file:bg-racing-red file:cursor-pointer"
              />
              {uploading && (
                <p className="text-[11px] font-mono text-amber-300">
                  Verifying file signature &amp; uploading presentation...
                </p>
              )}
              {attachmentName && attachmentUrl && (
                <p className="text-[11px] font-mono text-emerald-400">
                  ✓ Attached: {attachmentName}
                </p>
              )}
              {uploadError && (
                <p className="text-[11px] font-mono text-red-400">{uploadError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className="w-full min-h-[52px] py-4 px-6 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-50 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_24px_rgba(225,6,0,0.35)]"
            >
              <Send size={15} />
              <span>
                {submitting ? 'Registering Corporate Proposal...' : 'Submit Partnership Application'}
              </span>
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
