'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  AlertCircle,
  Award,
  CalendarClock,
  CheckCircle2,
  Coffee,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  Utensils,
  X,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useLocation } from '@/context/LocationContext';
import { useAuth } from '@/context/AuthContext';
import { usePwa } from '@/context/PwaContext';

function OrderAheadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { items, updateLineQty, removeLine, clearCart, subtotal, selectedTable, setSelectedTable, appliedCoupon, removeCoupon } = useCart();
  const { locations, activeLocation, activeLocationId, setActiveLocationId } = useLocation();
  const { user, refreshUser } = useAuth();
  const { beginCriticalFlow, endCriticalFlow } = usePwa();

  const initialTableCodeParam =
    searchParams.get('table') ||
    (selectedTable && selectedTable !== '__DELIVERY__' ? selectedTable : '');
  const initialTableIdParam = searchParams.get('tableId') || '';
  const initialResId = searchParams.get('reservationId') || '';
  const initialPromoParam = searchParams.get('promo') || appliedCoupon || '';
  const rawMode = searchParams.get('mode') as 'PICKUP' | 'DINE_IN' | 'SCHEDULED' | 'DELIVERY' | null;

  const [orderMode, setOrderMode] = useState<'PICKUP' | 'DINE_IN' | 'SCHEDULED' | 'DELIVERY'>(() => {
    if (rawMode && ['PICKUP', 'DINE_IN', 'SCHEDULED', 'DELIVERY'].includes(rawMode)) return rawMode;
    if (selectedTable === '__DELIVERY__') return 'DELIVERY';
    if (initialTableCodeParam || initialTableIdParam || initialResId) return 'DINE_IN';
    return 'PICKUP';
  });

  const [pickupSlot, setPickupSlot] = useState('ASAP (10-15 min)');
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [scheduledTime, setScheduledTime] = useState('18:30');
  const [deliveryAddress, setDeliveryAddress] = useState('');

  const [myReservations, setMyReservations] = useState<any[]>([]);
  const [locationTables, setLocationTables] = useState<any[]>([]);
  const [selectedReservationId, setSelectedReservationId] = useState(initialResId);
  const [selectedTableId, setSelectedTableId] = useState(initialTableIdParam);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'PAY_AT_LOCATION' | 'CASH_AT_COLLECTION' | 'MANUAL_STAFF'>('PAY_AT_LOCATION');

  // Loyalty rewards
  const [rewards, setRewards] = useState<any[]>([]);
  const [loyaltyAccount, setLoyaltyAccount] = useState<any>(null);
  const [selectedRewardId, setSelectedRewardId] = useState('');

  // Database discounts & personalized offers
  const [availableOffers, setAvailableOffers] = useState<any[]>([]);
  const [promoInput, setPromoInput] = useState(initialPromoParam);
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    title: string;
    discountRon: number;
  } | null>(null);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);

  // Stable idempotency key per checkout session to prevent duplicate submissions
  const [idempotencyKey] = useState(() => `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Protect active cart/checkout submissions from premature PWA update reloads
  useEffect(() => {
    if (submitting || items.length > 0) {
      beginCriticalFlow('order-ahead', submitting ? 'Submitting Order' : 'Active Checkout');
    } else {
      endCriticalFlow('order-ahead');
    }
    return () => {
      endCriticalFlow('order-ahead');
    };
  }, [submitting, items.length, beginCriticalFlow, endCriticalFlow]);

  // Restore non-sensitive unsent checkout draft if offline / updated mid-checkout
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('coffeexf1_order_draft_v1');
      if (!raw) return;
      const d = JSON.parse(raw);
      if (!rawMode && d.orderMode) setOrderMode(d.orderMode);
      if (d.pickupSlot) setPickupSlot(d.pickupSlot);
      if (d.scheduledDate) setScheduledDate(d.scheduledDate);
      if (d.scheduledTime) setScheduledTime(d.scheduledTime);
      if (d.deliveryAddress) setDeliveryAddress(d.deliveryAddress);
      if (d.customerName) setCustomerName((p) => p || d.customerName);
      if (d.customerEmail) setCustomerEmail((p) => p || d.customerEmail);
      if (d.customerPhone) setCustomerPhone((p) => p || d.customerPhone);
      if (d.specialInstructions) setSpecialInstructions(d.specialInstructions);
      if (d.paymentMethod) setPaymentMethod(d.paymentMethod);
    } catch {
      // ignore
    }
  }, [rawMode]);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        'coffeexf1_order_draft_v1',
        JSON.stringify({
          orderMode,
          pickupSlot,
          scheduledDate,
          scheduledTime,
          deliveryAddress,
          customerName,
          customerEmail,
          customerPhone,
          specialInstructions,
          paymentMethod,
        })
      );
    } catch {
      // ignore
    }
  }, [
    orderMode,
    pickupSlot,
    scheduledDate,
    scheduledTime,
    deliveryAddress,
    customerName,
    customerEmail,
    customerPhone,
    specialInstructions,
    paymentMethod,
  ]);

  const isStaff =
    user && ['ADMIN', 'MANAGER', 'KITCHEN', 'STAFF'].includes(user.role);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName || '');
      setCustomerEmail((prev) => prev || user.email || '');
      setCustomerPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  // Load tables for active location + user's active reservations + loyalty rewards + personalized offers
  useEffect(() => {
    if (!activeLocation?.id) return;
    const loadContext = async () => {
      try {
        const [tblRes, myRes, loyRes, discRes] = await Promise.all([
          fetch(`/api/v1/reservations?locationId=${activeLocation.id}`),
          fetch('/api/v1/reservations?mode=mine'),
          fetch('/api/v1/loyalty'),
          fetch(`/api/v1/discounts?locationId=${activeLocation.id}`),
        ]);
        const [tblJson, myJson, loyJson, discJson] = await Promise.all([
          tblRes.json(),
          myRes.json(),
          loyRes.json(),
          discRes.json(),
        ]);

        const loadedTables = tblJson.tables || [];
        setLocationTables(loadedTables);

        // Match QR table code or tableId if provided
        if (initialTableIdParam) {
          const byId = loadedTables.find((t: any) => t.id === initialTableIdParam);
          if (byId) {
            setSelectedTableId(byId.id);
            setOrderMode('DINE_IN');
          }
        } else if (initialTableCodeParam) {
          const byCode = loadedTables.find(
            (t: any) => t.code.toLowerCase() === initialTableCodeParam.trim().toLowerCase()
          );
          if (byCode) {
            setSelectedTableId(byCode.id);
            setOrderMode('DINE_IN');
          }
        }

        const activeLocRes = (myJson.reservations || []).filter(
          (r: any) =>
            r.locationId === activeLocation.id &&
            ['PENDING', 'APPROVED'].includes(r.status)
        );
        setMyReservations(activeLocRes);
        if (!initialTableIdParam && !initialTableCodeParam && !selectedReservationId && activeLocRes.length > 0) {
          setSelectedReservationId(activeLocRes[0].id);
          setSelectedTableId(activeLocRes[0].tableId);
        }

        setRewards(loyJson.rewards || []);
        setLoyaltyAccount(loyJson.account || null);
        setAvailableOffers(discJson.discounts || []);
      } catch {
        // ignore
      }
    };
    loadContext();
  }, [activeLocation?.id]);

  const validatePromoCode = useCallback(
    async (codeToTest: string) => {
      const clean = codeToTest.trim().toUpperCase();
      if (!clean || subtotal <= 0) return;
      setValidatingPromo(true);
      setPromoMessage(null);
      try {
        const res = await fetch('/api/v1/discounts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'validate',
            code: clean,
            subtotalRon: subtotal,
            locationId: activeLocation?.id,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.valid) {
          setAppliedPromo(null);
          setPromoMessage(data.error || 'Offer code is not eligible for this order.');
        } else {
          setAppliedPromo({
            code: data.discount.code,
            title: data.discount.title,
            discountRon: data.discountRon,
          });
          setPromoInput(data.discount.code);
          setPromoMessage(`Applied ${data.discount.code} (-${data.discountRon.toFixed(2)} RON)`);
        }
      } catch {
        setPromoMessage('Could not validate promo code.');
      } finally {
        setValidatingPromo(false);
      }
    },
    [subtotal, activeLocation?.id]
  );

  // Auto-apply ?promo= query param once items are present
  useEffect(() => {
    if (initialPromoParam && subtotal > 0 && !appliedPromo) {
      validatePromoCode(initialPromoParam);
    }
  }, [initialPromoParam, subtotal, appliedPromo, validatePromoCode]);

  // Re-validate applied promo if subtotal changes
  useEffect(() => {
    if (appliedPromo && subtotal > 0) {
      validatePromoCode(appliedPromo.code);
    }
  }, [subtotal]);

  const selectedReward = useMemo(
    () => rewards.find((r) => r.id === selectedRewardId) || null,
    [rewards, selectedRewardId]
  );

  const rewardDiscountRon = selectedReward ? Math.min(subtotal, selectedReward.valueRon) : 0;
  const promoDiscountRon = appliedPromo
    ? Math.min(Math.max(0, subtotal - rewardDiscountRon), appliedPromo.discountRon)
    : 0;
  const deliveryFeeRon =
    orderMode === 'DELIVERY' && activeLocation?.deliveryEnabled
      ? Number(activeLocation.deliveryFeeRon ?? 15)
      : 0;
  const finalTotalRon = Number(
    Math.max(0, subtotal - rewardDiscountRon - promoDiscountRon + deliveryFeeRon).toFixed(2)
  );

  const allowedPaymentMethods = activeLocation?.paymentMethodsParsed || [
    'PAY_AT_LOCATION',
    'CASH_AT_COLLECTION',
  ];

  const activeTableObj = useMemo(
    () => locationTables.find((t) => t.id === selectedTableId) || null,
    [locationTables, selectedTableId]
  );

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError(
        'You are currently offline. An active internet connection is required — your order was NOT submitted.'
      );
      return;
    }

    if (items.length === 0) {
      setError('Your cart is empty. Please add items from the menu first.');
      return;
    }
    if (!activeLocation?.id) {
      setError('Please select a café location.');
      return;
    }
    if (orderMode === 'DELIVERY') {
      if (!activeLocation.deliveryEnabled) {
        setError('Delivery is not enabled for this venue.');
        return;
      }
      const minOrd = activeLocation.deliveryMinOrderRon ?? 60;
      if (subtotal < minOrd) {
        setError(`Minimum subtotal for delivery at ${activeLocation.shortName} is ${minOrd} RON.`);
        return;
      }
      if (deliveryAddress.trim().length < 6) {
        setError('Please enter your complete delivery street address.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const scheduledIso =
        orderMode === 'SCHEDULED'
          ? `${scheduledDate}T${scheduledTime}:00`
          : undefined;
      const pickupTimeLabel =
        orderMode === 'PICKUP'
          ? pickupSlot
          : orderMode === 'SCHEDULED'
          ? `${scheduledDate} at ${scheduledTime}`
          : orderMode === 'DELIVERY'
          ? `Courier Delivery (~30-45 min)`
          : activeTableObj
          ? `QR / Dine-In Table ${activeTableObj.code}`
          : selectedReservationId
          ? 'Linked to Table Reservation'
          : 'Dine-In Arrival';

      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          locationId: activeLocation.id,
          orderMode,
          scheduledFor: scheduledIso,
          pickupTimeLabel,
          deliveryAddress: orderMode === 'DELIVERY' ? deliveryAddress.trim() : undefined,
          reservationId:
            orderMode === 'DINE_IN' && selectedReservationId ? selectedReservationId : undefined,
          tableId:
            orderMode === 'DINE_IN' && selectedTableId ? selectedTableId : undefined,
          customerName,
          customerEmail,
          customerPhone,
          specialInstructions: specialInstructions || undefined,
          paymentMethod,
          redeemRewardId: selectedRewardId || undefined,
          discountCode: appliedPromo?.code || undefined,
          items: items.map((i) => ({
            productId: String(i.product.id),
            quantity: i.quantity,
            selectedOptionIds: i.selectedOptionIds || [],
            removedIngredients: i.removedIngredients || [],
            customLabel: i.customizationSummary || undefined,
            notes: i.notes || undefined,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit your order.');
        setSubmitting(false);
        return;
      }

      clearCart();
      removeCoupon();
      setSelectedTable(null);
      try {
        sessionStorage.removeItem('coffeexf1_order_draft_v1');
      } catch {
        // ignore
      }
      if (user) {
        await refreshUser();
      }
      router.push(`/orders/${data.order.orderNumber}`);
    } catch {
      setError(
        'Connection lost while transmitting order. Your order was NOT submitted — please reconnect and try again.'
      );
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-racing-red">
              ORDER AHEAD • QR TABLE DINE-IN • SCHEDULED PICKUP • GUEST CHECKOUT
            </span>
            <h1 className="font-orbitron text-3xl sm:text-4xl font-black uppercase mt-1">
              {orderMode === 'DINE_IN' && activeTableObj
                ? `Table ${activeTableObj.code} Checkout`
                : 'Order Ahead Checkout'}
            </h1>
          </div>
          <Link
            href="/order"
            className="text-xs font-orbitron uppercase tracking-wider text-white/70 hover:text-racing-red"
          >
            Already ordered? Track Order Status →
          </Link>
        </header>

        {items.length === 0 ? (
          <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-12 text-center space-y-4">
            <ShoppingBag className="mx-auto text-racing-red" size={42} />
            <h2 className="font-orbitron text-xl font-bold uppercase">Your Cart Is Empty</h2>
            <p className="text-sm text-white/60 max-w-md mx-auto">
              Select specialty coffee, drinks, breakfast, or bistro dishes from our RON menu to place an Order Ahead or QR Table order.
            </p>
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest"
            >
              <Coffee size={15} />
              Browse Menu
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Workflow Configuration */}
            <div className="lg:col-span-7 space-y-6">
              {error && (
                <div
                  role="alert"
                  className="p-4 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs flex items-start gap-2.5"
                >
                  <AlertCircle size={17} className="text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Step 1: Location */}
              <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
                <div className="flex items-center gap-2 font-orbitron text-xs font-bold uppercase tracking-wider text-racing-red">
                  <MapPin size={15} />
                  <span>1. Café / Bistro Location</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {locations.map((loc) => (
                    <label
                      key={loc.id}
                      className={`p-4 rounded-2xl border cursor-pointer transition-colors ${
                        loc.id === activeLocationId
                          ? 'bg-racing-red/15 border-racing-red text-white'
                          : 'bg-black/40 border-white/10 text-white/70 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="locationId"
                          checked={loc.id === activeLocationId}
                          onChange={() => setActiveLocationId(loc.id)}
                          className="accent-[#E10600]"
                        />
                        <span className="font-orbitron text-xs font-bold uppercase">{loc.shortName}</span>
                      </div>
                      <p className="text-[11px] text-white/55 mt-1 pl-5">{loc.address}</p>
                    </label>
                  ))}
                </div>
              </section>

              {/* Step 2: Ordering Mode */}
              <fieldset className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-5">
                <legend className="font-orbitron text-xs font-bold uppercase tracking-wider text-racing-red px-1">
                  2. Select Ordering Mode &amp; Arrival Time
                </legend>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: 'PICKUP', title: 'Pickup', desc: 'Collect ready at counter', icon: ShoppingBag, show: true },
                    { id: 'DINE_IN', title: 'QR / Dine-In', desc: 'Served directly to table', icon: Utensils, show: true },
                    { id: 'SCHEDULED', title: 'Scheduled', desc: 'Future pickup time', icon: CalendarClock, show: true },
                    {
                      id: 'DELIVERY',
                      title: 'Delivery',
                      desc: `+${activeLocation?.deliveryFeeRon ?? 15} RON • Min ${activeLocation?.deliveryMinOrderRon ?? 60} RON`,
                      icon: Truck,
                      show: Boolean(activeLocation?.deliveryEnabled),
                    },
                  ]
                    .filter((m) => m.show)
                    .map((m) => (
                    <label
                      key={m.id}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                        orderMode === m.id
                          ? 'bg-racing-red/15 border-racing-red text-white'
                          : 'bg-black/40 border-white/10 text-white/70 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="orderMode"
                          checked={orderMode === m.id}
                          onChange={() => setOrderMode(m.id as any)}
                          className="accent-[#E10600]"
                        />
                        <m.icon size={15} className="text-racing-red" />
                        <span className="font-orbitron text-xs font-bold uppercase">{m.title}</span>
                      </div>
                      <p className="text-[11px] text-white/55 mt-1.5 pl-5">{m.desc}</p>
                    </label>
                  ))}
                </div>

                {orderMode === 'PICKUP' && (
                  <div>
                    <label htmlFor="oa-pickup-slot" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                      Estimated Counter Arrival
                    </label>
                    <select
                      id="oa-pickup-slot"
                      value={pickupSlot}
                      onChange={(e) => setPickupSlot(e.target.value)}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                    >
                      <option value="ASAP (10-15 min)">ASAP (10–15 minutes)</option>
                      <option value="In 20 minutes">In 20 minutes</option>
                      <option value="In 30 minutes">In 30 minutes</option>
                      <option value="In 45 minutes">In 45 minutes</option>
                    </select>
                  </div>
                )}

                {orderMode === 'DINE_IN' && (
                  <div className="space-y-4">
                    {activeTableObj && (
                      <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 text-xs text-emerald-200 flex items-center gap-2.5">
                        <QrCode size={16} className="text-emerald-400 shrink-0" />
                        <span>
                          Connected to <strong>Table {activeTableObj.code}</strong> ({activeTableObj.name}). Items will be routed to Coffee Bar &amp; Bistro Kitchen passes with your table number.
                        </span>
                      </div>
                    )}

                    {myReservations.length > 0 && (
                      <div>
                        <label htmlFor="oa-res-select" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                          Link to Your Active Table Reservation
                        </label>
                        <select
                          id="oa-res-select"
                          value={selectedReservationId}
                          onChange={(e) => {
                            const id = e.target.value;
                            setSelectedReservationId(id);
                            const found = myReservations.find((r) => r.id === id);
                            if (found) setSelectedTableId(found.tableId);
                          }}
                          className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                        >
                          <option value="">— Or select a QR table directly below —</option>
                          {myReservations.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.reservationCode} • {r.date} at {r.startTime} • Table {r.table?.code} ({r.guests} guests)
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="oa-table-select" className="text-xs font-semibold uppercase text-white/80">
                          Table Assignment *
                        </label>
                        <Link href="/reservations" className="text-[11px] text-racing-red hover:underline">
                          Need to book a table first? →
                        </Link>
                      </div>
                      <select
                        id="oa-table-select"
                        required={orderMode === 'DINE_IN' && !selectedReservationId}
                        value={selectedTableId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setSelectedTableId(id);
                          const tbl = locationTables.find((t) => t.id === id);
                          setSelectedTable(tbl ? tbl.code : null);
                        }}
                        className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                      >
                        <option value="">Select your table...</option>
                        {locationTables.map((t) => (
                          <option key={t.id} value={t.id}>
                            Table {t.code} — {t.name} (Up to {t.capacity} guests)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {orderMode === 'SCHEDULED' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="oa-sched-date" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                        Scheduled Date *
                      </label>
                      <input
                        id="oa-sched-date"
                        type="date"
                        required
                        min={new Date().toISOString().split('T')[0]}
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="oa-sched-time" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                        Pickup Time *
                      </label>
                      <input
                        id="oa-sched-time"
                        type="time"
                        required
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                        className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                      />
                    </div>
                  </div>
                )}
                {orderMode === 'DELIVERY' && (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 text-xs text-white/75 flex items-center justify-between">
                      <span>
                        Delivery Zone: <strong>{activeLocation?.city}</strong> (up to{' '}
                        {activeLocation?.deliveryRadiusKm ?? 10} km)
                      </span>
                      <span className="font-mono text-amber-300">
                        Fee: {activeLocation?.deliveryFeeRon ?? 15} RON • Min {activeLocation?.deliveryMinOrderRon ?? 60} RON
                      </span>
                    </div>
                    <div>
                      <label htmlFor="oa-delivery-addr" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                        Complete Delivery Address (Street, Number, Building, Apartment) *
                      </label>
                      <input
                        id="oa-delivery-addr"
                        type="text"
                        required={orderMode === 'DELIVERY'}
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder={`e.g., Bd. Mamaia 142, Bl. R2, Ap. 14, ${activeLocation?.city || 'Constanța'}`}
                        className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                      />
                    </div>
                  </div>
                )}
              </fieldset>

              {/* Step 3: Guest or Member Contact Details */}
              <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-orbitron text-xs font-bold uppercase tracking-wider text-racing-red">
                    3. Customer Details {user ? '(Paddock Pass Member)' : '(Fast Guest Checkout — No Account Required)'}
                  </span>
                  {!user && (
                    <Link href="/auth?next=/order-ahead" className="text-xs text-racing-red hover:underline">
                      Sign in to earn Paddock Pass points →
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="oa-name" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      id="oa-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="oa-phone" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                      Phone Number *
                    </label>
                    <input
                      id="oa-phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+40 744 000 000"
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="oa-email" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                    Email Address (Used for Live Order Tracking &amp; Cancellation Verification) *
                  </label>
                  <input
                    id="oa-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                  />
                </div>

                <div>
                  <label htmlFor="oa-notes" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                    Special Kitchen / Barista Instructions
                  </label>
                  <textarea
                    id="oa-notes"
                    rows={2}
                    maxLength={400}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Allergies, table serving timing, takeaway cutlery..."
                    className="w-full px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                  />
                </div>
              </section>

              {/* Step 4: Payment Method */}
              <fieldset className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
                <legend className="font-orbitron text-xs font-bold uppercase tracking-wider text-racing-red px-1">
                  4. Payment Method
                </legend>
                <div className="space-y-2.5">
                  {allowedPaymentMethods.includes('PAY_AT_LOCATION') && (
                    <label
                      className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer ${
                        paymentMethod === 'PAY_AT_LOCATION'
                          ? 'bg-racing-red/15 border-racing-red text-white'
                          : 'bg-black/40 border-white/10 text-white/75'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'PAY_AT_LOCATION'}
                        onChange={() => setPaymentMethod('PAY_AT_LOCATION')}
                        className="accent-[#E10600] mt-1"
                      />
                      <div>
                        <div className="font-orbitron text-xs font-bold uppercase">
                          {orderMode === 'DELIVERY'
                            ? 'POS Card Terminal on Delivery'
                            : 'Pay at Location (POS Terminal / Contactless Card)'}
                        </div>
                        <p className="text-xs text-white/55 mt-0.5">
                          Pay securely by card or phone without online gateways — directly at our venue or courier POS terminal.
                        </p>
                      </div>
                    </label>
                  )}

                  {allowedPaymentMethods.includes('CASH_AT_COLLECTION') && (
                    <label
                      className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer ${
                        paymentMethod === 'CASH_AT_COLLECTION'
                          ? 'bg-racing-red/15 border-racing-red text-white'
                          : 'bg-black/40 border-white/10 text-white/75'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'CASH_AT_COLLECTION'}
                        onChange={() => setPaymentMethod('CASH_AT_COLLECTION')}
                        className="accent-[#E10600] mt-1"
                      />
                      <div>
                        <div className="font-orbitron text-xs font-bold uppercase">
                          {orderMode === 'DELIVERY' ? 'Cash on Delivery (RON)' : 'Cash at Collection / Table (RON)'}
                        </div>
                        <p className="text-xs text-white/55 mt-0.5">
                          Settle in Romanian Lei cash upon collection, table service, or delivery handover.
                        </p>
                      </div>
                    </label>
                  )}

                  {isStaff && (
                    <label
                      className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer ${
                        paymentMethod === 'MANUAL_STAFF'
                          ? 'bg-emerald-500/15 border-emerald-500 text-white'
                          : 'bg-black/40 border-white/10 text-white/75'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'MANUAL_STAFF'}
                        onChange={() => setPaymentMethod('MANUAL_STAFF')}
                        className="accent-[#22c55e] mt-1"
                      />
                      <div>
                        <div className="font-orbitron text-xs font-bold uppercase text-emerald-300">
                          Mark as Paid Manually (Staff POS Entry)
                        </div>
                        <p className="text-xs text-white/55 mt-0.5">
                          Authorized staff option: records payment as PAID immediately in SQLite.
                        </p>
                      </div>
                    </label>
                  )}
                </div>
              </fieldset>
            </div>

            {/* Right: Order Summary, Personalized Offers & Loyalty Redemption */}
            <aside className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 space-y-5 sticky top-28">
                <h2 className="font-orbitron text-base font-bold uppercase">Order Summary</h2>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div
                      key={item.cartLineId}
                      className="p-3 rounded-2xl bg-black/50 border border-white/10 flex items-start justify-between gap-3"
                    >
                      <div className="flex gap-3 min-w-0">
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-black shrink-0">
                          <Image
                            src={item.product.image || '/menu_espresso_turbo.png'}
                            alt={item.product.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-orbitron text-xs font-bold uppercase truncate">
                            {item.product.name}
                          </div>
                          {item.customizationSummary && (
                            <p className="text-[11px] text-white/55">{item.customizationSummary}</p>
                          )}
                          <div className="flex items-center gap-2 mt-1.5">
                            <button
                              type="button"
                              onClick={() => updateLineQty(item.cartLineId, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="p-1 rounded bg-white/10 hover:bg-white/20 cursor-pointer"
                            >
                              <Minus size={11} />
                            </button>
                            <span className="font-mono text-xs font-bold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateLineQty(item.cartLineId, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="p-1 rounded bg-white/10 hover:bg-white/20 cursor-pointer"
                            >
                              <Plus size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeLine(item.cartLineId)}
                              aria-label="Remove item"
                              className="p-1 text-white/40 hover:text-red-400 ml-1 cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-white shrink-0">
                        {(item.product.price * item.quantity).toFixed(2)} RON
                      </span>
                    </div>
                  ))}
                </div>

                {/* Personalized Offers & Promo Code Box */}
                <div className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-orbitron text-xs font-bold uppercase text-white flex items-center gap-1.5">
                      <Tag size={13} className="text-racing-red" />
                      Promo Code &amp; Personalized Offers
                    </span>
                    {appliedPromo && (
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedPromo(null);
                          setPromoMessage(null);
                          setPromoInput('');
                        }}
                        className="text-[11px] text-white/50 hover:text-red-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X size={12} />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Enter code (e.g. APEXWELCOME10)"
                      aria-label="Promo or offer code"
                      className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-zinc-900 border border-white/15 font-mono text-xs uppercase text-white"
                    />
                    <button
                      type="button"
                      disabled={validatingPromo || !promoInput.trim()}
                      onClick={() => validatePromoCode(promoInput)}
                      className="px-4 py-2 rounded-xl bg-white/10 hover:bg-racing-red text-white font-orbitron text-xs font-bold uppercase cursor-pointer transition-colors disabled:opacity-40"
                    >
                      {validatingPromo ? '...' : 'Apply'}
                    </button>
                  </div>

                  {availableOffers.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {availableOffers.map((off) => (
                        <button
                          key={off.id}
                          type="button"
                          onClick={() => validatePromoCode(off.code)}
                          className={`px-2.5 py-1 rounded-lg border font-mono text-[10px] uppercase inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            appliedPromo?.code === off.code
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                              : 'bg-zinc-900 border-white/10 text-white/70 hover:border-racing-red'
                          }`}
                        >
                          {off.isPersonalized && <Sparkles size={10} className="text-racing-red" />}
                          <span>{off.code}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {promoMessage && (
                    <p
                      className={`text-[11px] flex items-center gap-1 ${
                        appliedPromo ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {appliedPromo && <CheckCircle2 size={12} />}
                      <span>{promoMessage}</span>
                    </p>
                  )}
                </div>

                {/* Paddock Pass Reward Selector */}
                {user && loyaltyAccount && rewards.length > 0 && (
                  <div className="p-4 rounded-2xl bg-black/50 border border-racing-red/30 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-orbitron font-bold uppercase text-racing-red flex items-center gap-1.5">
                        <Award size={14} />
                        Paddock Pass ({loyaltyAccount.points} pts)
                      </span>
                      <span className="font-mono text-[10px] text-white/60">{loyaltyAccount.tier}</span>
                    </div>
                    <label htmlFor="oa-reward" className="sr-only">
                      Redeem Paddock Pass Reward
                    </label>
                    <select
                      id="oa-reward"
                      value={selectedRewardId}
                      onChange={(e) => setSelectedRewardId(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-zinc-900 border border-white/15 text-xs text-white"
                    >
                      <option value="">Do not redeem points on this order</option>
                      {rewards.map((rw) => {
                        const affordable = loyaltyAccount.points >= rw.pointsCost;
                        return (
                          <option key={rw.id} value={rw.id} disabled={!affordable}>
                            {rw.name} ({rw.pointsCost} pts → -{rw.valueRon} RON)
                            {!affordable ? ' [Insufficient pts]' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div className="space-y-2 pt-3 border-t border-white/10 text-xs">
                  <div className="flex justify-between text-white/65">
                    <span>Subtotal</span>
                    <span className="font-mono">{subtotal.toFixed(2)} RON</span>
                  </div>
                  {deliveryFeeRon > 0 && (
                    <div className="flex justify-between text-white/75">
                      <span>Courier Delivery Fee</span>
                      <span className="font-mono">+{deliveryFeeRon.toFixed(2)} RON</span>
                    </div>
                  )}
                  {promoDiscountRon > 0 && appliedPromo && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Offer ({appliedPromo.code})</span>
                      <span className="font-mono">-{promoDiscountRon.toFixed(2)} RON</span>
                    </div>
                  )}
                  {rewardDiscountRon > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Paddock Pass Reward</span>
                      <span className="font-mono">-{rewardDiscountRon.toFixed(2)} RON</span>
                    </div>
                  )}
                  {user && (
                    <div className="flex justify-between text-amber-300/90">
                      <span>Points Earned on Order</span>
                      <span className="font-mono">+{Math.floor(finalTotalRon)} PTS</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-orbitron font-black text-white pt-2 border-t border-white/10">
                    <span>Total Due</span>
                    <span className="text-racing-red">{finalTotalRon.toFixed(2)} RON</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[52px] py-4 px-6 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-60 text-white font-orbitron text-xs font-black uppercase tracking-widest cursor-pointer shadow-[0_0_28px_rgba(225,6,0,0.4)]"
                >
                  {submitting
                    ? 'Transmitting Order to Stations...'
                    : `Submit Order • ${finalTotalRon.toFixed(2)} RON`}
                </button>
              </div>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}

export default function OrderAheadPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#07070b] flex items-center justify-center text-white font-orbitron text-xs uppercase tracking-widest">
          Loading Order Ahead...
        </main>
      }
    >
      <OrderAheadContent />
    </Suspense>
  );
}
