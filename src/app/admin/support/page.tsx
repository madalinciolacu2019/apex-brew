'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  LifeBuoy,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Ticket,
} from 'lucide-react';

const STATUS_FILTERS = ['ALL', 'OPEN', 'IN_PROGRESS', 'WAITING_ON_USER', 'RESOLVED', 'CLOSED'];
const PRIORITY_FILTERS = ['ALL', 'URGENT', 'HIGH', 'NORMAL', 'LOW'];

export default function AdminSupportTicketsPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [summary, setSummary] = useState<{
    total: number;
    open: number;
    inProgress: number;
    waitingOnUser: number;
    resolved: number;
  }>({ total: 0, open: 0, inProgress: 0, waitingOnUser: 0, resolved: 0 });
  const [audits, setAudits] = useState<any[]>([]);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [editStatus, setEditStatus] = useState('OPEN');
  const [editPriority, setEditPriority] = useState('NORMAL');
  const [editAdminNotes, setEditAdminNotes] = useState('');
  const [editResolution, setEditResolution] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        status: statusFilter,
        priority: priorityFilter,
      });
      if (searchQuery.trim()) q.set('q', searchQuery.trim());

      const res = await fetch(`/api/v1/support-tickets?${q.toString()}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setTickets(data.tickets || []);
        if (data.summary) setSummary(data.summary);
        setAudits(data.recentAudits || []);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, searchQuery]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const selectTicketForInspect = (tk: any) => {
    setSelectedTicket(tk);
    setEditStatus(tk.status);
    setEditPriority(tk.priority);
    setEditAdminNotes(tk.adminNotes || '');
    setEditResolution(tk.resolutionSummary || '');
    setFeedback(null);
  };

  const handleSaveTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/v1/support-tickets', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedTicket.id,
          status: editStatus,
          priority: editPriority,
          adminNotes: editAdminNotes,
          resolutionSummary: editResolution,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ticket) {
        setSelectedTicket(data.ticket);
        setFeedback(`Updated ticket ${data.ticket.ticketNumber} (${data.ticket.status}).`);
        await loadTickets();
      } else {
        setFeedback(data.error || 'Could not update ticket.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase text-racing-red">
            AI SUPPORT ESCALATIONS &amp; SECURITY AUDIT
          </span>
          <h1 className="font-orbitron text-2xl font-black uppercase mt-1 flex items-center gap-2.5">
            <LifeBuoy className="text-racing-red" size={24} />
            <span>Support Ticket Management</span>
          </h1>
          <p className="text-xs text-white/60 mt-1">
            Review escalated account &amp; authentication issues from the AI Account Support Agent. All logs exclude passwords and tokens.
          </p>
        </div>

        <button
          type="button"
          onClick={loadTickets}
          className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron uppercase flex items-center gap-1.5 self-start cursor-pointer"
        >
          <RefreshCw size={13} className="text-racing-red" />
          Refresh Queue
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-zinc-900/90 border border-white/10 p-4">
          <div className="text-[11px] font-mono text-white/55 uppercase">OPEN TICKETS</div>
          <div className="font-orbitron text-2xl font-black text-racing-red mt-1">{summary.open}</div>
        </div>
        <div className="rounded-2xl bg-zinc-900/90 border border-white/10 p-4">
          <div className="text-[11px] font-mono text-white/55 uppercase">IN PROGRESS</div>
          <div className="font-orbitron text-2xl font-black text-amber-300 mt-1">{summary.inProgress}</div>
        </div>
        <div className="rounded-2xl bg-zinc-900/90 border border-white/10 p-4">
          <div className="text-[11px] font-mono text-white/55 uppercase">WAITING ON USER</div>
          <div className="font-orbitron text-2xl font-black text-cyan-300 mt-1">{summary.waitingOnUser}</div>
        </div>
        <div className="rounded-2xl bg-zinc-900/90 border border-white/10 p-4">
          <div className="text-[11px] font-mono text-white/55 uppercase">RESOLVED / CLOSED</div>
          <div className="font-orbitron text-2xl font-black text-emerald-400 mt-1">{summary.resolved}</div>
        </div>
      </div>

      {/* Search & Filters */}
      <search className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <label htmlFor="admin-ticket-search" className="sr-only">
            Search support tickets
          </label>
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none"
          />
          <input
            id="admin-ticket-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search SUP-code, email, username, subject..."
            className="w-full min-h-[42px] pl-9 pr-3.5 py-2 rounded-xl bg-zinc-900 border border-white/15 text-xs text-white"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl font-orbitron text-[11px] font-bold uppercase cursor-pointer ${
                statusFilter === st
                  ? 'bg-racing-red text-white'
                  : 'bg-zinc-900 border border-white/10 text-white/65 hover:text-white'
              }`}
            >
              {st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="admin-ticket-prio" className="sr-only">
            Filter by priority
          </label>
          <select
            id="admin-ticket-prio"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/15 text-xs font-orbitron uppercase text-white"
          >
            {PRIORITY_FILTERS.map((p) => (
              <option key={p} value={p}>
                Priority: {p}
              </option>
            ))}
          </select>
        </div>
      </search>

      {/* Main Split: Tickets Table + Detail / Resolution Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div
          tabIndex={0}
          role="region"
          aria-label="Escalated support tickets table"
          className="xl:col-span-7 overflow-x-auto rounded-3xl bg-zinc-900/85 border border-white/10"
        >
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-black/60 font-orbitron text-[10px] uppercase tracking-wider text-white/65">
              <tr>
                <th className="py-3.5 px-4">Ticket #</th>
                <th className="py-3.5 px-4">Requester</th>
                <th className="py-3.5 px-4">Category / Subject</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-white/50">
                    Loading escalated support tickets...
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-white/50">
                    No support tickets match the selected filters.
                  </td>
                </tr>
              ) : (
                tickets.map((tk) => (
                  <tr
                    key={tk.id}
                    onClick={() => selectTicketForInspect(tk)}
                    className={`hover:bg-white/5 cursor-pointer ${
                      selectedTicket?.id === tk.id ? 'bg-racing-red/15' : ''
                    }`}
                  >
                    <th className="py-3.5 px-4 font-orbitron font-bold text-white whitespace-nowrap">
                      {tk.ticketNumber}
                    </th>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-white">{tk.contactName}</div>
                      <div className="font-mono text-[11px] text-white/50">{tk.contactEmail}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-mono text-[10px] text-racing-red uppercase">
                        {tk.category.replace(/_/g, ' ')} • {tk.source}
                      </div>
                      <div className="font-medium text-white line-clamp-1">{tk.subject}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase ${
                          tk.priority === 'URGENT' || tk.priority === 'HIGH'
                            ? 'bg-red-500/20 text-red-300 font-bold'
                            : 'bg-white/10 text-white/75'
                        }`}
                      >
                        {tk.priority}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-orbitron text-[10px] font-bold uppercase ${
                          tk.status === 'OPEN'
                            ? 'bg-racing-red/25 text-racing-red'
                            : tk.status === 'RESOLVED' || tk.status === 'CLOSED'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {tk.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-white/55 whitespace-nowrap">
                      {new Date(tk.createdAt).toLocaleDateString('ro-RO')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Ticket Detail & Admin Resolution Form */}
        <aside className="xl:col-span-5 rounded-3xl bg-zinc-900/90 border border-white/10 p-6 space-y-5">
          {selectedTicket ? (
            <form onSubmit={handleSaveTicket} className="space-y-4">
              <div className="border-b border-white/10 pb-3 flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] text-racing-red uppercase">
                    ASSIGNED TO: {selectedTicket.assignedRole}
                  </span>
                  <h2 className="font-orbitron text-lg font-black uppercase">
                    {selectedTicket.ticketNumber}
                  </h2>
                  <p className="text-xs text-white/80 font-semibold mt-0.5">
                    {selectedTicket.subject}
                  </p>
                </div>
                <Ticket className="text-racing-red shrink-0" size={20} />
              </div>

              {feedback && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
                  <CheckCircle2 size={14} />
                  <span>{feedback}</span>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 text-xs space-y-1.5">
                <p>
                  <strong className="text-white/80">Contact:</strong> {selectedTicket.contactName} (
                  {selectedTicket.contactEmail})
                </p>
                {selectedTicket.accountIdentifier && (
                  <p>
                    <strong className="text-white/80">Account Identifier:</strong>{' '}
                    <span className="font-mono">{selectedTicket.accountIdentifier}</span>
                  </p>
                )}
                <p className="pt-1 text-white/85 leading-relaxed whitespace-pre-wrap">
                  <strong className="text-white/80 block mb-0.5">Problem Description:</strong>
                  {selectedTicket.problemDescription}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-black/70 border border-white/10 text-[11px] font-mono text-white/65 space-y-1">
                <div className="text-racing-red font-bold uppercase">
                  Sanitized Diagnostic Summary
                </div>
                <p className="break-words leading-relaxed">{selectedTicket.diagnosticSummary}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ed-tk-status" className="block text-xs uppercase text-white/75 mb-1">
                    Ticket Status
                  </label>
                  <select
                    id="ed-tk-status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs font-orbitron uppercase text-white"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="WAITING_ON_USER">WAITING ON USER</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ed-tk-prio" className="block text-xs uppercase text-white/75 mb-1">
                    Priority
                  </label>
                  <select
                    id="ed-tk-prio"
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs font-orbitron uppercase text-white"
                  >
                    <option value="LOW">LOW</option>
                    <option value="NORMAL">NORMAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ed-tk-notes" className="block text-xs uppercase text-white/75 mb-1">
                  Internal Admin Notes
                </label>
                <textarea
                  id="ed-tk-notes"
                  rows={2}
                  value={editAdminNotes}
                  onChange={(e) => setEditAdminNotes(e.target.value)}
                  placeholder="Investigation notes (visible only to Administrators)..."
                  className="w-full px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>

              <div>
                <label htmlFor="ed-tk-res" className="block text-xs uppercase text-white/75 mb-1">
                  Customer-Facing Resolution Summary
                </label>
                <textarea
                  id="ed-tk-res"
                  rows={2}
                  value={editResolution}
                  onChange={(e) => setEditResolution(e.target.value)}
                  placeholder="Sent as an in-app notification to the user upon update..."
                  className="w-full px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 px-5 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-50 text-white font-orbitron text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save size={14} />
                <span>{saving ? 'Saving...' : 'Save Ticket Update'}</span>
              </button>
            </form>
          ) : (
            <div className="py-10 text-center space-y-2 text-xs text-white/50">
              <Ticket className="mx-auto text-white/25" size={32} />
              <p>Select any support ticket row to inspect diagnostics and update resolution status.</p>
            </div>
          )}
        </aside>
      </div>

      {/* Redacted Security & AI Audit Log */}
      <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
        <div className="flex items-center gap-2 font-orbitron text-xs font-bold uppercase tracking-wider text-white/80">
          <ShieldCheck size={16} className="text-racing-red" />
          <span>Recent AI Account Support Security Audit Log (Credential-Free)</span>
        </div>
        {audits.length === 0 ? (
          <p className="text-xs text-white/50">No AI support security events logged yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {audits.slice(0, 9).map((a) => (
              <div
                key={a.id}
                className="p-3 rounded-2xl bg-black/45 border border-white/10 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[10px] font-bold uppercase ${
                      a.action === 'PROMPT_INJECTION_BLOCKED'
                        ? 'text-red-400 inline-flex items-center gap-1'
                        : 'text-racing-red'
                    }`}
                  >
                    {a.action === 'PROMPT_INJECTION_BLOCKED' && <AlertTriangle size={11} />}
                    {a.action}
                  </span>
                  <span className="font-mono text-[10px] text-white/40 inline-flex items-center gap-1">
                    <Clock size={10} />
                    {new Date(a.createdAt).toLocaleTimeString('ro-RO', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                {a.targetIdentifier && (
                  <div className="font-mono text-[11px] text-white/70 truncate">
                    Target: {a.targetIdentifier}
                  </div>
                )}
                <div className="font-mono text-[10px] text-white/45 truncate">{a.metadataJson}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
