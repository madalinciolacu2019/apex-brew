'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Clock,
  Coffee,
  MapPin,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const STEPS = [
  { key: 'NEW', label: 'Order Received', desc: 'Routed to barista & kitchen stations' },
  { key: 'ACCEPTED', label: 'Accepted', desc: 'Confirmed by station lead' },
  { key: 'PREPARING', label: 'Preparing', desc: 'Freshly extracting & plating' },
  { key: 'READY', label: 'Ready', desc: 'Ready at counter or serving to table' },
  { key: 'COMPLETED', label: 'Completed', desc: 'Enjoy your APEX experience' },
];

const STATION_LABELS: Record<string, string> = {
  COFFEE_BAR: 'Coffee & Drinks Bar',
  KITCHEN: 'Hot Bistro Kitchen',
  PASTRY_BAR: 'Pastry & Dessert Pass',
};

export default function OrderStatusPage() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = decodeURIComponent(params.orderNumber || '');
  const { user, refreshUser } = useAuth();

  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cancellation form state
  const [cancelEmail, setCancelEmail] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelMsg, setCancelMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const fetchOrder = useCallback(async () => {
    if (!orderNumber) return;
    try {
      const res = await fetch(`/api/v1/orders?orderNumber=${encodeURIComponent(orderNumber)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Order not found.');
      } else {
        setOrder(data.order);
        setError(null);
      }
    } catch {
      setError('Unable to refresh order status.');
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    fetchOrder();
    const timer = setInterval(fetchOrder, 5000);
    return () => clearInterval(timer);
  }, [fetchOrder]);

  useEffect(() => {
    if (user?.email) {
      setCancelEmail(user.email);
    }
  }, [user?.email]);

  useEffect(() => {
    if (!order) return;
    const updateClock = () => {
      const refTime = order.prepStartedAt
        ? new Date(order.prepStartedAt).getTime()
        : new Date(order.createdAt).getTime();
      const endRef =
        order.readyAt && ['READY', 'COMPLETED'].includes(order.status)
          ? new Date(order.readyAt).getTime()
          : Date.now();
      setElapsedSec(Math.max(0, Math.floor((endRef - refTime) / 1000)));
    };
    updateClock();
    if (['COMPLETED', 'CANCELLED', 'READY'].includes(order.status)) return;
    const t = setInterval(updateClock, 1000);
    return () => clearInterval(t);
  }, [order]);

  const handleCustomerCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setCancelling(true);
    setCancelMsg(null);
    try {
      const res = await fetch('/api/v1/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'customer-cancel',
          orderNumber: order.orderNumber,
          customerEmail: cancelEmail.trim(),
          cancellationReason: cancelReason.trim() || 'Cancelled by customer via Live Order Tracker',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCancelMsg({ type: 'err', text: data.error || 'Order could not be cancelled.' });
      } else {
        setCancelMsg({
          type: 'ok',
          text: 'Order cancelled cleanly. Any redeemed loyalty points and reserved stock have been restored.',
        });
        if (user) await refreshUser();
        await fetchOrder();
      }
    } catch {
      setCancelMsg({ type: 'err', text: 'Network error while attempting cancellation.' });
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#07070b] text-white pt-32 px-4 flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-2 border-racing-red border-t-transparent rounded-full animate-spin mb-4" />
        <p className="font-orbitron text-xs uppercase tracking-widest text-white/60">
          Loading Order Telemetry...
        </p>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-screen bg-[#07070b] text-white pt-32 pb-20 px-4">
        <div className="max-w-lg mx-auto rounded-3xl bg-zinc-900 border border-white/10 p-8 text-center space-y-4">
          <XCircle className="mx-auto text-red-400" size={40} />
          <h1 className="font-orbitron text-xl font-bold uppercase">Order Not Found</h1>
          <p className="text-xs text-white/60">{error || `Could not find order ${orderNumber}.`}</p>
          <Link
            href="/order"
            className="inline-block px-5 py-2.5 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase"
          >
            Lookup Another Order
          </Link>
        </div>
      </main>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.key === order.status);
  const estMin = order.estimatedPrepMin || 10;
  const elapsedMin = Math.floor(elapsedSec / 60);
  const remSec = elapsedSec % 60;
  const remainingEstMin = Math.max(0, estMin - elapsedMin);

  const canCustomerCancel = ['NEW', 'ACCEPTED'].includes(order.status);

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Top Confirmation Banner */}
        <section className="rounded-3xl bg-gradient-to-br from-zinc-900 to-black border border-white/15 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-orbitron text-[10px] font-bold uppercase tracking-widest mb-3">
                <CheckCircle2 size={13} />
                <span>Live Order Telemetry • Auto-Refreshing Every 5s</span>
              </div>
              <h1 className="font-orbitron text-2xl sm:text-4xl font-black uppercase">
                Order {order.orderNumber}
              </h1>
              <p className="text-xs text-white/60 mt-1 flex items-center gap-1.5">
                <MapPin size={13} className="text-racing-red" />
                <span>
                  {order.location?.name} • {order.orderMode.replace('_', ' ')} •{' '}
                  {order.pickupTimeLabel || 'ASAP'}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              {order.status !== 'CANCELLED' && (
                <div className="px-4 py-2.5 rounded-2xl bg-black/60 border border-white/10 text-right">
                  <div className="font-mono text-[10px] uppercase text-white/50">
                    {['READY', 'COMPLETED'].includes(order.status) ? 'PREP COMPLETED' : 'EST. PREP TIME'}
                  </div>
                  <div className="font-orbitron text-sm font-black text-racing-red flex items-center gap-1.5 justify-end">
                    <Clock size={13} />
                    <span>
                      {['READY', 'COMPLETED'].includes(order.status)
                        ? 'Ready for Service'
                        : `~${remainingEstMin} min left (${String(elapsedMin).padStart(2, '0')}:${String(remSec).padStart(2, '0')} / ${estMin}m)`}
                    </span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={fetchOrder}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-orbitron uppercase flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw size={13} className="text-racing-red" />
                Refresh
              </button>
            </div>
          </div>

          {/* Live Stepper */}
          {order.status === 'CANCELLED' ? (
            <div className="p-4 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs space-y-1">
              <div className="font-orbitron text-sm font-bold uppercase">Order Cancelled</div>
              {order.cancellationReason && <p>Reason: {order.cancellationReason}</p>}
              <p className="text-white/65">
                Any redeemed loyalty points or reserved stock allocations have been reversed automatically.
              </p>
            </div>
          ) : (
            <ol className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {STEPS.map((step, idx) => {
                const done = currentIdx >= idx;
                const active = currentIdx === idx;
                return (
                  <li
                    key={step.key}
                    aria-current={active ? 'step' : undefined}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      active
                        ? 'bg-racing-red/20 border-racing-red text-white shadow-[0_0_20px_rgba(225,6,0,0.3)]'
                        : done
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                        : 'bg-black/40 border-white/10 text-white/40'
                    }`}
                  >
                    <div className="font-mono text-[10px] uppercase">0{idx + 1}</div>
                    <div className="font-orbitron text-xs font-bold uppercase mt-1">{step.label}</div>
                    <p className="text-[11px] opacity-75 mt-0.5">{step.desc}</p>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Order Items, Multi-Station Queues & Payment Breakdown */}
        <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <h2 className="font-orbitron text-base font-bold uppercase">
                Preparation Stations &amp; Items
              </h2>
              <p className="text-xs text-white/55">
                Guest: {order.customerName} ({order.customerPhone})
                {order.table ? ` • Assigned Table: ${order.table.code} (${order.table.name})` : ''}
                {order.deliveryAddress ? ` • Delivery To: ${order.deliveryAddress}` : ''}
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-mono text-white/55">
                {order.payment?.method?.replace(/_/g, ' ')} • {order.payment?.status}
              </div>
              {order.deliveryFeeRon > 0 && (
                <div className="text-[11px] font-mono text-white/65">
                  Includes {order.deliveryFeeRon.toFixed(2)} RON Delivery Fee
                </div>
              )}
              {order.discountRon > 0 && (
                <div className="text-[11px] font-mono text-emerald-400">
                  Saved {order.discountRon.toFixed(2)} RON
                  {order.discountCode ? ` (${order.discountCode})` : ''}
                </div>
              )}
              <div className="font-orbitron text-xl font-black text-racing-red">
                {order.totalRon.toFixed(2)} RON
              </div>
            </div>
          </div>

          <ul className="divide-y divide-white/10 text-sm">
            {order.items.map((it: any) => {
              const stLabel = STATION_LABELS[it.prepStation] || it.prepStation || 'Coffee Bar';
              const stStatus = it.stationStatus || 'QUEUED';
              return (
                <li key={it.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">
                        {it.quantity}× {it.productName}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 font-mono text-[10px] text-white/75 inline-flex items-center gap-1">
                        {it.prepStation === 'KITCHEN' ? <ChefHat size={10} /> : <Coffee size={10} />}
                        {stLabel}
                      </span>
                      {order.status !== 'CANCELLED' && (
                        <span
                          className={`px-2 py-0.5 rounded-full font-orbitron text-[9px] font-bold uppercase ${
                            stStatus === 'READY'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : stStatus === 'PREPARING'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-zinc-800 text-white/60 border border-white/10'
                          }`}
                        >
                          {stStatus}
                        </span>
                      )}
                    </div>
                    {it.customizationSummary && (
                      <p className="text-xs text-white/60">{it.customizationSummary}</p>
                    )}
                    {it.notes && <p className="text-xs text-amber-300/90 italic">Note: {it.notes}</p>}
                  </div>
                  <span className="font-mono font-bold text-white shrink-0">
                    {it.lineTotalRon.toFixed(2)} RON
                  </span>
                </li>
              );
            })}
          </ul>

          {order.loyaltyPointsEarned > 0 && order.status !== 'CANCELLED' && (
            <div className="p-3.5 rounded-xl bg-racing-red/10 border border-racing-red/30 text-xs text-white flex items-center justify-between">
              <span>Paddock Pass Loyalty Points Credited</span>
              <span className="font-mono font-bold text-racing-red">+{order.loyaltyPointsEarned} PTS</span>
            </div>
          )}

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/menu"
              className="px-5 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase"
            >
              Order More Items
            </Link>
            <Link
              href="/account"
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-orbitron text-xs font-bold uppercase"
            >
              View Order History
            </Link>
          </div>
        </section>

        {/* Order Cancellation Policy & Self-Service Cancel */}
        {order.status !== 'CANCELLED' && order.status !== 'COMPLETED' && (
          <section className="rounded-3xl bg-zinc-900/75 border border-white/10 p-6 sm:p-7 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldCheck size={18} className="text-racing-red shrink-0 mt-0.5" />
              <div>
                <h2 className="font-orbitron text-sm font-bold uppercase">
                  Order Cancellation Rules
                </h2>
                <p className="text-xs text-white/60 mt-1 leading-relaxed">
                  Orders can be self-cancelled free of charge while in <strong>NEW</strong> or{' '}
                  <strong>ACCEPTED</strong> status (before extraction or kitchen cooking begins, and at least 15 minutes before a scheduled pickup). Once stations transition to{' '}
                  <strong>PREPARING</strong> or <strong>READY</strong>, ingredients are committed and online cancellation is locked.
                </p>
              </div>
            </div>

            {cancelMsg && (
              <div
                role="alert"
                className={`p-3.5 rounded-xl border text-xs ${
                  cancelMsg.type === 'ok'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                    : 'bg-red-500/15 border-red-500/40 text-red-200'
                }`}
              >
                {cancelMsg.text}
              </div>
            )}

            {canCustomerCancel ? (
              <form onSubmit={handleCustomerCancel} className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                {!user && (
                  <div className="sm:col-span-4">
                    <label htmlFor="cancel-email" className="sr-only">
                      Verify Order Email
                    </label>
                    <input
                      id="cancel-email"
                      type="email"
                      required
                      value={cancelEmail}
                      onChange={(e) => setCancelEmail(e.target.value)}
                      placeholder="Confirm order email *"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                    />
                  </div>
                )}
                <div className={user ? 'sm:col-span-8' : 'sm:col-span-5'}>
                  <label htmlFor="cancel-reason" className="sr-only">
                    Reason for cancellation
                  </label>
                  <input
                    id="cancel-reason"
                    type="text"
                    maxLength={180}
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Optional reason (e.g., change of arrival time)..."
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                  />
                </div>
                <div className={user ? 'sm:col-span-4' : 'sm:col-span-3'}>
                  <button
                    type="submit"
                    disabled={cancelling}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/30 border border-red-500/40 text-red-200 font-orbitron text-xs font-bold uppercase cursor-pointer"
                  >
                    {cancelling ? 'Cancelling...' : 'Cancel Order'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-center gap-2">
                <AlertTriangle size={14} className="shrink-0" />
                <span>
                  Preparation is already underway ({order.status}). Online cancellation is locked — please speak directly with our barista/host team on site if you need assistance.
                </span>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
