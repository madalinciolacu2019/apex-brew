'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, RefreshCw, XCircle } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';

const ALL_STATUSES = ['ALL', 'NEW', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED'];

export default function AdminOrdersPage() {
  const { activeLocationId } = useLocation();
  const [orders, setOrders] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ scope: 'staff', status: statusFilter });
      if (activeLocationId) q.set('locationId', activeLocationId);
      if (dateFilter) q.set('date', dateFilter);
      const res = await fetch(`/api/v1/orders?${q.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  }, [activeLocationId, statusFilter, dateFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleUpdate = async (id: string, body: Record<string, unknown>) => {
    const res = await fetch('/api/v1/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...body }),
    });
    if (res.ok) {
      const json = await res.json();
      if (selectedOrder?.id === id) setSelectedOrder(json.order);
      await loadOrders();
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-orbitron text-2xl font-black uppercase">Orders Management</h1>
          <p className="text-xs text-white/60 mt-1">
            Filter by date or status, inspect customizations, update fulfillment stages, or record manual payments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="ord-date" className="sr-only">Filter by date</label>
            <input
              id="ord-date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
            />
          </div>
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs text-white/60 hover:text-white cursor-pointer"
            >
              Clear Date
            </button>
          )}
          <button
            type="button"
            onClick={loadOrders}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className="text-racing-red" />
            Refresh
          </button>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {ALL_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-2 rounded-xl font-orbitron text-xs font-bold uppercase cursor-pointer ${
              statusFilter === st
                ? 'bg-racing-red text-white'
                : 'bg-zinc-900 border border-white/10 text-white/65 hover:text-white'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div
          tabIndex={0}
          role="region"
          aria-label="Orders table"
          className="xl:col-span-8 overflow-x-auto rounded-3xl bg-zinc-900/85 border border-white/10"
        >
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-black/60 font-orbitron text-[10px] uppercase tracking-wider text-white/65">
              <tr>
                <th className="py-3.5 px-4">Order #</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Mode / Table</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-white/50">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-white/50">
                    No orders match the current filter.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => setSelectedOrder(o)}
                    className={`hover:bg-white/5 cursor-pointer ${
                      selectedOrder?.id === o.id ? 'bg-racing-red/10' : ''
                    }`}
                  >
                    <th className="py-3.5 px-4 font-orbitron font-bold text-white">{o.orderNumber}</th>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-white">{o.customerName}</div>
                      <div className="text-white/50 font-mono text-[11px]">{o.customerPhone}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {o.orderMode}
                      {o.table ? ` (${o.table.code})` : ''}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-racing-red">
                      {o.totalRon.toFixed(2)} RON
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <span
                        className={
                          o.payment?.status === 'PAID' ? 'text-emerald-400 font-bold' : 'text-amber-300'
                        }
                      >
                        {o.payment?.status || 'PENDING'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Change status for ${o.orderNumber}`}
                        value={o.status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleUpdate(o.id, { status: e.target.value })}
                        className="px-2.5 py-1.5 rounded-lg bg-black/70 border border-white/15 text-xs font-orbitron uppercase text-white"
                      >
                        {['NEW', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED'].map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5">
                        {o.payment?.status !== 'PAID' && o.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            onClick={() => handleUpdate(o.id, { paymentStatus: 'PAID' })}
                            title="Mark Paid"
                            className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                          >
                            <CreditCard size={13} />
                          </button>
                        )}
                        {o.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            onClick={() => handleUpdate(o.id, { status: 'CANCELLED' })}
                            title="Cancel Order"
                            className="p-1.5 rounded-lg bg-red-500/20 text-red-300 hover:bg-red-500/30 cursor-pointer"
                          >
                            <XCircle size={13} />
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

        {/* Order Detail Inspector */}
        <aside className="xl:col-span-4 rounded-3xl bg-zinc-900/90 border border-white/10 p-6 space-y-4">
          {selectedOrder ? (
            <>
              <div className="border-b border-white/10 pb-3">
                <span className="font-mono text-[10px] text-racing-red uppercase">ORDER DETAILS</span>
                <h2 className="font-orbitron text-lg font-black uppercase">
                  {selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-white/55 font-mono">
                  {new Date(selectedOrder.createdAt).toLocaleString('ro-RO')}
                </p>
              </div>

              <div className="text-xs space-y-1 text-white/75">
                <p><strong>Customer:</strong> {selectedOrder.customerName}</p>
                <p><strong>Email:</strong> {selectedOrder.customerEmail}</p>
                <p><strong>Phone:</strong> {selectedOrder.customerPhone}</p>
                <p><strong>Mode:</strong> {selectedOrder.orderMode} • {selectedOrder.pickupTimeLabel}</p>
                {selectedOrder.table && <p><strong>Table:</strong> {selectedOrder.table.code}</p>}
                {selectedOrder.specialInstructions && (
                  <p className="text-amber-300"><strong>Notes:</strong> {selectedOrder.specialInstructions}</p>
                )}
              </div>

              <div className="border-t border-white/10 pt-3 space-y-2">
                <div className="font-orbitron text-xs font-bold uppercase">Items</div>
                {selectedOrder.items?.map((it: any) => (
                  <div key={it.id} className="p-2.5 rounded-xl bg-black/50 text-xs flex justify-between gap-2">
                    <div>
                      <div className="font-semibold">{it.quantity}× {it.productName}</div>
                      {it.customizationSummary && (
                        <div className="text-[11px] text-white/55">{it.customizationSummary}</div>
                      )}
                    </div>
                    <span className="font-mono font-bold">{it.lineTotalRon.toFixed(2)} RON</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-white/50 py-8 text-center">
              Click any order row to inspect full customizations, customer notes, and payment log.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
