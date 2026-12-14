'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { BellRing, Check, ExternalLink, Lock, Plus, Printer, QrCode, RefreshCw, Unlock, UserCheck, X } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';
import FloorPlanMap, { FloorTableItem } from '@/components/FloorPlanMap';
import { getRuntimeOrigin } from '@/lib/siteConfig';

export default function AdminReservationsPage() {
  const { activeLocationId, activeLocation } = useLocation();
  const [reservations, setReservations] = useState<any[]>([]);
  const [waitlist, setWaitlist] = useState<any[]>([]);
  const [tables, setTables] = useState<FloorTableItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<FloorTableItem | null>(null);
  const [blockReason, setBlockReason] = useState('Private VIP Event / Maintenance');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [showQrSheet, setShowQrSheet] = useState(false);
  const [showNewTable, setShowNewTable] = useState(false);
  const [newTableCode, setNewTableCode] = useState('');
  const [newTableName, setNewTableName] = useState('');
  const [newTableZone, setNewTableZone] = useState('INTERIOR_LOUNGE');
  const [newTableCap, setNewTableCap] = useState(4);
  const [newTablePosX, setNewTablePosX] = useState(50);
  const [newTablePosY, setNewTablePosY] = useState(50);

  const loadData = useCallback(async () => {
    if (!activeLocationId) return;
    setLoading(true);
    try {
      const q = new URLSearchParams({
        mode: 'admin',
        locationId: activeLocationId,
        status: statusFilter,
      });
      const res = await fetch(`/api/v1/reservations?${q.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      setReservations(data.reservations || []);
      setWaitlist(data.waitlist || []);
      const tbls: FloorTableItem[] = (data.tables || []).map((t: any) => ({
        ...t,
        isAvailable: !t.isBlocked,
      }));
      setTables(tbls);
      if (selectedTable) {
        const refreshed = tbls.find((x) => x.id === selectedTable.id) || null;
        setSelectedTable(refreshed);
      }
    } finally {
      setLoading(false);
    }
  }, [activeLocationId, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateReservation = async (id: string, body: Record<string, unknown>) => {
    await fetch('/api/v1/reservations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...body }),
    });
    await loadData();
  };

  const updateWaitlistEntry = async (id: string, status: string) => {
    await fetch('/api/v1/waitlist', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    await loadData();
  };

  const toggleBlockTable = async (table: FloorTableItem) => {
    await fetch('/api/v1/reservations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'table',
        tableId: table.id,
        isBlocked: !table.isBlocked,
        blockReason,
      }),
    });
    await loadData();
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLocationId || !newTableCode.trim() || !newTableName.trim()) return;
    const res = await fetch('/api/v1/reservations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'table',
        locationId: activeLocationId,
        code: newTableCode.trim().toUpperCase(),
        name: newTableName.trim(),
        zone: newTableZone,
        capacity: Number(newTableCap),
        posX: Number(newTablePosX),
        posY: Number(newTablePosY),
      }),
    });
    if (res.ok) {
      setNewTableCode('');
      setNewTableName('');
      setShowNewTable(false);
      await loadData();
    }
  };

  const buildTableQrUrl = (code: string) => {
    const origin = getRuntimeOrigin();
    return `${origin}/menu?location=${encodeURIComponent(
      activeLocation?.slug || 'constanta-flagship'
    )}&table=${encodeURIComponent(code)}`;
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-orbitron text-2xl font-black uppercase">
            Reservations, Floor Plan &amp; Waiting List
          </h1>
          <p className="text-xs text-white/60 mt-1">
            Approve, reassign, or block 5-zone floor-plan tables and manage live waiting list guests for {activeLocation?.shortName}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowNewTable((v) => !v)}
            className="px-4 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white text-xs font-orbitron font-bold uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={13} />
            + Add Table
          </button>
          <button
            type="button"
            onClick={() => setShowQrSheet((v) => !v)}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <QrCode size={13} className="text-racing-red" />
            {showQrSheet ? 'Hide Table QR Sheet' : `Table QR Codes (${tables.length})`}
          </button>
          <button
            type="button"
            onClick={loadData}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className="text-racing-red" />
            Refresh
          </button>
        </div>
      </div>

      {showNewTable && (
        <form
          onSubmit={handleCreateTable}
          className="rounded-3xl bg-zinc-900 border border-racing-red/40 p-6 space-y-4"
        >
          <h2 className="font-orbitron text-sm font-bold uppercase">
            Add New Floor Table &amp; Generate QR Code ({activeLocation?.shortName})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <input
              type="text"
              required
              value={newTableCode}
              onChange={(e) => setNewTableCode(e.target.value.toUpperCase())}
              placeholder="Code (e.g. T6)"
              className="min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 font-mono text-xs uppercase text-white"
            />
            <input
              type="text"
              required
              value={newTableName}
              onChange={(e) => setNewTableName(e.target.value)}
              placeholder="Table Name *"
              className="col-span-2 min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            />
            <select
              value={newTableZone}
              onChange={(e) => setNewTableZone(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            >
              <option value="WINDOW_PANORAMA">Window Panorama</option>
              <option value="INTERIOR_LOUNGE">Interior Lounge</option>
              <option value="PITWALL_TERRACE">Pit-Wall Terrace</option>
              <option value="SIMULATOR_BAY">Simulator Bay</option>
              <option value="VIP_PADDOCK">VIP Paddock</option>
            </select>
            <input
              type="number"
              min={1}
              max={24}
              value={newTableCap}
              onChange={(e) => setNewTableCap(Number(e.target.value))}
              placeholder="Seats"
              title="Seat Capacity"
              className="min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                min={10}
                max={90}
                value={newTablePosX}
                onChange={(e) => setNewTablePosX(Number(e.target.value))}
                title="Floor X %"
                className="w-1/2 min-h-[42px] px-2 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              />
              <input
                type="number"
                min={10}
                max={90}
                value={newTablePosY}
                onChange={(e) => setNewTablePosY(Number(e.target.value))}
                title="Floor Y %"
                className="w-1/2 min-h-[42px] px-2 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase cursor-pointer"
          >
            Save Table &amp; Generate QR
          </button>
        </form>
      )}

      {showQrSheet && (
        <section className="rounded-3xl bg-zinc-900/90 border border-white/15 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-orbitron text-base font-bold uppercase">
                Printable Table QR Ordering Cards — {activeLocation?.shortName}
              </h2>
              <p className="text-xs text-white/55">
                Each QR code connects guests directly to the digital menu with their exact table pre-selected for Dine-In service.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer size={13} />
              Print QR Cards
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {tables.map((tbl) => {
              const qrUrl = buildTableQrUrl(tbl.code);
              return (
                <div
                  key={`qr-${tbl.id}`}
                  className="p-4 rounded-2xl bg-black/60 border border-white/10 flex flex-col items-center text-center space-y-2.5"
                >
                  <div className="font-orbitron text-sm font-black text-white">
                    TABLE {tbl.code}
                  </div>
                  <div className="p-2 rounded-xl bg-white">
                    <QRCodeSVG value={qrUrl} size={96} level="M" />
                  </div>
                  <div className="text-[11px] text-white/65 truncate w-full">{tbl.name}</div>
                  <Link
                    href={`/menu?location=${encodeURIComponent(activeLocation?.slug || '')}&table=${encodeURIComponent(tbl.code)}`}
                    target="_blank"
                    className="text-[10px] font-mono text-racing-red hover:underline inline-flex items-center gap-1"
                  >
                    <span>Test Table Link</span>
                    <ExternalLink size={10} />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Floor Plan Table Blocking Section */}
      <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <h2 className="font-orbitron text-sm font-bold uppercase mb-3">
            Interactive Floor Plan — Click Any Table to Block / Unblock
          </h2>
          <FloorPlanMap
            tables={tables}
            selectedTableId={selectedTable?.id || null}
            onSelectTable={(t) => setSelectedTable(t)}
            adminMode
          />
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-black/50 border border-white/10 p-5 space-y-4">
          <h3 className="font-orbitron text-sm font-bold uppercase">
            {selectedTable ? `Table ${selectedTable.code} — ${selectedTable.name}` : 'Select a Table'}
          </h3>

          {selectedTable ? (
            <>
              <p className="text-xs text-white/65 font-mono">
                Zone: {selectedTable.zone} • Capacity: {selectedTable.capacity} guests • Status:{' '}
                <strong className={selectedTable.isBlocked ? 'text-red-400' : 'text-emerald-400'}>
                  {selectedTable.isBlocked ? 'BLOCKED' : 'OPEN FOR BOOKING'}
                </strong>
              </p>

              {/* Individual Table QR Card inside Inspector */}
              <div className="p-3 rounded-2xl bg-zinc-900 border border-white/10 flex items-center gap-3">
                <div className="p-1.5 rounded-lg bg-white shrink-0">
                  <QRCodeSVG value={buildTableQrUrl(selectedTable.code)} size={60} level="M" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="font-mono text-[10px] uppercase text-amber-300">
                    Direct Table QR Code
                  </div>
                  <Link
                    href={`/menu?location=${encodeURIComponent(activeLocation?.slug || '')}&table=${encodeURIComponent(selectedTable.code)}`}
                    target="_blank"
                    className="text-xs font-orbitron font-bold uppercase text-racing-red hover:underline inline-flex items-center gap-1"
                  >
                    <span>Open QR Menu</span>
                    <ExternalLink size={11} />
                  </Link>
                </div>
              </div>

              {!selectedTable.isBlocked && (
                <div>
                  <label htmlFor="blk-reason" className="block text-xs uppercase text-white/70 mb-1">
                    Block Reason
                  </label>
                  <input
                    id="blk-reason"
                    type="text"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-zinc-900 border border-white/15 text-xs text-white"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => toggleBlockTable(selectedTable)}
                className={`w-full py-3 rounded-xl font-orbitron text-xs font-bold uppercase flex items-center justify-center gap-2 cursor-pointer ${
                  selectedTable.isBlocked
                    ? 'bg-emerald-500 text-black hover:bg-emerald-400'
                    : 'bg-racing-red text-white hover:bg-red-700'
                }`}
              >
                {selectedTable.isBlocked ? <Unlock size={14} /> : <Lock size={14} />}
                <span>{selectedTable.isBlocked ? 'Unblock Table' : 'Block Table'}</span>
              </button>
            </>
          ) : (
            <p className="text-xs text-white/50">
              Select a table node on the floor plan to block it for VIP walk-ins, simulator maintenance, or private events.
            </p>
          )}
        </div>
      </section>

      {/* Priority Waiting List Section */}
      <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-orbitron text-sm font-bold uppercase">
              Active Priority Waiting List ({waitlist.length})
            </h2>
            <p className="text-xs text-white/55">
              Notify guests when a table opens or mark them seated upon arrival.
            </p>
          </div>
        </div>

        {waitlist.length === 0 ? (
          <p className="text-xs text-white/50 py-2">No active waitlist guests for this venue right now.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {waitlist.map((wl) => (
              <div
                key={wl.id}
                className="p-4 rounded-2xl bg-black/50 border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-orbitron font-bold text-white">{wl.waitlistCode}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[10px]">
                      {wl.status}
                    </span>
                    <span className="font-mono text-white/60">{wl.guests}p</span>
                  </div>
                  <div className="text-white/85 font-medium mt-1">
                    {wl.customerName} • <span className="font-mono text-white/55">{wl.customerPhone}</span>
                  </div>
                  <div className="font-mono text-[11px] text-white/50">
                    {wl.requestedDate} at {wl.requestedTime} • Preferred Zone: {wl.preferredZone}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {wl.status === 'WAITING' && (
                    <button
                      type="button"
                      onClick={() => updateWaitlistEntry(wl.id, 'NOTIFIED')}
                      className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 font-orbitron text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer"
                    >
                      <BellRing size={11} />
                      Notify
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateWaitlistEntry(wl.id, 'SEATED')}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 font-orbitron text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer"
                  >
                    <UserCheck size={11} />
                    Seated
                  </button>
                  <button
                    type="button"
                    onClick={() => updateWaitlistEntry(wl.id, 'CANCELLED')}
                    aria-label="Cancel waitlist entry"
                    className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/35 text-red-300 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reservations List */}
      <section className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-xl font-orbitron text-xs font-bold uppercase cursor-pointer ${
                statusFilter === st
                  ? 'bg-racing-red text-white'
                  : 'bg-zinc-900 border border-white/10 text-white/65'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Reservations management table"
          className="overflow-x-auto rounded-3xl bg-zinc-900/85 border border-white/10"
        >
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-black/60 font-orbitron text-[10px] uppercase tracking-wider text-white/65">
              <tr>
                <th className="py-3.5 px-4">Code / Type</th>
                <th className="py-3.5 px-4">Guest</th>
                <th className="py-3.5 px-4">Date &amp; Time</th>
                <th className="py-3.5 px-4">Table</th>
                <th className="py-3.5 px-4">Party</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-white/50">
                    Loading reservations...
                  </td>
                </tr>
              ) : reservations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-white/50">
                    No reservations found.
                  </td>
                </tr>
              ) : (
                reservations.map((r) => (
                  <tr key={r.id} className="hover:bg-white/5">
                    <th className="py-3.5 px-4">
                      <div className="font-orbitron font-bold text-white">{r.reservationCode}</div>
                      <div className="font-mono text-[10px] text-racing-red uppercase mt-0.5">
                        {r.bookingType || 'STANDARD'}
                      </div>
                    </th>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-white">{r.customerName}</div>
                      <div className="text-white/50 font-mono text-[11px]">{r.customerPhone}</div>
                      {r.specialRequests && (
                        <div className="text-amber-300 text-[11px] italic mt-0.5">
                          “{r.specialRequests}”
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <div>{r.date}</div>
                      <div className="text-white/60">{r.startTime} – {r.endTime}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Assign table for ${r.reservationCode}`}
                        value={r.tableId}
                        onChange={(e) => updateReservation(r.id, { tableId: e.target.value })}
                        className="px-2.5 py-1.5 rounded-lg bg-black/70 border border-white/15 text-xs font-mono text-white"
                      >
                        {tables.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.code} ({t.capacity}p)
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 font-mono">{r.guests}p</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-orbitron text-[10px] font-bold uppercase ${
                          r.status === 'APPROVED'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : r.status === 'REJECTED' || r.status === 'CANCELLED'
                            ? 'bg-red-500/20 text-red-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        {r.status !== 'APPROVED' && (
                          <button
                            type="button"
                            onClick={() => updateReservation(r.id, { status: 'APPROVED' })}
                            title="Approve"
                            className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/35 cursor-pointer"
                          >
                            <Check size={13} />
                          </button>
                        )}
                        {r.status !== 'REJECTED' && (
                          <button
                            type="button"
                            onClick={() => updateReservation(r.id, { status: 'REJECTED' })}
                            title="Reject"
                            className="p-1.5 rounded-lg bg-red-500/20 text-red-300 hover:bg-red-500/35 cursor-pointer"
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
