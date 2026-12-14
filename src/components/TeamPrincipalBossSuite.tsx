'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Crown,
  Sparkles,
  Lock,
  Bell,
  Coffee,
  CheckCircle2,
  Flame,
  ShieldCheck,
  Edit3,
  Zap,
  Award,
  ShoppingCart,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useSound } from '@/context/SoundContext';
import { useLanguage } from '@/context/LanguageContext';
import { TOMIS_65_TABLES } from '@/components/CartDrawer';
import {
  TEAM_PRINCIPAL_RESERVE_ITEMS,
  TeamPrincipalReserveItem,
  PrivateVaultConfig,
  PaddockBellBroadcast,
  getStoredVaultConfig,
  saveVaultConfig,
  getStoredBellBroadcasts,
  pushBellBroadcast,
  getRaceWeekendMode,
} from '@/lib/bossPaddockState';

const ROUND_PACKAGES = [
  {
    id: 'round-espresso',
    title: 'Grandstand Lounge Espresso Round (12× Double Shots)',
    price: 54.0,
    badge: 'PIT WALL CLASSIC',
    desc: 'Treats every driver currently seated in the Tomis 65 Lounge to a fresh Double Apex Espresso.',
  },
  {
    id: 'round-sim',
    title: 'Prosecco & 24K Cold Brew Toast (Sim Arena & Terrace)',
    price: 120.0,
    badge: 'PODIUM TOAST',
    desc: 'Crystal flutes of Prosecco & Nitro Cold Brew served to all active simulator racers and VIP booth guests.',
  },
  {
    id: 'round-paddock',
    title: 'Dom Pérignon & Panama Geisha Full Paddock Bell',
    price: 350.0,
    badge: 'BILLIONAIRE BOSS BELL',
    desc: 'Rings the physical Paddock Bell at Bd. Tomis 65, flashes your name across every TV screen, and serves the entire café.',
  },
];

export default function TeamPrincipalBossSuite() {
  const { addItem, openCart, setSelectedTable } = useCart();
  const { playSound } = useSound();
  const { formatPrice } = useLanguage();

  // Vault State
  const [vault, setVault] = useState<PrivateVaultConfig>(() => getStoredVaultConfig());
  const [isEditingVault, setIsEditingVault] = useState(false);
  const [summonConfirmed, setSummonConfirmed] = useState(false);

  // Bell Broadcast State
  const [broadcasts, setBroadcasts] = useState<PaddockBellBroadcast[]>([]);
  const [bossHandle, setBossHandle] = useState('TEAM PRINCIPAL ALEX');
  const [selectedRound, setSelectedRound] = useState(ROUND_PACKAGES[0]);
  const [activeCelebration, setActiveCelebration] = useState<PaddockBellBroadcast | null>(null);

  // Race Weekend VIP Surge Mode
  const [isRaceWeekendVip, setIsRaceWeekendVip] = useState(false);

  // Just added feedback for Reserve items
  const [addedReserveId, setAddedReserveId] = useState<number | null>(null);

  useEffect(() => {
    const syncState = () => {
      setVault(getStoredVaultConfig());
      setBroadcasts(getStoredBellBroadcasts());
      setIsRaceWeekendVip(getRaceWeekendMode());
    };
    syncState();
    window.addEventListener('storage', syncState);
    window.addEventListener('apex-boss-sync', syncState);
    return () => {
      window.removeEventListener('storage', syncState);
      window.removeEventListener('apex-boss-sync', syncState);
    };
  }, []);

  const priceMultiplier = isRaceWeekendVip ? 1.15 : 1.0;

  const handleAcquireReserve = (item: TeamPrincipalReserveItem) => {
    playSound('gear-shift');
    const finalPrice = +(item.price * priceMultiplier).toFixed(2);
    addItem(
      {
        id: item.id,
        name: item.name,
        category: 'Team Principal Reserve',
        price: finalPrice,
        image: item.image,
        description: item.description,
        stats: { intensity: item.stats.intensity, heat: item.stats.heat },
        color: 'yellow',
      },
      `${item.batchCode} • ${item.servingRitual}`
    );
    setAddedReserveId(item.id);
    setTimeout(() => setAddedReserveId(null), 1800);
    openCart();
  };

  const handleSaveVault = (e: React.FormEvent) => {
    e.preventDefault();
    playSound('pit-stop');
    saveVaultConfig(vault);
    setIsEditingVault(false);
  };

  const handleSummonBarista = () => {
    playSound('engine-rev');
    setSelectedTable(vault.defaultTable);
    const customTag = `Cup: [${vault.engravedInitials} #${vault.driverNumber} • ${vault.cupFinish}] • Temp: ${vault.defaultTemp} • ${vault.defaultMilk} • Masa: ${vault.defaultTable}`;

    addItem(
      {
        id: 8899,
        name: `PrivateVault™: ${vault.defaultDrinkName}`,
        category: 'Private Locker Summon',
        price: +(vault.defaultDrinkPrice * priceMultiplier).toFixed(2),
        image: '/menu_espresso_turbo.png',
        description: `Extracted into personal heated locker cup [${vault.engravedInitials} #${vault.driverNumber}] from ${vault.lockerSlot}.`,
        stats: { intensity: '100% BOSS', heat: vault.defaultTemp },
        color: 'yellow',
      },
      customTag
    );

    pushBellBroadcast({
      bossName: `${vault.engravedInitials} #${vault.driverNumber}`,
      roundTitle: `PrivateCoffeeVault™ Summon → Table ${vault.defaultTable}`,
      price: vault.defaultDrinkPrice,
      message: `👑 LOCKER UNLOCKED: Barista summoned for [${vault.engravedInitials} #${vault.driverNumber}] at ${vault.defaultTable} (${vault.defaultDrinkName} @ ${vault.defaultTemp})`,
      type: 'ceo_gift',
      targetTable: vault.defaultTable,
    });

    setSummonConfirmed(true);
    setTimeout(() => setSummonConfirmed(false), 4000);
    openCart();
  };

  const handleRingChampagneBell = (e: React.FormEvent) => {
    e.preventDefault();
    playSound('engine-start');
    const cleanName = (bossHandle.trim() || 'TEAM PRINCIPAL').toUpperCase();
    const finalPrice = +(selectedRound.price * priceMultiplier).toFixed(2);

    addItem(
      {
        id: 8900 + Math.floor(Math.random() * 90),
        name: `🔔 PADDOCK BELL: ${selectedRound.title}`,
        category: 'Paddock Round',
        price: finalPrice,
        image: '/menu_cold_brew_wet.png',
        description: `Sponsored by ${cleanName}. Broadcast live across Bd. Tomis 65 TV Kiosk.`,
        stats: { intensity: 'PODIUM', heat: '24K GOLD' },
        color: 'yellow',
      },
      `Host: ${cleanName} • Live TV Alert Enabled`
    );

    const newBroadcast = pushBellBroadcast({
      bossName: cleanName,
      roundTitle: selectedRound.title,
      price: finalPrice,
      message: `🏎️ ${cleanName} JUST BOUGHT THE PADDOCK A ROUND! (${selectedRound.title})`,
      type: 'champagne_bell',
    });

    setActiveCelebration(newBroadcast);
    setTimeout(() => setActiveCelebration(null), 6500);
    openCart();
  };

  return (
    <section className="mb-16 space-y-8">
      {/* ── LIVE CHAMPAGNE BELL / PADDOCK TICKER BAR ── */}
      <div className="rounded-2xl border border-amber-500/40 bg-gradient-to-r from-[#181204] via-[#0b0a0e] to-[#181204] px-4 py-2.5 shadow-[0_0_30px_rgba(245,158,11,0.18)] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-black font-orbitron font-black text-[9px] uppercase tracking-widest flex items-center gap-1 shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.5)]">
            <Bell size={11} className="animate-bounce" /> PADDOCK BELL LIVE
          </span>
          <div className="font-orbitron text-[11px] font-bold text-amber-200 truncate">
            {broadcasts[0]?.message || '🏎️ TEAM PRINCIPAL ALEX JUST BOUGHT THE PADDOCK A ROUND!'}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isRaceWeekendVip && (
            <span className="px-2.5 py-0.5 rounded-full bg-racing-red/20 border border-racing-red text-racing-red font-orbitron text-[9px] font-black uppercase tracking-wider">
              🏁 GP WEEKEND VIP MODE (+15%)
            </span>
          )}
          <span className="text-[9px] font-mono text-amber-400/70">
            {broadcasts[0]?.timestamp || 'LIVE @ TOMIS 65'}
          </span>
        </div>
      </div>

      {/* ── CELEBRATION OVERLAY BANNER WHEN BELL IS RUNG ── */}
      <AnimatePresence>
        {activeCelebration && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: -15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -15 }}
            className="p-6 rounded-3xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-black shadow-[0_0_70px_rgba(245,158,11,0.65)] border-2 border-white flex flex-col md:flex-row items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-black text-amber-400 flex items-center justify-center shrink-0 shadow-xl">
                <Crown size={28} />
              </div>
              <div>
                <span className="font-orbitron font-black text-[10px] uppercase tracking-[0.25em] bg-black/15 px-2.5 py-0.5 rounded-full">
                  CHAMPAGNE BELL BROADCAST • BD. TOMIS NR. 65 TV KIOSK
                </span>
                <h3 className="font-orbitron font-black text-lg md:text-2xl uppercase tracking-tight mt-1">
                  {activeCelebration.message}
                </h3>
              </div>
            </div>
            <span className="font-orbitron font-black text-sm bg-black text-amber-400 px-4 py-2 rounded-xl shrink-0">
              BROADCASTING ON ALL SCREENS
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 1. "TEAM PRINCIPAL RESERVE" — 24K GOLD & RARE MICRO-LOT VAULT ── */}
      <div className="relative rounded-3xl border border-amber-500/40 bg-gradient-to-b from-[#13100b] via-[#09090d] to-[#060609] p-6 md:p-10 shadow-[0_20px_70px_rgba(245,158,11,0.14)] overflow-hidden">
        {/* Metallic Titanium & Gold Shimmer Accents */}
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-amber-500/10 rounded-full blur-[130px] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-80" />

        {/* Vault Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-amber-500/20 pb-6 mb-8 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 font-orbitron text-[10px] font-black uppercase tracking-[0.25em]">
              <Crown size={12} className="text-amber-400" /> TEAM PRINCIPAL RESERVE • 24K GOLD &amp; MICRO-LOT VAULT
            </div>
            <h2 className="font-orbitron text-2xl sm:text-4xl font-black italic uppercase tracking-tight text-white">
              THE BILLIONAIRE <span className="bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent">PADDOCK VAULT</span>
            </h2>
            <p className="text-white/50 text-xs font-sans max-w-2xl">
              Numbered allocation lots reserved for Team Principals, founders, and collectors at Bulevardul Tomis nr. 65. Served on forged carbon-fiber trays with numbered serial authentication.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start lg:self-end">
            <div className="px-4 py-2 rounded-2xl bg-black/80 border border-amber-500/30 text-right">
              <span className="text-[8px] font-mono text-white/40 uppercase block">VAULT TEMPERATURE</span>
              <span className="font-orbitron font-black text-sm text-amber-400">62.0°C • NITROGEN SEALED</span>
            </div>
          </div>
        </div>

        {/* 3 Hyper-Exclusive Reserve Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative z-10">
          {TEAM_PRINCIPAL_RESERVE_ITEMS.map((item) => {
            const displayPrice = +(item.price * priceMultiplier).toFixed(2);
            const isAdded = addedReserveId === item.id;

            return (
              <div
                key={item.id}
                className="group relative rounded-2xl border border-amber-500/30 hover:border-amber-400 bg-gradient-to-b from-[#17140d]/90 via-[#0c0c12]/95 to-black p-6 flex flex-col justify-between transition-all duration-500 hover:-translate-y-1.5 shadow-[0_10px_35px_rgba(0,0,0,0.6)] hover:shadow-[0_15px_45px_rgba(245,158,11,0.22)]"
              >
                {/* Numbered Serial Plaque */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="px-2.5 py-1 rounded-md bg-gradient-to-r from-amber-500/20 to-yellow-500/10 border border-amber-400/50 font-mono text-[10px] font-black text-amber-300 tracking-wider">
                      {item.batchCode}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 font-orbitron text-[9px] font-black text-amber-400">
                      {item.stats.scaScore}
                    </span>
                  </div>

                  {/* Image Showcase with Gold Halo */}
                  <div className="aspect-[16/10] w-full rounded-xl bg-gradient-to-b from-amber-500/10 via-black/60 to-black border border-amber-500/20 mb-4 relative flex items-center justify-center overflow-hidden">
                    <div className="w-32 h-32 rounded-full bg-amber-400/15 blur-2xl absolute pointer-events-none" />
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-32 h-32 object-contain drop-shadow-[0_12px_25px_rgba(245,158,11,0.35)] group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute bottom-2 left-2.5 right-2.5 flex justify-between items-center text-[8px] font-mono text-amber-200/80 bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-lg border border-amber-500/20">
                      <span>EXTRACTION: {item.stats.heat}</span>
                      <span>{item.stats.intensity}</span>
                    </div>
                  </div>

                  <span className="text-[9px] font-mono text-amber-400/80 uppercase tracking-widest block mb-1">
                    {item.subtitle}
                  </span>
                  <h3 className="font-orbitron text-lg font-black text-white uppercase italic group-hover:text-amber-300 transition-colors mb-2">
                    {item.name}
                  </h3>
                  <p className="text-white/60 text-xs font-sans leading-relaxed mb-4">
                    {item.description}
                  </p>

                  {/* Tasting Notes Pills */}
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {item.tastingNotes.map((note, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-[9px] font-mono text-amber-200"
                      >
                        {note}
                      </span>
                    ))}
                  </div>

                  {/* Serving Ritual Box */}
                  <div className="p-2.5 rounded-xl bg-black/70 border border-white/10 mb-5">
                    <span className="text-[8px] font-orbitron font-bold text-amber-400 uppercase tracking-wider block">
                      VIP SERVING RITUAL
                    </span>
                    <span className="text-[10px] font-mono text-white/75">
                      {item.servingRitual}
                    </span>
                  </div>
                </div>

                {/* Price & Action */}
                <div className="pt-4 border-t border-amber-500/20 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[8px] font-mono text-white/40 uppercase block">ALLOCATION PRICE</span>
                    <span className="font-orbitron text-xl font-black text-amber-400">
                      {formatPrice(displayPrice, false)}
                    </span>
                    <span className="text-[9px] font-mono text-white/40 block">€{displayPrice.toFixed(2)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAcquireReserve(item)}
                    className={`px-4 py-3 rounded-xl font-orbitron text-[10px] font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                      isAdded
                        ? 'bg-green-500 text-black shadow-[0_0_20px_rgba(34,197,94,0.5)]'
                        : 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:brightness-110 text-black shadow-[0_0_25px_rgba(245,158,11,0.35)]'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <CheckCircle2 size={14} />
                        <span>RESERVED</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart size={14} />
                        <span>ACQUIRE LOT</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── 2 & 3. SPLIT ROW: PRIVATE COFFEE VAULT™ LOCKER + BUY THE PADDOCK A ROUND ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT (7 Cols): PRIVATE COFFEE VAULT™ — PERSONAL SOMMELIER & ENGRAVED CUP LOCKER */}
        <div className="lg:col-span-7 glass rounded-3xl border border-amber-500/35 p-6 md:p-8 bg-gradient-to-br from-[#121118] via-[#09090f] to-black flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <span className="text-[9px] font-mono text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Lock size={11} /> PRIVATECOFFEEVAULT™ • HEATED GLASS WALL @ BD. TOMIS 65
                </span>
                <h3 className="font-orbitron text-xl md:text-2xl font-black text-white uppercase italic mt-0.5">
                  MY ENGRAVED CUP &amp; 1-CLICK BARISTA SUMMON
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setIsEditingVault(!isEditingVault);
                }}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-amber-300 font-orbitron text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 size={12} />
                <span>{isEditingVault ? 'Close Customizer' : 'Customize Cup & Spec'}</span>
              </button>
            </div>

            {/* Visual Engraved Cup Locker Preview Card */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 rounded-2xl bg-black/75 border border-amber-500/30">
              {/* Engraved Titanium/Gold Cup Preview */}
              <div className="sm:col-span-5 flex flex-col items-center justify-center p-4 rounded-xl bg-gradient-to-b from-amber-500/15 via-black to-black border border-amber-500/30 relative">
                <span className="text-[8px] font-mono text-amber-300/80 uppercase tracking-widest mb-2">
                  {vault.lockerSlot}
                </span>
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-amber-400/25 via-zinc-900 to-black border-2 border-amber-400 flex flex-col items-center justify-center shadow-[0_0_30px_rgba(245,158,11,0.3)]">
                  <Coffee size={24} className="text-amber-400 mb-1" />
                  <span className="font-orbitron font-black text-sm text-white tracking-wider">
                    {vault.engravedInitials}
                  </span>
                  <span className="font-orbitron font-black text-xs text-amber-400">
                    #{vault.driverNumber}
                  </span>
                </div>
                <span className="text-[9px] font-mono text-white/50 mt-2 text-center">
                  {vault.cupFinish}
                </span>
              </div>

              {/* Saved Boss Default Order Telemetry */}
              <div className="sm:col-span-7 space-y-2.5 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-white/40 text-[10px]">BOSS SIGNATURE DRINK:</span>
                  <span className="font-orbitron font-bold text-amber-300 text-xs">{vault.defaultDrinkName}</span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-white/40 text-[10px]">THERMAL CALIBRATION:</span>
                  <span className="text-white font-bold">{vault.defaultTemp}</span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-white/40 text-[10px]">MICRO-FOAM / AERO:</span>
                  <span className="text-cyan-300 font-bold">{vault.defaultMilk}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white/40 text-[10px]">DESIGNATED TABLE / BAY:</span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 font-orbitron font-black text-[10px]">
                    {vault.defaultTable} (BD. TOMIS 65)
                  </span>
                </div>
              </div>
            </div>

            {/* Customizer Form (Collapsible) */}
            <AnimatePresence>
              {isEditingVault && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleSaveVault}
                  className="p-4 rounded-2xl bg-white/[0.03] border border-amber-500/30 space-y-4 overflow-hidden"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[9px] font-orbitron text-white/50 uppercase block mb-1">
                        Engraved Initials / Name
                      </label>
                      <input
                        type="text"
                        maxLength={10}
                        value={vault.engravedInitials}
                        onChange={(e) => setVault({ ...vault, engravedInitials: e.target.value.toUpperCase() })}
                        className="w-full bg-black/80 border border-white/15 rounded-xl px-3 py-2 text-xs font-orbitron font-bold text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-orbitron text-white/50 uppercase block mb-1">
                        Racing Number
                      </label>
                      <input
                        type="text"
                        maxLength={3}
                        value={vault.driverNumber}
                        onChange={(e) => setVault({ ...vault, driverNumber: e.target.value })}
                        className="w-full bg-black/80 border border-white/15 rounded-xl px-3 py-2 text-xs font-orbitron font-bold text-amber-400"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-orbitron text-white/50 uppercase block mb-1">
                        Cup Material Finish
                      </label>
                      <select
                        value={vault.cupFinish}
                        onChange={(e) => setVault({ ...vault, cupFinish: e.target.value as any })}
                        className="w-full bg-black/80 border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white"
                      >
                        <option value="24K Gold & Forged Carbon">24K Gold &amp; Forged Carbon</option>
                        <option value="Brushed Titanium & Rosso Corsa">Brushed Titanium &amp; Rosso Corsa</option>
                        <option value="Obsidian Ceramic & Platinum">Obsidian Ceramic &amp; Platinum</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[9px] font-orbitron text-white/50 uppercase block mb-1">
                        Default Signature Drink
                      </label>
                      <select
                        value={vault.defaultDrinkName}
                        onChange={(e) => setVault({ ...vault, defaultDrinkName: e.target.value })}
                        className="w-full bg-black/80 border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white"
                      >
                        <option value="Double Ristretto • 24K Gold Geisha">Double Ristretto • 24K Gold Geisha</option>
                        <option value="Monza High-Torque Cortado">Monza High-Torque Cortado</option>
                        <option value="Dom Pérignon Barrel Cold Brew">Dom Pérignon Barrel Cold Brew</option>
                        <option value="Overcut Flat White • Triple Shot">Overcut Flat White • Triple Shot</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[9px] font-orbitron text-white/50 uppercase block mb-1">
                        Extraction Temp &amp; Milk
                      </label>
                      <select
                        value={vault.defaultMilk}
                        onChange={(e) => setVault({ ...vault, defaultMilk: e.target.value })}
                        className="w-full bg-black/80 border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white"
                      >
                        <option value="Oat Micro-Foam (Pirelli Spec)">Oat Micro-Foam (93.5°C)</option>
                        <option value="Pure Black • Zero Milk (94.0°C)">Pure Black • Zero Milk (94.0°C)</option>
                        <option value="A2 Jersey Whole Velvet (92.0°C)">A2 Jersey Whole Velvet (92.0°C)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[9px] font-orbitron text-white/50 uppercase block mb-1">
                        Boss Table (Tomis 65)
                      </label>
                      <select
                        value={vault.defaultTable}
                        onChange={(e) => setVault({ ...vault, defaultTable: e.target.value })}
                        className="w-full bg-black/80 border border-white/15 rounded-xl px-3 py-2 text-xs font-orbitron font-bold text-amber-400"
                      >
                        {TOMIS_65_TABLES.filter((t) => t.id !== '').map((tb) => (
                          <option key={tb.id} value={tb.id}>
                            {tb.id} — {tb.label.split('•')[0]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-orbitron font-black text-xs uppercase tracking-widest cursor-pointer"
                  >
                    Save Engraved Locker Profile
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* 1-Click Summon Barista Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleSummonBarista}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 text-black font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_35px_rgba(245,158,11,0.4)] transition-all flex items-center justify-center gap-2.5 cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
            >
              <Zap size={16} />
              <span>
                {summonConfirmed
                  ? `LOCKER UNLOCKED — SUMMONED TO ${vault.defaultTable}!`
                  : `1-CLICK: SUMMON BARISTA TO TABLE ${vault.defaultTable} (${formatPrice(
                      +(vault.defaultDrinkPrice * priceMultiplier).toFixed(2),
                      false
                    )})`}
              </span>
            </button>
          </div>
        </div>

        {/* RIGHT (5 Cols): "BUY THE PADDOCK A ROUND" / CHAMPAGNE BELL */}
        <div className="lg:col-span-5 glass rounded-3xl border border-amber-500/35 p-6 md:p-8 bg-gradient-to-br from-[#171108] via-[#0a0a0f] to-black flex flex-col justify-between space-y-6">
          <form onSubmit={handleRingChampagneBell} className="space-y-4">
            <div className="border-b border-white/10 pb-4">
              <span className="text-[9px] font-mono text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                <Bell size={11} /> HIGH-ROLLER HOSPITALITY • LIVE TV KIOSK ALERT
              </span>
              <h3 className="font-orbitron text-xl md:text-2xl font-black text-white uppercase italic mt-0.5">
                BUY THE PADDOCK A ROUND
              </h3>
              <p className="text-white/50 text-xs font-sans mt-1">
                Ring the Champagne Bell for everyone currently in the café or racing on the simulators. Flashes your Boss handle across the live TV leaderboard.
              </p>
            </div>

            <div>
              <label className="text-[9px] font-orbitron font-bold text-amber-300 uppercase tracking-wider block mb-1.5">
                Your Boss / Team Principal Handle
              </label>
              <input
                type="text"
                required
                value={bossHandle}
                onChange={(e) => setBossHandle(e.target.value)}
                placeholder="e.g. TEAM PRINCIPAL ALEX"
                className="w-full bg-black/80 border border-amber-500/40 rounded-xl px-3.5 py-2.5 text-xs font-orbitron font-bold text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-orbitron font-bold text-white/50 uppercase tracking-wider block">
                Select Paddock Round Package
              </label>
              {ROUND_PACKAGES.map((pkg) => {
                const isSel = selectedRound.id === pkg.id;
                const pkgPrice = +(pkg.price * priceMultiplier).toFixed(2);
                return (
                  <div
                    key={pkg.id}
                    onClick={() => {
                      playSound('click');
                      setSelectedRound(pkg);
                    }}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      isSel
                        ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                        : 'border-white/10 bg-black/50 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-orbitron font-bold text-xs text-white">{pkg.title}</span>
                      <span className="font-orbitron font-black text-xs text-amber-400 shrink-0">
                        {formatPrice(pkgPrice, false)}
                      </span>
                    </div>
                    <p className="text-[10px] font-mono text-white/50 mt-1">{pkg.desc}</p>
                  </div>
                );
              })}
            </div>

            <button
              type="submit"
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-racing-red via-amber-500 to-yellow-500 hover:brightness-110 text-black font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_35px_rgba(245,158,11,0.45)] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Bell size={16} />
              <span>RING THE PADDOCK BELL &amp; TREAT THE CAFÉ</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
