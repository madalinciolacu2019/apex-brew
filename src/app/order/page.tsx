'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Clock, QrCode, Search, ShoppingBag, Utensils } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';

function OrderLookupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { activeLocation, locations, activeLocationId, setActiveLocationId } = useLocation();

  const [code, setCode] = useState('');
  const [tableCode, setTableCode] = useState(() => searchParams.get('table') || '');
  const [tableOrders, setTableOrders] = useState<any[]>([]);
  const [loadingTable, setLoadingTable] = useState(false);
  const [searchedTable, setSearchedTable] = useState(false);

  const fetchTableStatus = useCallback(
    async (tbl: string) => {
      if (!tbl.trim() || !activeLocationId) return;
      setLoadingTable(true);
      setSearchedTable(true);
      try {
        const res = await fetch(
          `/api/v1/orders?scope=table&locationId=${encodeURIComponent(
            activeLocationId
          )}&tableCode=${encodeURIComponent(tbl.trim().toUpperCase())}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        setTableOrders(data.orders || []);
      } catch {
        setTableOrders([]);
      } finally {
        setLoadingTable(false);
      }
    },
    [activeLocationId]
  );

  useEffect(() => {
    const initialTbl = searchParams.get('table');
    if (initialTbl && activeLocationId) {
      fetchTableStatus(initialTbl);
    }
  }, [searchParams, activeLocationId, fetchTableStatus]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    router.push(`/orders/${encodeURIComponent(code.trim().toUpperCase())}`);
  };

  const handleTableLookup = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTableStatus(tableCode);
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-32 pb-20 px-4">
      <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* 1. Lookup by Order Number */}
        <section className="luxury-card rounded-3xl p-7 space-y-6">
          <div className="space-y-2">
            <span className="font-mono text-xs text-racing-red uppercase tracking-widest">
              DIRECT ORDER NUMBER
            </span>
            <h1 className="font-orbitron text-2xl font-black uppercase">Track Your Order</h1>
            <p className="text-xs text-white/60">
              Enter your order code (for example <code className="text-white">APX-1001</code>) to open real-time barista &amp; kitchen telemetry.
            </p>
          </div>

          <form onSubmit={handleLookup} className="space-y-4">
            <div>
              <label htmlFor="lookup-code" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                Order Number *
              </label>
              <input
                id="lookup-code"
                type="text"
                required
                autoCorrect="off"
                autoCapitalize="characters"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="APX-1001"
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-base font-mono text-white uppercase"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[50px] py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search size={15} />
              <span>Open Live Order Tracker</span>
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 text-center">
            <Link
              href="/order-ahead"
              className="inline-flex items-center gap-2 text-xs font-orbitron uppercase text-racing-red hover:underline"
            >
              <ShoppingBag size={14} />
              Start a New Online Order →
            </Link>
          </div>
        </section>

        {/* 2. Lookup by QR Table Number */}
        <section className="luxury-card rounded-3xl p-7 space-y-5">
          <div className="space-y-2">
            <span className="font-mono text-xs text-amber-300 uppercase tracking-widest inline-flex items-center gap-1.5">
              <QrCode size={13} className="text-racing-red" />
              TABLE QR LIVE STATUS
            </span>
            <h2 className="font-orbitron text-xl font-black uppercase">Check Table Orders</h2>
            <p className="text-xs text-white/60">
              Seated in our lounge or terrace? Enter your table code (e.g. <code className="text-white">T1</code>, <code className="text-white">VIP1</code>) to see live status or order directly to your table.
            </p>
          </div>

          <form onSubmit={handleTableLookup} className="space-y-3">
            {locations.length > 1 && (
              <select
                aria-label="Select location"
                value={activeLocationId}
                onChange={(e) => setActiveLocationId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.shortName}
                  </option>
                ))}
              </select>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                required
                value={tableCode}
                onChange={(e) => setTableCode(e.target.value.toUpperCase())}
                placeholder="Table Code (e.g. T1)"
                aria-label="Table code"
                className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 font-mono text-sm uppercase text-white"
              />
              <button
                type="submit"
                disabled={loadingTable}
                className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-racing-red text-white font-orbitron text-xs font-bold uppercase cursor-pointer transition-colors"
              >
                {loadingTable ? '...' : 'Check'}
              </button>
            </div>
          </form>

          {tableCode.trim() && (
            <Link
              href={`/menu?location=${encodeURIComponent(activeLocation?.slug || '')}&table=${encodeURIComponent(tableCode.trim().toUpperCase())}`}
              className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-orbitron uppercase flex items-center justify-center gap-2 text-amber-200"
            >
              <Utensils size={13} className="text-racing-red" />
              <span>Order Directly to Table {tableCode.trim().toUpperCase()}</span>
            </Link>
          )}

          {searchedTable && (
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              {tableOrders.length === 0 ? (
                <p className="text-xs text-white/50 text-center py-3">
                  No active orders on Table {tableCode.toUpperCase()} in the last 12 hours.
                </p>
              ) : (
                tableOrders.map((ord) => (
                  <Link
                    key={ord.orderNumber}
                    href={`/orders/${ord.orderNumber}`}
                    className="block p-3.5 rounded-2xl bg-black/55 border border-white/10 hover:border-racing-red transition-colors text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-orbitron font-bold text-white">{ord.orderNumber}</span>
                      <span className="px-2 py-0.5 rounded-full bg-racing-red/20 text-racing-red font-orbitron text-[10px] font-bold uppercase">
                        {ord.status}
                      </span>
                    </div>
                    <div className="text-white/65">
                      {ord.items.map((it: any) => `${it.quantity}× ${it.productName}`).join(', ')}
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-white/45 pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} /> ~{ord.estimatedPrepMin}m est.
                      </span>
                      <span className="text-white font-bold">{ord.totalRon.toFixed(2)} RON →</span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default function OrderLookupPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#07070b] flex items-center justify-center text-white font-orbitron text-xs uppercase">
          Loading Order Tracker...
        </main>
      }
    >
      <OrderLookupContent />
    </Suspense>
  );
}
