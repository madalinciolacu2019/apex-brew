'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  UserCheck,
  UserX,
} from 'lucide-react';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [pointsDelta, setPointsDelta] = useState<number>(50);
  const [pointsReason, setPointsReason] = useState('Hospitality gesture / Paddock Pass bonus');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCustomers = useCallback(async (query = '') => {
    setLoading(true);
    try {
      const q = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
      const res = await fetch(`/api/v1/customers${q}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const list = data.customers || [];
        setCustomers(list);
        setSelectedCustomer((prev: any) =>
          prev ? list.find((c: any) => c.id === prev.id) || null : list[0] || null
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !pointsDelta) return;
    setFeedback(null);

    const res = await fetch('/api/v1/customers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: selectedCustomer.id,
        pointsDelta: Number(pointsDelta),
        reason: pointsReason,
      }),
    });

    if (res.ok) {
      setFeedback(
        `Adjusted ${pointsDelta > 0 ? `+${pointsDelta}` : pointsDelta} pts for ${selectedCustomer.fullName}.`
      );
      await loadCustomers(search);
    }
  };

  const handleToggleActive = async (cust: any) => {
    await fetch('/api/v1/customers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: cust.id,
        isActive: !cust.isActive,
      }),
    });
    await loadCustomers(search);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-orbitron text-2xl font-black uppercase">
            Customer &amp; Paddock Pass Directory
          </h1>
          <p className="text-xs text-white/60 mt-1">
            Inspect registered guests, total spend in RON, reservation history, and manage Paddock Pass loyalty balances.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadCustomers(search);
            }}
            className="relative"
          >
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              className="min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            />
          </form>
          <button
            type="button"
            onClick={() => loadCustomers(search)}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron uppercase inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className="text-racing-red" />
            Sync
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 size={15} />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Customers Table */}
        <div className="xl:col-span-7 overflow-x-auto rounded-3xl bg-zinc-900/85 border border-white/10">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-black/60 font-orbitron text-[10px] uppercase text-white/65">
              <tr>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Paddock Pass</th>
                <th className="py-3.5 px-4">Orders / Spend</th>
                <th className="py-3.5 px-4">Bookings</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-white/50">
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-white/50">
                    No matching customers found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedCustomer(c)}
                    className={`cursor-pointer hover:bg-white/5 ${
                      selectedCustomer?.id === c.id ? 'bg-racing-red/10' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{c.fullName}</div>
                      <div className="font-mono text-[11px] text-white/55">{c.email}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-racing-red/20 text-racing-red font-orbitron text-[10px] font-bold uppercase">
                        {c.loyalty?.tier || 'ROOKIE'}
                      </span>
                      <div className="font-mono text-[11px] text-white/75 mt-1">
                        {c.loyalty?.points ?? 0} pts
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <div className="text-white font-bold">{c.totalSpentRon.toFixed(2)} RON</div>
                      <div className="text-[11px] text-white/50">{c.ordersCount} orders</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">{c.reservationsCount}</td>
                    <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(c)}
                        className={`px-2.5 py-1 rounded-full font-orbitron text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer ${
                          c.isActive
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-red-500/20 text-red-300'
                        }`}
                      >
                        {c.isActive ? <UserCheck size={11} /> : <UserX size={11} />}
                        {c.isActive ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Customer Inspector & Loyalty Adjuster */}
        <aside className="xl:col-span-5 rounded-3xl bg-zinc-900/90 border border-white/10 p-6 space-y-5">
          {!selectedCustomer ? (
            <p className="text-xs text-white/50 py-8 text-center">
              Select a customer to view their Paddock Pass ledger and order history.
            </p>
          ) : (
            <>
              <div className="border-b border-white/10 pb-4">
                <span className="font-mono text-[10px] uppercase text-racing-red">
                  PASS ID: {selectedCustomer.loyalty?.memberCode || 'UNASSIGNED'}
                </span>
                <h2 className="font-orbitron text-lg font-black uppercase mt-0.5">
                  {selectedCustomer.fullName}
                </h2>
                <p className="text-xs text-white/60 font-mono">
                  @{selectedCustomer.username} • {selectedCustomer.email}{' '}
                  {selectedCustomer.phone ? `• ${selectedCustomer.phone}` : ''}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                <div className="p-3 rounded-2xl bg-black/50 border border-white/10">
                  <div className="font-mono text-[10px] text-white/50">POINTS</div>
                  <div className="font-orbitron text-base font-black text-white mt-0.5">
                    {selectedCustomer.loyalty?.points ?? 0}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-black/50 border border-white/10">
                  <div className="font-mono text-[10px] text-white/50">LIFETIME XP</div>
                  <div className="font-orbitron text-base font-black text-racing-red mt-0.5">
                    {selectedCustomer.loyalty?.lifetimePoints ?? 0}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-black/50 border border-white/10">
                  <div className="font-mono text-[10px] text-white/50">FAVORITES</div>
                  <div className="font-orbitron text-base font-black text-amber-300 mt-0.5">
                    {selectedCustomer.favoritesCount}
                  </div>
                </div>
              </div>

              {/* Manual Points Bonus / Adjustment */}
              <form
                onSubmit={handleAdjustPoints}
                className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-3"
              >
                <div className="font-orbitron text-xs font-bold uppercase flex items-center gap-1.5 text-amber-200">
                  <Award size={14} className="text-racing-red" />
                  <span>Credit or Adjust Paddock Pass Points</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    required
                    value={pointsDelta}
                    onChange={(e) => setPointsDelta(Number(e.target.value))}
                    aria-label="Points delta"
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/15 font-mono text-xs text-white"
                  />
                  <input
                    type="text"
                    required
                    value={pointsReason}
                    onChange={(e) => setPointsReason(e.target.value)}
                    placeholder="Adjustment reason"
                    className="col-span-2 min-h-[40px] px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/15 text-xs text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Apply Points Adjustment</span>
                </button>
              </form>

              {/* Recent Orders */}
              <div className="space-y-2">
                <h3 className="font-orbitron text-xs font-bold uppercase text-white/70 flex items-center gap-1.5">
                  <ShoppingBag size={13} className="text-racing-red" />
                  Recent Orders ({selectedCustomer.ordersCount})
                </h3>
                {selectedCustomer.recentOrders?.length ? (
                  <div className="space-y-1.5">
                    {selectedCustomer.recentOrders.map((o: any) => (
                      <div
                        key={o.id}
                        className="px-3 py-2 rounded-xl bg-black/45 border border-white/5 flex items-center justify-between text-xs font-mono"
                      >
                        <span>
                          {o.orderNumber} ({o.orderMode})
                        </span>
                        <span className="text-white font-bold">{o.totalRon.toFixed(2)} RON</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-white/45">No orders placed yet.</p>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
