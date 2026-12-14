'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck,
  Clock,
  Download,
  Handshake,
  Plus,
  Sparkles,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useLocation } from '@/context/LocationContext';
import { resilientFetch } from '@/lib/networkClient';

export default function AdminOverviewPage() {
  const { activeLocation, activeLocationId, setActiveLocationId, refreshLocations } = useLocation();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Add New Location Expansion Form
  const [showNewLoc, setShowNewLoc] = useState(false);
  const [locName, setLocName] = useState('');
  const [locCity, setLocCity] = useState('');
  const [locAddress, setLocAddress] = useState('');
  const [locType, setLocType] = useState<'CAFE' | 'RESTAURANT' | 'HYBRID'>('RESTAURANT');
  const [locMsg, setLocMsg] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setNetworkError(null);
    try {
      const q = activeLocationId ? `?locationId=${activeLocationId}` : '';
      const res = await resilientFetch(`/api/v1/analytics${q}`, { cache: 'no-store' });
      if (res.ok) {
        setData(await res.json());
      } else {
        throw new Error('Analytics temporarily unavailable');
      }
    } catch {
      setNetworkError('Unable to load analytics over current connection. Reconnect and tap Refresh.');
    } finally {
      setLoading(false);
    }
  }, [activeLocationId]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const toggleRaceWeekend = async () => {
    if (!activeLocation) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setLocMsg('Offline: connect to update Race Weekend Mode.');
      return;
    }
    try {
      await fetch('/api/v1/locations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: activeLocation.id,
          raceWeekendMode: !activeLocation.raceWeekendMode,
        }),
      });
      await refreshLocations();
      await loadAnalytics();
    } catch {
      setLocMsg('Network error updating Race Weekend Mode.');
    }
  };

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocMsg(null);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setLocMsg('Offline: internet connection required to add a location.');
      return;
    }
    try {
      const res = await fetch('/api/v1/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: locName,
          city: locCity,
          shortName: `${locCity} • ${locType}`,
          address: locAddress,
          type: locType,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setLocMsg(
          `Added new location "${json.location.name}" with 5-zone floor plan, 3 preparation stations & menu availability!`
        );
        setLocName('');
        setLocCity('');
        setLocAddress('');
        setShowNewLoc(false);
        await refreshLocations();
        await loadAnalytics();
      } else {
        setLocMsg(json.error || 'Could not add location.');
      }
    } catch {
      setLocMsg('Network error while creating location.');
    }
  };

  const ov = data?.overview || {};
  const cust = data?.customerStats || {};
  const locationsBreakdown = data?.locationBreakdown || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase text-racing-red">
            CENTRALIZED EXECUTIVE OVERVIEW • {activeLocation?.shortName || 'ALL LOCATIONS'}
          </span>
          <h1 className="font-orbitron text-2xl font-black uppercase mt-1">
            {activeLocation?.name || 'APEX Operations'}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={toggleRaceWeekend}
            className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer border ${
              activeLocation?.raceWeekendMode
                ? 'bg-racing-red text-white border-racing-red'
                : 'bg-black/50 text-white/75 border-white/15'
            }`}
          >
            <Sparkles size={14} />
            <span>Race Weekend Mode: {activeLocation?.raceWeekendMode ? 'ON' : 'OFF'}</span>
          </button>

          <a
            href="/api/v1/analytics?format=csv"
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-orbitron font-bold uppercase tracking-wider flex items-center gap-1.5"
          >
            <Download size={14} className="text-racing-red" />
            <span>Export CSV</span>
          </a>

          <button
            type="button"
            onClick={() => setShowNewLoc((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
          >
            <Building2 size={14} className="text-racing-red" />
            <span>+ Expand Location</span>
          </button>
        </div>
      </div>

      {networkError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-red-950/70 border border-red-500/45 text-red-100 text-xs flex items-center justify-between gap-3"
        >
          <span>{networkError}</span>
          <button
            type="button"
            onClick={loadAnalytics}
            className="px-3 py-1.5 rounded-xl bg-racing-red text-white font-orbitron text-[10px] font-bold uppercase cursor-pointer"
          >
            Refresh
          </button>
        </div>
      )}

      {locMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs">
          {locMsg}
        </div>
      )}

      {showNewLoc && (
        <form
          onSubmit={handleCreateLocation}
          className="rounded-3xl bg-zinc-900 border border-racing-red/40 p-6 space-y-4"
        >
          <h2 className="font-orbitron text-sm font-bold uppercase">
            Add New Café or Restaurant Location
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="nl-name" className="block text-xs uppercase text-white/70 mb-1">Venue Name *</label>
              <input
                id="nl-name"
                type="text"
                required
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                placeholder="APEX Bistro Cluj"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="nl-city" className="block text-xs uppercase text-white/70 mb-1">City *</label>
              <input
                id="nl-city"
                type="text"
                required
                value={locCity}
                onChange={(e) => setLocCity(e.target.value)}
                placeholder="Cluj-Napoca"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="nl-addr" className="block text-xs uppercase text-white/70 mb-1">Street Address *</label>
              <input
                id="nl-addr"
                type="text"
                required
                value={locAddress}
                onChange={(e) => setLocAddress(e.target.value)}
                placeholder="Str. Eroilor 14"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="nl-type" className="block text-xs uppercase text-white/70 mb-1">Format</label>
              <select
                id="nl-type"
                value={locType}
                onChange={(e) => setLocType(e.target.value as any)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              >
                <option value="RESTAURANT">Restaurant &amp; Bistro</option>
                <option value="CAFE">Specialty Café</option>
                <option value="HYBRID">Hybrid Roastery &amp; Lounge</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus size={14} />
            Create Venue
          </button>
        </form>
      )}

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-zinc-900/60 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-zinc-900/90 border border-white/10 p-5">
            <div className="flex items-center justify-between text-xs text-white/55 font-mono">
              <span>TODAY&apos;S REVENUE</span>
              <TrendingUp size={15} className="text-emerald-400" />
            </div>
            <div className="font-orbitron text-2xl font-black text-white mt-2">
              {(ov.todayRevenueRon ?? 0).toFixed(2)} RON
            </div>
            <p className="text-[11px] text-white/50 mt-1">
              Cumulative: {(ov.totalRevenueRon ?? 0).toFixed(2)} RON ({ov.totalOrders ?? 0} orders)
            </p>
          </div>

          <div className="rounded-2xl bg-zinc-900/90 border border-white/10 p-5">
            <div className="flex items-center justify-between text-xs text-white/55 font-mono">
              <span>PENDING STATION ORDERS</span>
              <Clock size={15} className="text-amber-400" />
            </div>
            <div className="font-orbitron text-2xl font-black text-amber-300 mt-2">
              {ov.pendingOrdersCount ?? 0}
            </div>
            <Link href="/admin/orders" className="text-[11px] text-racing-red hover:underline mt-1 inline-block">
              Manage Orders →
            </Link>
          </div>

          <div className="rounded-2xl bg-zinc-900/90 border border-white/10 p-5">
            <div className="flex items-center justify-between text-xs text-white/55 font-mono">
              <span>RESERVATIONS &amp; WAITLIST</span>
              <CalendarCheck size={15} className="text-cyan-400" />
            </div>
            <div className="font-orbitron text-2xl font-black text-white mt-2">
              {ov.activeReservationsCount ?? 0}{' '}
              <span className="text-sm font-mono text-amber-300">
                ({ov.waitlistCount ?? 0} waitlist)
              </span>
            </div>
            <Link href="/admin/reservations" className="text-[11px] text-racing-red hover:underline mt-1 inline-block">
              Floor Plan &amp; Waitlist →
            </Link>
          </div>

          <div className="rounded-2xl bg-zinc-900/90 border border-white/10 p-5">
            <div className="flex items-center justify-between text-xs text-white/55 font-mono">
              <span>LOW-STOCK WARNINGS</span>
              <AlertTriangle size={15} className={(ov.lowStockCount ?? 0) > 0 ? 'text-racing-red' : 'text-emerald-400'} />
            </div>
            <div className="font-orbitron text-2xl font-black text-racing-red mt-2">
              {ov.lowStockCount ?? 0}
            </div>
            <Link href="/admin/inventory" className="text-[11px] text-racing-red hover:underline mt-1 inline-block">
              Restock Inventory →
            </Link>
          </div>
        </div>
      )}

      {/* Multi-Location Centralized Overview */}
      {locationsBreakdown.length > 0 && (
        <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-orbitron text-sm font-bold uppercase flex items-center gap-2">
                <Building2 size={16} className="text-racing-red" />
                Multi-Location Network Overview ({locationsBreakdown.length} Venues)
              </h2>
              <p className="text-xs text-white/55 mt-0.5">
                Separate menus, staff rosters, preparation stations, and inventories managed centrally.
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href="/admin/discounts"
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-orbitron uppercase inline-flex items-center gap-1.5"
              >
                <Tag size={13} className="text-racing-red" />
                Discounts ({data?.discountStats?.activeCount ?? 0})
              </Link>
              <Link
                href="/admin/partnerships"
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-orbitron uppercase inline-flex items-center gap-1.5"
              >
                <Handshake size={13} className="text-racing-red" />
                Partnerships ({data?.corporateImpact?.partnershipApplicationsCount ?? 0})
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-black/60 font-orbitron text-[10px] uppercase text-white/65">
                <tr>
                  <th className="py-3 px-4">Venue</th>
                  <th className="py-3 px-4">Format</th>
                  <th className="py-3 px-4">Revenue (RON)</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-4">Bookings</th>
                  <th className="py-3 px-4">Stations / Staff</th>
                  <th className="py-3 px-4">Low Stock</th>
                  <th className="py-3 px-4">Scope</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {locationsBreakdown.map((loc: any) => {
                  const isCurrent = loc.id === activeLocationId;
                  return (
                    <tr key={loc.id} className={isCurrent ? 'bg-racing-red/10' : 'hover:bg-white/5'}>
                      <td className="py-3 px-4">
                        <div className="font-orbitron font-bold text-white">{loc.shortName}</div>
                        <div className="text-[11px] text-white/50">{loc.city}</div>
                      </td>
                      <td className="py-3 px-4 font-mono">{loc.type}</td>
                      <td className="py-3 px-4 font-mono font-bold text-white">
                        {loc.totalRevenueRon.toFixed(2)} RON
                      </td>
                      <td className="py-3 px-4 font-mono">{loc.ordersCount}</td>
                      <td className="py-3 px-4 font-mono">{loc.activeReservationsCount}</td>
                      <td className="py-3 px-4 font-mono">
                        {loc.prepStationsCount} stations • {loc.staffCount} staff
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <span className={loc.lowStockCount > 0 ? 'text-racing-red font-bold' : 'text-emerald-400'}>
                          {loc.lowStockCount} alerts
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => setActiveLocationId(loc.id)}
                          className={`px-3 py-1 rounded-lg font-orbitron text-[10px] font-bold uppercase cursor-pointer ${
                            isCurrent
                              ? 'bg-racing-red text-white'
                              : 'bg-white/10 hover:bg-white/20 text-white'
                          }`}
                        >
                          {isCurrent ? 'Active' : 'Inspect'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Customer Statistics, Popular Products & 7-Day Daily Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-orbitron text-sm font-bold uppercase flex items-center gap-2">
              <Users size={15} className="text-racing-red" />
              Customer Statistics
            </h2>
            <Link href="/admin/settings" className="text-xs text-racing-red hover:underline">
              Loyalty →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-black/45 border border-white/10">
              <div className="font-mono text-[10px] text-white/50">REGISTERED</div>
              <div className="font-orbitron text-xl font-black mt-1">
                {cust.totalRegisteredCustomers ?? 0}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-black/45 border border-white/10">
              <div className="font-mono text-[10px] text-white/50">RETENTION RATE</div>
              <div className="font-orbitron text-xl font-black text-emerald-400 mt-1">
                {cust.retentionRatePct ?? 0}%
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-black/45 border border-white/10">
              <div className="font-mono text-[10px] text-white/50">AVG ORDER</div>
              <div className="font-orbitron text-base font-black text-white mt-1">
                {(cust.averageOrderValueRon ?? 0).toFixed(1)} RON
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-black/45 border border-white/10">
              <div className="font-mono text-[10px] text-white/50">LOYALTY PASSES</div>
              <div className="font-orbitron text-xl font-black text-racing-red mt-1">
                {cust.loyaltyMembersCount ?? 0}
              </div>
            </div>
          </div>

          {cust.tierBreakdown && (
            <div className="pt-2 border-t border-white/10 grid grid-cols-4 gap-2 text-center font-mono text-[10px]">
              {Object.entries(cust.tierBreakdown).map(([tier, cnt]) => (
                <div key={tier} className="p-2 rounded-xl bg-black/40 border border-white/5">
                  <div className="text-white/50">{tier}</div>
                  <div className="text-white font-bold text-xs mt-0.5">{String(cnt)}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-4 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-orbitron text-sm font-bold uppercase">Top Menu Products</h2>
            <Link href="/admin/products" className="text-xs text-racing-red hover:underline">
              Edit Menu →
            </Link>
          </div>
          {data?.popularProducts?.length ? (
            <div className="space-y-2.5">
              {data.popularProducts.slice(0, 5).map((p: any, idx: number) => (
                <div
                  key={p.productId}
                  className="p-3 rounded-2xl bg-black/45 border border-white/10 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-orbitron font-black text-racing-red">#{idx + 1}</span>
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{p.name}</div>
                      <div className="text-white/50 font-mono text-[11px]">{p.quantity} sold</div>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-white shrink-0">{p.revenueRon.toFixed(0)} RON</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-white/50">No completed product sales yet.</p>
          )}
        </section>

        <section className="lg:col-span-4 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-orbitron text-sm font-bold uppercase">7-Day Revenue</h2>
            <Link href="/admin/analytics" className="text-xs text-racing-red hover:underline flex items-center gap-1">
              Charts <ArrowRight size={12} />
            </Link>
          </div>
          <div className="space-y-2.5">
            {(data?.dailySeries || []).map((d: any) => {
              const maxRev = Math.max(
                100,
                ...((data?.dailySeries || []).map((x: any) => x.revenueRon) as number[])
              );
              const pct = Math.min(100, Math.round((d.revenueRon / maxRev) * 100));
              return (
                <div key={d.date} className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-white/70">{d.label}</span>
                    <span className="text-white">
                      {d.revenueRon.toFixed(0)} RON ({d.orders})
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-black/60 overflow-hidden">
                    <div
                      className="h-full bg-racing-red rounded-full transition-all"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
