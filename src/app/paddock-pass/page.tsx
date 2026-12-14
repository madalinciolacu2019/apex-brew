'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { Award, CheckCircle2, Crown, Gift, ShoppingBag, Sparkles, Tag, Trophy } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { usePwa } from '@/context/PwaContext';
import { resilientFetch } from '@/lib/networkClient';

export default function PaddockPassPage() {
  const { user, refreshUser } = useAuth();
  const { applyCoupon, openCart, totalItems } = useCart();
  const { networkEpoch } = usePwa();
  const [data, setData] = useState<any | null>(null);
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [bdayMsg, setBdayMsg] = useState<string | null>(null);

  const loadLoyalty = useCallback(async () => {
    setLoading(true);
    setNetworkError(null);
    try {
      const [res, discRes] = await Promise.all([
        resilientFetch('/api/v1/loyalty', { cache: 'no-store' }),
        resilientFetch('/api/v1/discounts', { cache: 'no-store' }),
      ]);
      if (res.ok) {
        setData(await res.json());
      } else {
        throw new Error('Could not load loyalty pass');
      }
      if (discRes.ok) {
        const discJson = await discRes.json();
        setOffers(discJson.discounts || []);
      }
    } catch {
      setNetworkError('Unable to load your Paddock Pass right now. Check connection and tap Retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLoyalty();
  }, [loadLoyalty, networkEpoch]);

  const handleClaimBirthday = async () => {
    setBdayMsg(null);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setBdayMsg('You are offline. Reconnect to claim your birthday bonus.');
      return;
    }
    try {
      const res = await fetch('/api/v1/loyalty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'claim-birthday' }),
      });
      const json = await res.json();
      if (res.ok) {
        setBdayMsg('Birthday Podium bonus points added to your Paddock Pass!');
        await refreshUser();
        await loadLoyalty();
      } else {
        setBdayMsg(json.error || 'Could not claim birthday bonus.');
      }
    } catch {
      setBdayMsg('Network error while claiming birthday bonus. Please try again.');
    }
  };

  const rule = data?.rule || {
    pointsPerTenRon: 10,
    driverThreshold: 250,
    championThreshold: 750,
    legendThreshold: 1500,
    welcomeBonusPoints: 50,
    birthdayBonusPoints: 150,
  };
  const account = data?.account;
  const rewards = data?.rewards || [];

  const tiers = [
    {
      id: 'ROOKIE',
      title: 'Rookie',
      minPts: 0,
      perks: ['50 welcome points on signup', 'Earn points on every RON spent', 'Redeem espresso rewards'],
    },
    {
      id: 'DRIVER',
      title: 'Driver',
      minPts: rule.driverThreshold,
      perks: ['Morning croissant & coffee voucher access', 'Early event seat booking window', 'Annual birthday reward'],
    },
    {
      id: 'CHAMPION',
      title: 'Champion',
      minPts: rule.championThreshold,
      perks: ['55 RON Paddock Brunch vouchers', 'Priority Pit-Wall Terrace table requests', 'Cupping lab invitations'],
    },
    {
      id: 'LEGEND',
      title: 'Legend',
      minPts: rule.legendThreshold,
      perks: ['110 RON VIP Tasting Flight rewards', 'Parc Fermé VIP Suite priority', 'Complimentary Race Weekend drink'],
    },
  ];

  const nextThreshold = !account
    ? rule.driverThreshold
    : account.lifetimePoints < rule.driverThreshold
    ? rule.driverThreshold
    : account.lifetimePoints < rule.championThreshold
    ? rule.championThreshold
    : account.lifetimePoints < rule.legendThreshold
    ? rule.legendThreshold
    : rule.legendThreshold;

  const progressPct = account
    ? Math.min(100, Math.round((account.lifetimePoints / nextThreshold) * 100))
    : 0;

  const qrPayload = JSON.stringify({
    pass: 'APEX_PADDOCK_PASS',
    memberCode: account?.memberCode || 'PP-GUEST-PREVIEW',
    tier: account?.tier || 'ROOKIE',
    points: account?.points ?? rule.welcomeBonusPoints,
  });

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-14">
        {networkError && (
          <div
            role="alert"
            className="rounded-2xl bg-red-950/70 border border-red-500/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-100"
          >
            <span>{networkError}</span>
            <button
              type="button"
              onClick={loadLoyalty}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[10px] font-black uppercase cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}
        {/* Hero */}
        <section className="rounded-3xl bg-gradient-to-br from-racing-red/20 via-zinc-900 to-black border border-racing-red/35 p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-racing-red/20 border border-racing-red/40 text-racing-red font-orbitron text-xs font-bold uppercase tracking-widest">
              <Award size={14} />
              <span>APEX Digital Membership</span>
            </div>
            <h1 className="font-orbitron text-3xl sm:text-5xl font-black uppercase tracking-tight">
              Digital Paddock Pass
            </h1>
            <p className="text-sm sm:text-base text-white/70 max-w-2xl leading-relaxed">
              Earn {rule.pointsPerTenRon} points for every 10 RON spent across our cafés and bistros. Present your scannable Digital Paddock Pass card at any venue or redeem points and personalized tier offers automatically during Order Ahead.
            </p>
            {!user ? (
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/auth"
                  className="px-6 py-3.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest"
                >
                  Enroll Free (+{rule.welcomeBonusPoints} Welcome Pts)
                </Link>
                <Link
                  href="/menu"
                  className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-orbitron text-xs font-bold uppercase tracking-widest"
                >
                  Browse Menu
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/order-ahead"
                  className="px-6 py-3.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center gap-2"
                >
                  <ShoppingBag size={15} />
                  Redeem Points in Order Ahead
                </Link>
                <button
                  type="button"
                  onClick={handleClaimBirthday}
                  className="px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-orbitron text-xs font-bold uppercase tracking-widest inline-flex items-center gap-2 cursor-pointer"
                >
                  <Gift size={15} className="text-racing-red" />
                  Claim Birthday Bonus (+{rule.birthdayBonusPoints} Pts)
                </button>
              </div>
            )}
            {bdayMsg && <p className="text-xs text-emerald-300 font-medium">{bdayMsg}</p>}
          </div>

          {/* Digital Paddock Pass Membership Card with QR */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-[#0b0b12] border border-white/20 p-6 sm:p-7 shadow-2xl space-y-5 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-racing-red via-white to-racing-red" />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-[10px] text-racing-red uppercase tracking-widest font-bold">
                    APEX PADDOCK PASS • CREDENTIAL
                  </div>
                  <div className="font-orbitron text-lg font-black uppercase mt-0.5">
                    {user ? user.fullName : 'APEX Guest Driver'}
                  </div>
                  <div className="font-mono text-[11px] text-white/50">
                    ID: {account?.memberCode || 'PP-PREVIEW'}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-white shrink-0" title="Scannable Paddock Pass Credential">
                  <QRCodeSVG value={qrPayload} size={68} level="M" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-1">
                <div className="p-3.5 rounded-2xl bg-zinc-900 border border-white/10">
                  <div className="text-[10px] font-mono text-white/50">AVAILABLE POINTS</div>
                  <div className="font-orbitron text-2xl font-black text-white mt-0.5">
                    {account ? account.points : rule.welcomeBonusPoints}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-900 border border-white/10">
                  <div className="text-[10px] font-mono text-white/50">CURRENT TIER</div>
                  <div className="font-orbitron text-xl font-black text-racing-red mt-1 flex items-center gap-1.5">
                    <Trophy size={16} />
                    <span>{account ? account.tier : 'ROOKIE'}</span>
                  </div>
                </div>
              </div>

              {account && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-mono text-white/60">
                    <span>Lifetime XP: {account.lifetimePoints} pts</span>
                    <span>Next Milestone: {nextThreshold} pts</span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-racing-red rounded-full transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-white/45">
                <span>MULTI-VENUE ACCESS</span>
                <span>CONSTANȚA • BUCUREȘTI</span>
              </div>
            </div>
          </div>
        </section>

        {/* Personalized & Tier Offers */}
        {offers.length > 0 && (
          <section>
            <span className="font-mono text-xs text-racing-red uppercase tracking-widest">
              PERSONALIZED &amp; SEASONAL PERKS
            </span>
            <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase mt-1 mb-6">
              Your Eligible Offer Codes
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {offers.map((off) => (
                <div
                  key={off.id}
                  className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-racing-red/15 border border-racing-red/35 text-racing-red uppercase">
                        {off.isPersonalized ? <Sparkles size={11} /> : <Tag size={11} />}
                        {off.targetTier ? `${off.targetTier} EXCLUSIVE` : 'ALL GUESTS'}
                      </span>
                      <span className="text-white/55">Min {off.minOrderRon} RON</span>
                    </div>
                    <h3 className="font-orbitron text-base font-bold uppercase text-white">
                      {off.title}
                    </h3>
                    <p className="text-xs text-white/65 leading-relaxed">{off.description}</p>
                  </div>
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-400">
                      CODE: {off.code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {totalItems > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            await applyCoupon(off.code);
                            openCart();
                          }}
                          className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-orbitron text-[10px] font-bold uppercase cursor-pointer"
                        >
                          Add to Cart
                        </button>
                      )}
                      <Link
                        href={`/order-ahead?promo=${encodeURIComponent(off.code)}`}
                        className="px-3.5 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[11px] font-bold uppercase"
                      >
                        Checkout
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 4 Reward Tiers */}
        <section>
          <span className="font-mono text-xs text-racing-red uppercase tracking-widest">
            TIER PROGRESSION
          </span>
          <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase mt-1 mb-6">
            Four Championship Tiers
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {tiers.map((t) => {
              const isCurrent = account?.tier === t.id;
              return (
                <div
                  key={t.id}
                  className={`rounded-3xl p-6 border flex flex-col justify-between space-y-4 ${
                    isCurrent
                      ? 'bg-racing-red/15 border-racing-red shadow-[0_0_24px_rgba(225,6,0,0.25)]'
                      : 'bg-zinc-900/80 border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-orbitron text-lg font-black uppercase">{t.title}</span>
                      <Crown
                        size={18}
                        className={isCurrent ? 'text-racing-red' : 'text-white/30'}
                      />
                    </div>
                    <div className="font-mono text-xs text-racing-red mt-1">
                      {t.minPts === 0 ? 'Entry Tier (0+ pts)' : `${t.minPts}+ Lifetime Points`}
                    </div>
                    <ul className="mt-4 space-y-2 text-xs text-white/70">
                      {t.perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-2">
                          <CheckCircle2 size={14} className="text-racing-red shrink-0 mt-0.5" />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {isCurrent && (
                    <div className="text-[10px] font-orbitron font-bold uppercase tracking-widest text-racing-red">
                      ● Your Active Tier
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Redeemable Rewards Catalog */}
        <section>
          <span className="font-mono text-xs text-racing-red uppercase tracking-widest">
            REDEEMABLE REWARDS
          </span>
          <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase mt-1 mb-6">
            Paddock Rewards Catalog
          </h2>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-44 rounded-3xl bg-zinc-900/60 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {rewards.map((rw: any) => (
                <article
                  key={rw.id}
                  className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white uppercase">
                        Min Tier: {rw.minTier}
                      </span>
                      <span className="text-racing-red font-bold">{rw.pointsCost} PTS</span>
                    </div>
                    <h3 className="font-orbitron text-base font-bold uppercase text-white">
                      {rw.name}
                    </h3>
                    <p className="text-xs text-white/65 leading-relaxed">{rw.description}</p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                    <span className="font-orbitron text-sm font-black text-emerald-400">
                      -{rw.valueRon} RON Value
                    </span>
                    <Link
                      href="/order-ahead"
                      className="px-4 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[11px] font-bold uppercase"
                    >
                      Use at Checkout
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Member Point History */}
        {account?.transactions?.length > 0 && (
          <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 sm:p-8 space-y-4">
            <h2 className="font-orbitron text-lg font-bold uppercase">
              Your Points &amp; Purchase History
            </h2>
            <div className="divide-y divide-white/10 text-xs">
              {account.transactions.map((tx: any) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium text-white">{tx.description}</div>
                    <div className="text-[11px] text-white/45 font-mono">
                      {new Date(tx.createdAt).toLocaleString('ro-RO')} • {tx.type}
                    </div>
                  </div>
                  <span
                    className={`font-mono font-bold text-sm ${
                      tx.points >= 0 ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {tx.points >= 0 ? `+${tx.points}` : tx.points} PTS
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
