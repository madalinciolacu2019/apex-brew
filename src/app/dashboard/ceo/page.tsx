'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/context/AuthContext';
import { useActivityLog } from '@/context/ActivityLogContext';
import { useSound } from '@/context/SoundContext';
import { useLanguage } from '@/context/LanguageContext';
import {
  BarChart3,
  Users,
  DollarSign,
  Activity,
  Crown,
  Gift,
  Flame,
  Bell,
  Car,
  Coffee,
  CheckCircle2,
  Sparkles,
  Zap,
  Lock,
  Unlock,
  Send,
  Tv,
  ArrowLeft,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import Link from 'next/link';
import {
  getRaceWeekendMode,
  setRaceWeekendMode,
  getStoredBellBroadcasts,
  pushBellBroadcast,
  PaddockBellBroadcast,
  VALET_STORAGE_KEY,
  DEFAULT_VALET_CONFIG,
  SupercarValetConfig,
} from '@/lib/bossPaddockState';

const ytdData = [
  { name: 'Jan', revenue: 180000 },
  { name: 'Feb', revenue: 210000 },
  { name: 'Mar', revenue: 195000 },
  { name: 'Apr', revenue: 240000 },
  { name: 'May', revenue: 285000 },
  { name: 'Jun', revenue: 342000 },
];

interface FloorUnit {
  id: string;
  label: string;
  zone: 'Grandstand Lounge' | 'Pit-Wall Terrace' | 'Engineering Sim Bay' | 'VIP Suite' | 'Supercar Curbside';
  status: 'occupied' | 'vip_boss' | 'available';
  guestName: string;
  activeItems: string;
  billEur: number;
  seatedSince: string;
  giftsReceived: string[];
}

const INITIAL_FLOOR_UNITS: FloorUnit[] = [
  {
    id: 'VIP',
    label: 'Sevareu Paddock VIP #01',
    zone: 'VIP Suite',
    status: 'vip_boss',
    guestName: 'Alexandru M. (Team Principal)',
    activeItems: '24K Gold Geisha ×2 • A5 Wagyu Bento • Dom Pérignon Flight',
    billEur: 248.0,
    seatedSince: '42m',
    giftsReceived: [],
  },
  {
    id: 'SIM-1',
    label: 'Motion Rig #01 (Monza Q3)',
    zone: 'Engineering Sim Bay',
    status: 'occupied',
    guestName: 'A. Ionescu (Track Record 1:19.412)',
    activeItems: '1h Motion Sim + Monza Nitro Cold Brew',
    billEur: 54.5,
    seatedSince: '38m',
    giftsReceived: [],
  },
  {
    id: 'SIM-2',
    label: 'Fanatec Direct Drive #02',
    zone: 'Engineering Sim Bay',
    status: 'occupied',
    guestName: 'M. Popescu',
    activeItems: '1h Sim Session + Double DRS Espresso',
    billEur: 49.5,
    seatedSince: '25m',
    giftsReceived: [],
  },
  {
    id: 'SIM-3',
    label: 'VR G-Force Pod #03',
    zone: 'Engineering Sim Bay',
    status: 'occupied',
    guestName: 'R. Dumitru',
    activeItems: '1h VR Sim + Telemetry Energy Gel',
    billEur: 57.0,
    seatedSince: '15m',
    giftsReceived: [],
  },
  {
    id: 'SIM-4',
    label: 'Quad-Hydraulic Rig #04',
    zone: 'Engineering Sim Bay',
    status: 'available',
    guestName: 'Ready for Booking',
    activeItems: 'Standby • Calibrated @ 20Hz',
    billEur: 0,
    seatedSince: '—',
    giftsReceived: [],
  },
  {
    id: 'T1',
    label: 'Masa T1 • Lounge Window',
    zone: 'Grandstand Lounge',
    status: 'occupied',
    guestName: 'Elena & Andrei V.',
    activeItems: 'Overcut Flat White ×2 • Tifosi Croissant ×2',
    billEur: 24.6,
    seatedSince: '30m',
    giftsReceived: [],
  },
  {
    id: 'T2',
    label: 'Masa T2 • Lounge Center',
    zone: 'Grandstand Lounge',
    status: 'occupied',
    guestName: 'Cristian S.',
    activeItems: 'Silverstone Cold Brew • Paddock Brownie Box',
    billEur: 13.5,
    seatedSince: '19m',
    giftsReceived: [],
  },
  {
    id: 'T3',
    label: 'Masa T3 • Lounge Alcove',
    zone: 'Grandstand Lounge',
    status: 'available',
    guestName: 'Available',
    activeItems: 'Sanitized & Ready',
    billEur: 0,
    seatedSince: '—',
    giftsReceived: [],
  },
  {
    id: 'T4',
    label: 'Masa T4 • Telemetry Screen',
    zone: 'Grandstand Lounge',
    status: 'vip_boss',
    guestName: 'Dragoș T. (Founder Group)',
    activeItems: 'Wagyu & Truffle Bento ×3 • Overcut Martini ×3',
    billEur: 177.0,
    seatedSince: '55m',
    giftsReceived: [],
  },
  {
    id: 'TP1',
    label: 'Masa TP1 • Terasa Pit-Wall',
    zone: 'Pit-Wall Terrace',
    status: 'occupied',
    guestName: 'Vlad & Diana',
    activeItems: 'Monza Nitro Cold Brew ×2 • Basque Cheesecake',
    billEur: 27.0,
    seatedSince: '22m',
    giftsReceived: [],
  },
  {
    id: 'TP2',
    label: 'Masa TP2 • Terasa Bd. Tomis',
    zone: 'Pit-Wall Terrace',
    status: 'occupied',
    guestName: 'Bogdan K.',
    activeItems: 'Double Apex Espresso • Monaco Almond Croissant',
    billEur: 9.0,
    seatedSince: '12m',
    giftsReceived: [],
  },
  {
    id: 'CURBSIDE',
    label: 'Supercar Valet Bay • Tomis 65',
    zone: 'Supercar Curbside',
    status: 'vip_boss',
    guestName: 'Porsche 911 GT3 RS [CT 01 BOS]',
    activeItems: '24K Gold Geisha + Carbon Window Tray',
    billEur: 42.0,
    seatedSince: 'ETA 4m',
    giftsReceived: [],
  },
];

const COMPLIMENTARY_GIFTS = [
  {
    id: 'gift-geisha',
    name: '24K Gold-Leaf Panama Geisha Shot',
    value: 28.0,
    badge: '24K GOLD VAULT',
  },
  {
    id: 'gift-dom',
    name: 'Barrel-Aged Dom Pérignon Cold Brew Flight',
    value: 42.0,
    badge: 'CHAMPAGNE CASK',
  },
  {
    id: 'gift-martini',
    name: 'The Overcut Nitro Espresso Martini',
    value: 21.0,
    badge: 'PIT WALL MIXOLOGY',
  },
  {
    id: 'gift-tiramisu',
    name: 'Chequered Flag 24K Gold Espresso Tiramisu',
    value: 17.0,
    badge: 'PODIUM SWEET',
  },
];

export default function CeoDashboard() {
  const { user } = useAuth();
  const { logs } = useActivityLog();
  const { playSound } = useSound();
  const { formatPrice } = useLanguage();

  const [isMounted, setIsMounted] = useState(false);
  const [floorUnits, setFloorUnits] = useState<FloorUnit[]>(INITIAL_FLOOR_UNITS);
  const [selectedUnit, setSelectedUnit] = useState<FloorUnit>(INITIAL_FLOOR_UNITS[0]);
  const [selectedGift, setSelectedGift] = useState(COMPLIMENTARY_GIFTS[0]);
  const [ownerNote, setOwnerNote] = useState(
    'Compliments of the Team Principal — Enjoy the Paddock at Bd. Tomis 65!'
  );
  const [giftToast, setGiftToast] = useState<string | null>(null);

  // Race Weekend VIP Surge Mode
  const [raceWeekendVip, setRaceWeekendVip] = useState(false);
  const [bellBroadcasts, setBellBroadcasts] = useState<PaddockBellBroadcast[]>([]);
  const [valetConfig, setValetConfig] = useState<SupercarValetConfig>(DEFAULT_VALET_CONFIG);

  useEffect(() => {
    setIsMounted(true);
    const syncAll = () => {
      setRaceWeekendVip(getRaceWeekendMode());
      setBellBroadcasts(getStoredBellBroadcasts());
      try {
        const rawValet = localStorage.getItem(VALET_STORAGE_KEY);
        if (rawValet) {
          const parsed: SupercarValetConfig = { ...DEFAULT_VALET_CONFIG, ...JSON.parse(rawValet) };
          setValetConfig(parsed);
          setFloorUnits((prev) =>
            prev.map((u) =>
              u.id === 'CURBSIDE'
                ? {
                    ...u,
                    guestName: `${parsed.carModel} [${parsed.licensePlate}]`,
                    seatedSince: `ETA ${parsed.etaMinutes}`,
                    activeItems: `${parsed.trayStyle} • Curbside Drop-Off`,
                  }
                : u
            )
          );
        }
      } catch {
        // ignore
      }
    };
    syncAll();
    window.addEventListener('storage', syncAll);
    window.addEventListener('apex-boss-sync', syncAll);
    return () => {
      window.removeEventListener('storage', syncAll);
      window.removeEventListener('apex-boss-sync', syncAll);
    };
  }, []);

  const handleToggleRaceWeekendMode = () => {
    playSound('engine-start');
    const next = !raceWeekendVip;
    setRaceWeekendVip(next);
    setRaceWeekendMode(next);

    pushBellBroadcast({
      bossName: 'TEAM PRINCIPAL COMMAND DESK',
      roundTitle: next ? 'RACE WEEKEND VIP MODE ACTIVATED (+15%)' : 'STANDARD PADDOCK TELEMETRY RESTORED',
      price: 0,
      message: next
        ? '🏁 EXECUTIVE OVERRIDE: Race Weekend VIP Mode & 24K Gold Hospitality Activated across Bd. Tomis 65!'
        : '🟢 EXECUTIVE OVERRIDE: Standard Weekday Paddock Pricing Restored.',
      type: 'ceo_gift',
    });
  };

  const handleSendOnTheHouseDrink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUnit) return;
    playSound('pit-stop');

    const updatedUnits = floorUnits.map((u) =>
      u.id === selectedUnit.id
        ? {
            ...u,
            status: 'vip_boss' as const,
            giftsReceived: [selectedGift.name, ...u.giftsReceived],
            activeItems: `${u.activeItems} + 🎁 [ON THE HOUSE: ${selectedGift.name}]`,
          }
        : u
    );
    setFloorUnits(updatedUnits);
    const refreshed = updatedUnits.find((u) => u.id === selectedUnit.id);
    if (refreshed) setSelectedUnit(refreshed);

    const broadcastMsg = `👑 OWNER'S COMPLIMENTS → ${selectedUnit.label} (${selectedUnit.guestName}): Free ${selectedGift.name}! "${ownerNote}"`;
    const newB = pushBellBroadcast({
      bossName: 'THE BOSS (TEAM PRINCIPAL)',
      roundTitle: `On-The-House ${selectedGift.name} → ${selectedUnit.id}`,
      price: selectedGift.value,
      message: broadcastMsg,
      type: 'ceo_gift',
      targetTable: selectedUnit.id,
    });

    setBellBroadcasts((prev) => [newB, ...prev]);
    setGiftToast(`Dispatched ${selectedGift.name} to ${selectedUnit.label} (${selectedUnit.guestName})!`);
    setTimeout(() => setGiftToast(null), 5000);
  };

  const liveFloorTotalEur = floorUnits.reduce(
    (sum, u) => sum + u.billEur * (raceWeekendVip ? 1.15 : 1),
    0
  );
  const occupiedCount = floorUnits.filter((u) => u.status !== 'available').length;

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#07070c] pt-28 pb-20 px-4 md:px-8 relative overflow-hidden">
        {/* Ambient Gold & Scuderia Red Glow */}
        <div className="absolute -top-40 right-0 w-[500px] h-[500px] bg-amber-500/10 blur-[160px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 -left-40 w-[500px] h-[500px] bg-racing-red/10 blur-[160px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto space-y-8 relative z-10">
          {/* ── TOP EXECUTIVE HEADER & DYNAMIC SURGE TOGGLE ── */}
          <header className="flex flex-col lg:flex-row lg:items-end justify-between border-b border-amber-500/25 pb-6 gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-white/50 hover:text-amber-400 transition-colors mr-2"
                >
                  <ArrowLeft size={13} /> Back to Coffee Shop
                </Link>
                <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 font-orbitron text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5">
                  <Crown size={12} className="text-amber-400" /> TEAM PRINCIPAL &amp; CEO COMMAND DESK
                </span>
                <span className="px-2.5 py-1 rounded-full bg-green-500/15 border border-green-500/30 text-green-400 font-mono text-[10px]">
                  BD. TOMIS NR. 65 • CONSTANȚA
                </span>
              </div>
              <h1 className="font-orbitron text-3xl sm:text-5xl font-black text-white italic uppercase tracking-tight">
                EXECUTIVE <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-racing-red bg-clip-text text-transparent">PIT-WALL COMMAND</span>
              </h1>
              <p className="text-white/50 font-mono text-xs">
                Welcome back, {user?.user_metadata?.full_name || 'Team Principal & Founder'} • Full Live Floor &amp; Simulator Telemetry Authority
              </p>
            </div>

            {/* Dynamic Race Weekend VIP Mode Surge Toggle + TV Kiosk Link */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleToggleRaceWeekendMode}
                className={`px-5 py-3.5 rounded-2xl font-orbitron text-xs font-black uppercase tracking-wider flex items-center gap-2.5 border transition-all cursor-pointer ${
                  raceWeekendVip
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-black border-white shadow-[0_0_35px_rgba(245,158,11,0.55)]'
                    : 'bg-white/5 hover:bg-white/10 text-white border-amber-500/30'
                }`}
              >
                <Flame size={16} className={raceWeekendVip ? 'text-black animate-bounce' : 'text-amber-400'} />
                <div className="text-left">
                  <span className="block text-[9px] font-mono opacity-75">
                    DYNAMIC SURGE / GP PRICING
                  </span>
                  <span>
                    {raceWeekendVip ? 'RACE WEEKEND VIP MODE: ON (+15%)' : 'ENABLE RACE WEEKEND VIP MODE'}
                  </span>
                </div>
              </button>

              <Link
                href="/storefront-telemetry"
                className="px-4 py-3.5 rounded-2xl bg-racing-red/20 hover:bg-racing-red/30 border border-racing-red/50 text-white font-orbitron text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all"
              >
                <Tv size={15} className="text-racing-red" />
                <span>Open TV Kiosk</span>
              </Link>
            </div>
          </header>

          {/* ── TOAST CONFIRMATION FOR ON-THE-HOUSE GIFT ── */}
          <AnimatePresence>
            {giftToast && (
              <motion.div
                initial={{ opacity: 0, y: -15, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -15, scale: 0.95 }}
                className="p-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-black font-orbitron font-black text-xs md:text-sm uppercase tracking-wider flex items-center justify-between shadow-[0_0_40px_rgba(245,158,11,0.5)]"
              >
                <div className="flex items-center gap-2.5">
                  <Gift size={18} />
                  <span>{giftToast}</span>
                </div>
                <span className="px-2.5 py-1 rounded bg-black text-amber-400 text-[10px] font-mono">
                  SENT TO BARISTA &amp; TV KIOSK
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── KPI METRICS ROW ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                label: 'LIVE FLOOR & SIM BILLS',
                val: formatPrice(liveFloorTotalEur, false),
                sub: `€${liveFloorTotalEur.toFixed(2)} active open tabs`,
                icon: DollarSign,
                color: 'text-amber-400',
              },
              {
                label: 'FLOOR & SIM OCCUPANCY',
                val: `${occupiedCount} / ${floorUnits.length} BAYS`,
                sub: 'Sim Rigs 1–3 + VIP Suite Active',
                icon: Users,
                color: 'text-green-400',
              },
              {
                label: 'YTD PADDOCK REVENUE',
                val: '€1.42M',
                sub: '+24.8% vs Prior GP Season',
                icon: BarChart3,
                color: 'text-cyan-400',
              },
              {
                label: 'SUPERCAR CURBSIDE BAY',
                val: valetConfig.licensePlate,
                sub: `${valetConfig.carModel} (${valetConfig.etaMinutes})`,
                icon: Car,
                color: 'text-racing-red',
              },
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="glass p-6 rounded-2xl border border-amber-500/20 bg-gradient-to-b from-[#131118] to-black/90 relative overflow-hidden"
              >
                <stat.icon className={`absolute right-5 top-5 opacity-25 ${stat.color}`} size={36} />
                <div className="text-[10px] font-orbitron text-white/40 tracking-widest mb-1.5">
                  {stat.label}
                </div>
                <div className="font-orbitron text-2xl md:text-3xl font-black text-white">
                  {stat.val}
                </div>
                <div className="text-[10px] font-mono text-amber-300/70 mt-1">{stat.sub}</div>
              </motion.div>
            ))}
          </div>

          {/* ── LIVE FLOOR & SIMULATOR REVENUE MAP + 1-CLICK "SEND ON-THE-HOUSE DRINK" ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT 8 COLS: INTERACTIVE FLOOR & SIMULATOR REVENUE MAP */}
            <div className="lg:col-span-8 glass rounded-3xl border border-amber-500/30 p-6 md:p-8 bg-black/80 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <span className="text-[9px] font-mono text-amber-400 uppercase tracking-widest block">
                    REAL-TIME TABLE, VIP SUITE &amp; SIMULATOR TELEMETRY
                  </span>
                  <h2 className="font-orbitron text-xl md:text-2xl font-black text-white uppercase italic">
                    LIVE FLOOR &amp; SIMULATOR REVENUE MAP (TOMIS 65)
                  </h2>
                </div>
                <div className="flex items-center gap-3 text-[10px] font-mono">
                  <span className="flex items-center gap-1.5 text-amber-400">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> VIP / Boss
                  </span>
                  <span className="flex items-center gap-1.5 text-green-400">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-400" /> Occupied
                  </span>
                  <span className="flex items-center gap-1.5 text-white/40">
                    <span className="w-2.5 h-2.5 rounded-full bg-white/20" /> Open
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {floorUnits.map((unit) => {
                  const isSelected = selectedUnit.id === unit.id;
                  const adjustedBill = +(unit.billEur * (raceWeekendVip ? 1.15 : 1)).toFixed(2);

                  return (
                    <div
                      key={unit.id}
                      onClick={() => {
                        playSound('click');
                        setSelectedUnit(unit);
                      }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_25px_rgba(245,158,11,0.3)] scale-[1.01]'
                          : unit.status === 'vip_boss'
                            ? 'border-amber-500/40 bg-gradient-to-b from-amber-500/10 to-black/80 hover:border-amber-400'
                            : unit.status === 'occupied'
                              ? 'border-green-500/30 bg-white/[0.03] hover:border-green-400/60'
                              : 'border-white/10 bg-black/40 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="px-2 py-0.5 rounded bg-black/80 border border-white/15 font-orbitron font-black text-xs text-white">
                            {unit.id}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-orbitron text-[8px] font-black uppercase ${
                              unit.status === 'vip_boss'
                                ? 'bg-amber-400 text-black'
                                : unit.status === 'occupied'
                                  ? 'bg-green-500/20 text-green-400 border border-green-500/40'
                                  : 'bg-white/10 text-white/40'
                            }`}
                          >
                            {unit.status === 'vip_boss'
                              ? '👑 VIP BOSS'
                              : unit.status === 'occupied'
                                ? `ACTIVE • ${unit.seatedSince}`
                                : 'OPEN'}
                          </span>
                        </div>

                        <div className="font-orbitron font-bold text-xs text-white truncate">
                          {unit.guestName}
                        </div>
                        <div className="text-[9px] font-mono text-white/40 mb-2">{unit.zone}</div>
                        <p className="text-[10px] font-mono text-white/70 line-clamp-2 leading-relaxed">
                          {unit.activeItems}
                        </p>
                      </div>

                      <div className="pt-3 mt-3 border-t border-white/10 flex items-center justify-between">
                        <span className="text-[9px] font-mono text-white/40 uppercase">LIVE TAB</span>
                        <span className="font-orbitron font-black text-sm text-amber-400">
                          {unit.billEur > 0 ? formatPrice(adjustedBill, false) : '—'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT 4 COLS: ONE-CLICK "SEND ON-THE-HOUSE DRINK" CONSOLE */}
            <div className="lg:col-span-4 glass rounded-3xl border border-amber-500/40 p-6 md:p-7 bg-gradient-to-b from-[#171208] via-[#0c0b10] to-black space-y-6 shadow-[0_0_40px_rgba(245,158,11,0.18)]">
              <div className="border-b border-amber-500/20 pb-4">
                <span className="text-[9px] font-mono text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Gift size={12} /> EXECUTIVE HOSPITALITY GESTURE
                </span>
                <h3 className="font-orbitron text-xl font-black text-white uppercase italic mt-1">
                  SEND ON-THE-HOUSE DRINK
                </h3>
                <p className="text-white/50 text-xs font-sans mt-1">
                  Tap any table or simulator on the map and send a complimentary luxury drink or dessert with a personal note from the Owner.
                </p>
              </div>

              {/* Selected Table Target Card */}
              <div className="p-4 rounded-2xl bg-black/80 border border-amber-400/40 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-mono text-amber-300 uppercase">SELECTED RECIPIENT</span>
                  <span className="px-2 py-0.5 rounded bg-amber-400 text-black font-orbitron font-black text-[9px]">
                    {selectedUnit.id}
                  </span>
                </div>
                <div className="font-orbitron font-black text-sm text-white">
                  {selectedUnit.guestName}
                </div>
                <div className="text-[10px] font-mono text-white/50">{selectedUnit.label}</div>
                {selectedUnit.giftsReceived.length > 0 && (
                  <div className="pt-2 text-[9px] font-mono text-green-400">
                    ✓ Gifted: {selectedUnit.giftsReceived.join(', ')}
                  </div>
                )}
              </div>

              <form onSubmit={handleSendOnTheHouseDrink} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[9px] font-orbitron font-bold text-white/60 uppercase tracking-wider block">
                    1. Choose Complimentary Luxury Item
                  </label>
                  {COMPLIMENTARY_GIFTS.map((gift) => {
                    const isSel = selectedGift.id === gift.id;
                    return (
                      <div
                        key={gift.id}
                        onClick={() => {
                          playSound('click');
                          setSelectedGift(gift);
                        }}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                          isSel
                            ? 'border-amber-400 bg-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                            : 'border-white/10 bg-black/50 hover:border-white/25'
                        }`}
                      >
                        <div>
                          <span className="font-orbitron font-bold text-xs text-white block">
                            {gift.name}
                          </span>
                          <span className="text-[8px] font-mono text-amber-300 uppercase">
                            {gift.badge} • Value €{gift.value.toFixed(2)} (Comp)
                          </span>
                        </div>
                        <span className="font-orbitron font-black text-[10px] text-green-400 shrink-0">
                          FREE
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div>
                  <label className="text-[9px] font-orbitron font-bold text-white/60 uppercase tracking-wider block mb-1.5">
                    2. Personal Message from the Boss
                  </label>
                  <textarea
                    rows={2}
                    value={ownerNote}
                    onChange={(e) => setOwnerNote(e.target.value)}
                    className="w-full bg-black/80 border border-amber-500/30 rounded-xl p-3 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:brightness-110 text-black font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_30px_rgba(245,158,11,0.45)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send size={15} />
                  <span>DISPATCH ON-THE-HOUSE TO {selectedUnit.id}</span>
                </button>
              </form>
            </div>
          </div>

          {/* ── BOTTOM ROW: FINANCIAL TELEMETRY CHART + LIVE PADDOCK BELL & EXECUTIVE LOGS ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 glass p-6 rounded-3xl border border-white/10 bg-black/70 h-[380px] flex flex-col justify-between">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-orbitron text-xs font-black text-white tracking-widest uppercase flex items-center gap-2">
                  <BarChart3 size={14} className="text-amber-400" />
                  Financial Telemetry (YTD Growth)
                </h3>
                <span className="text-[9px] text-green-400 font-mono">
                  {raceWeekendVip ? '🏁 +15% GP SURGE PROJECTION ACTIVE' : 'NOMINAL SYSTEM OUTPUT'}
                </span>
              </div>
              <div className="h-72 w-full">
                {isMounted && (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={ytdData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="ceoRevenueGlow" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#E10600" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                      <XAxis
                        dataKey="name"
                        stroke="rgba(255,255,255,0.3)"
                        fontSize={10}
                        fontFamily="monospace"
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="rgba(255,255,255,0.3)"
                        fontSize={10}
                        fontFamily="monospace"
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(val) => `€${val / 1000}k`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(10, 10, 15, 0.95)',
                          borderColor: 'rgba(245, 158, 11, 0.3)',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontFamily: 'monospace',
                        }}
                        itemStyle={{ color: '#fff' }}
                        labelStyle={{ color: '#f59e0b', fontWeight: 'bold', fontFamily: 'Orbitron' }}
                        formatter={(value: any) => [`€${Number(value).toLocaleString()}`, 'Revenue']}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#f59e0b"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#ceoRevenueGlow)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="glass p-6 rounded-3xl border border-amber-500/25 bg-black/70 flex flex-col h-[380px]">
              <h3 className="font-orbitron text-xs font-black text-amber-400 tracking-widest uppercase border-b border-white/10 pb-4 mb-4 flex items-center gap-2">
                <Bell size={14} /> Live Paddock Bell &amp; VIP Dispatches
              </h3>
              <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                {bellBroadcasts.map((b) => (
                  <div
                    key={b.id}
                    className="p-3 rounded-xl bg-white/[0.03] border-l-2 border-amber-400 space-y-1"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-orbitron font-bold text-[10px] text-amber-300">
                        {b.bossName}
                      </span>
                      <span className="font-mono text-[8px] text-white/40">{b.timestamp}</span>
                    </div>
                    <div className="font-mono text-[10px] text-white/80 leading-snug">
                      {b.message}
                    </div>
                  </div>
                ))}
                {logs.map((log) => (
                  <div key={log.id} className="border-l-2 border-racing-red/50 pl-3 py-1">
                    <div className="flex justify-between items-center mb-0.5">
                      <span className="font-orbitron text-[9px] text-white/80">{log.userName}</span>
                      <span className="font-mono text-[8px] text-white/30">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-white/50">{log.details}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
