'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Minus, Plus, QrCode, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useLocation } from '@/context/LocationContext';
import { resilientFetch } from '@/lib/networkClient';

export const TOMIS_65_TABLES = [
  { id: '', label: 'Counter Pickup (Order Ahead)' },
  { id: 'W1', label: 'Table W1 • Window Panorama' },
  { id: 'T1', label: 'Table T1 • Interior Lounge' },
  { id: 'T2', label: 'Table T2 • Interior Lounge' },
  { id: 'TP1', label: 'Table TP1 • Pit-Wall Terrace' },
  { id: 'SIM1', label: 'Pod SIM1 • Simulator Bay' },
  { id: 'VIP1', label: 'Table VIP1 • Paddock Suite' },
];

export default function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    removeLine,
    updateLineQty,
    clearCart,
    totalItems,
    subtotal,
    couponDiscount,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    totalPrice,
    selectedTable,
    setSelectedTable,
  } = useCart();
  const { activeLocation } = useLocation();
  const [liveTables, setLiveTables] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !activeLocation?.id) return;
    let cancelled = false;
    resilientFetch(`/api/v1/reservations?locationId=${activeLocation.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d?.tables) {
          setLiveTables(d.tables);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, activeLocation?.id]);

  const checkoutParams = new URLSearchParams();
  if (selectedTable === '__DELIVERY__') {
    checkoutParams.set('mode', 'DELIVERY');
  } else if (selectedTable) {
    checkoutParams.set('mode', 'DINE_IN');
    checkoutParams.set('table', selectedTable);
  }
  if (appliedCoupon) {
    checkoutParams.set('promo', appliedCoupon);
  }
  const checkoutHref = checkoutParams.toString()
    ? `/order-ahead?${checkoutParams.toString()}`
    : '/order-ahead';

  const handleApplyCartCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    if (!couponCodeInput.trim()) return;
    const ok = await applyCoupon(couponCodeInput);
    if (!ok) {
      setCouponError('Invalid or ineligible coupon for current subtotal.');
    } else {
      setCouponCodeInput('');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            aria-label="Order Cart"
            className="fixed top-0 right-0 bottom-0 z-[100] w-full max-w-md bg-[#0b0b12] border-l border-white/10 flex flex-col shadow-2xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          >
            {/* Header */}
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="text-racing-red" size={20} />
                <div>
                  <h2 className="font-orbitron text-sm font-black uppercase tracking-wider text-white">
                    Your Order Cart
                  </h2>
                  <p className="text-[11px] text-white/50 font-mono">
                    {totalItems} item(s) • {activeLocation?.shortName || 'RON'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close cart"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <ShoppingBag size={40} className="text-white/20" />
                  <div>
                    <p className="font-orbitron text-sm font-bold uppercase text-white/75">
                      Your Cart Is Empty
                    </p>
                    <p className="text-xs text-white/50 mt-1 max-w-xs">
                      Browse our specialty espresso, cold drinks, breakfast, and bistro dishes to start an Order Ahead or QR Table order.
                    </p>
                  </div>
                  <Link
                    href="/menu"
                    onClick={closeCart}
                    className="px-5 py-2.5 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase tracking-wider"
                  >
                    Explore Menu
                  </Link>
                </div>
              ) : (
                <>
                  {/* Quick QR / Dine-In Table Selector */}
                  <div className="p-3.5 rounded-2xl bg-zinc-900/90 border border-white/10 space-y-2">
                    <label
                      htmlFor="cart-table-mode"
                      className="flex items-center gap-1.5 font-orbitron text-[11px] font-bold uppercase text-racing-red"
                    >
                      <QrCode size={13} />
                      <span>Service Mode / Table Assignment</span>
                    </label>
                    <select
                      id="cart-table-mode"
                      value={selectedTable || ''}
                      onChange={(e) => setSelectedTable(e.target.value || null)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                    >
                      <option value="">Counter Pickup / Scheduled Order Ahead</option>
                      {activeLocation?.deliveryEnabled && (
                        <option value="__DELIVERY__">
                          Courier Delivery (+{activeLocation.deliveryFeeRon ?? 15} RON • Min{' '}
                          {activeLocation.deliveryMinOrderRon ?? 60} RON)
                        </option>
                      )}
                      {(liveTables.length > 0
                        ? liveTables.map((t) => ({
                            id: t.code,
                            label: `Dine-In Table ${t.code} • ${t.name}`,
                          }))
                        : TOMIS_65_TABLES.filter((t) => t.id)
                      ).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {items.map((item) => (
                    <div
                      key={item.cartLineId}
                      className="p-3.5 rounded-2xl bg-zinc-900/90 border border-white/10 flex gap-3.5"
                    >
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-black shrink-0">
                        <Image
                          src={item.product.image || '/menu_espresso_turbo.png'}
                          alt={item.product.name}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-orbitron text-xs font-bold uppercase text-white leading-snug">
                            {item.product.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeLine(item.cartLineId)}
                            aria-label={`Remove ${item.product.name}`}
                            className="text-white/40 hover:text-red-400 p-1 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        {item.customizationSummary && (
                          <p className="text-[11px] text-white/60 mt-0.5">{item.customizationSummary}</p>
                        )}
                        {item.notes && (
                          <p className="text-[11px] text-amber-300/85 italic mt-0.5">Note: {item.notes}</p>
                        )}

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center gap-2 rounded-lg bg-black/60 border border-white/10 px-1.5 py-1">
                            <button
                              type="button"
                              onClick={() => updateLineQty(item.cartLineId, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="p-1 text-white/70 hover:text-white cursor-pointer"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="font-mono text-xs font-bold w-5 text-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateLineQty(item.cartLineId, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="p-1 text-white/70 hover:text-white cursor-pointer"
                            >
                              <Plus size={12} />
                            </button>
                          </div>

                          <span className="font-orbitron text-xs font-black text-racing-red">
                            {(item.product.price * item.quantity).toFixed(2)} RON
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="p-5 border-t border-white/10 bg-black/70 space-y-3.5">
                {/* Inline Coupon Box inside Cart */}
                <form onSubmit={handleApplyCartCoupon} className="space-y-1.5">
                  {appliedCoupon ? (
                    <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-mono text-emerald-300 font-bold">
                        <CheckCircle2 size={13} />
                        {appliedCoupon} (-{couponDiscount.toFixed(2)} RON)
                      </span>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-white/60 hover:text-red-300 font-mono text-[11px] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                        <input
                          type="text"
                          value={couponCodeInput}
                          onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                          placeholder="Coupon (e.g. APEXWELCOME10)"
                          aria-label="Coupon code"
                          className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-xl bg-zinc-900 border border-white/15 font-mono text-xs uppercase text-white"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-racing-red text-white font-orbitron text-[11px] font-bold uppercase cursor-pointer transition-colors"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                  {couponError && <p className="text-[11px] text-amber-300">{couponError}</p>}
                </form>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-white/65">
                    <span>Subtotal</span>
                    <span className="font-mono">{subtotal.toFixed(2)} RON</span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Coupon Discount</span>
                      <span className="font-mono">-{couponDiscount.toFixed(2)} RON</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-orbitron font-black text-white pt-1 border-t border-white/10">
                    <span>Total</span>
                    <span className="text-racing-red">{totalPrice.toFixed(2)} RON</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={clearCart}
                    className="px-3.5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-white/65 hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                  <Link
                    href={checkoutHref}
                    onClick={closeCart}
                    className="flex-1 py-3.5 px-5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(225,6,0,0.35)]"
                  >
                    <span>
                      {selectedTable === '__DELIVERY__'
                        ? 'Delivery Checkout'
                        : selectedTable
                        ? `Order to Table ${selectedTable}`
                        : 'Proceed to Checkout'}
                    </span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
