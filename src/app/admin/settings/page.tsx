'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, Calendar, CheckCircle2, Plus, Save, Truck, Upload } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';

export default function AdminLoyaltyAndEventsSettingsPage() {
  const { activeLocationId, activeLocation, locations, refreshLocations } = useLocation();

  const [tab, setTab] = useState<'loyalty' | 'events' | 'delivery'>('loyalty');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Location Delivery & Payment Config State
  const [deliveryEnabled, setDeliveryEnabled] = useState(true);
  const [deliveryFeeRon, setDeliveryFeeRon] = useState(15);
  const [deliveryMinOrderRon, setDeliveryMinOrderRon] = useState(60);
  const [deliveryRadiusKm, setDeliveryRadiusKm] = useState(10);
  const [allowPosCard, setAllowPosCard] = useState(true);
  const [allowCash, setAllowCash] = useState(true);

  // Loyalty Rule State
  const [pointsPerTenRon, setPointsPerTenRon] = useState(10);
  const [driverThreshold, setDriverThreshold] = useState(250);
  const [championThreshold, setChampionThreshold] = useState(750);
  const [legendThreshold, setLegendThreshold] = useState(1500);
  const [welcomeBonusPoints, setWelcomeBonusPoints] = useState(50);
  const [birthdayBonusPoints, setBirthdayBonusPoints] = useState(150);
  const [rewards, setRewards] = useState<any[]>([]);

  // New Reward State
  const [rwCode, setRwCode] = useState('');
  const [rwName, setRwName] = useState('');
  const [rwDesc, setRwDesc] = useState('');
  const [rwCost, setRwCost] = useState(200);
  const [rwVal, setRwVal] = useState(25);
  const [rwTier, setRwTier] = useState<'ROOKIE' | 'DRIVER' | 'CHAMPION' | 'LEGEND'>('ROOKIE');

  // Events State
  const [events, setEvents] = useState<any[]>([]);
  const [evLocationId, setEvLocationId] = useState('');
  const [evTitle, setEvTitle] = useState('');
  const [evSubtitle, setEvSubtitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evCategory, setEvCategory] = useState<'RACE_WATCH_PARTY' | 'TASTING_NIGHT' | 'SIMULATOR_TOURNAMENT' | 'SPECIAL_DINNER'>('RACE_WATCH_PARTY');
  const [evDate, setEvDate] = useState(() => {
    const d = new Date(Date.now() + 5 * 86400000);
    return d.toISOString().slice(0, 16);
  });
  const [evImage, setEvImage] = useState('/paddock_tracks.png');
  const [evSeats, setEvSeats] = useState(40);
  const [evPrice, setEvPrice] = useState(45);
  const [evRaceWeekend, setEvRaceWeekend] = useState(true);

  const loadAll = useCallback(async () => {
    const [loyRes, evRes] = await Promise.all([
      fetch('/api/v1/loyalty', { cache: 'no-store' }),
      fetch('/api/v1/events?includeInactive=true&mode=admin', { cache: 'no-store' }),
    ]);
    const [loyJson, evJson] = await Promise.all([loyRes.json(), evRes.json()]);

    if (loyJson.rule) {
      setPointsPerTenRon(loyJson.rule.pointsPerTenRon);
      setDriverThreshold(loyJson.rule.driverThreshold);
      setChampionThreshold(loyJson.rule.championThreshold);
      setLegendThreshold(loyJson.rule.legendThreshold);
      setWelcomeBonusPoints(loyJson.rule.welcomeBonusPoints);
      setBirthdayBonusPoints(loyJson.rule.birthdayBonusPoints);
    }
    setRewards(loyJson.rewards || []);
    setEvents(evJson.events || []);
    if (!evLocationId && (activeLocationId || locations[0]?.id)) {
      setEvLocationId(activeLocationId || locations[0]?.id || '');
    }
  }, [activeLocationId, locations]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!activeLocation) return;
    setDeliveryEnabled(Boolean(activeLocation.deliveryEnabled ?? true));
    setDeliveryFeeRon(Number(activeLocation.deliveryFeeRon ?? 15));
    setDeliveryMinOrderRon(Number(activeLocation.deliveryMinOrderRon ?? 60));
    setDeliveryRadiusKm(Number(activeLocation.deliveryRadiusKm ?? 10));
    const methods = activeLocation.paymentMethodsParsed || ['PAY_AT_LOCATION', 'CASH_AT_COLLECTION'];
    setAllowPosCard(methods.includes('PAY_AT_LOCATION'));
    setAllowCash(methods.includes('CASH_AT_COLLECTION'));
  }, [activeLocation]);

  const handleSaveDeliveryAndPayments = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLocationId) return;
    const paymentMethods: string[] = [];
    if (allowPosCard) paymentMethods.push('PAY_AT_LOCATION');
    if (allowCash) paymentMethods.push('CASH_AT_COLLECTION');
    if (paymentMethods.length === 0) {
      setFeedback('Enable at least one payment method.');
      return;
    }

    const res = await fetch('/api/v1/locations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locationId: activeLocationId,
        deliveryEnabled,
        deliveryFeeRon: Number(deliveryFeeRon),
        deliveryMinOrderRon: Number(deliveryMinOrderRon),
        deliveryRadiusKm: Number(deliveryRadiusKm),
        paymentMethods,
      }),
    });
    if (res.ok) {
      setFeedback(`Updated delivery & payment settings for ${activeLocation?.shortName}.`);
      await refreshLocations();
    }
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch('/api/v1/loyalty', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pointsPerTenRon,
        driverThreshold,
        championThreshold,
        legendThreshold,
        welcomeBonusPoints,
        birthdayBonusPoints,
      }),
    });
    if (res.ok) {
      setFeedback('Paddock Pass loyalty thresholds & earning rate saved.');
      await loadAll();
    }
  };

  const handleCreateReward = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch('/api/v1/loyalty', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: rwCode.toUpperCase(),
        name: rwName,
        description: rwDesc,
        pointsCost: Number(rwCost),
        rewardType: 'DISCOUNT_RON',
        valueRon: Number(rwVal),
        minTier: rwTier,
        isBirthdayExclusive: false,
        isActive: true,
      }),
    });
    if (res.ok) {
      setFeedback(`Created reward "${rwName}".`);
      setRwCode('');
      setRwName('');
      setRwDesc('');
      await loadAll();
    }
  };

  const handleEventImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/v1/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (res.ok && data.imageUrl) {
      setEvImage(data.imageUrl);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch('/api/v1/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locationId: evLocationId || activeLocationId,
        title: evTitle,
        subtitle: evSubtitle,
        description: evDesc,
        category: evCategory,
        eventDate: evDate,
        imageUrl: evImage,
        totalSeats: Number(evSeats),
        priceRon: Number(evPrice),
        isFeatured: true,
        isRaceWeekend: evRaceWeekend,
        isActive: true,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setFeedback(`Published event "${evTitle}" (${evSeats} seats).`);
      setEvTitle('');
      setEvSubtitle('');
      setEvDesc('');
      await loadAll();
    } else {
      setFeedback(json.error || 'Could not create event.');
    }
  };

  const handleToggleEvent = async (ev: any) => {
    await fetch('/api/v1/events', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: ev.id, isActive: !ev.isActive }),
    });
    await loadAll();
  };

  const handleCancelEventRes = async (resId: string) => {
    await fetch('/api/v1/events', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'eventReservation', id: resId, status: 'CANCELLED' }),
    });
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-orbitron text-2xl font-black uppercase">
            Paddock Pass Loyalty &amp; Racing Events
          </h1>
          <p className="text-xs text-white/60 mt-1">
            Configure loyalty earning rules, redeemable rewards, and manage race watch events &amp; seat bookings.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('loyalty')}
            className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer ${
              tab === 'loyalty' ? 'bg-racing-red text-white' : 'bg-black/50 text-white/65 border border-white/10'
            }`}
          >
            <Award size={14} />
            Loyalty Rules &amp; Rewards
          </button>
          <button
            type="button"
            onClick={() => setTab('events')}
            className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer ${
              tab === 'events' ? 'bg-racing-red text-white' : 'bg-black/50 text-white/65 border border-white/10'
            }`}
          >
            <Calendar size={14} />
            Events ({events.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('delivery')}
            className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer ${
              tab === 'delivery' ? 'bg-racing-red text-white' : 'bg-black/50 text-white/65 border border-white/10'
            }`}
          >
            <Truck size={14} />
            Delivery &amp; Payments
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 size={15} />
          <span>{feedback}</span>
        </div>
      )}

      {tab === 'delivery' ? (
        <form
          onSubmit={handleSaveDeliveryAndPayments}
          className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-5 max-w-2xl"
        >
          <div>
            <span className="font-mono text-xs uppercase text-racing-red">
              ACTIVE VENUE: {activeLocation?.shortName}
            </span>
            <h2 className="font-orbitron text-lg font-bold uppercase mt-0.5">
              Courier Delivery &amp; Local Payment Methods
            </h2>
            <p className="text-xs text-white/60 mt-1">
              Configure courier delivery availability, fees, minimum subtotal, and accepted on-site/courier payment methods (no Stripe required).
            </p>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-semibold text-white cursor-pointer">
            <input
              type="checkbox"
              checked={deliveryEnabled}
              onChange={(e) => setDeliveryEnabled(e.target.checked)}
              className="accent-[#E10600] w-4 h-4"
            />
            <span>Enable Courier Delivery for {activeLocation?.shortName}</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs uppercase text-white/70 mb-1">Delivery Fee (RON)</label>
              <input
                type="number"
                min={0}
                value={deliveryFeeRon}
                onChange={(e) => setDeliveryFeeRon(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs uppercase text-white/70 mb-1">Min Subtotal (RON)</label>
              <input
                type="number"
                min={0}
                value={deliveryMinOrderRon}
                onChange={(e) => setDeliveryMinOrderRon(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs uppercase text-white/70 mb-1">Radius (KM)</label>
              <input
                type="number"
                min={1}
                value={deliveryRadiusKm}
                onChange={(e) => setDeliveryRadiusKm(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="font-orbitron text-xs font-bold uppercase text-white/80">
              Accepted Customer Payment Methods
            </div>
            <label className="flex items-center gap-2 text-xs text-white/80 cursor-pointer">
              <input
                type="checkbox"
                checked={allowPosCard}
                onChange={(e) => setAllowPosCard(e.target.checked)}
                className="accent-[#E10600]"
              />
              <span>POS Terminal / Contactless Card at Venue or Delivery</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-white/80 cursor-pointer">
              <input
                type="checkbox"
                checked={allowCash}
                onChange={(e) => setAllowCash(e.target.checked)}
                className="accent-[#E10600]"
              />
              <span>Cash (RON) at Collection / Table / Delivery</span>
            </label>
          </div>

          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase inline-flex items-center gap-2 cursor-pointer"
          >
            <Save size={14} />
            Save Delivery &amp; Payment Settings
          </button>
        </form>
      ) : tab === 'loyalty' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Loyalty Rules Config */}
          <form
            onSubmit={handleSaveRules}
            className="lg:col-span-6 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4"
          >
            <h2 className="font-orbitron text-base font-bold uppercase">Configure Loyalty Rules</h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="lr-rate" className="block text-xs uppercase text-white/70 mb-1">Points per 10 RON</label>
                <input
                  id="lr-rate"
                  type="number"
                  min={1}
                  value={pointsPerTenRon}
                  onChange={(e) => setPointsPerTenRon(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="lr-wel" className="block text-xs uppercase text-white/70 mb-1">Welcome Bonus Pts</label>
                <input
                  id="lr-wel"
                  type="number"
                  min={0}
                  value={welcomeBonusPoints}
                  onChange={(e) => setWelcomeBonusPoints(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="lr-drv" className="block text-xs uppercase text-white/70 mb-1">Driver Tier (Pts)</label>
                <input
                  id="lr-drv"
                  type="number"
                  value={driverThreshold}
                  onChange={(e) => setDriverThreshold(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="lr-chm" className="block text-xs uppercase text-white/70 mb-1">Champion Tier (Pts)</label>
                <input
                  id="lr-chm"
                  type="number"
                  value={championThreshold}
                  onChange={(e) => setChampionThreshold(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="lr-leg" className="block text-xs uppercase text-white/70 mb-1">Legend Tier (Pts)</label>
                <input
                  id="lr-leg"
                  type="number"
                  value={legendThreshold}
                  onChange={(e) => setLegendThreshold(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="lr-bday" className="block text-xs uppercase text-white/70 mb-1">Birthday Bonus Pts</label>
                <input
                  id="lr-bday"
                  type="number"
                  value={birthdayBonusPoints}
                  onChange={(e) => setBirthdayBonusPoints(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase inline-flex items-center gap-2 cursor-pointer"
            >
              <Save size={14} />
              Save Loyalty Rules
            </button>
          </form>

          {/* Create New Reward */}
          <form
            onSubmit={handleCreateReward}
            className="lg:col-span-6 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4"
          >
            <h2 className="font-orbitron text-base font-bold uppercase">Add Redeemable Reward</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="rw-code" className="block text-xs uppercase text-white/70 mb-1">Code *</label>
                <input
                  id="rw-code"
                  type="text"
                  required
                  value={rwCode}
                  onChange={(e) => setRwCode(e.target.value)}
                  placeholder="RW-COLD-BREW"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label htmlFor="rw-tier" className="block text-xs uppercase text-white/70 mb-1">Minimum Tier</label>
                <select
                  id="rw-tier"
                  value={rwTier}
                  onChange={(e) => setRwTier(e.target.value as any)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                >
                  <option value="ROOKIE">ROOKIE</option>
                  <option value="DRIVER">DRIVER</option>
                  <option value="CHAMPION">CHAMPION</option>
                  <option value="LEGEND">LEGEND</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="rw-name" className="block text-xs uppercase text-white/70 mb-1">Reward Name *</label>
                <input
                  id="rw-name"
                  type="text"
                  required
                  value={rwName}
                  onChange={(e) => setRwName(e.target.value)}
                  placeholder="Complimentary Cold Brew Tonic"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label htmlFor="rw-cost" className="block text-xs uppercase text-white/70 mb-1">Points Cost *</label>
                <input
                  id="rw-cost"
                  type="number"
                  min={10}
                  required
                  value={rwCost}
                  onChange={(e) => setRwCost(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label htmlFor="rw-val" className="block text-xs uppercase text-white/70 mb-1">Value (RON) *</label>
                <input
                  id="rw-val"
                  type="number"
                  min={1}
                  required
                  value={rwVal}
                  onChange={(e) => setRwVal(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="rw-desc" className="block text-xs uppercase text-white/70 mb-1">Description *</label>
                <input
                  id="rw-desc"
                  type="text"
                  required
                  value={rwDesc}
                  onChange={(e) => setRwDesc(e.target.value)}
                  placeholder="Redeemable on any Order Ahead checkout."
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-3 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus size={14} />
              Create Reward
            </button>

            <div className="pt-4 border-t border-white/10 space-y-2">
              <div className="font-orbitron text-xs uppercase text-white/60">Active Rewards ({rewards.length})</div>
              {rewards.map((r) => (
                <div key={r.id} className="p-2.5 rounded-xl bg-black/40 border border-white/10 flex justify-between text-xs">
                  <span>{r.name} ({r.minTier})</span>
                  <span className="font-mono text-racing-red font-bold">{r.pointsCost} pts → -{r.valueRon} RON</span>
                </div>
              ))}
            </div>
          </form>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Create Event Form */}
          <form
            onSubmit={handleCreateEvent}
            className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4"
          >
            <h2 className="font-orbitron text-base font-bold uppercase">Create Racing or Café Event</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="lg:col-span-2">
                <label htmlFor="ev-t" className="block text-xs uppercase text-white/70 mb-1">Event Title *</label>
                <input
                  id="ev-t"
                  type="text"
                  required
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Monza GP Live Pit-Wall Screening"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="ev-loc" className="block text-xs uppercase text-white/70 mb-1">Location *</label>
                <select
                  id="ev-loc"
                  value={evLocationId}
                  onChange={(e) => setEvLocationId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                >
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.shortName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ev-cat" className="block text-xs uppercase text-white/70 mb-1">Category</label>
                <select
                  id="ev-cat"
                  value={evCategory}
                  onChange={(e) => setEvCategory(e.target.value as any)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                >
                  <option value="RACE_WATCH_PARTY">Race Watch Party</option>
                  <option value="TASTING_NIGHT">Cupping &amp; Tasting Night</option>
                  <option value="SIMULATOR_TOURNAMENT">Simulator Tournament</option>
                  <option value="SPECIAL_DINNER">Chef Special Dinner</option>
                </select>
              </div>
              <div>
                <label htmlFor="ev-dt" className="block text-xs uppercase text-white/70 mb-1">Date &amp; Time *</label>
                <input
                  id="ev-dt"
                  type="datetime-local"
                  required
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label htmlFor="ev-st" className="block text-xs uppercase text-white/70 mb-1">Total Seats *</label>
                <input
                  id="ev-st"
                  type="number"
                  min={2}
                  required
                  value={evSeats}
                  onChange={(e) => setEvSeats(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="ev-pr" className="block text-xs uppercase text-white/70 mb-1">Ticket Price (RON)</label>
                <input
                  id="ev-pr"
                  type="number"
                  min={0}
                  value={evPrice}
                  onChange={(e) => setEvPrice(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="ev-im" className="block text-xs uppercase text-white/70 mb-1">Image Path / Upload</label>
                <div className="flex gap-1.5">
                  <input
                    id="ev-im"
                    type="text"
                    value={evImage}
                    onChange={(e) => setEvImage(e.target.value)}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs font-mono text-white"
                  />
                  <label className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs inline-flex items-center cursor-pointer">
                    <Upload size={13} className="text-racing-red" />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleEventImageUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="ev-ds" className="block text-xs uppercase text-white/70 mb-1">Description *</label>
              <textarea
                id="ev-ds"
                rows={2}
                required
                value={evDesc}
                onChange={(e) => setEvDesc(e.target.value)}
                placeholder="Describe what guests will experience..."
                className="w-full px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={evRaceWeekend}
                onChange={(e) => setEvRaceWeekend(e.target.checked)}
                className="accent-[#E10600]"
              />
              Enable Race Weekend Highlight Badge
            </label>

            <div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase cursor-pointer"
              >
                Publish Event
              </button>
            </div>
          </form>

          {/* Events & Reservations List */}
          <div className="space-y-4">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-orbitron text-base font-bold uppercase">{ev.title}</h3>
                      <span className="font-mono text-xs text-racing-red">
                        {ev.confirmedSeats}/{ev.totalSeats} booked • {ev.priceRon} RON
                      </span>
                    </div>
                    <p className="text-xs text-white/55">
                      {new Date(ev.eventDate).toLocaleString('ro-RO')} • {ev.location?.shortName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleEvent(ev)}
                    className={`px-3.5 py-1.5 rounded-xl font-orbitron text-[10px] font-bold uppercase cursor-pointer ${
                      ev.isActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                    }`}
                  >
                    {ev.isActive ? 'Active' : 'Hidden'}
                  </button>
                </div>

                {Array.isArray(ev.reservations) && ev.reservations.length > 0 && (
                  <div className="pt-3 border-t border-white/10 space-y-2">
                    <div className="font-mono text-[11px] uppercase text-white/50">
                      Event Seat Reservations ({ev.reservations.length})
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {ev.reservations.map((r: any) => (
                        <div
                          key={r.id}
                          className="p-3 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-semibold text-white">
                              {r.confirmationCode} — {r.guestName} ({r.seats} seats)
                            </div>
                            <div className="text-[11px] text-white/50 font-mono">
                              {r.guestPhone} • {r.status}
                            </div>
                          </div>
                          {r.status === 'CONFIRMED' && (
                            <button
                              type="button"
                              onClick={() => handleCancelEventRes(r.id)}
                              className="px-2.5 py-1 rounded bg-red-500/20 text-red-300 text-[10px] font-orbitron uppercase cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
