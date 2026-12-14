'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Clock,
  Coffee,
  Cookie,
  CreditCard,
  History,
  Maximize2,
  Minimize2,
  Phone,
  RefreshCw,
  ShieldAlert,
  Timer,
  Truck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLocation } from '@/context/LocationContext';

const ACTIVE_STATUSES = ['NEW', 'ACCEPTED', 'PREPARING', 'READY'] as const;

const NEXT_STATUS: Record<string, { next: string; label: string; color: string }> = {
  NEW: { next: 'PREPARING', label: 'Start Preparing →', color: 'bg-racing-red hover:bg-red-700 text-white' },
  ACCEPTED: { next: 'PREPARING', label: 'Start Preparing →', color: 'bg-amber-500 hover:bg-amber-600 text-black' },
  PREPARING: { next: 'READY', label: 'Mark Ready →', color: 'bg-emerald-500 hover:bg-emerald-600 text-black' },
  READY: { next: 'COMPLETED', label: 'Complete Order ✓', color: 'bg-zinc-700 hover:bg-zinc-600 text-white' },
};

function parseItemCustomizations(it: any): {
  options: Array<{ groupName: string; optionName: string; priceDeltaRon?: number }>;
  removed: string[];
  fallbackSummary: string | null;
} {
  try {
    const parsed = JSON.parse(it.optionsJson || '[]');
    if (Array.isArray(parsed)) {
      return { options: parsed, removed: [], fallbackSummary: it.customizationSummary || null };
    }
    if (parsed && typeof parsed === 'object') {
      return {
        options: Array.isArray(parsed.selectedOptions) ? parsed.selectedOptions : [],
        removed: Array.isArray(parsed.removedIngredients) ? parsed.removedIngredients : [],
        fallbackSummary: it.customizationSummary || null,
      };
    }
  } catch {
    // ignore
  }
  return { options: [], removed: [], fallbackSummary: it.customizationSummary || null };
}

const STATION_TABS = [
  { code: 'ALL', label: 'All Passes', icon: ChefHat },
  { code: 'COFFEE_BAR', label: 'Coffee & Drinks Bar', icon: Coffee },
  { code: 'KITCHEN', label: 'Hot Bistro Kitchen', icon: ChefHat },
  { code: 'PASTRY_BAR', label: 'Pastry & Dessert Pass', icon: Cookie },
] as const;

const NEXT_ITEM_STATION_STATUS: Record<string, 'PREPARING' | 'READY'> = {
  QUEUED: 'PREPARING',
  PREPARING: 'READY',
};

export default function KitchenDashboardPage() {
  const { user, role, loading: authLoading } = useAuth();
  const { locations, activeLocation, activeLocationId, setActiveLocationId } = useLocation();

  const [orders, setOrders] = useState<any[]>([]);
  const [prepStations, setPrepStations] = useState<any[]>([]);
  const [activeStation, setActiveStation] = useState<string>('ALL');
  const [viewTab, setViewTab] = useState<'active' | 'history'>('active');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [tabletMode, setTabletMode] = useState<boolean>(true);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const isAuthorized =
    role === 'ADMIN' || role === 'MANAGER' || role === 'KITCHEN' || role === 'STAFF' || role === 'CEO';

  // 1s live preparation timer tick
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const loadOrders = useCallback(async () => {
    if (!isAuthorized) return;
    try {
      const q = new URLSearchParams({ scope: 'staff' });
      if (activeLocationId) q.set('locationId', activeLocationId);
      const res = await fetch(`/api/v1/orders?${q.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
        setPrepStations(data.prepStations || []);
        setLastSyncedAt(new Date().toLocaleTimeString('ro-RO'));
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [isAuthorized, activeLocationId]);

  useEffect(() => {
    if (!isAuthorized) return;
    loadOrders();
    const interval = setInterval(loadOrders, 4000);
    return () => clearInterval(interval);
  }, [isAuthorized, loadOrders]);

  const updateOrder = async (
    orderId: string,
    payload: {
      status?: string;
      paymentStatus?: string;
      referenceNote?: string;
      orderItemId?: string;
      stationStatus?: 'QUEUED' | 'PREPARING' | 'READY';
    }
  ) => {
    setUpdatingId(payload.orderItemId || orderId);
    try {
      const res = await fetch('/api/v1/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, ...payload }),
      });
      if (res.ok) {
        await loadOrders();
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const newOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'NEW').length,
    [orders]
  );

  const displayedOrders = useMemo(() => {
    const base =
      viewTab === 'active'
        ? orders.filter((o) => ACTIVE_STATUSES.includes(o.status))
        : orders.filter((o) => o.status === 'COMPLETED' || o.status === 'CANCELLED');

    const stationFiltered =
      activeStation === 'ALL'
        ? base
        : base.filter((o) =>
            (o.items || []).some((it: any) => (it.prepStation || 'COFFEE_BAR') === activeStation)
          );

    if (statusFilter === 'ALL') return stationFiltered;
    return stationFiltered.filter((o) => o.status === statusFilter);
  }, [orders, viewTab, statusFilter, activeStation]);

  if (authLoading) {
    return (
      <main className="min-h-screen bg-[#07070b] text-white pt-32 px-4 text-center font-orbitron text-xs uppercase tracking-widest">
        Checking Kitchen Pass Authorization...
      </main>
    );
  }

  if (!user || !isAuthorized) {
    return (
      <main className="min-h-screen bg-[#07070b] text-white pt-32 px-4">
        <div className="max-w-md mx-auto rounded-3xl bg-zinc-900 border border-red-500/40 p-8 text-center space-y-4">
          <ShieldAlert className="mx-auto text-racing-red" size={38} />
          <h1 className="font-orbitron text-lg font-bold uppercase">Staff Clearance Required</h1>
          <p className="text-xs text-white/60">
            Sign in with a Kitchen, Staff, Manager, or Admin account to operate the live order pass.
          </p>
          <Link
            href="/auth?next=/kitchen"
            className="inline-block px-5 py-2.5 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase"
          >
            Sign In as Staff
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#06060a] text-white pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Bar */}
        <header className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-racing-red/20 border border-racing-red/40 text-racing-red">
              <ChefHat size={26} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-orbitron text-xl sm:text-2xl font-black uppercase">
                  Multi-Station Kitchen &amp; Barista Pass
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[10px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  LIVE 4s SYNC • {lastSyncedAt || 'Syncing'}
                </span>
              </div>
              <p className="text-xs text-white/60 mt-0.5">
                Operator: {user.fullName} ({role}) • Venue: {activeLocation?.name} ({prepStations.length || 3} active stations)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="kitchen-loc" className="sr-only">
              Select Kitchen Location
            </label>
            <select
              id="kitchen-loc"
              value={activeLocationId}
              onChange={(e) => setActiveLocationId(e.target.value)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-xs font-orbitron uppercase text-white"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.shortName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setTabletMode((v) => !v)}
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-orbitron uppercase flex items-center gap-2 cursor-pointer ${
                tabletMode
                  ? 'bg-racing-red/15 border-racing-red text-white'
                  : 'bg-white/5 border-white/15 text-white/70'
              }`}
            >
              {tabletMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span>Tablet Touch: {tabletMode ? 'ON' : 'COMPACT'}</span>
            </button>

            <button
              type="button"
              onClick={loadOrders}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-orbitron uppercase flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw size={14} className="text-racing-red" />
              Sync Now
            </button>
          </div>
        </header>

        {/* Preparation Station Queue Switcher */}
        <section aria-label="Preparation stations" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {STATION_TABS.map((st) => {
            const stationMeta = prepStations.find((ps) => ps.code === st.code);
            const activeTicketsForStation = orders.filter(
              (o) =>
                ACTIVE_STATUSES.includes(o.status) &&
                (st.code === 'ALL' ||
                  (o.items || []).some((it: any) => (it.prepStation || 'COFFEE_BAR') === st.code))
            ).length;
            const isSelected = activeStation === st.code;

            return (
              <button
                key={st.code}
                type="button"
                onClick={() => setActiveStation(st.code)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-racing-red/15 border-racing-red text-white shadow-[0_0_20px_rgba(225,6,0,0.25)]'
                    : 'bg-zinc-900/85 border-white/10 text-white/70 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-orbitron text-xs font-bold uppercase">
                    <st.icon size={15} className="text-racing-red" />
                    {st.label}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-black/60 font-mono text-xs font-bold">
                    {activeTicketsForStation}
                  </span>
                </div>
                <p className="text-[11px] font-mono text-white/45 mt-1">
                  {stationMeta
                    ? `${stationMeta.name} • Target SLA ${stationMeta.targetSlaMin}m`
                    : 'Unified Venue Order Stream'}
                </p>
              </button>
            );
          })}
        </section>

        {/* Visual Alert Banner for NEW Incoming Orders */}
        {newOrdersCount > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl bg-racing-red/20 border-2 border-racing-red p-4 flex items-center justify-between gap-4 shadow-[0_0_30px_rgba(225,6,0,0.35)]"
          >
            <div className="flex items-center gap-3">
              <AlertTriangle className="text-racing-red shrink-0" size={22} />
              <div>
                <div className="font-orbitron text-sm font-black uppercase text-white">
                  {newOrdersCount} New Incoming Order{newOrdersCount > 1 ? 's' : ''} Awaiting Acceptance!
                </div>
                <p className="text-xs text-white/80">
                  Review station items, QR table / scheduled pickup timing, and click “Accept Order” to start timers.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setViewTab('active');
                setStatusFilter('NEW');
              }}
              className="px-4 py-2 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase shrink-0 cursor-pointer"
            >
              Filter New ({newOrdersCount})
            </button>
          </div>
        )}

        {/* View Mode & Status Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setViewTab('active');
                setStatusFilter('ALL');
              }}
              className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider cursor-pointer ${
                viewTab === 'active'
                  ? 'bg-racing-red text-white'
                  : 'bg-zinc-900 border border-white/10 text-white/65'
              }`}
            >
              Active Queue ({orders.filter((o) => ACTIVE_STATUSES.includes(o.status)).length})
            </button>
            <button
              type="button"
              onClick={() => {
                setViewTab('history');
                setStatusFilter('ALL');
              }}
              className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer ${
                viewTab === 'history'
                  ? 'bg-racing-red text-white'
                  : 'bg-zinc-900 border border-white/10 text-white/65'
              }`}
            >
              <History size={14} />
              Order History ({orders.filter((o) => o.status === 'COMPLETED' || o.status === 'CANCELLED').length})
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(viewTab === 'active'
              ? ['ALL', 'NEW', 'PREPARING', 'READY']
              : ['ALL', 'COMPLETED', 'CANCELLED']
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs uppercase cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-black font-bold'
                    : 'bg-zinc-900 text-white/65 hover:text-white border border-white/10'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Orders Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 rounded-3xl bg-zinc-900/60 border border-white/5 animate-pulse" />
            ))}
          </div>
        ) : displayedOrders.length === 0 ? (
          <div className="rounded-3xl bg-zinc-900/70 border border-white/10 p-12 text-center space-y-2">
            <CheckCircle2 className="mx-auto text-emerald-400" size={36} />
            <h2 className="font-orbitron text-base font-bold uppercase">All Clear on This Station Pass</h2>
            <p className="text-xs text-white/55">No orders match the selected station and status filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {displayedOrders.map((order) => {
              const nextAction = NEXT_STATUS[order.status];
              const isNew = order.status === 'NEW';
              const isPaid = order.payment?.status === 'PAID';

              // Live preparation stopwatch vs estimatedPrepMin SLA
              const startRefMs = order.prepStartedAt
                ? new Date(order.prepStartedAt).getTime()
                : new Date(order.createdAt).getTime();
              const endRefMs =
                order.readyAt && ['READY', 'COMPLETED'].includes(order.status)
                  ? new Date(order.readyAt).getTime()
                  : nowMs;
              const elapsedSec = Math.max(0, Math.floor((endRefMs - startRefMs) / 1000));
              const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
              const ss = String(elapsedSec % 60).padStart(2, '0');
              const targetMin = order.estimatedPrepMin || 10;
              const isOverdue =
                ACTIVE_STATUSES.includes(order.status) &&
                order.status !== 'READY' &&
                elapsedSec > targetMin * 60;

              const visibleItems =
                activeStation === 'ALL'
                  ? order.items
                  : order.items.filter(
                      (it: any) => (it.prepStation || 'COFFEE_BAR') === activeStation
                    );

              return (
                <article
                  key={order.id}
                  className={`rounded-3xl bg-zinc-900/90 border-2 p-5 flex flex-col justify-between space-y-4 transition-all ${
                    isNew
                      ? 'border-racing-red shadow-[0_0_26px_rgba(225,6,0,0.3)]'
                      : order.status === 'READY'
                      ? 'border-emerald-500/60'
                      : isOverdue
                      ? 'border-amber-500/80'
                      : 'border-white/10'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Ticket Header */}
                    <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-orbitron text-lg font-black text-white">
                            {order.orderNumber}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-orbitron text-[10px] font-bold uppercase ${
                              isNew
                                ? 'bg-racing-red text-white'
                                : order.status === 'PREPARING'
                                ? 'bg-amber-500/20 text-amber-300'
                                : order.status === 'READY'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-white/10 text-white/80'
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-white/55 mt-0.5">
                          Placed {new Date(order.createdAt).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>

                      <div className="text-right space-y-1">
                        <span className="px-2.5 py-1 rounded-lg bg-white/10 font-orbitron text-[10px] font-bold uppercase inline-flex items-center gap-1">
                          {order.orderMode === 'DELIVERY' && <Truck size={11} className="text-amber-300" />}
                          {order.orderMode.replace('_', ' ')}
                        </span>
                        {order.table && (
                          <div className="font-orbitron text-xs font-black text-emerald-400">
                            QR TABLE {order.table.code}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Live Preparation Timer Bar */}
                    {order.status !== 'CANCELLED' && (
                      <div
                        className={`px-3 py-2 rounded-xl border flex items-center justify-between text-xs font-mono ${
                          order.status === 'READY' || order.status === 'COMPLETED'
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : isOverdue
                            ? 'bg-red-500/15 border-red-500/40 text-red-300'
                            : 'bg-black/50 border-white/10 text-white/85'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Timer size={13} />
                          <span>
                            Prep Timer: <strong>{mm}:{ss}</strong>
                          </span>
                        </span>
                        <span>
                          SLA: {targetMin}m {isOverdue ? '• OVERDUE' : ''}
                        </span>
                      </div>
                    )}

                    {/* Timing & Customer Info */}
                    <div className="p-3 rounded-2xl bg-black/50 border border-white/10 text-xs space-y-1">
                      <div className="flex items-center justify-between font-semibold text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock size={13} className="text-racing-red" />
                          {order.pickupTimeLabel || 'ASAP'}
                        </span>
                        <span className="font-mono text-racing-red font-bold">
                          {order.totalRon.toFixed(2)} RON
                        </span>
                      </div>
                      <div className="text-white/75 flex items-center justify-between">
                        <span>{order.customerName}</span>
                        <span className="font-mono text-[11px] text-white/60 inline-flex items-center gap-1">
                          <Phone size={11} />
                          {order.customerPhone}
                        </span>
                      </div>
                      {order.deliveryAddress && (
                        <div className="text-[11px] font-mono text-amber-200 pt-0.5">
                          Delivery: {order.deliveryAddress}
                        </div>
                      )}
                    </div>

                    {/* Items, Customizer Extras/Removals & Per-Item Station Controls */}
                    <ul className="space-y-2.5 py-1">
                      {visibleItems.map((it: any) => {
                        const stStatus = it.stationStatus || 'QUEUED';
                        const nextItemState = NEXT_ITEM_STATION_STATUS[stStatus];
                        const parsedMods = parseItemCustomizations(it);

                        return (
                          <li
                            key={it.id}
                            className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 text-xs space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className={`font-black text-white ${tabletMode ? 'text-base' : 'text-sm'}`}>
                                  {it.quantity}× {it.productName}
                                </div>
                                <div className="font-mono text-[10px] text-white/50">
                                  Station: {(it.prepStation || 'COFFEE_BAR').replace('_', ' ')}
                                </div>
                              </div>

                              {ACTIVE_STATUSES.includes(order.status) && nextItemState ? (
                                <button
                                  type="button"
                                  disabled={updatingId === it.id}
                                  onClick={() =>
                                    updateOrder(order.id, {
                                      orderItemId: it.id,
                                      stationStatus: nextItemState,
                                    })
                                  }
                                  className={`px-3 py-1.5 rounded-xl font-orbitron text-[10px] font-bold uppercase cursor-pointer shrink-0 ${
                                    stStatus === 'QUEUED'
                                      ? 'bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/40 text-amber-200'
                                      : 'bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/40 text-emerald-200'
                                  }`}
                                >
                                  {stStatus === 'QUEUED' ? 'Start Item' : 'Item Ready'}
                                </button>
                              ) : (
                                <span
                                  className={`px-2 py-0.5 rounded-full font-orbitron text-[9px] font-bold uppercase ${
                                    stStatus === 'READY'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-white/10 text-white/60'
                                  }`}
                                >
                                  {stStatus}
                                </span>
                              )}
                            </div>

                            {/* Structured Customizer Badges for Kitchen & Barista */}
                            {parsedMods.options.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {parsedMods.options.map((opt, idx) => (
                                  <span
                                    key={idx}
                                    className={`px-2 py-0.5 rounded-md font-mono text-[11px] border ${
                                      (opt.priceDeltaRon || 0) > 0
                                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200 font-bold'
                                        : 'bg-black/60 border-white/15 text-amber-200'
                                    }`}
                                  >
                                    {(opt.priceDeltaRon || 0) > 0 ? `+ ${opt.optionName}` : `${opt.groupName}: ${opt.optionName}`}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              parsedMods.fallbackSummary && (
                                <div className="text-amber-300 font-medium">
                                  → {parsedMods.fallbackSummary}
                                </div>
                              )
                            )}

                            {parsedMods.removed.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {parsedMods.removed.map((rem) => (
                                  <span
                                    key={rem}
                                    className="px-2 py-0.5 rounded-md bg-red-500/20 border border-red-400/50 font-mono text-[11px] font-bold text-red-200 uppercase"
                                  >
                                    ✕ FĂRĂ / NO: {rem}
                                  </span>
                                ))}
                              </div>
                            )}

                            {it.notes && (
                              <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-200 font-medium">
                                Note: {it.notes}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    {order.specialInstructions && (
                      <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs">
                        <strong>Special Instructions:</strong> {order.specialInstructions}
                      </div>
                    )}
                  </div>

                  {/* Payment & Whole-Order Status Controls */}
                  <div className="pt-3 border-t border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-white/60">
                        {order.payment?.method?.replace(/_/g, ' ')} •{' '}
                        <strong className={isPaid ? 'text-emerald-400' : 'text-amber-300'}>
                          {order.payment?.status || 'PENDING'}
                        </strong>
                      </span>

                      {!isPaid && order.status !== 'CANCELLED' && (
                        <button
                          type="button"
                          disabled={updatingId === order.id}
                          onClick={() =>
                            updateOrder(order.id, {
                              paymentStatus: 'PAID',
                              referenceNote: 'Marked paid at counter/table',
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-orbitron text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CreditCard size={11} />
                          Mark Paid
                        </button>
                      )}
                    </div>

                    <div className="flex gap-2">
                      {nextAction && (
                        <button
                          type="button"
                          disabled={updatingId === order.id}
                          onClick={() => updateOrder(order.id, { status: nextAction.next })}
                          className={`flex-1 ${
                            tabletMode ? 'min-h-[52px] text-sm' : 'min-h-[44px] text-xs'
                          } py-2.5 px-4 rounded-xl font-orbitron font-black uppercase tracking-wider cursor-pointer transition-colors ${nextAction.color}`}
                        >
                          {nextAction.label}
                        </button>
                      )}

                      {order.status !== 'COMPLETED' && order.status !== 'CANCELLED' && (
                        <button
                          type="button"
                          disabled={updatingId === order.id}
                          onClick={() => updateOrder(order.id, { status: 'CANCELLED' })}
                          aria-label={`Cancel order ${order.orderNumber}`}
                          className="min-h-[44px] px-3 py-2.5 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 text-white/60 hover:text-red-300 cursor-pointer"
                        >
                          <XCircle size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
