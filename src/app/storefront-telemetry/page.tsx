'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useSound } from '@/context/SoundContext';
import { useLanguage } from '@/context/LanguageContext';
import StravaSync from '@/components/StravaSync';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity, ShieldCheck, Trophy, Tv, Maximize2, Minimize2,
  PlusCircle, CheckCircle2, Timer, Zap, Flame, Coffee, MapPin, Bell, Crown
} from 'lucide-react';
import {
  getStoredBellBroadcasts,
  pushBellBroadcast,
  PaddockBellBroadcast,
  getRaceWeekendMode,
} from '@/lib/bossPaddockState';
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';

interface TelemetryOrder {
  id: string;
  items: string;
  value: number;
  status: 'calibrating' | 'roasting' | 'extracting' | 'packaging' | 'ready';
  destination: string;
}

interface SimLapEntry {
  id: string;
  driver: string;
  rig: 'SIM-1' | 'SIM-2';
  track: 'Monza' | 'Monaco' | 'Spa' | 'Tomis Street';
  lapTime: string;
  lapMs: number;
  s1: string;
  s2: string;
  s3: string;
  compound: 'SOFT' | 'MEDIUM' | 'HARD';
  topSpeedKmh: number;
  isTrackRecord?: boolean;
}

const INITIAL_SIM_LAPS: SimLapEntry[] = [
  {
    id: 'lap-1',
    driver: 'A. IONESCU (CT)',
    rig: 'SIM-1',
    track: 'Monza',
    lapTime: '1:19.412',
    lapMs: 79412,
    s1: '26.104',
    s2: '26.890',
    s3: '26.418',
    compound: 'SOFT',
    topSpeedKmh: 348,
    isTrackRecord: true,
  },
  {
    id: 'lap-2',
    driver: 'M. POPESCU',
    rig: 'SIM-2',
    track: 'Monza',
    lapTime: '1:19.845',
    lapMs: 79845,
    s1: '26.280',
    s2: '27.015',
    s3: '26.550',
    compound: 'SOFT',
    topSpeedKmh: 344,
  },
  {
    id: 'lap-3',
    driver: 'R. DUMITRU',
    rig: 'SIM-1',
    track: 'Monza',
    lapTime: '1:20.190',
    lapMs: 80190,
    s1: '26.410',
    s2: '27.120',
    s3: '26.660',
    compound: 'MEDIUM',
    topSpeedKmh: 341,
  },
  {
    id: 'lap-4',
    driver: 'C. STANCIU',
    rig: 'SIM-2',
    track: 'Monza',
    lapTime: '1:20.604',
    lapMs: 80604,
    s1: '26.590',
    s2: '27.204',
    s3: '26.810',
    compound: 'SOFT',
    topSpeedKmh: 339,
  },
  {
    id: 'lap-5',
    driver: 'D. MARINESCU',
    rig: 'SIM-1',
    track: 'Monza',
    lapTime: '1:21.088',
    lapMs: 81088,
    s1: '26.700',
    s2: '27.488',
    s3: '26.900',
    compound: 'HARD',
    topSpeedKmh: 336,
  },
  {
    id: 'lap-6',
    driver: 'V. RADU',
    rig: 'SIM-2',
    track: 'Monza',
    lapTime: '1:21.540',
    lapMs: 81540,
    s1: '26.910',
    s2: '27.610',
    s3: '27.020',
    compound: 'MEDIUM',
    topSpeedKmh: 334,
  }
];

function parseLapToMs(timeStr: string): number {
  // Format M:SS.mmm or SS.mmm
  const cleaned = timeStr.trim();
  const parts = cleaned.split(':');
  if (parts.length === 2) {
    const mins = parseInt(parts[0], 10) || 1;
    const secs = parseFloat(parts[1]) || 20;
    return Math.round((mins * 60 + secs) * 1000);
  }
  const secs = parseFloat(cleaned) || 80;
  return Math.round(secs * 1000);
}

export default function StorefrontTelemetryPage() {
  const { playSound } = useSound();
  const { formatPrice } = useLanguage();

  const [displayMode, setDisplayMode] = useState<'kiosk' | 'sim_arena' | 'analytics'>('kiosk');
  const [isTvFullscreen, setIsTvFullscreen] = useState(false);

  // Simulator Leaderboard State
  const [simLaps, setSimLaps] = useState<SimLapEntry[]>(INITIAL_SIM_LAPS);
  const [newDriverName, setNewDriverName] = useState('');
  const [newLapTime, setNewLapTime] = useState('1:19.120');
  const [newRig, setNewRig] = useState<'SIM-1' | 'SIM-2'>('SIM-1');
  const [newCompound, setNewCompound] = useState<'SOFT' | 'MEDIUM' | 'HARD'>('SOFT');
  const [recordBanner, setRecordBanner] = useState<string | null>(null);

  // Champagne Bell / Paddock Round Broadcast State
  const [bellBroadcasts, setBellBroadcasts] = useState<PaddockBellBroadcast[]>([]);
  const [kioskBossName, setKioskBossName] = useState('TEAM PRINCIPAL ALEX');
  const [isRaceWeekendVip, setIsRaceWeekendVip] = useState(false);

  useEffect(() => {
    const syncBell = () => {
      const list = getStoredBellBroadcasts();
      setBellBroadcasts(list);
      setIsRaceWeekendVip(getRaceWeekendMode());
    };
    syncBell();
    window.addEventListener('storage', syncBell);
    window.addEventListener('apex-boss-sync', syncBell);
    return () => {
      window.removeEventListener('storage', syncBell);
      window.removeEventListener('apex-boss-sync', syncBell);
    };
  }, []);

  const handleKioskRingBell = () => {
    playSound('engine-start');
    const clean = (kioskBossName.trim() || 'TEAM PRINCIPAL ALEX').toUpperCase();
    const msg = `🏎️ ${clean} JUST BOUGHT THE PADDOCK A ROUND! (12× Double Apex Espressos & Prosecco Toast)`;
    const entry = pushBellBroadcast({
      bossName: clean,
      roundTitle: 'Paddock Champagne Bell & Espresso Round',
      price: 120.0,
      message: msg,
      type: 'champagne_bell',
    });
    setBellBroadcasts((prev) => [entry, ...prev]);
    setOrders((prev) => [
      {
        id: `VIP-${Math.floor(10 + Math.random() * 89)}`,
        items: `🔔 PADDOCK ROUND BY ${clean}`,
        value: 120.0,
        status: 'ready',
        destination: 'ALL TABLES & SIM RIGS (ON THE HOUSE)',
      },
      ...prev.slice(0, 7),
    ]);
    setRevenueScore((r) => r + 120.0);
    setRecordBanner(msg);
    setTimeout(() => setRecordBanner(null), 6500);
  };

  // Barista Manual Order Call State
  const [manualTable, setManualTable] = useState('Masa T4');
  const [manualItem, setManualItem] = useState('Double Apex Espresso + Bento');

  // Simulated live bean hopper capacities
  const [hoppers, setHoppers] = useState([
    { name: 'Scarlet Aero', capacity: 84, temp: 21.2, status: 'nominal' },
    { name: 'Indigo Racing', capacity: 62, temp: 20.8, status: 'nominal' },
    { name: 'Silver Works', capacity: 91, temp: 21.0, status: 'optimal' },
    { name: 'Papaya Speed', capacity: 48, temp: 22.4, status: 'critical' }
  ]);

  // Live order queue simulation state (Localized to Bd. Tomis 65 Tables)
  const [orders, setOrders] = useState<TelemetryOrder[]>([
    { id: 'CT-44', items: 'Monza Nitro Cold Brew ×2', value: 9.50, status: 'ready', destination: 'Masa TP2 (Terasa Pit-Wall)' },
    { id: 'CT-16', items: 'Scarlet Aero Espresso + Croissant', value: 7.20, status: 'ready', destination: 'DRS Fast-Track Pickup' },
    { id: 'CT-01', items: 'Paddock Bento Box + Flat White', value: 18.50, status: 'packaging', destination: 'Masa T4 (Lounge Interior)' },
    { id: 'CT-55', items: 'Rosso Corsa Latte + V60', value: 8.80, status: 'extracting', destination: 'Masa TS1 (Terasa Bd. Tomis)' },
    { id: 'CT-81', items: 'Double Shot Telemetry Espresso', value: 4.50, status: 'roasting', destination: 'Simulator F1 #01 (SIM-1)' },
    { id: 'CT-63', items: 'Silverstone Cold Brew Tonic', value: 5.50, status: 'calibrating', destination: 'Masa T2 (Lounge Interior)' }
  ]);

  // Simulated operations counters
  const [sessionLaps, setSessionLaps] = useState(142);
  const [revenueScore, setRevenueScore] = useState(1845.50);

  const [salesData] = useState([
    { time: '08:00', load: 18 },
    { time: '10:00', load: 52 },
    { time: '12:00', load: 88 },
    { time: '14:00', load: 74 },
    { time: '16:00', load: 96 },
    { time: '18:00', load: 125 }
  ]);

  const [compoundsData] = useState([
    { name: 'V12 Dark', sales: 400 },
    { name: 'Aero Blend', sales: 300 },
    { name: 'Nitro Cold', sales: 550 },
    { name: 'Apex Espresso', sales: 250 }
  ]);

  const COLORS = ['#E10600', '#F97316', '#3B82F6', '#10B981'];

  // Dynamic simulation loop updating order states and adding new orders
  useEffect(() => {
    const interval = setInterval(() => {
      setOrders(prev => {
        let progressed = prev.map(order => {
          let nextStatus: TelemetryOrder['status'] = order.status;
          if (order.status === 'calibrating') nextStatus = 'roasting';
          else if (order.status === 'roasting') nextStatus = 'extracting';
          else if (order.status === 'extracting') nextStatus = 'packaging';
          else if (order.status === 'packaging') nextStatus = 'ready';

          return { ...order, status: nextStatus };
        });

        progressed = progressed.filter(o => o.status !== 'ready' || Math.random() > 0.35);

        if (progressed.length < 7 && Math.random() > 0.3) {
          const names = [
            'Double Apex Espresso',
            'Monza Nitro Cold Brew',
            'Flat White + Paddock Bento',
            'Rosso Corsa Cappuccino',
            'Custom 3D Telemetry Blend'
          ];
          const values = [4.00, 5.20, 16.50, 4.50, 22.00];
          const boxes = [
            'Masa T1 (Lounge)',
            'Masa T4 (Lounge)',
            'Masa TP1 (Terasa Acoperită)',
            'Masa TS2 (Terasa Bd. Tomis)',
            'DRS Fast-Track Pickup',
            'Simulator F1 #02 (SIM-2)'
          ];
          const idx = Math.floor(Math.random() * names.length);
          const newId = `CT-${Math.floor(10 + Math.random() * 89)}`;

          progressed = [
            {
              id: newId,
              items: names[idx],
              value: values[idx],
              status: 'calibrating',
              destination: boxes[Math.floor(Math.random() * boxes.length)]
            },
            ...progressed
          ];

          setSessionLaps(l => l + 1);
          setRevenueScore(r => r + values[idx]);
        }

        return progressed.slice(0, 8);
      });

      setHoppers(prev => 
        prev.map(hop => {
          const drain = Math.random() > 0.75 ? parseFloat((Math.random() * 0.8).toFixed(1)) : 0;
          let nextCap = parseFloat((hop.capacity - drain).toFixed(1));
          if (nextCap <= 0) nextCap = 100;
          
          return {
            ...hop,
            capacity: nextCap,
            status: nextCap < 50 ? 'critical' : nextCap < 75 ? 'nominal' : 'optimal'
          };
        })
      );

    }, 4500);

    return () => clearInterval(interval);
  }, []);

  const handleLogSimLap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDriverName.trim() || !newLapTime.trim()) return;

    const ms = parseLapToMs(newLapTime);
    const bestExistingMs = Math.min(...simLaps.map(l => l.lapMs));
    const isNewRecord = ms < bestExistingMs;

    const totalSec = ms / 1000;
    const s1Val = (totalSec * 0.328).toFixed(3);
    const s2Val = (totalSec * 0.339).toFixed(3);
    const s3Val = (totalSec - parseFloat(s1Val) - parseFloat(s2Val)).toFixed(3);

    const entry: SimLapEntry = {
      id: `lap-${Date.now()}`,
      driver: newDriverName.toUpperCase(),
      rig: newRig,
      track: 'Monza',
      lapTime: newLapTime.trim(),
      lapMs: ms,
      s1: s1Val,
      s2: s2Val,
      s3: s3Val,
      compound: newCompound,
      topSpeedKmh: Math.floor(340 + Math.random() * 14),
      isTrackRecord: isNewRecord,
    };

    const updated = [...simLaps.map(l => ({ ...l, isTrackRecord: isNewRecord ? false : l.isTrackRecord })), entry]
      .sort((a, b) => a.lapMs - b.lapMs)
      .slice(0, 8);

    setSimLaps(updated);
    setNewDriverName('');

    if (isNewRecord) {
      playSound('engine-start');
      setRecordBanner(`PURPLE SECTOR! NOU RECORD PE TOMIS 65: ${entry.driver} — ${entry.lapTime}`);
      setTimeout(() => setRecordBanner(null), 6000);
    } else {
      playSound('gear-shift');
    }
  };

  const handleAddBaristaOrder = (e: React.FormEvent) => {
    e.preventDefault();
    playSound('scanner');
    const newId = `CT-${Math.floor(10 + Math.random() * 89)}`;
    setOrders(prev => [
      {
        id: newId,
        items: manualItem,
        value: 6.50,
        status: 'ready',
        destination: manualTable
      },
      ...prev.slice(0, 7)
    ]);
  };

  const getStatusStyle = (status: TelemetryOrder['status']) => {
    switch (status) {
      case 'calibrating': return 'border-orange-500 text-orange-400 bg-orange-500/10';
      case 'roasting': return 'border-yellow-500 text-yellow-400 bg-yellow-500/10';
      case 'extracting': return 'border-blue-500 text-blue-400 bg-blue-500/10';
      case 'packaging': return 'border-purple-500 text-purple-400 bg-purple-500/10';
      case 'ready': return 'border-green-500 text-green-400 bg-green-500/20';
    }
  };

  const getCompoundBadge = (compound: SimLapEntry['compound']) => {
    if (compound === 'SOFT') return 'border-racing-red text-racing-red bg-racing-red/15';
    if (compound === 'MEDIUM') return 'border-yellow-400 text-yellow-400 bg-yellow-400/15';
    return 'border-white text-white bg-white/15';
  };

  const readyOrders = orders.filter(o => o.status === 'ready');
  const preparingOrders = orders.filter(o => o.status !== 'ready');

  return (
    <>
      {!isTvFullscreen && <Navbar />}
      <main className={`min-h-screen bg-[#07080d] ${isTvFullscreen ? 'pt-6 pb-8' : 'pt-28 pb-20'} px-4 md:px-8 relative overflow-hidden`}>
        {/* Carbon fiber grid mesh */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 pointer-events-none" />
        <div className="absolute top-0 right-0 w-1/3 h-full bg-racing-red/5 skew-x-[-15deg] pointer-events-none" />

        <div className="max-w-7xl mx-auto space-y-6 relative z-10">

          {/* ── 24K GOLD CHAMPAGNE BELL & BUY THE PADDOCK A ROUND LIVE TICKER ── */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#1c1405] via-black to-[#1c1405] border border-amber-400/50 shadow-[0_0_35px_rgba(245,158,11,0.22)] flex flex-col lg:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 overflow-hidden w-full lg:w-auto">
              <span className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-black font-orbitron font-black text-[10px] uppercase tracking-widest flex items-center gap-1.5 shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.5)]">
                <Bell size={12} className="animate-bounce" /> CHAMPAGNE BELL TICKER
              </span>
              <span className="font-orbitron font-bold text-xs text-amber-200 truncate">
                {bellBroadcasts[0]?.message || '🏎️ TEAM PRINCIPAL ALEX JUST BOUGHT THE PADDOCK A ROUND!'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
              {isRaceWeekendVip && (
                <span className="px-2.5 py-1 rounded-lg bg-racing-red/20 border border-racing-red text-racing-red font-orbitron text-[9px] font-black uppercase">
                  🏁 RACE WEEKEND VIP SURGE ACTIVE
                </span>
              )}
              <input
                type="text"
                value={kioskBossName}
                onChange={(e) => setKioskBossName(e.target.value)}
                placeholder="Boss Handle..."
                className="bg-black/80 border border-amber-500/40 rounded-xl px-3 py-1.5 text-xs font-orbitron font-bold text-amber-300 w-44 focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={handleKioskRingBell}
                className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:brightness-110 text-black font-orbitron font-black text-[10px] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.4)]"
              >
                <Crown size={12} />
                <span>Buy Paddock A Round (€120)</span>
              </button>
            </div>
          </div>

          {/* Purple Sector / Champagne Bell Alert Banner */}
          <AnimatePresence>
            {recordBanner && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: -20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: -20 }}
                className="p-4 rounded-2xl bg-gradient-to-r from-purple-700 via-fuchsia-600 to-racing-red border-2 border-white shadow-[0_0_50px_rgba(192,38,211,0.6)] flex items-center justify-between text-white font-orbitron font-black text-sm md:text-lg uppercase tracking-wider"
              >
                <div className="flex items-center gap-3">
                  <Flame size={24} className="animate-bounce" />
                  <span>{recordBanner}</span>
                </div>
                <span className="px-3 py-1 rounded-full bg-black/40 text-xs font-mono">CAFEaua DIN PARTEA CASEI!</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Header & Mode Switcher */}
          <div className="border-b border-white/10 pb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Activity size={14} className="text-racing-red animate-pulse" />
                <span className="font-orbitron text-[10px] font-black tracking-[0.35em] text-racing-red uppercase">
                  BD. TOMIS NR. 65 • CONSTANȚA • IN-STORE PIT-WALL TV DISPLAY
                </span>
              </div>
              <h1 className="font-orbitron text-2xl sm:text-4xl md:text-5xl font-black italic text-white uppercase tracking-tighter mt-1">
                PIT-WALL <span className="text-racing-red">TV KIOSK</span> &amp; SIM LEADERBOARD
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'kiosk', label: '1. TV Bar (Comenzi + Sim)', icon: Tv },
                { id: 'sim_arena', label: '2. Tabela Simulatoare F1', icon: Trophy },
                { id: 'analytics', label: '3. Telemetrie Râșnițe & Vânzări', icon: Coffee },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setDisplayMode(m.id as any);
                    }}
                    className={`px-4 py-2.5 rounded-xl font-orbitron text-[10px] font-black uppercase tracking-wider flex items-center gap-2 border transition-all cursor-pointer ${
                      displayMode === m.id
                        ? 'bg-racing-red border-racing-red text-white shadow-[0_0_20px_rgba(225,6,0,0.4)]'
                        : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
                    }`}
                  >
                    <Icon size={13} />
                    <span>{m.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  playSound('gear-shift');
                  setIsTvFullscreen(!isTvFullscreen);
                }}
                className="px-3.5 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 font-orbitron text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                title="Ascunde meniul de sus pentru afișare pe televizorul din cafenea"
              >
                {isTvFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                <span>{isTvFullscreen ? 'Ieși din Mod TV' : 'Mod TV Fullscreen'}</span>
              </button>
            </div>
          </div>

          {/* Quick HUD Counters */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass p-4 border-white/10 rounded-2xl bg-black/50">
              <span className="text-[8px] text-white/40 font-orbitron tracking-widest uppercase block mb-1">COMENZI AZI (TOMIS 65)</span>
              <span className="font-orbitron text-2xl font-black italic text-white">{sessionLaps} COMENZI</span>
              <span className="text-[9px] text-green-400 font-mono block mt-1">▲ Timp mediu extracție: 48 sec</span>
            </div>
            <div className="glass p-4 border-white/10 rounded-2xl bg-black/50">
              <span className="text-[8px] text-white/40 font-orbitron tracking-widest uppercase block mb-1">RULAJ ZILNIC PADDOCK</span>
              <span className="font-orbitron text-2xl font-black italic text-pit-yellow">{formatPrice(revenueScore)}</span>
              <span className="text-[9px] text-white/40 font-mono block mt-1">Include Cafea, Bento &amp; Sim</span>
            </div>
            <div className="glass p-4 border-white/10 rounded-2xl bg-black/50">
              <span className="text-[8px] text-white/40 font-orbitron tracking-widest uppercase block mb-1">RECORDUL ZILEI PE SIMULATOR</span>
              <span className="font-orbitron text-2xl font-black italic text-purple-400">{simLaps[0]?.lapTime}</span>
              <span className="text-[9px] text-white/50 font-mono block mt-1">Pilot: {simLaps[0]?.driver} ({simLaps[0]?.rig})</span>
            </div>
            <div className="glass p-4 border-white/10 rounded-2xl bg-black/50">
              <span className="text-[8px] text-white/40 font-orbitron tracking-widest uppercase block mb-1">STATUS SIMULATOARE TOMIS 65</span>
              <span className="font-orbitron text-2xl font-black italic text-green-400">SIM-1 &amp; SIM-2 LIVE</span>
              <span className="text-[9px] text-green-400 font-mono block mt-1">Premiu: 1 Cafea Gratuită sub 1:19.500</span>
            </div>
          </div>

          {/* ── MODE 1: SPLIT-SCREEN TV KIOSK (LIVE ORDERS + SIM LEADERBOARD) ── */}
          {displayMode === 'kiosk' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

              {/* LEFT COLUMN (6 Cols): LIVE ORDER PICKUP & TABLE DELIVERY MONITOR */}
              <div className="lg:col-span-6 glass rounded-3xl border border-white/15 p-6 bg-black/70 flex flex-col justify-between space-y-6">
                <div className="space-y-5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div>
                      <span className="text-[9px] font-mono text-green-400 uppercase tracking-widest block">
                        ECRAN COMENZI BAR &amp; TERASE
                      </span>
                      <h2 className="font-orbitron text-lg font-black text-white uppercase">
                        STATUS COMENZI ÎN TIMP REAL
                      </h2>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-green-500/15 border border-green-500/40 text-green-400 font-orbitron text-[9px] font-black uppercase">
                      BOX BOX = GATA DE RIDICARE
                    </span>
                  </div>

                  {/* READY FOR PICKUP / TABLE DELIVERY */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-orbitron font-black text-green-400 uppercase tracking-widest flex items-center gap-1.5">
                      <CheckCircle2 size={13} /> GATA DE RIDICARE / ÎN CURS DE SERVIRE LA MASĂ ({readyOrders.length})
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {readyOrders.map((order) => (
                        <motion.div
                          key={order.id}
                          initial={{ scale: 0.9, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="p-4 rounded-2xl bg-green-500/15 border-2 border-green-500 shadow-[0_0_25px_rgba(34,197,94,0.25)] flex flex-col justify-between"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-orbitron font-black text-2xl text-white">{order.id}</span>
                            <span className="px-2 py-0.5 rounded bg-green-500 text-black font-orbitron font-black text-[9px] uppercase">
                              GATA / READY
                            </span>
                          </div>
                          <div className="mt-2">
                            <div className="font-orbitron font-bold text-xs text-green-300 flex items-center gap-1">
                              <MapPin size={11} /> {order.destination}
                            </div>
                            <div className="font-mono text-[10px] text-white/70 truncate mt-0.5">
                              {order.items}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* PREPARING IN PIT LANE */}
                  <div className="space-y-2 pt-2">
                    <span className="text-[10px] font-orbitron font-black text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Zap size={13} /> ÎN PREPARARE LA BARUL PIT-WALL ({preparingOrders.length})
                    </span>
                    <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                      {preparingOrders.map((order) => (
                        <div
                          key={order.id}
                          className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs font-mono"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-orbitron font-black text-white">{order.id}</span>
                              <span className="text-[10px] text-cyan-400">→ {order.destination}</span>
                            </div>
                            <span className="text-[10px] text-white/50 block">{order.items}</span>
                          </div>
                          <span className={`px-2.5 py-1 rounded text-[9px] font-orbitron font-black uppercase border ${getStatusStyle(order.status)}`}>
                            {order.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Barista Quick Order Call Form */}
                <form onSubmit={handleAddBaristaOrder} className="pt-4 border-t border-white/10 space-y-2">
                  <span className="text-[9px] font-orbitron font-bold text-white/40 uppercase tracking-widest block">
                    PANOU RAPID BARISTA: STRIGĂ O COMANDĂ NOUĂ PE ECRANUL TV
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={manualTable}
                      onChange={(e) => setManualTable(e.target.value)}
                      placeholder="Masa / Destinație"
                      className="bg-black/80 border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white"
                    />
                    <input
                      type="text"
                      value={manualItem}
                      onChange={(e) => setManualItem(e.target.value)}
                      placeholder="Produs"
                      className="bg-black/80 border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl bg-green-500 hover:bg-green-400 text-black font-orbitron font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <PlusCircle size={13} />
                      <span>Afișează GATA</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* RIGHT COLUMN (6 Cols): F1 SIMULATOR LEADERBOARD ("FASTEST LAP OF TOMIS 65") */}
              <div className="lg:col-span-6 glass rounded-3xl border border-racing-red/40 p-6 bg-gradient-to-b from-[#13080b] to-black/90 flex flex-col justify-between space-y-6 shadow-[0_0_40px_rgba(225,6,0,0.15)]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div>
                      <span className="text-[9px] font-mono text-racing-red uppercase tracking-widest block font-bold">
                        ENGINEERING BAY • SIM-1 &amp; SIM-2 • CIRCUIT: MONZA
                      </span>
                      <h2 className="font-orbitron text-lg font-black text-white uppercase flex items-center gap-2">
                        <Trophy size={18} className="text-yellow-400" />
                        FASTEST LAP OF TOMIS 65
                      </h2>
                    </div>
                    <div className="text-right">
                      <span className="px-2.5 py-1 rounded bg-purple-600/30 border border-purple-400/50 text-purple-300 font-mono text-[9px] font-bold block">
                        SUB 1:19.500 = ESPRESSO GRATUIT
                      </span>
                    </div>
                  </div>

                  {/* Timing Tower Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono text-xs">
                      <thead>
                        <tr className="border-b border-white/15 text-[9px] font-orbitron text-white/40 uppercase">
                          <th className="py-2 px-2">POZ</th>
                          <th className="py-2 px-2">PILOT (CONSTANȚA)</th>
                          <th className="py-2 px-2">RIG</th>
                          <th className="py-2 px-2">PNEU</th>
                          <th className="py-2 px-2 hidden sm:table-cell">S1 / S2 / S3</th>
                          <th className="py-2 px-2 text-right">TIMP TUR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {simLaps.map((lap, index) => (
                          <tr
                            key={lap.id}
                            className={`${
                              index === 0
                                ? 'bg-purple-600/15 border-l-2 border-purple-400'
                                : 'hover:bg-white/5'
                            } transition-colors`}
                          >
                            <td className="py-2.5 px-2 font-orbitron font-black">
                              <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg text-[10px] ${
                                index === 0
                                  ? 'bg-yellow-400 text-black'
                                  : index === 1
                                    ? 'bg-gray-300 text-black'
                                    : index === 2
                                      ? 'bg-amber-700 text-white'
                                      : 'bg-white/10 text-white/70'
                              }`}>
                                P{index + 1}
                              </span>
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="font-orbitron font-bold text-white text-xs flex items-center gap-1.5">
                                {lap.driver}
                                {index === 0 && (
                                  <span className="px-1.5 py-0.2 rounded bg-purple-500 text-white text-[8px] font-mono">
                                    RECORD
                                  </span>
                                )}
                              </div>
                              <span className="text-[9px] text-white/40">Top Speed: {lap.topSpeedKmh} km/h</span>
                            </td>
                            <td className="py-2.5 px-2">
                              <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] text-cyan-400 font-bold">
                                {lap.rig}
                              </span>
                            </td>
                            <td className="py-2.5 px-2">
                              <span className={`px-2 py-0.5 rounded border font-orbitron font-black text-[9px] ${getCompoundBadge(lap.compound)}`}>
                                {lap.compound[0]}
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-[10px] text-white/50 hidden sm:table-cell">
                              <span className={index === 0 ? 'text-purple-400 font-bold' : 'text-green-400'}>{lap.s1}</span>
                              {' • '}
                              <span>{lap.s2}</span>
                              {' • '}
                              <span>{lap.s3}</span>
                            </td>
                            <td className={`py-2.5 px-2 text-right font-orbitron font-black text-sm ${
                              index === 0 ? 'text-purple-400' : 'text-white'
                            }`}>
                              {lap.lapTime}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Log New Simulator Lap Time Form */}
                <form onSubmit={handleLogSimLap} className="pt-4 border-t border-white/10 space-y-2">
                  <span className="text-[9px] font-orbitron font-bold text-racing-red uppercase tracking-widest flex items-center gap-1.5">
                    <Timer size={12} /> ÎNREGISTREAZĂ UN TUR NOU DE PE SIMULATOARELE F1 (TOMIS 65)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <input
                      type="text"
                      required
                      value={newDriverName}
                      onChange={(e) => setNewDriverName(e.target.value)}
                      placeholder="Nume Pilot (ex. Vlad M.)"
                      className="sm:col-span-2 bg-black/80 border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white focus:border-racing-red focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={newLapTime}
                      onChange={(e) => setNewLapTime(e.target.value)}
                      placeholder="1:19.120"
                      className="bg-black/80 border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white focus:border-racing-red focus:outline-none"
                    />
                    <select
                      value={newRig}
                      onChange={(e) => setNewRig(e.target.value as 'SIM-1' | 'SIM-2')}
                      className="bg-black/80 border border-white/15 rounded-xl px-2 py-2 text-xs font-orbitron font-bold text-white"
                    >
                      <option value="SIM-1">SIM-1</option>
                      <option value="SIM-2">SIM-2</option>
                    </select>
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl bg-racing-red hover:bg-red-600 text-white font-orbitron font-black text-[10px] uppercase tracking-wider cursor-pointer shadow-[0_0_15px_rgba(225,6,0,0.4)]"
                    >
                      + Adaugă Tur
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ── MODE 2: FULL-SCREEN SIM RACING ARENA LEADERBOARD ── */}
          {displayMode === 'sim_arena' && (
            <div className="glass rounded-3xl border border-racing-red/40 p-6 md:p-10 bg-black/85 space-y-6 shadow-[0_0_60px_rgba(225,6,0,0.2)]">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
                <div>
                  <span className="text-[10px] font-mono text-purple-400 uppercase tracking-widest block">
                    COMPETIȚIA SĂPTĂMÂNALĂ • BULEVARDUL TOMIS NR. 65 CONSTANȚA
                  </span>
                  <h2 className="font-orbitron text-2xl md:text-4xl font-black text-white uppercase italic">
                    CLASAMENT OFICIAL SIMULATOARE F1 • MONZA GP
                  </h2>
                </div>
                <div className="flex items-center gap-3">
                  <select
                    value={newCompound}
                    onChange={(e) => setNewCompound(e.target.value as 'SOFT' | 'MEDIUM' | 'HARD')}
                    className="bg-black border border-white/20 rounded-xl px-3 py-2 text-xs font-orbitron font-bold text-white"
                  >
                    <option value="SOFT">Compoziție: SOFT (Roșu)</option>
                    <option value="MEDIUM">Compoziție: MEDIUM (Galben)</option>
                    <option value="HARD">Compoziție: HARD (Alb)</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono text-sm">
                  <thead>
                    <tr className="border-b border-white/20 text-xs font-orbitron text-white/50 uppercase">
                      <th className="py-3 px-4">POZIȚIE</th>
                      <th className="py-3 px-4">PILOT</th>
                      <th className="py-3 px-4">SIMULATOR</th>
                      <th className="py-3 px-4">COMPOZIȚIE PNEU</th>
                      <th className="py-3 px-4">SECTOR 1</th>
                      <th className="py-3 px-4">SECTOR 2</th>
                      <th className="py-3 px-4">SECTOR 3</th>
                      <th className="py-3 px-4">VITEZĂ MAX</th>
                      <th className="py-3 px-4 text-right">TIMP OFICIAL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {simLaps.map((lap, idx) => (
                      <tr key={lap.id} className={idx === 0 ? 'bg-purple-600/20' : 'hover:bg-white/5'}>
                        <td className="py-4 px-4 font-orbitron font-black text-lg text-white">P{idx + 1}</td>
                        <td className="py-4 px-4 font-orbitron font-bold text-white">{lap.driver}</td>
                        <td className="py-4 px-4 text-cyan-400 font-bold">{lap.rig}</td>
                        <td className="py-4 px-4">
                          <span className={`px-2.5 py-1 rounded border font-orbitron font-black text-xs ${getCompoundBadge(lap.compound)}`}>
                            {lap.compound}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-purple-400 font-bold">{lap.s1}</td>
                        <td className="py-4 px-4 text-green-400">{lap.s2}</td>
                        <td className="py-4 px-4 text-yellow-400">{lap.s3}</td>
                        <td className="py-4 px-4 text-white/70">{lap.topSpeedKmh} km/h</td>
                        <td className="py-4 px-4 text-right font-orbitron font-black text-xl text-racing-red">
                          {lap.lapTime}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── MODE 3: ROASTERY & HOPPER ANALYTICS ── */}
          {displayMode === 'analytics' && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-5 glass rounded-3xl border border-white/10 p-6 flex flex-col justify-between bg-black/60 min-h-[420px]">
                  <div className="space-y-6">
                    <div>
                      <h3 className="font-orbitron text-xs font-black text-white uppercase tracking-wider mb-1">BEAN HOPPER STOCK CALIBRATION</h3>
                      <p className="text-[10px] text-white/40 uppercase tracking-widest leading-relaxed">
                        Nivelul boabelor single-origin din râșnițele Mahlkönig de pe barul Tomis 65.
                      </p>
                    </div>

                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={hoppers} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                          <XAxis dataKey="name" stroke="rgba(255,255,255,0.3)" fontSize={9} fontFamily="monospace" />
                          <YAxis stroke="rgba(255,255,255,0.3)" fontSize={9} fontFamily="monospace" domain={[0, 100]} />
                          <Tooltip contentStyle={{ background: '#0c0d0e', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 10, fontFamily: 'monospace' }} />
                          <Bar dataKey="capacity" fill="#E10600" radius={[4, 4, 0, 0]} maxBarSize={30} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-white/5 space-y-3">
                    <span className="text-[8px] text-white/30 font-orbitron tracking-widest uppercase block">HOPPER ENVIRONMENTAL DATA</span>
                    <div className="grid grid-cols-2 gap-4 font-mono text-[9px] uppercase">
                      {hoppers.map((hop, idx) => (
                        <div key={idx} className="flex justify-between items-center bg-white/5 p-2 rounded-lg border border-white/5">
                          <span className="text-white/50">{hop.name.split(' ')[0]}</span>
                          <span className={hop.status === 'critical' ? 'text-racing-red font-bold animate-pulse' : 'text-white font-bold'}>
                            {hop.capacity}% ({hop.temp}°C)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 gap-6">
                  <div className="glass rounded-3xl border border-white/10 p-6 flex flex-col justify-between bg-black/60">
                    <div>
                      <h3 className="font-orbitron text-xs font-black text-white uppercase tracking-wider mb-1">DAILY FUEL LOADS (TRAFIC ORAR BD. TOMIS 65)</h3>
                      <p className="text-[10px] text-white/40 uppercase tracking-widest leading-relaxed mb-4">
                        Volumul de extracții espresso și sesiuni simulator pe intervale orare.
                      </p>
                    </div>
                    <div className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={salesData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                          <XAxis dataKey="time" stroke="rgba(255,255,255,0.3)" fontSize={9} fontFamily="monospace" />
                          <YAxis stroke="rgba(255,255,255,0.3)" fontSize={9} fontFamily="monospace" />
                          <Tooltip contentStyle={{ background: '#0c0d0e', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 10, fontFamily: 'monospace' }} />
                          <Line type="monotone" dataKey="load" stroke="#E10600" strokeWidth={2} dot={{ fill: '#E10600', strokeWidth: 2 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="glass rounded-3xl border border-white/10 p-6 flex flex-col justify-between bg-black/60">
                    <div>
                      <h3 className="font-orbitron text-xs font-black text-white uppercase tracking-wider mb-1">TOP PERFORMING COMPOUNDS</h3>
                    </div>
                    <div className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={compoundsData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={70}
                            paddingAngle={5}
                            dataKey="sales"
                            stroke="none"
                          >
                            {compoundsData.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ background: '#0c0d0e', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 10, fontFamily: 'monospace' }} />
                          <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', color: 'rgba(255,255,255,0.6)' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <StravaSync />
              </div>
            </>
          )}

          {/* Secure Datalog Footer Bar */}
          <div className="pt-4 border-t border-white/10 flex flex-wrap justify-between items-center text-[9px] text-white/40 font-mono">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={12} className="text-green-500" /> APEX TELEMETRY NODE: CONSTANȚA BD. TOMIS NR. 65
            </span>
            <span>SYNC RATE: 10HZ • F1 SIMULATOR &amp; POS BRIDGE ACTIVE</span>
          </div>

        </div>
      </main>
      {!isTvFullscreen && <Footer />}
    </>
  );
}
