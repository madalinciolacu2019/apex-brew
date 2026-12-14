'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Handshake,
  Leaf,
  Mail,
  MessageSquarePlus,
  Paperclip,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';

const PIPELINE_STAGES = [
  'INBOUND',
  'QUALIFICATION',
  'PROPOSAL',
  'LEGAL_REVIEW',
  'ACTIVE_PARTNER',
  'CLOSED',
] as const;

const APP_STATUSES = [
  'NEW',
  'IN_REVIEW',
  'SHORTLISTED',
  'MEETING_SCHEDULED',
  'APPROVED',
  'DECLINED',
  'ARCHIVED',
] as const;

const SUSTAINABILITY_CATEGORIES = [
  'WASTE_REDUCTION',
  'REUSABLE_PACKAGING',
  'RESPONSIBLE_SOURCING',
  'ENERGY_EFFICIENCY',
  'COMMUNITY_PROJECTS',
  'ROAD_SAFETY_EDUCATION',
] as const;

export default function AdminPartnershipsPage() {
  const [activeTab, setActiveTab] = useState<
    'pipeline' | 'contacts' | 'mediakit' | 'opportunities' | 'sustainability'
  >('pipeline');

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Corporate data
  const [profile, setProfile] = useState<any | null>(null);
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [verifiedImpact, setVerifiedImpact] = useState<any | null>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [pipelineSummary, setPipelineSummary] = useState<any>({});
  const [contactSubmissions, setContactSubmissions] = useState<any[]>([]);
  const [sustainabilityList, setSustainabilityList] = useState<any[]>([]);

  // Selected application for communication log & status editing
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  const [appStatus, setAppStatus] = useState('IN_REVIEW');
  const [appStage, setAppStage] = useState('QUALIFICATION');
  const [appNotes, setAppNotes] = useState('');
  const [logChannel, setLogChannel] = useState<'EMAIL_OUTBOUND' | 'CALL_SUMMARY' | 'MEETING_NOTE' | 'INTERNAL_NOTE'>('EMAIL_OUTBOUND');
  const [logSubject, setLogSubject] = useState('');
  const [logSummary, setLogSummary] = useState('');

  // Contact filter
  const [contactCategoryFilter, setContactCategoryFilter] = useState('ALL');

  // New Sustainability Initiative form
  const [susCategory, setSusCategory] = useState<string>('WASTE_REDUCTION');
  const [susTitle, setSusTitle] = useState('');
  const [susSummary, setSusSummary] = useState('');
  const [susEvidence, setSusEvidence] = useState('');
  const [susMetricLabel, setSusMetricLabel] = useState('');
  const [susMetricValue, setSusMetricValue] = useState('');
  const [susTargetValue, setSusTargetValue] = useState('');
  const [susProgress, setSusProgress] = useState(75);
  const [susPeriod, setSusPeriod] = useState('2026 Operational Log');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [corpRes, susRes] = await Promise.all([
        fetch('/api/v1/partnerships?scope=admin', { cache: 'no-store' }),
        fetch('/api/v1/sustainability?scope=admin', { cache: 'no-store' }),
      ]);
      if (corpRes.ok) {
        const data = await corpRes.json();
        setProfile(data.profile || null);
        setOpportunities(data.opportunities || []);
        setVerifiedImpact(data.verifiedImpact || null);
        setApplications(data.applications || []);
        setPipelineSummary(data.pipelineSummary || {});
        setContactSubmissions(data.contactSubmissions || []);
        if (selectedApp) {
          const refreshed = (data.applications || []).find((a: any) => a.id === selectedApp.id);
          if (refreshed) setSelectedApp(refreshed);
        }
      }
      if (susRes.ok) {
        const susData = await susRes.json();
        setSustainabilityList(susData.initiatives || []);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedApp?.id]);

  useEffect(() => {
    loadAll();
  }, []);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4500);
  };

  const handleSelectApplication = (app: any) => {
    setSelectedApp(app);
    setAppStatus(app.status);
    setAppStage(app.pipelineStage);
    setAppNotes(app.internalNotes || '');
    setLogSubject('');
    setLogSummary('');
  };

  const handleUpdateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;

    const payload: Record<string, unknown> = {
      id: selectedApp.id,
      status: appStatus,
      pipelineStage: appStage,
      internalNotes: appNotes,
    };

    if (logSubject.trim() && logSummary.trim()) {
      payload.communicationLog = {
        channel: logChannel,
        subject: logSubject.trim(),
        summary: logSummary.trim(),
      };
    }

    const res = await fetch('/api/v1/partnerships', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const json = await res.json();
      setSelectedApp(json.application);
      setLogSubject('');
      setLogSummary('');
      showToast(`Updated application ${selectedApp.referenceCode}.`);
      await loadAll();
    }
  };

  const handleUpdateContact = async (id: string, status: string, internalNotes?: string) => {
    const res = await fetch('/api/v1/contact', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status, internalNotes }),
    });
    if (res.ok) {
      showToast('Contact submission status updated.');
      await loadAll();
    }
  };

  const handleSaveCorporateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    const res = await fetch('/api/v1/partnerships', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'profile',
        ...profile,
        verifiedSocialFollowers:
          profile.verifiedSocialFollowers === '' || profile.verifiedSocialFollowers === null
            ? null
            : Number(profile.verifiedSocialFollowers),
      }),
    });

    const data = await res.json();
    if (res.ok) {
      setProfile(data.profile);
      showToast('Corporate Profile & PDF Media Kit content updated!');
    } else {
      showToast(data.error || 'Could not update corporate profile.');
    }
  };

  const handleUpdateOpportunityStatus = async (
    opp: any,
    collaborationStatus: string,
    partnerName?: string
  ) => {
    const res = await fetch('/api/v1/partnerships', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'opportunity',
        id: opp.id,
        category: opp.category,
        title: opp.title,
        subtitle: opp.subtitle,
        description: opp.description,
        deliverables: opp.deliverables,
        collaborationStatus,
        partnerName: partnerName ?? opp.partnerName ?? undefined,
        isActive: opp.isActive,
      }),
    });
    if (res.ok) {
      showToast(`Updated "${opp.title}" status to ${collaborationStatus}.`);
      await loadAll();
    }
  };

  const handleCreateSustainability = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/sustainability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: susCategory,
        title: susTitle,
        summary: susSummary,
        evidenceBasis: susEvidence,
        metricLabel: susMetricLabel,
        metricValue: susMetricValue,
        targetValue: susTargetValue || undefined,
        progressPct: Number(susProgress),
        status: 'ACTIVE',
        reportPeriod: susPeriod,
        isPublished: true,
      }),
    });
    if (res.ok) {
      showToast('Published new evidence-based sustainability initiative.');
      setSusTitle('');
      setSusSummary('');
      setSusEvidence('');
      setSusMetricLabel('');
      setSusMetricValue('');
      setSusTargetValue('');
      await loadAll();
    }
  };

  const handleToggleSustainability = async (item: any) => {
    await fetch('/api/v1/sustainability', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...item,
        isPublished: !item.isPublished,
      }),
    });
    await loadAll();
  };

  const handleDeleteSustainability = async (id: string) => {
    await fetch(`/api/v1/sustainability?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await loadAll();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase text-racing-red">
            CORPORATE PARTNERSHIPS &amp; FIA / LICENSING RELATIONS
          </span>
          <h1 className="font-orbitron text-2xl font-black uppercase mt-1">
            Partnerships, Media Kit &amp; Sustainability Console
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/v1/corporate/media-kit"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase inline-flex items-center gap-1.5"
          >
            <Download size={13} />
            <span>Preview PDF Media Kit</span>
          </a>
          <a
            href="/api/v1/partnerships?scope=export&format=csv"
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 font-orbitron text-xs font-bold uppercase inline-flex items-center gap-1.5"
          >
            <BarChart3 size={13} className="text-racing-red" />
            <span>Export Impact &amp; Pipeline CSV</span>
          </a>
          <button
            type="button"
            onClick={loadAll}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-orbitron uppercase inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className="text-racing-red" />
            Sync
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 size={15} />
          <span>{notice}</span>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'pipeline', label: `Applications & Pipeline (${applications.length})`, icon: Handshake },
          { id: 'contacts', label: `Contact Enquiries (${contactSubmissions.length})`, icon: Mail },
          { id: 'mediakit', label: 'Company Profile & PDF Media Kit', icon: FileText },
          { id: 'opportunities', label: `Tracks & Verified Stats (${opportunities.length})`, icon: Building2 },
          { id: 'sustainability', label: `Sustainability Reports (${sustainabilityList.length})`, icon: Leaf },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase inline-flex items-center gap-2 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-racing-red text-white shadow-[0_0_18px_rgba(225,6,0,0.3)]'
                : 'bg-zinc-900 border border-white/10 text-white/65 hover:text-white'
            }`}
          >
            <tab.icon size={14} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 rounded-3xl bg-zinc-900/60 animate-pulse" />
      ) : (
        <>
          {/* TAB 1: PARTNERSHIP PIPELINE & APPLICATIONS */}
          {activeTab === 'pipeline' && (
            <div className="space-y-6">
              {/* Pipeline Stage Counters */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {PIPELINE_STAGES.map((stage) => (
                  <div
                    key={stage}
                    className="p-4 rounded-2xl bg-zinc-900/85 border border-white/10 text-center"
                  >
                    <div className="font-mono text-[10px] text-white/50 uppercase">
                      {stage.replace('_', ' ')}
                    </div>
                    <div className="font-orbitron text-2xl font-black text-white mt-1">
                      {pipelineSummary[stage] ?? 0}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Applications List */}
                <div className="lg:col-span-6 rounded-3xl bg-zinc-900/85 border border-white/10 p-5 space-y-3">
                  <h2 className="font-orbitron text-sm font-bold uppercase">
                    Submitted Partnership Applications
                  </h2>
                  {applications.length === 0 ? (
                    <p className="text-xs text-white/50 py-8 text-center">
                      No partnership applications submitted yet. Submit one on /partnerships to test the pipeline.
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                      {applications.map((app) => {
                        const selected = selectedApp?.id === app.id;
                        return (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => handleSelectApplication(app)}
                            className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                              selected
                                ? 'bg-racing-red/15 border-racing-red text-white'
                                : 'bg-black/50 border-white/10 text-white/80 hover:border-white/25'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[11px] text-racing-red font-bold">
                                {app.referenceCode} • {app.partnershipCategory}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white/10 font-mono text-[10px] uppercase">
                                {app.pipelineStage} / {app.status}
                              </span>
                            </div>
                            <div className="font-orbitron text-sm font-bold uppercase mt-1">
                              {app.companyName}
                            </div>
                            <div className="text-xs text-white/60 mt-0.5">
                              {app.contactPerson} ({app.businessEmail}) • {app.estimatedBudget}
                            </div>
                            <p className="text-xs text-white/75 mt-1.5 truncate">
                              {app.proposedCollab}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Selected Application Detail, Status, Internal Notes & Communication History */}
                <div className="lg:col-span-6 rounded-3xl bg-zinc-900/90 border border-white/10 p-6 space-y-5">
                  {!selectedApp ? (
                    <p className="text-xs text-white/50 py-12 text-center">
                      Select an application from the pipeline list to review attachments, update pipeline stage, contact the applicant, and log communications.
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                        <div>
                          <span className="font-mono text-xs text-racing-red">
                            {selectedApp.referenceCode} • {selectedApp.organizationType}
                          </span>
                          <h3 className="font-orbitron text-lg font-black uppercase">
                            {selectedApp.companyName}
                          </h3>
                          <p className="text-xs text-white/65">
                            Contact: {selectedApp.contactPerson} • {selectedApp.businessEmail}
                            {selectedApp.phone ? ` • ${selectedApp.phone}` : ''}
                          </p>
                        </div>

                        <a
                          href={`mailto:${selectedApp.businessEmail}?subject=${encodeURIComponent(
                            `APEX Paddock Partnership Proposal (${selectedApp.referenceCode})`
                          )}`}
                          className="px-3.5 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[11px] font-bold uppercase inline-flex items-center gap-1.5"
                        >
                          <Mail size={13} />
                          Email Applicant
                        </a>
                      </div>

                      <div className="p-4 rounded-2xl bg-black/50 border border-white/10 text-xs space-y-2">
                        <div className="font-semibold text-white">
                          Proposed Collaboration: {selectedApp.proposedCollab}
                        </div>
                        <div className="font-mono text-[11px] text-amber-300">
                          Budget Scope: {selectedApp.estimatedBudget}
                        </div>
                        <p className="text-white/75 leading-relaxed whitespace-pre-line">
                          {selectedApp.message}
                        </p>
                        {selectedApp.attachmentUrl && (
                          <a
                            href={selectedApp.attachmentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-emerald-400 hover:underline font-mono pt-1"
                          >
                            <Paperclip size={13} />
                            <span>
                              Open Attachment: {selectedApp.attachmentName || 'Presentation'}
                            </span>
                            <ExternalLink size={11} />
                          </a>
                        )}
                      </div>

                      <form onSubmit={handleUpdateApplication} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="ap-status" className="block text-[11px] uppercase text-white/65 mb-1">
                              Application Status
                            </label>
                            <select
                              id="ap-status"
                              value={appStatus}
                              onChange={(e) => setAppStatus(e.target.value)}
                              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                            >
                              {APP_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label htmlFor="ap-stage" className="block text-[11px] uppercase text-white/65 mb-1">
                              Pipeline Stage
                            </label>
                            <select
                              id="ap-stage"
                              value={appStage}
                              onChange={(e) => setAppStage(e.target.value)}
                              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                            >
                              {PIPELINE_STAGES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label htmlFor="ap-notes" className="block text-[11px] uppercase text-white/65 mb-1">
                            Internal Executive Notes
                          </label>
                          <textarea
                            id="ap-notes"
                            rows={2}
                            value={appNotes}
                            onChange={(e) => setAppNotes(e.target.value)}
                            placeholder="Internal due-diligence, legal checks, venue fit..."
                            className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                          />
                        </div>

                        {/* Add Communication Log Entry */}
                        <div className="p-4 rounded-2xl bg-black/45 border border-white/10 space-y-3">
                          <div className="font-orbitron text-xs font-bold uppercase flex items-center gap-1.5 text-racing-red">
                            <MessageSquarePlus size={14} />
                            <span>Log Communication Entry (Optional)</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <select
                              aria-label="Communication channel"
                              value={logChannel}
                              onChange={(e) => setLogChannel(e.target.value as any)}
                              className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-white/15 text-xs text-white"
                            >
                              <option value="EMAIL_OUTBOUND">Outbound Email</option>
                              <option value="CALL_SUMMARY">Call Summary</option>
                              <option value="MEETING_NOTE">Meeting Note</option>
                              <option value="INTERNAL_NOTE">Internal Memo</option>
                            </select>
                            <input
                              type="text"
                              value={logSubject}
                              onChange={(e) => setLogSubject(e.target.value)}
                              placeholder="Subject / Touchpoint..."
                              className="sm:col-span-2 min-h-[40px] px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/15 text-xs text-white"
                            />
                          </div>
                          <textarea
                            rows={2}
                            value={logSummary}
                            onChange={(e) => setLogSummary(e.target.value)}
                            placeholder="Summary of discussion, next steps, or sent documents..."
                            className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/15 text-xs text-white"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase cursor-pointer inline-flex items-center justify-center gap-2"
                        >
                          <Save size={14} />
                          Save Status, Notes &amp; Communication Log
                        </button>
                      </form>

                      {/* Communication History Timeline */}
                      <div className="pt-3 border-t border-white/10 space-y-2.5">
                        <h4 className="font-orbitron text-xs font-bold uppercase text-white/70">
                          Communication History ({selectedApp.communications?.length || 0})
                        </h4>
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {(selectedApp.communications || []).map((log: any) => (
                            <div
                              key={log.id}
                              className="p-3 rounded-xl bg-black/50 border border-white/5 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between font-mono text-[10px] text-white/50">
                                <span className="text-racing-red">{log.channel}</span>
                                <span>
                                  {log.authorName} • {new Date(log.createdAt).toLocaleString('ro-RO')}
                                </span>
                              </div>
                              <div className="font-semibold text-white">{log.subject}</div>
                              <p className="text-white/70">{log.summary}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CATEGORIZED CORPORATE CONTACT SUBMISSIONS */}
          {activeTab === 'contacts' && (
            <div className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-orbitron text-sm font-bold uppercase">
                  Corporate &amp; Business Contact Submissions
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'ALL',
                    'GENERAL',
                    'CORPORATE_PARTNERSHIP',
                    'LICENSING',
                    'EVENT_COLLABORATION',
                    'MEDIA',
                    'SUPPLIER',
                  ].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setContactCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-lg font-mono text-[10px] uppercase cursor-pointer ${
                        contactCategoryFilter === cat
                          ? 'bg-racing-red text-white'
                          : 'bg-black/50 border border-white/10 text-white/65'
                      }`}
                    >
                      {cat.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {contactSubmissions
                  .filter(
                    (c) =>
                      contactCategoryFilter === 'ALL' || c.enquiryCategory === contactCategoryFilter
                  )
                  .map((c) => (
                    <div
                      key={c.id}
                      className="p-4 rounded-2xl bg-black/50 border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1 max-w-3xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-racing-red/20 text-racing-red font-mono text-[10px] uppercase font-bold">
                            {c.enquiryCategory}
                          </span>
                          <span className="font-orbitron font-bold text-white">{c.subject}</span>
                          <span className="font-mono text-[10px] text-white/45">
                            {new Date(c.createdAt).toLocaleString('ro-RO')}
                          </span>
                        </div>
                        <div className="text-white/80">
                          From: <strong>{c.name}</strong>
                          {c.companyName ? ` (${c.companyName})` : ''} — {c.email}
                          {c.phone ? ` • ${c.phone}` : ''}
                        </div>
                        <p className="text-white/65 leading-relaxed">{c.message}</p>
                        {c.attachmentUrl && (
                          <a
                            href={c.attachmentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-mono"
                          >
                            <Paperclip size={12} />
                            <span>{c.attachmentName || 'View Attachment'}</span>
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label="Update contact status"
                          value={c.status}
                          onChange={(e) => handleUpdateContact(c.id, e.target.value)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/15 font-mono text-xs text-white"
                        >
                          {['NEW', 'READ', 'IN_REVIEW', 'REPLIED', 'ARCHIVED'].map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <a
                          href={`mailto:${c.email}?subject=${encodeURIComponent(`Re: ${c.subject}`)}`}
                          className="px-3 py-2 rounded-xl bg-white/10 hover:bg-racing-red text-white font-orbitron text-[10px] font-bold uppercase"
                        >
                          Reply
                        </a>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 3: COMPANY PROFILE & PDF MEDIA KIT EDITOR */}
          {activeTab === 'mediakit' && profile && (
            <form
              onSubmit={handleSaveCorporateProfile}
              className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-orbitron text-base font-bold uppercase">
                    Corporate Profile &amp; Dynamic PDF Media Kit Generator
                  </h2>
                  <p className="text-xs text-white/55">
                    Every field below feeds both the public /partnerships presentation and the downloadable Corporate Media Kit PDF.
                  </p>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase inline-flex items-center gap-2 cursor-pointer"
                >
                  <Save size={14} />
                  Save Profile &amp; Rebuild PDF
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase text-white/70 mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    value={profile.brandName || ''}
                    onChange={(e) => setProfile({ ...profile, brandName: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-white/70 mb-1">Legal Entity *</label>
                  <input
                    type="text"
                    required
                    value={profile.legalEntityName || ''}
                    onChange={(e) => setProfile({ ...profile, legalEntityName: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-white/70 mb-1">Media Kit Version *</label>
                  <input
                    type="text"
                    required
                    value={profile.mediaKitVersion || '2026.1'}
                    onChange={(e) => setProfile({ ...profile, mediaKitVersion: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 font-mono text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase text-white/70 mb-1">Executive Tagline *</label>
                <input
                  type="text"
                  required
                  value={profile.tagline || ''}
                  onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { key: 'overview', label: 'Company Overview' },
                  { key: 'vision', label: 'Company Vision' },
                  { key: 'mission', label: 'Company Mission' },
                  { key: 'businessConcept', label: 'Business Model & Concept' },
                  { key: 'motorsportConnection', label: 'Motorsport Connection' },
                  { key: 'currentOperations', label: 'Current Operations' },
                  { key: 'expansionStrategy', label: 'Expansion Strategy' },
                  { key: 'targetAudience', label: 'Target Audience' },
                  { key: 'marketingStrategy', label: 'Marketing Strategy' },
                  { key: 'partnershipProposals', label: 'Partnership Proposals Summary' },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="block text-xs uppercase text-white/70 mb-1">
                      {field.label} *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={profile[field.key] || ''}
                      onChange={(e) => setProfile({ ...profile, [field.key]: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs uppercase text-white/70 mb-1">Partnerships Email *</label>
                  <input
                    type="email"
                    required
                    value={profile.corporateEmail || ''}
                    onChange={(e) => setProfile({ ...profile, corporateEmail: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-white/70 mb-1">Licensing Email *</label>
                  <input
                    type="email"
                    required
                    value={profile.licensingEmail || ''}
                    onChange={(e) => setProfile({ ...profile, licensingEmail: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-white/70 mb-1">Press Email *</label>
                  <input
                    type="email"
                    required
                    value={profile.pressEmail || ''}
                    onChange={(e) => setProfile({ ...profile, pressEmail: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-white/70 mb-1">Executive Phone *</label>
                  <input
                    type="text"
                    required
                    value={profile.corporatePhone || ''}
                    onChange={(e) => setProfile({ ...profile, corporatePhone: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase text-white/70 mb-1">
                    Headquarters Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={profile.headquartersAddress || ''}
                    onChange={(e) => setProfile({ ...profile, headquartersAddress: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-white/70 mb-1">
                    Audited Social Followers (Leave empty unless verified)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={profile.verifiedSocialFollowers ?? ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        verifiedSocialFollowers: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    placeholder="Unclaimed unless audited"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase text-racing-red font-bold mb-1">
                  Mandatory Legal &amp; Non-Affiliation Disclaimer *
                </label>
                <textarea
                  rows={3}
                  required
                  value={profile.legalDisclaimer || ''}
                  onChange={(e) => setProfile({ ...profile, legalDisclaimer: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-black/60 border border-racing-red/40 text-xs text-white"
                />
              </div>
            </form>
          )}

          {/* TAB 4: PARTNERSHIP TRACKS (OPEN VS CONFIRMED) & VERIFIED IMPACT STATS */}
          {activeTab === 'opportunities' && (
            <div className="space-y-6">
              {verifiedImpact && (
                <div className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-orbitron text-sm font-bold uppercase">
                      Live Database-Verified Impact Statistics (Read-Only Integrity)
                    </h2>
                    <a
                      href="/api/v1/partnerships?scope=export&format=csv"
                      className="text-xs font-orbitron uppercase text-racing-red hover:underline"
                    >
                      Download Verified CSV →
                    </a>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10">
                      <div className="font-mono text-[10px] text-white/50">VERIFIED VISITS</div>
                      <div className="font-orbitron text-xl font-black mt-0.5">
                        {verifiedImpact.verifiedCustomerVisits}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10">
                      <div className="font-mono text-[10px] text-white/50">ORDERS / BOOKINGS</div>
                      <div className="font-orbitron text-xl font-black mt-0.5">
                        {verifiedImpact.verifiedOrders} / {verifiedImpact.verifiedReservations}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10">
                      <div className="font-mono text-[10px] text-white/50">LOYALTY MEMBERS</div>
                      <div className="font-orbitron text-xl font-black text-racing-red mt-0.5">
                        {verifiedImpact.loyaltyMembers}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10">
                      <div className="font-mono text-[10px] text-white/50">RETENTION RATE</div>
                      <div className="font-orbitron text-xl font-black text-emerald-400 mt-0.5">
                        {verifiedImpact.customerRetentionPct}%
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
                <div>
                  <h2 className="font-orbitron text-sm font-bold uppercase">
                    Partnership Opportunity Sectors — Open vs. Confirmed Classification
                  </h2>
                  <p className="text-xs text-white/55 mt-0.5">
                    Only mark a track as CONFIRMED_PARTNER when a signed commercial or supply agreement exists.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {opportunities.map((opp) => (
                    <div
                      key={opp.id}
                      className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-racing-red uppercase">
                          {opp.category}
                        </span>
                        <select
                          aria-label={`Classification for ${opp.title}`}
                          value={opp.collaborationStatus}
                          onChange={(e) =>
                            handleUpdateOpportunityStatus(opp, e.target.value)
                          }
                          className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/15 font-mono text-[11px] text-white"
                        >
                          <option value="OPEN_OPPORTUNITY">OPEN_OPPORTUNITY</option>
                          <option value="PILOT_DISCUSSION">PILOT_DISCUSSION</option>
                          <option value="CONFIRMED_PARTNER">CONFIRMED_PARTNER</option>
                        </select>
                      </div>
                      <div className="font-orbitron font-bold text-white uppercase">{opp.title}</div>
                      <p className="text-white/60">{opp.subtitle}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: EVIDENCE-BASED SUSTAINABILITY & ROAD SAFETY REPORTING */}
          {activeTab === 'sustainability' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateSustainability}
                className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4"
              >
                <h2 className="font-orbitron text-sm font-bold uppercase flex items-center gap-2">
                  <Plus size={15} className="text-emerald-400" />
                  Add Evidence-Based Sustainability or Road Safety Initiative
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs uppercase text-white/70 mb-1">Pillar *</label>
                    <select
                      value={susCategory}
                      onChange={(e) => setSusCategory(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                    >
                      {SUSTAINABILITY_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs uppercase text-white/70 mb-1">Initiative Title *</label>
                    <input
                      type="text"
                      required
                      value={susTitle}
                      onChange={(e) => setSusTitle(e.target.value)}
                      placeholder="e.g., Spent Coffee Grounds Composting Collection"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs uppercase text-white/70 mb-1">Metric Label *</label>
                    <input
                      type="text"
                      required
                      value={susMetricLabel}
                      onChange={(e) => setSusMetricLabel(e.target.value)}
                      placeholder="Grounds Diverted"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-white/70 mb-1">Verified Value *</label>
                    <input
                      type="text"
                      required
                      value={susMetricValue}
                      onChange={(e) => setSusMetricValue(e.target.value)}
                      placeholder="88% of daily bar output"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-white/70 mb-1">Target Value</label>
                    <input
                      type="text"
                      value={susTargetValue}
                      onChange={(e) => setSusTargetValue(e.target.value)}
                      placeholder="95% by Q4 2026"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-white/70 mb-1">Progress (%) *</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      required
                      value={susProgress}
                      onChange={(e) => setSusProgress(Number(e.target.value))}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase text-white/70 mb-1">Summary *</label>
                    <textarea
                      rows={2}
                      required
                      value={susSummary}
                      onChange={(e) => setSusSummary(e.target.value)}
                      placeholder="Describe the operational initiative..."
                      className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-emerald-300 mb-1">
                      Verifiable Evidence Basis (Invoices / Logs / Partner) *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={susEvidence}
                      onChange={(e) => setSusEvidence(e.target.value)}
                      placeholder="e.g., Monthly collection weight receipts from Constanța municipal composting partner"
                      className="w-full px-3 py-2 rounded-xl bg-black/60 border border-emerald-500/35 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <input
                    type="text"
                    value={susPeriod}
                    onChange={(e) => setSusPeriod(e.target.value)}
                    placeholder="Reporting Period (e.g. Q2 2026 Audit)"
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white w-64"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-orbitron text-xs font-black uppercase cursor-pointer"
                  >
                    Publish Initiative
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sustainabilityList.map((item) => (
                  <div
                    key={item.id}
                    className="p-5 rounded-2xl bg-zinc-900/85 border border-white/10 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-emerald-300 uppercase">
                        {item.category} • {item.reportPeriod}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleSustainability(item)}
                          className={`px-2.5 py-0.5 rounded-full font-orbitron text-[10px] font-bold uppercase cursor-pointer ${
                            item.isPublished
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-zinc-800 text-white/50'
                          }`}
                        >
                          {item.isPublished ? 'Published' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSustainability(item.id)}
                          aria-label="Delete initiative"
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                    <div className="font-orbitron font-bold text-white uppercase">{item.title}</div>
                    <div className="font-mono text-emerald-400">
                      {item.metricLabel}: {item.metricValue} ({item.progressPct}%)
                    </div>
                    <p className="text-white/60">{item.summary}</p>
                    <p className="text-[11px] font-mono text-white/45">
                      Evidence: {item.evidenceBasis}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
