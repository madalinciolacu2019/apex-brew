'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, RefreshCw, Sparkles, Tag, Trash2 } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';

export default function AdminDiscountsPage() {
  const { locations } = useLocation();
  const [discounts, setDiscounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create form state
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED_RON'>('PERCENTAGE');
  const [value, setValue] = useState(15);
  const [minOrderRon, setMinOrderRon] = useState(40);
  const [maxDiscountRon, setMaxDiscountRon] = useState<string>('50');
  const [targetTier, setTargetTier] = useState<string>('');
  const [locationId, setLocationId] = useState<string>('');
  const [usageLimit, setUsageLimit] = useState<string>('');
  const [isPersonalized, setIsPersonalized] = useState(false);

  const loadDiscounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/discounts?scope=admin', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setDiscounts(data.discounts || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDiscounts();
  }, [loadDiscounts]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const res = await fetch('/api/v1/discounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        title,
        description,
        discountType,
        value: Number(value),
        minOrderRon: Number(minOrderRon),
        maxDiscountRon: maxDiscountRon ? Number(maxDiscountRon) : null,
        targetTier: targetTier || null,
        locationId: locationId || undefined,
        usageLimit: usageLimit ? Number(usageLimit) : null,
        isPersonalized: Boolean(targetTier) || isPersonalized,
        isActive: true,
      }),
    });

    const data = await res.json();
    if (res.ok) {
      setFeedback(`Created discount code ${data.discount.code}!`);
      setCode('');
      setTitle('');
      setDescription('');
      await loadDiscounts();
    } else {
      setFeedback(data.error || 'Could not create discount.');
    }
  };

  const handleToggleActive = async (id: string, current: boolean) => {
    await fetch('/api/v1/discounts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isActive: !current }),
    });
    await loadDiscounts();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/v1/discounts?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await loadDiscounts();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-orbitron text-2xl font-black uppercase">
            Discounts &amp; Personalized Tier Offers
          </h1>
          <p className="text-xs text-white/60 mt-1">
            Create promo codes, race-weekend specials, and Paddock Pass tier-targeted offers validated automatically at checkout.
          </p>
        </div>
        <button
          type="button"
          onClick={loadDiscounts}
          className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron uppercase flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw size={13} className="text-racing-red" />
          Refresh
        </button>
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 size={15} />
          <span>{feedback}</span>
        </div>
      )}

      {/* Create New Discount Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4"
      >
        <h2 className="font-orbitron text-sm font-bold uppercase flex items-center gap-2">
          <Plus size={15} className="text-racing-red" />
          Create Promo Code or Personalized Offer
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="dc-code" className="block text-xs uppercase text-white/70 mb-1">
              Promo Code *
            </label>
            <input
              id="dc-code"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="MONZA20"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 font-mono text-sm uppercase text-white"
            />
          </div>

          <div>
            <label htmlFor="dc-title" className="block text-xs uppercase text-white/70 mb-1">
              Offer Title *
            </label>
            <input
              id="dc-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Race Weekend 20% Off"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="dc-type" className="block text-xs uppercase text-white/70 mb-1">
              Discount Type
            </label>
            <select
              id="dc-type"
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as any)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            >
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED_RON">Fixed Amount (RON)</option>
            </select>
          </div>

          <div>
            <label htmlFor="dc-val" className="block text-xs uppercase text-white/70 mb-1">
              Value ({discountType === 'PERCENTAGE' ? '%' : 'RON'}) *
            </label>
            <input
              id="dc-val"
              type="number"
              min={1}
              max={discountType === 'PERCENTAGE' ? 95 : 1000}
              required
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="dc-min" className="block text-xs uppercase text-white/70 mb-1">
              Min Order (RON)
            </label>
            <input
              id="dc-min"
              type="number"
              min={0}
              value={minOrderRon}
              onChange={(e) => setMinOrderRon(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="dc-max" className="block text-xs uppercase text-white/70 mb-1">
              Max Cap (RON, Optional)
            </label>
            <input
              id="dc-max"
              type="number"
              min={1}
              value={maxDiscountRon}
              onChange={(e) => setMaxDiscountRon(e.target.value)}
              placeholder="50"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="dc-tier" className="block text-xs uppercase text-white/70 mb-1">
              Target Loyalty Tier
            </label>
            <select
              id="dc-tier"
              value={targetTier}
              onChange={(e) => setTargetTier(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            >
              <option value="">All Guests &amp; Members</option>
              <option value="ROOKIE">ROOKIE+</option>
              <option value="DRIVER">DRIVER+</option>
              <option value="CHAMPION">CHAMPION+</option>
              <option value="LEGEND">LEGEND Exclusive</option>
            </select>
          </div>

          <div>
            <label htmlFor="dc-loc" className="block text-xs uppercase text-white/70 mb-1">
              Location Scope
            </label>
            <select
              id="dc-loc"
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            >
              <option value="">All Locations</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.shortName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div className="sm:col-span-2">
            <label htmlFor="dc-desc" className="block text-xs uppercase text-white/70 mb-1">
              Description *
            </label>
            <input
              id="dc-desc"
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Valid on specialty coffee flights and bistro plates..."
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="dc-limit" className="block text-xs uppercase text-white/70 mb-1">
              Usage Limit (Optional)
            </label>
            <input
              id="dc-limit"
              type="number"
              min={1}
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="Unlimited"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-white/80 min-h-[44px] cursor-pointer">
            <input
              type="checkbox"
              checked={isPersonalized}
              onChange={(e) => setIsPersonalized(e.target.checked)}
              className="accent-[#E10600]"
            />
            <span>Highlight as Personalized</span>
          </label>
        </div>

        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase cursor-pointer"
        >
          Save Discount Offer
        </button>
      </form>

      {/* Active & Historical Discounts List */}
      <section className="rounded-3xl bg-zinc-900/85 border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-black/60 font-orbitron text-[10px] uppercase text-white/65">
              <tr>
                <th className="py-3.5 px-4">Code</th>
                <th className="py-3.5 px-4">Offer</th>
                <th className="py-3.5 px-4">Benefit</th>
                <th className="py-3.5 px-4">Audience / Venue</th>
                <th className="py-3.5 px-4">Redemptions</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-white/50">
                    Loading discounts...
                  </td>
                </tr>
              ) : discounts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-white/50">
                    No discounts configured yet.
                  </td>
                </tr>
              ) : (
                discounts.map((d) => (
                  <tr key={d.id} className="hover:bg-white/5">
                    <td className="py-3.5 px-4 font-mono font-bold text-racing-red">
                      <span className="inline-flex items-center gap-1">
                        {d.isPersonalized ? <Sparkles size={12} /> : <Tag size={12} />}
                        {d.code}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{d.title}</div>
                      <div className="text-[11px] text-white/55">{d.description}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <div>
                        {d.discountType === 'PERCENTAGE' ? `${d.value}% OFF` : `-${d.value} RON`}
                      </div>
                      <div className="text-[10px] text-white/50">
                        Min {d.minOrderRon} RON
                        {d.maxDiscountRon ? ` • Cap ${d.maxDiscountRon} RON` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <div>{d.targetTier ? `${d.targetTier}+ Tier` : 'All Guests'}</div>
                      <div className="text-white/50">
                        {d.location?.shortName || 'All Locations'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {d.usedCount}
                      {d.usageLimit ? ` / ${d.usageLimit}` : ''}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(d.id, d.isActive)}
                        className={`px-2.5 py-1 rounded-full font-orbitron text-[10px] font-bold uppercase cursor-pointer ${
                          d.isActive
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-zinc-800 text-white/50'
                        }`}
                      >
                        {d.isActive ? 'ACTIVE' : 'PAUSED'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleDelete(d.id)}
                        aria-label={`Delete ${d.code}`}
                        className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
