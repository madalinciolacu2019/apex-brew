'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, BarChart3, Building2, CalendarCheck, Clock, Download, TrendingUp, Users } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';

export default function AdminAnalyticsPage() {
  const { activeLocationId, activeLocation } = useLocation();
  const [scopeAll, setScopeAll] = useState(false);
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const q = !scopeAll && activeLocationId ? `?locationId=${activeLocationId}` : '';
      const res = await fetch(`/api/v1/analytics${q}`, { cache: 'no-store' });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [activeLocationId, scopeAll]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const daily = data?.dailySeries || [];
  const monthly = data?.monthlySeries || [];
  const resStats = data?.reservationStats || {};
  const popular = data?.popularProducts || [];
  const cust = data?.customerStats || {};
  const locations = data?.locationBreakdown || [];
  const peakHours = data?.peakHoursSeries || [];
  const busiestHour = data?.busiestHour || null;
  const lowStockItems = data?.lowStockItems || [];

  const maxDaily = Math.max(100, ...daily.map((d: any) => d.revenueRon));
  const maxMonthly = Math.max(100, ...monthly.map((m: any) => m.revenueRon));
  const maxPeakActivity = Math.max(1, ...peakHours.map((p: any) => p.totalActivity || 0));

  const csvUrl =
    !scopeAll && activeLocationId
      ? `/api/v1/analytics?locationId=${activeLocationId}&format=csv`
      : '/api/v1/analytics?format=csv';

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-orbitron text-2xl font-black uppercase">
            Business &amp; Location Analytics
          </h1>
          <p className="text-xs text-white/60 mt-1">
            Verified revenue in RON, customer retention, product performance, reservation conversion, and multi-location comparisons.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setScopeAll(false)}
            className={`px-4 py-2 rounded-xl font-orbitron text-xs font-bold uppercase cursor-pointer ${
              !scopeAll ? 'bg-racing-red text-white' : 'bg-black/50 text-white/65 border border-white/10'
            }`}
          >
            {activeLocation?.shortName || 'Active Location'}
          </button>
          <button
            type="button"
            onClick={() => setScopeAll(true)}
            className={`px-4 py-2 rounded-xl font-orbitron text-xs font-bold uppercase cursor-pointer ${
              scopeAll ? 'bg-racing-red text-white' : 'bg-black/50 text-white/65 border border-white/10'
            }`}
          >
            All Locations Combined
          </button>
          <a
            href={csvUrl}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 font-orbitron text-xs font-bold uppercase inline-flex items-center gap-1.5"
          >
            <Download size={13} className="text-racing-red" />
            <span>Export CSV Report</span>
          </a>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 rounded-3xl bg-zinc-900/60 animate-pulse" />
          <div className="h-72 rounded-3xl bg-zinc-900/60 animate-pulse" />
        </div>
      ) : (
        <>
          {/* Customer Statistics Summary */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-zinc-900/85 border border-white/10 p-5">
              <div className="font-mono text-[10px] text-white/50 uppercase">REGISTERED CUSTOMERS</div>
              <div className="font-orbitron text-2xl font-black text-white mt-1">
                {cust.totalRegisteredCustomers ?? 0}
              </div>
              <p className="text-[11px] text-white/45 mt-0.5">
                {cust.loyaltyMembersCount ?? 0} active Paddock Passes
              </p>
            </div>
            <div className="rounded-2xl bg-zinc-900/85 border border-white/10 p-5">
              <div className="font-mono text-[10px] text-white/50 uppercase">UNIQUE ORDERING GUESTS</div>
              <div className="font-orbitron text-2xl font-black text-white mt-1">
                {cust.uniqueOrderingCustomers ?? 0}
              </div>
              <p className="text-[11px] text-white/45 mt-0.5">
                {cust.repeatCustomers ?? 0} repeat guests (2+ orders)
              </p>
            </div>
            <div className="rounded-2xl bg-zinc-900/85 border border-white/10 p-5">
              <div className="font-mono text-[10px] text-white/50 uppercase">CUSTOMER RETENTION</div>
              <div className="font-orbitron text-2xl font-black text-emerald-400 mt-1">
                {cust.retentionRatePct ?? 0}%
              </div>
              <p className="text-[11px] text-white/45 mt-0.5">Verified repeat order ratio</p>
            </div>
            <div className="rounded-2xl bg-zinc-900/85 border border-white/10 p-5">
              <div className="font-mono text-[10px] text-white/50 uppercase">AVERAGE TICKET SIZE</div>
              <div className="font-orbitron text-2xl font-black text-racing-red mt-1">
                {(cust.averageOrderValueRon ?? 0).toFixed(2)} RON
              </div>
              <p className="text-[11px] text-white/45 mt-0.5">
                {data?.discountStats?.totalRedemptions ?? 0} promo redemptions
              </p>
            </div>
          </section>

          {/* Daily & Monthly Revenue Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-orbitron text-sm font-bold uppercase flex items-center gap-2">
                  <TrendingUp size={16} className="text-racing-red" />
                  Daily Revenue &amp; Order Trends (Last 7 Days)
                </h2>
              </div>

              <div className="grid grid-cols-7 gap-2 items-end h-48 pt-6 border-b border-white/10 pb-2">
                {daily.map((d: any) => {
                  const heightPct = Math.max(6, Math.round((d.revenueRon / maxDaily) * 100));
                  return (
                    <div key={d.date} className="flex flex-col items-center justify-end h-full gap-1.5">
                      <span className="font-mono text-[10px] text-white/70">
                        {Math.round(d.revenueRon)}
                      </span>
                      <div
                        className="w-full max-w-[34px] rounded-t-lg bg-gradient-to-t from-racing-red/60 to-racing-red transition-all"
                        style={{ height: `${heightPct}%` }}
                        title={`${d.label}: ${d.revenueRon} RON (${d.orders} orders)`}
                      />
                      <span className="font-mono text-[9px] text-white/55 text-center leading-tight">
                        {d.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-orbitron text-sm font-bold uppercase flex items-center gap-2">
                  <BarChart3 size={16} className="text-racing-red" />
                  Monthly Revenue (6-Month Horizon)
                </h2>
              </div>

              <div className="grid grid-cols-6 gap-3 items-end h-48 pt-6 border-b border-white/10 pb-2">
                {monthly.map((m: any) => {
                  const heightPct = Math.max(6, Math.round((m.revenueRon / maxMonthly) * 100));
                  return (
                    <div key={m.month} className="flex flex-col items-center justify-end h-full gap-1.5">
                      <span className="font-mono text-[10px] text-white/70">
                        {Math.round(m.revenueRon)}
                      </span>
                      <div
                        className="w-full max-w-[38px] rounded-t-lg bg-gradient-to-t from-amber-500/60 to-amber-400 transition-all"
                        style={{ height: `${heightPct}%` }}
                        title={`${m.month}: ${m.revenueRon} RON (${m.orders} orders)`}
                      />
                      <span className="font-mono text-[9px] text-white/55 text-center">{m.month}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Peak Hours (07:00 - 23:00) & Low-Stock Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-8 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-orbitron text-sm font-bold uppercase flex items-center gap-2">
                  <Clock size={16} className="text-racing-red" />
                  Peak Hours Traffic (Orders + Table Bookings by Hour)
                </h2>
                {busiestHour && busiestHour.totalActivity > 0 && (
                  <span className="px-3 py-1 rounded-full bg-racing-red/15 border border-racing-red/40 font-mono text-[11px] text-amber-200">
                    Busiest Window: <strong>{busiestHour.label}</strong> ({busiestHour.orders} orders, {busiestHour.reservations} bookings)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-17 gap-1.5 items-end h-44 pt-6 border-b border-white/10 pb-2" style={{ gridTemplateColumns: `repeat(${Math.max(1, peakHours.length)}, minmax(0, 1fr))` }}>
                {peakHours.map((ph: any) => {
                  const pct = Math.max(6, Math.round(((ph.totalActivity || 0) / maxPeakActivity) * 100));
                  const isPeak = busiestHour && busiestHour.hour === ph.hour && ph.totalActivity > 0;
                  return (
                    <div key={ph.hour} className="flex flex-col items-center justify-end h-full gap-1">
                      <span className="font-mono text-[9px] text-white/65">
                        {ph.totalActivity}
                      </span>
                      <div
                        className={`w-full max-w-[24px] rounded-t-md transition-all ${
                          isPeak
                            ? 'bg-racing-red shadow-[0_0_14px_rgba(225,6,0,0.5)]'
                            : ph.totalActivity > 0
                            ? 'bg-gradient-to-t from-zinc-700 to-amber-300/80'
                            : 'bg-white/10'
                        }`}
                        style={{ height: `${pct}%` }}
                        title={`${ph.label} — ${ph.orders} orders (${ph.revenueRon} RON) + ${ph.reservations} bookings`}
                      />
                      <span className="font-mono text-[9px] text-white/50">
                        {String(ph.hour).padStart(2, '0')}h
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-4 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-orbitron text-sm font-bold uppercase flex items-center gap-2">
                  <AlertTriangle size={15} className="text-racing-red" />
                  Low-Stock Items ({lowStockItems.length})
                </h2>
                <Link href="/admin/inventory" className="text-xs text-racing-red hover:underline">
                  Restock →
                </Link>
              </div>

              {lowStockItems.length === 0 ? (
                <p className="text-xs text-emerald-400 py-6 text-center">
                  All ingredients and stock levels are above minimum thresholds.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                  {lowStockItems.map((inv: any) => (
                    <div
                      key={inv.id}
                      className="p-3 rounded-2xl bg-red-950/25 border border-red-500/35 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{inv.name}</div>
                        <div className="font-mono text-[10px] text-white/50">
                          Min required: {inv.minStockLevel} {inv.unit}
                        </div>
                      </div>
                      <span className="font-mono font-bold text-racing-red shrink-0">
                        {inv.stockQuantity} {inv.unit}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Most Popular Products & Reservation Statistics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
              <h2 className="font-orbitron text-sm font-bold uppercase">Product Performance Analytics</h2>
              {popular.length === 0 ? (
                <p className="text-xs text-white/50">No order items recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {popular.map((p: any, idx: number) => (
                    <div
                      key={p.productId}
                      className="p-3.5 rounded-2xl bg-black/50 border border-white/10 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg bg-racing-red/20 text-racing-red font-orbitron font-black flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="font-semibold text-white">{p.name}</div>
                          <div className="font-mono text-white/50">{p.quantity} units ordered</div>
                        </div>
                      </div>
                      <span className="font-orbitron font-black text-white">
                        {p.revenueRon.toFixed(2)} RON
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
              <h2 className="font-orbitron text-sm font-bold uppercase flex items-center gap-2">
                <CalendarCheck size={16} className="text-racing-red" />
                Reservation &amp; Waitlist Analytics
              </h2>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-2xl bg-black/50 border border-white/10">
                  <div className="text-white/50 font-mono">TOTAL BOOKINGS</div>
                  <div className="font-orbitron text-2xl font-black mt-1">{resStats.total ?? 0}</div>
                </div>
                <div className="p-4 rounded-2xl bg-black/50 border border-white/10">
                  <div className="text-white/50 font-mono">AVG PARTY SIZE</div>
                  <div className="font-orbitron text-2xl font-black text-racing-red mt-1">
                    {resStats.averageGuests ?? 0}p
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-black/50 border border-white/10">
                  <div className="text-white/50 font-mono">APPROVED</div>
                  <div className="font-orbitron text-xl font-black text-emerald-400 mt-1">
                    {resStats.approved ?? 0}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-black/50 border border-white/10">
                  <div className="text-white/50 font-mono">ACTIVE WAITLIST</div>
                  <div className="font-orbitron text-xl font-black text-amber-300 mt-1">
                    {resStats.waitlistActive ?? 0}
                  </div>
                </div>
              </div>

              {cust.tierBreakdown && (
                <div className="p-4 rounded-2xl bg-black/45 border border-white/10 space-y-2">
                  <div className="font-mono text-[10px] text-white/55 uppercase flex items-center gap-1.5">
                    <Users size={12} className="text-racing-red" />
                    Paddock Pass Tier Distribution
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center font-mono text-xs">
                    {Object.entries(cust.tierBreakdown).map(([tier, cnt]) => (
                      <div key={tier} className="p-2 rounded-xl bg-zinc-900">
                        <div className="text-[10px] text-white/50">{tier}</div>
                        <div className="font-bold text-white mt-0.5">{String(cnt)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Multi-Location Analytics Breakdown */}
          {locations.length > 0 && (
            <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
              <h2 className="font-orbitron text-sm font-bold uppercase flex items-center gap-2">
                <Building2 size={16} className="text-racing-red" />
                Location-Specific Performance Comparison
              </h2>
              <div className="overflow-x-auto rounded-2xl border border-white/10">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-black/60 font-orbitron text-[10px] uppercase text-white/65">
                    <tr>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Today Revenue</th>
                      <th className="py-3 px-4">Cumulative Revenue</th>
                      <th className="py-3 px-4">Orders</th>
                      <th className="py-3 px-4">Tables</th>
                      <th className="py-3 px-4">Active Bookings</th>
                      <th className="py-3 px-4">Staff / Stations</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {locations.map((loc: any) => (
                      <tr key={loc.id} className="hover:bg-white/5">
                        <td className="py-3 px-4 font-semibold text-white">
                          {loc.name} <span className="text-white/45 font-mono">({loc.type})</span>
                        </td>
                        <td className="py-3 px-4 font-mono">{loc.todayRevenueRon.toFixed(2)} RON</td>
                        <td className="py-3 px-4 font-mono font-bold text-racing-red">
                          {loc.totalRevenueRon.toFixed(2)} RON
                        </td>
                        <td className="py-3 px-4 font-mono">{loc.ordersCount}</td>
                        <td className="py-3 px-4 font-mono">{loc.tablesCount}</td>
                        <td className="py-3 px-4 font-mono">{loc.activeReservationsCount}</td>
                        <td className="py-3 px-4 font-mono">
                          {loc.staffCount} staff • {loc.prepStationsCount} stations
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
