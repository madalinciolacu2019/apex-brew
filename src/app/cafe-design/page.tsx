'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useSound } from '@/context/SoundContext';
import { useLanguage, EUR_TO_RON_RATE } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass, Layers, AlignLeft, Box, Hexagon, DollarSign, Activity,
  ToggleLeft, ToggleRight, Wind, Zap, Thermometer, Users, Sun, Moon,
  Lock, Key, Volume2, MapPin, QrCode, CalendarCheck, ArrowRight
} from 'lucide-react';
import { useBooking } from '@/context/BookingContext';
import BookingModal from '@/components/BookingModal';
import TerminalModal from '@/components/TerminalModal';
import { useRouter } from 'next/navigation';

type ZoneID = 'terrace_seasonal' | 'terrace_perm' | 'lounge' | 'bar' | 'kitchen' | 'fast_track' | 'simulators' | 'paddock_suite';

interface ArchitectureZone {
  id: ZoneID;
  title: string;
  sqm: number;
  material: string;
  description: string;
}

const tomis65ZoneData: Record<ZoneID, ArchitectureZone> = {
  terrace_seasonal: {
    id: 'terrace_seasonal',
    title: 'TERASA PIETONALĂ BD. TOMIS 65 (SEZONIERĂ)',
    sqm: 35,
    material: 'Decking + Borduri FIA Roșu/Alb',
    description: 'Zonă stradală pe Bulevardul Tomis nr. 65 (pietonal în weekend). Mese TS1–TS4 + 1 Simulator Mobil F1 pentru competiția Fastest Lap of Tomis.'
  },
  terrace_perm: {
    id: 'terrace_perm',
    title: 'TERASA ACOPERITĂ PIT-WALL (PERMANENTĂ)',
    sqm: 40,
    material: 'Sticlă Retractabilă & Încălzitoare Infraroșu',
    description: 'Terasa permanentă preluată de la Handsome Monk, rebranduită în Pit-Wall Grandstand cu TV 65" 4K exterior pentru vizionări Grand Prix (Mese TP1–TP4).'
  },
  lounge: {
    id: 'lounge',
    title: 'GRANDSTAND LOUNGE INTERIOR',
    sqm: 55,
    material: 'Vopsea Carbon Mat #121318 & Rășină Epoxidică',
    description: 'Spațiul interior generos cu mesele T1–T6 dotate cu plăcuțe QR de aluminiu și ecran QLED 85" cu licență comercială TV HoReCa (fără conturi personale de streaming).'
  },
  bar: {
    id: 'bar',
    title: 'BARUL ESPRESSO PIT-WALL (EXISTENT)',
    sqm: 25,
    material: 'Colant 3M Forged Carbon & Inox',
    description: 'Barul profesional existent (instalație apă, filtrare RO și curent trifazic 380V deja trase), colantat în fibră de carbon cu 2 ecrane TV de telemetrie deasupra.'
  },
  kitchen: {
    id: 'kitchen',
    title: 'GARAGE PREP & BENTO STATION',
    sqm: 18,
    material: 'Inox Alimentar DSVSA / DSP',
    description: 'Zonă de regenerare sous-vide și asamblare rapidă cu cuptoare catalitice ventless CE (fără fum, fără miros și fără tubulatură exterioară), validată DSVSA.'
  },
  fast_track: {
    id: 'fast_track',
    title: 'CULOAR DRS FAST-TRACK (RIDICARE QR)',
    sqm: 12,
    material: 'Aluminiu & Ghidaj LED Verde DRS',
    description: 'Culoar rapid pentru clienții de pe Bd. Tomis care comandă din mers prin aplicație și ridică espresso-ul în sub 60 de secunde.'
  },
  simulators: {
    id: 'simulators',
    title: 'ENGINEERING SIMULATOR BAY (2× COCKPITS)',
    sqm: 20,
    material: 'Panouri Acustice STC 55+ & Covor Antivibrații 50mm',
    description: '2 Simulatoare Direct-Drive 25Nm (SIM-1 & SIM-2) montate pe plăci fonoizolante de 50mm (zero vibrații spre vecini), cu licență software comercială (Assetto Corsa Pro).'
  },
  paddock_suite: {
    id: 'paddock_suite',
    title: 'SEPAREU VIP PADDOCK (COD 1950)',
    sqm: 15,
    material: 'Alcantara, Piele & Sticlă Smart',
    description: 'Separeu privat pentru grupuri VIP, întâlniri corporate sau watch-party exclusiv în weekendurile de Grand Prix.'
  }
};

const flagshipZoneData: Record<ZoneID, ArchitectureZone> = {
  terrace_seasonal: {
    id: 'terrace_seasonal',
    title: 'GRID WALK PLAZA',
    sqm: 60,
    material: 'Permeable Asphalt & LED Grid Boxes',
    description: 'Exterior Cars & Coffee arrival plaza.'
  },
  terrace_perm: {
    id: 'terrace_perm',
    title: 'OUTDOOR PADDOCK TERRACE',
    sqm: 65,
    material: 'Cantilevered Steel Canopy',
    description: 'Covered outdoor hospitality deck.'
  },
  lounge: {
    id: 'lounge',
    title: 'GRANDSTAND LOUNGE',
    sqm: 120,
    material: 'Low-E Glass & Resin',
    description: 'Main stadium-style lounge.'
  },
  bar: {
    id: 'bar',
    title: 'PIT WALL BAR',
    sqm: 80,
    material: 'Brushed Steel & Carbon',
    description: 'Central high-pressure espresso telemetry bar.'
  },
  kitchen: {
    id: 'kitchen',
    title: 'GARAGE KITCHEN',
    sqm: 60,
    material: 'Commercial Steel',
    description: 'Full commercial kitchen for Paddock Bento boxes.'
  },
  fast_track: {
    id: 'fast_track',
    title: 'DRS FAST TRACK',
    sqm: 40,
    material: 'Aluminum & Neon',
    description: 'Sub-60s mobile order pickup lane.'
  },
  simulators: {
    id: 'simulators',
    title: 'ENGINEERING BAY',
    sqm: 100,
    material: 'Acoustic Neoprene',
    description: '4 Quad-hydraulic motion simulators.'
  },
  paddock_suite: {
    id: 'paddock_suite',
    title: 'PADDOCK SUITE',
    sqm: 50,
    material: 'Titanium & Leather',
    description: 'Private VIP hospitality room.'
  }
};

const tomis65BomItems = [
  {
    category: 'Bar & Interior Rebrand',
    description: 'Colantare bar existent în 3M Forged Carbon, vopsire pereți Carbon Matte (#121318), siluete circuite LED neon & plăcuțe QR mese aluminiu (T1–T6)',
    qty: '1 Lot',
    eur: 4800
  },
  {
    category: 'Engineering Sim Bay',
    description: '2× Simulatoare F1 Complete (Șasiu Formula + Direct Drive 25Nm + Pedale Load-Cell + Monitoare 49" OLED + PC RTX 4080)',
    qty: '2 Rigs',
    eur: 11500
  },
  {
    category: 'Telemetry & Race TVs',
    description: '2× TV 55" 4K deasupra barului (mod Kiosk /storefront-telemetry) + 1× TV 85" QLED Lounge + 1× TV 65" Terasa Acoperită',
    qty: '4 Displays',
    eur: 3800
  },
  {
    category: 'Cele 2 Terase (Tomis 65)',
    description: 'Rebranding copertine/umbrele Carbon & Racing Red, borduri FIA roșu-alb, covor outdoor gri-asfalt & sonorizare direcțională',
    qty: '75 mp',
    eur: 3500
  },
  {
    category: 'Garage Bento Prep',
    description: 'Cuptor rapid ventless (fără hotă) + ambalaje termoizolante Paddock Bento (primul lot 1.000 buc)',
    qty: '1 Set',
    eur: 2200
  },
  {
    category: 'POS Fiscal & Hardware',
    description: 'Casă de marcat fiscală Datecs/Tremol (ANAF), imprimantă termică 80mm bar, scanner QR 2D & tabletă KDS barista',
    qty: '1 Sistem',
    eur: 1000
  }
];

export default function CafeDesignPage() {
  const { playSound } = useSound();
  const { currency, setCurrency } = useLanguage();
  const { selectedTable: activeCartTable, setSelectedTable: setCartTable } = useCart();
  const { bookings } = useBooking();
  const router = useRouter();

  const [venueMode, setVenueMode] = useState<'tomis65' | 'flagship'>('tomis65');
  const [activeTab, setActiveTab] = useState<'floorplan' | 'elevation' | 'isometric' | 'specs' | 'bom'>('floorplan');
  
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

  // VIP Suite State
  const [isVipModalOpen, setIsVipModalOpen] = useState(false);
  const [isVipUnlocked, setIsVipUnlocked] = useState(false);
  const [vipCode, setVipCode] = useState('');
  const [vipError, setVipError] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);

  // Telemetry Noise State
  const [tableNoise, setTableNoise] = useState<Record<string, number>>({
    TS1: 68, TS2: 65, TP1: 58, TP2: 60, T1: 48, T2: 50, T3: 45, T4: 52, T5: 55, T6: 46, 'SIM-1': 82, 'SIM-2': 79
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam && ['floorplan', 'elevation', 'isometric', 'specs', 'bom'].includes(tabParam)) {
        setActiveTab(tabParam as 'floorplan' | 'elevation' | 'isometric' | 'specs' | 'bom');
      }
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setTableNoise(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(key => {
          const drift = (Math.random() - 0.5) * 12;
          let val = next[key] + drift;
          if (val > 90) val = 90;
          if (val < 40) val = 40;
          next[key] = Math.round(val);
        });
        return next;
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleVipSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (vipCode === '1950') {
      playSound('success');
      setIsVipUnlocked(true);
      setIsVipModalOpen(false);
    } else {
      playSound('error');
      setVipError(true);
      setTimeout(() => setVipError(false), 2000);
    }
  };

  const handleTableClick = (tableId: string) => {
    playSound('click');
    setSelectedTable(tableId);
    setCartTable(tableId);
  };

  const today = new Date().toISOString().split('T')[0];
  const isBookedToday = (tableId: string) => bookings.some(b => b.tableId === tableId && b.date === today);

  // CAD Layer States
  const [layers, setLayers] = useState({
    furniture: true,
    hvac: false,
    electrical: false,
    heatmap: false,
    traffic: true
  });

  const [hoveredZone, setHoveredZone] = useState<ZoneID | null>('terrace_seasonal');
  const [timeOfDay, setTimeOfDay] = useState<number>(14);

  const toggleLayer = (layer: keyof typeof layers) => {
    playSound('click');
    setLayers(prev => ({ ...prev, [layer]: !prev[layer] }));
  };

  const handleTabClick = (tab: 'floorplan' | 'elevation' | 'isometric' | 'specs' | 'bom') => {
    playSound('click');
    setActiveTab(tab);
  };

  const zoneData = venueMode === 'tomis65' ? tomis65ZoneData : flagshipZoneData;

  // Lighting Logic
  const isDay = timeOfDay >= 6 && timeOfDay <= 18;
  const sunPeak = Math.sin(((timeOfDay - 6) / 12) * Math.PI);
  const sunlightOpacity = isDay ? sunPeak * 0.8 : 0;
  const neonOpacity = isDay ? 0.35 + ((1 - sunPeak) * 0.25) : 1;
  const shadowX = isDay ? (12 - timeOfDay) * 4 : 0;
  const shadowY = isDay ? 15 - (sunPeak * 10) : 0;
  const ambientBg = isDay ? `rgba(255,255,255,${sunPeak * 0.04})` : `rgba(0,0,0,0)`;

  const totalTomisEur = tomis65BomItems.reduce((acc, item) => acc + item.eur, 0);
  const totalTomisRon = Math.round(totalTomisEur * EUR_TO_RON_RATE);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-carbon-black pt-28 pb-20 px-4 md:px-8 relative overflow-hidden transition-colors duration-1000" style={{ backgroundColor: isDay ? '#16171d' : '#0a0a0f' }}>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 pointer-events-none" />
        <div className="absolute top-0 right-0 w-1/3 h-full bg-racing-red/5 skew-x-[-15deg] pointer-events-none" />

        <div className="max-w-7xl mx-auto space-y-8 relative z-10">
          
          {/* Header & Location Switcher */}
          <div className="border-b border-white/10 pb-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <Compass size={14} className="text-racing-red animate-pulse" />
                  <span className="font-orbitron text-[10px] font-black tracking-[0.3em] text-racing-red uppercase">
                    {venueMode === 'tomis65'
                      ? 'PLAN CONVERSIE LA CHEIE • FOSTUL HANDSOME MONK • CONSTANȚA'
                      : 'ARCHITECTURAL CONCEPT DOCUMENT • GLOBAL FLAGSHIP'}
                  </span>
                </div>
                <h1 className="font-orbitron text-3xl sm:text-5xl md:text-6xl font-black italic text-white uppercase tracking-tighter">
                  {venueMode === 'tomis65' ? (
                    <>APEX <span className="text-racing-red">TOMIS 65</span> CONSTANȚA</>
                  ) : (
                    <>PROJECT <span className="text-racing-red">APEX</span> FLAGSHIP</>
                  )}
                </h1>
                <p className="text-white/50 text-xs sm:text-sm font-sans mt-2 max-w-2xl">
                  {venueMode === 'tomis65'
                    ? 'Schița arhitecturală adaptată pentru spațiul din Bulevardul Tomis nr. 65, Constanța: Terasa Pietonală Sezonieră + Terasa Acoperită Permanentă + Barul Existent în Carbon + Lounge Interior + 2 Simulatoare F1.'
                    : 'Conceptul arhitectural complet de 450 mp construit de la zero.'}
                </p>
              </div>

              {/* Venue Mode Switcher + Day/Night Lighting Simulator */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <div className="glass rounded-2xl border border-white/15 p-1.5 bg-black/70 flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => { playSound('gear-shift'); setVenueMode('tomis65'); }}
                    className={`px-4 py-2 rounded-xl font-orbitron text-[10px] font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                      venueMode === 'tomis65'
                        ? 'bg-racing-red text-white shadow-[0_0_15px_rgba(225,6,0,0.4)]'
                        : 'text-white/50 hover:text-white'
                    }`}
                  >
                    <MapPin size={13} />
                    <span>Bd. Tomis nr. 65 (Constanța)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { playSound('gear-shift'); setVenueMode('flagship'); }}
                    className={`px-4 py-2 rounded-xl font-orbitron text-[10px] font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                      venueMode === 'flagship'
                        ? 'bg-racing-red text-white shadow-[0_0_15px_rgba(225,6,0,0.4)]'
                        : 'text-white/50 hover:text-white'
                    }`}
                  >
                    <Hexagon size={13} />
                    <span>450 mp Concept Flagship</span>
                  </button>
                </div>

                <div className="glass rounded-2xl border border-white/10 p-4 bg-black/60 min-w-[250px]">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-orbitron text-[10px] font-bold text-white tracking-widest flex items-center gap-1.5">
                      <Sun size={13} className={isDay ? "text-yellow-400" : "text-white/30"} />
                      ORA ZILEI (TOMIS)
                      <Moon size={13} className={!isDay ? "text-[#00d8ff]" : "text-white/30"} />
                    </span>
                    <span className="font-mono text-xs text-racing-red font-bold">
                      {Math.floor(timeOfDay).toString().padStart(2, '0')}:{(Math.floor((timeOfDay % 1) * 60)).toString().padStart(2, '0')}
                    </span>
                  </div>
                  <input 
                    type="range" min="0" max="24" step="0.5" 
                    value={timeOfDay} onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
                    className="w-full accent-racing-red cursor-ew-resize"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Selected Table Quick Action Bar (Book OR Order via QR) */}
          <AnimatePresence>
            {(selectedTable || activeCartTable) && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="glass rounded-2xl border border-green-500/40 bg-green-500/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1.5 rounded-xl bg-green-500 text-black font-orbitron font-black text-xs">
                    {selectedTable || activeCartTable}
                  </div>
                  <div>
                    <div className="font-orbitron font-bold text-xs text-white uppercase">
                       Poziție Selectată pe Planul Bd. Tomis nr. 65
                    </div>
                    <div className="font-mono text-[10px] text-white/60">
                      Poți rezerva această masă/simulator pentru Grand Prix sau poți lansa direct o comandă QR la masă.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setIsBookingModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-orbitron text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                  >
                    <CalendarCheck size={13} className="text-yellow-400" />
                    <span>Rezervă {selectedTable || activeCartTable}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('engine-rev');
                      const target = selectedTable || activeCartTable || 'T1';
                      setCartTable(target);
                      router.push(`/menu?table=${target}`);
                    }}
                    className="px-4 py-2 rounded-xl bg-racing-red hover:bg-red-600 text-white font-orbitron text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_20px_rgba(225,6,0,0.4)] cursor-pointer"
                  >
                    <QrCode size={13} />
                    <span>Comandă QR la {selectedTable || activeCartTable}</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-3 border-b border-white/10 pb-4">
            {[
              { id: 'floorplan', label: '1. Plan Parter & Terase (Tomis 65)', icon: <Layers size={14}/> },
              { id: 'elevation', label: '2. Secțiune Laterală', icon: <AlignLeft size={14}/> },
              { id: 'isometric', label: '3. Vedere 3D Izometrică', icon: <Hexagon size={14}/> },
              { id: 'specs', label: '4. Specificații & Autorizații RO', icon: <Box size={14}/> },
              { id: 'bom', label: '5. Buget Conversie Constanța (RON / €)', icon: <DollarSign size={14}/> }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id as any)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full border transition-all duration-300 font-orbitron text-[10px] sm:text-xs font-bold uppercase tracking-widest cursor-pointer ${
                  activeTab === tab.id 
                    ? 'bg-racing-red border-racing-red text-white shadow-[0_0_15px_rgba(225,6,0,0.4)]' 
                    : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          <div className="min-h-[700px]">
            <AnimatePresence mode="wait">
              
              {/* TAB 1: INTERACTIVE FLOOR PLAN */}
              {activeTab === 'floorplan' && (
                <motion.div key="floorplan" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  
                  {/* CAD Controls Sidebar */}
                  <div className="lg:col-span-4 space-y-6">
                    <div className="glass rounded-3xl border border-white/10 p-6 bg-black/60">
                      <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-4">
                        <h3 className="font-orbitron text-sm font-black text-white uppercase tracking-widest">Straturi CAD</h3>
                        <Activity size={16} className="text-racing-red animate-pulse" />
                      </div>
                      
                      <div className="space-y-3">
                        <button onClick={() => toggleLayer('furniture')} className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/10 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <Layers size={16} className={layers.furniture ? "text-white" : "text-white/30"} />
                            <span className="font-orbitron text-xs font-bold text-white tracking-widest">MESE, BAR &amp; SIMULATOARE</span>
                          </div>
                          {layers.furniture ? <ToggleRight className="text-racing-red" /> : <ToggleLeft className="text-white/30" />}
                        </button>

                        <button onClick={() => toggleLayer('traffic')} className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/10 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <Users size={16} className={layers.traffic ? "text-[#22c55e]" : "text-white/30"} />
                            <span className="font-orbitron text-xs font-bold text-white tracking-widest">FLUX PIETONAL BD. TOMIS</span>
                          </div>
                          {layers.traffic ? <ToggleRight className="text-[#22c55e]" /> : <ToggleLeft className="text-white/30" />}
                        </button>

                        <button onClick={() => toggleLayer('hvac')} className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/10 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <Wind size={16} className={layers.hvac ? "text-[#00d8ff]" : "text-white/30"} />
                            <span className="font-orbitron text-xs font-bold text-white tracking-widest">VENTILAȚIE &amp; CLIMATIZARE</span>
                          </div>
                          {layers.hvac ? <ToggleRight className="text-[#00d8ff]" /> : <ToggleLeft className="text-white/30" />}
                        </button>

                        <button onClick={() => toggleLayer('electrical')} className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/10 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <Zap size={16} className={layers.electrical ? "text-[#facc15]" : "text-white/30"} />
                            <span className="font-orbitron text-xs font-bold text-white tracking-widest">REȚEA 380V &amp; FIBRĂ OPTICĂ</span>
                          </div>
                          {layers.electrical ? <ToggleRight className="text-[#facc15]" /> : <ToggleLeft className="text-white/30" />}
                        </button>

                        <button onClick={() => toggleLayer('heatmap')} className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/10 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <Thermometer size={16} className={layers.heatmap ? "text-[#ef4444]" : "text-white/30"} />
                            <span className="font-orbitron text-xs font-bold text-white tracking-widest">HARTĂ ACUSTICĂ (dB)</span>
                          </div>
                          {layers.heatmap ? <ToggleRight className="text-[#ef4444]" /> : <ToggleLeft className="text-white/30" />}
                        </button>
                      </div>
                    </div>

                    {/* Dynamic Zone Inspector Panel */}
                    <AnimatePresence mode="wait">
                      {hoveredZone ? (
                        <motion.div
                          key={hoveredZone}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="glass rounded-3xl border border-racing-red/50 p-6 bg-racing-red/10 relative overflow-hidden"
                        >
                          <div className="absolute top-0 right-0 w-16 h-16 bg-racing-red/20 blur-2xl rounded-full" />
                          <h4 className="font-orbitron text-sm font-black text-white uppercase tracking-widest mb-3">
                            {zoneData[hoveredZone].title}
                          </h4>
                          <p className="text-xs text-white/75 font-sans leading-relaxed mb-4">
                            {zoneData[hoveredZone].description}
                          </p>
                          <div className="space-y-2 border-t border-white/10 pt-3">
                            <div className="flex justify-between">
                              <span className="text-[10px] text-white/50 font-mono">SUPRAFAȚĂ</span>
                              <span className="text-xs text-white font-bold">{zoneData[hoveredZone].sqm} MP</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[10px] text-white/50 font-mono">FINISAJ</span>
                              <span className="text-xs text-racing-red font-bold text-right">{zoneData[hoveredZone].material}</span>
                            </div>
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>

                    {/* Telemetry Acoustics HUD Panel */}
                    <div className="glass rounded-3xl border border-white/10 p-6 bg-black/60">
                      <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
                        <div className="flex items-center gap-2">
                          <Volume2 size={16} className="text-white/50" />
                          <h3 className="font-orbitron text-xs font-black text-white uppercase tracking-widest">TELEMETRIE ACUSTICĂ MESE</h3>
                        </div>
                        <span className="text-[9px] font-mono text-green-400 animate-pulse">LIVE TOMIS 65</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {Object.entries(tableNoise).map(([id, db]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => handleTableClick(id)}
                            className={`flex justify-between items-center p-2 rounded border transition-all cursor-pointer ${
                              selectedTable === id
                                ? 'bg-racing-red/20 border-racing-red'
                                : 'bg-white/5 border-white/10 hover:border-white/30'
                            }`}
                          >
                            <span className="font-mono text-[10px] text-white font-bold">{id}</span>
                            <span className={`font-mono text-[10px] font-bold ${db > 75 ? 'text-[#ef4444]' : db > 60 ? 'text-[#facc15]' : 'text-[#3b82f6]'}`}>
                              {db}dB
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* SVG Blueprint Canvas */}
                  <div className="lg:col-span-8 glass rounded-3xl border border-white/10 p-6 md:p-8 bg-black/60 flex flex-col items-center justify-center relative overflow-hidden min-h-[740px] transition-colors duration-1000" style={{ backgroundColor: ambientBg }}>
                    <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-4 z-10">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-racing-red animate-ping" />
                        <span className="font-mono text-[10px] text-white/70 uppercase">
                          {venueMode === 'tomis65'
                            ? 'BULEVARDUL TOMIS NR. 65 • CONSTANȚA (INTERIOR + 2 TERASE)'
                            : 'GLOBAL FLAGSHIP BLUEPRINT (450 MP)'}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-green-400">
                        Click pe orice masă (TS1–TS4, TP1–TP4, T1–T6, SIM-1/2) pentru Comandă QR / Rezervare
                      </span>
                    </div>

                    <div className="w-full max-w-[480px] aspect-[3/4.6] relative group">
                      <svg viewBox="-20 -110 440 730" className="w-full h-full text-white font-orbitron select-none overflow-visible filter drop-shadow-[0_0_15px_rgba(255,255,255,0.05)] transition-all duration-500">
                        
                        <defs>
                          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5"/>
                          </pattern>
                          <pattern id="grid-major" width="100" height="100" patternUnits="userSpaceOnUse">
                            <path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1"/>
                          </pattern>
                          <pattern id="hatch" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                            <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
                          </pattern>
                          <pattern id="kerb" width="16" height="8" patternUnits="userSpaceOnUse">
                            <rect x="0" y="0" width="8" height="8" fill="#E10600" />
                            <rect x="8" y="0" width="8" height="8" fill="#ffffff" />
                          </pattern>
                          <radialGradient id="heat-loud" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor="rgba(239,68,68,0.5)" />
                            <stop offset="100%" stopColor="rgba(239,68,68,0)" />
                          </radialGradient>
                          <radialGradient id="heat-quiet" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor="rgba(59,130,246,0.3)" />
                            <stop offset="100%" stopColor="rgba(59,130,246,0)" />
                          </radialGradient>
                          <filter id="sun-shadow" x="-20%" y="-20%" width="140%" height="140%">
                            <feDropShadow dx={shadowX} dy={shadowY} stdDeviation="4" floodColor="rgba(0,0,0,0.8)" floodOpacity={sunlightOpacity} />
                          </filter>
                        </defs>
                        
                        <rect x="-20" y="-110" width="440" height="730" fill="url(#grid)" />
                        <rect x="-20" y="-110" width="440" height="730" fill="url(#grid-major)" />

                        {/* BULEVARDUL TOMIS NR. 65 STREET HEADER */}
                        <rect x="0" y="-105" width="400" height="22" rx="4" fill="rgba(225,6,0,0.12)" stroke="rgba(225,6,0,0.4)" strokeWidth="1" />
                        <text x="200" y="-91" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold" className="tracking-[0.25em]">
                          BULEVARDUL TOMIS NR. 65 (ZONA PIETONALĂ WEEKEND)
                        </text>

                        {/* ZONE 0A: SEASONAL STREET TERRACE (TERASA SEZONIERĂ BD. TOMIS) */}
                        <g onMouseEnter={() => setHoveredZone('terrace_seasonal')} onMouseLeave={() => setHoveredZone(null)}>
                          <rect
                            x="20"
                            y="-76"
                            width="360"
                            height="48"
                            rx="4"
                            fill={hoveredZone === 'terrace_seasonal' ? 'rgba(34,197,94,0.14)' : 'rgba(34,197,94,0.05)'}
                            stroke={hoveredZone === 'terrace_seasonal' ? '#22c55e' : 'rgba(34,197,94,0.4)'}
                            strokeWidth="1.5"
                            strokeDasharray="6,3"
                          />
                          {/* FIA Red/White Kerb Border on Street Edge */}
                          <rect x="20" y="-76" width="360" height="3" fill="url(#kerb)" opacity="0.8" />
                          <text x="200" y="-62" textAnchor="middle" fill="#22c55e" fontSize="8" fontWeight="bold" className="tracking-widest pointer-events-none">
                            TERASA SEZONIERĂ BD. TOMIS (35 MP)
                          </text>
                        </g>

                        {/* ZONE 0B: PERMANENT COVERED TERRACE (TERASA PERMANENTĂ HANDSOME MONK) */}
                        <g onMouseEnter={() => setHoveredZone('terrace_perm')} onMouseLeave={() => setHoveredZone(null)}>
                          <rect
                            x="20"
                            y="-24"
                            width="360"
                            height="48"
                            fill={hoveredZone === 'terrace_perm' ? 'rgba(0,216,255,0.14)' : 'rgba(0,216,255,0.05)'}
                            stroke={hoveredZone === 'terrace_perm' ? '#00d8ff' : 'rgba(0,216,255,0.4)'}
                            strokeWidth="1.5"
                          />
                          <text x="200" y="-10" textAnchor="middle" fill="#00d8ff" fontSize="8" fontWeight="bold" className="tracking-widest pointer-events-none">
                            TERASA ACOPERITĂ PERMANENTĂ PIT-WALL (40 MP)
                          </text>
                        </g>

                        {/* Outer Structural Walls of Interior Building */}
                        <path d="M 20 28 L 380 28 L 380 580 L 20 580 Z" fill="rgba(0,0,0,0.65)" stroke="url(#hatch)" strokeWidth="8" filter="url(#sun-shadow)" />

                        {/* ZONE 1: INTERIOR GRANDSTAND LOUNGE */}
                        <g onMouseEnter={() => setHoveredZone('lounge')} onMouseLeave={() => setHoveredZone(null)}>
                          <rect
                            x="28"
                            y="34"
                            width="344"
                            height="168"
                            fill={hoveredZone === 'lounge' ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.03)'}
                            stroke={hoveredZone === 'lounge' ? '#fff' : 'rgba(255,255,255,0.15)'}
                            strokeWidth="1.5"
                          />
                          {/* 85" 4K QLED Race Broadcast Wall */}
                          <rect x="115" y="35" width="170" height="6" rx="2" fill="#E10600" />
                          <text x="200" y="50" textAnchor="middle" fill="#E10600" fontSize="7" fontWeight="bold" className="tracking-widest pointer-events-none">
                            ECRAN 85&quot; 4K LIVE RACE WALL (F1 TV PRO)
                          </text>
                          <text x="200" y="108" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="bold" className="tracking-widest opacity-25 pointer-events-none">
                            LOUNGE INTERIOR (55 MP)
                          </text>
                        </g>

                        {/* ZONE 2: EXISTING ESPRESSO BAR (WRAPPED IN FORGED CARBON) */}
                        <g onMouseEnter={() => setHoveredZone('bar')} onMouseLeave={() => setHoveredZone(null)}>
                          <rect
                            x="130"
                            y="210"
                            width="240"
                            height="110"
                            fill={hoveredZone === 'bar' ? 'rgba(225,6,0,0.15)' : 'rgba(255,255,255,0.04)'}
                            stroke={hoveredZone === 'bar' ? '#E10600' : 'rgba(255,255,255,0.2)'}
                            strokeWidth="1.5"
                          />
                          <text x="250" y="268" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold" className="tracking-widest opacity-40 pointer-events-none">
                            BAR ESPRESSO PIT-WALL (CARBON)
                          </text>
                          <text x="250" y="282" textAnchor="middle" fill="#00d8ff" fontSize="7" className="font-mono opacity-70 pointer-events-none">
                            2× TV 55&quot; TELEMETRY KIOSK DEASUPRA BARULUI
                          </text>
                        </g>

                        {/* ZONE 3: DRS FAST TRACK LANE */}
                        <g onMouseEnter={() => setHoveredZone('fast_track')} onMouseLeave={() => setHoveredZone(null)}>
                          <rect
                            x="28"
                            y="206"
                            width="98"
                            height="240"
                            fill={hoveredZone === 'fast_track' ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.02)'}
                            stroke={hoveredZone === 'fast_track' ? '#22c55e' : 'rgba(255,255,255,0.15)'}
                            strokeWidth="1.5"
                          />
                          <line x1="128" y1="206" x2="128" y2="446" stroke="url(#hatch)" strokeWidth="4" />
                          <text x="75" y="325" textAnchor="middle" fill="#22c55e" fontSize="9" fontWeight="bold" className="tracking-widest opacity-50 pointer-events-none" transform="rotate(-90 75 325)">
                            DRS FAST-TRACK QR PICKUP
                          </text>
                        </g>

                        {/* ZONE 4: GARAGE BENTO PREP KITCHEN */}
                        <g onMouseEnter={() => setHoveredZone('kitchen')} onMouseLeave={() => setHoveredZone(null)}>
                          <rect
                            x="130"
                            y="324"
                            width="242"
                            height="122"
                            fill={hoveredZone === 'kitchen' ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.03)'}
                            stroke={hoveredZone === 'kitchen' ? '#fff' : 'rgba(255,255,255,0.15)'}
                            strokeWidth="1.5"
                          />
                          <text x="250" y="388" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold" className="tracking-widest opacity-30 pointer-events-none">
                            GARAGE BENTO PREP &amp; DEPOZIT
                          </text>
                        </g>

                        {/* ZONE 5: ENGINEERING BAY (F1 SIMULATORS) */}
                        <g onMouseEnter={() => setHoveredZone('simulators')} onMouseLeave={() => setHoveredZone(null)}>
                          <rect
                            x="28"
                            y="508"
                            width="344"
                            height="68"
                            fill={hoveredZone === 'simulators' ? 'rgba(225,6,0,0.16)' : 'rgba(225,6,0,0.05)'}
                            stroke={hoveredZone === 'simulators' ? '#E10600' : 'rgba(225,6,0,0.35)'}
                            strokeWidth="1.5"
                          />
                          <text x="200" y="523" textAnchor="middle" fill="#E10600" fontSize="9" fontWeight="bold" className="tracking-widest pointer-events-none">
                            ENGINEERING SIMULATOR BAY (IZOLAT FONIC)
                          </text>
                        </g>

                        {/* ZONE 6: PADDOCK VIP SUITE */}
                        <g 
                          onMouseEnter={() => setHoveredZone('paddock_suite')} 
                          onMouseLeave={() => setHoveredZone(null)}
                          onClick={() => !isVipUnlocked ? setIsVipModalOpen(true) : handleTableClick('VIP')}
                          className="cursor-pointer"
                        >
                          <rect
                            x="28"
                            y="448"
                            width="100"
                            height="58"
                            fill={hoveredZone === 'paddock_suite' ? (isVipUnlocked ? 'rgba(255,215,0,0.15)' : 'rgba(225,6,0,0.15)') : 'rgba(255,255,255,0.03)'}
                            stroke={isVipUnlocked ? '#ffd700' : 'rgba(255,215,0,0.4)'}
                            strokeWidth="1.5"
                          />
                          <text x="78" y="472" textAnchor="middle" fill="#ffd700" fontSize="9" fontWeight="bold" className="tracking-widest pointer-events-none">
                            SEPAREU VIP
                          </text>
                          <text x="78" y="484" textAnchor="middle" fill="#fff" fontSize="7" className="font-mono opacity-60 pointer-events-none">
                            {isVipUnlocked ? 'UNLOCKED (VIP)' : 'COD: 1950'}
                          </text>
                        </g>

                        {/* Heatmap Layer */}
                        {layers.heatmap && (
                          <g className="transition-all duration-1000 pointer-events-none">
                            {[
                              { id: 'TS1', cx: 80, cy: -48 },
                              { id: 'TS2', cx: 160, cy: -48 },
                              { id: 'TP1', cx: 80, cy: 4 },
                              { id: 'TP2', cx: 160, cy: 4 },
                              { id: 'T1', cx: 95, cy: 90 },
                              { id: 'T2', cx: 200, cy: 90 },
                              { id: 'T3', cx: 305, cy: 90 },
                              { id: 'T4', cx: 95, cy: 155 },
                              { id: 'T5', cx: 200, cy: 155 },
                              { id: 'T6', cx: 305, cy: 155 },
                              { id: 'SIM-1', cx: 125, cy: 545 },
                              { id: 'SIM-2', cx: 275, cy: 545 },
                            ].map(t => {
                              const db = tableNoise[t.id] || 50;
                              const r = Math.max(35, (db - 40) * 1.6 + 35);
                              const isLoud = db > 65;
                              return (
                                <circle
                                  key={`heat-${t.id}`}
                                  cx={t.cx}
                                  cy={t.cy}
                                  r={r}
                                  fill={isLoud ? 'url(#heat-loud)' : 'url(#heat-quiet)'}
                                  opacity={0.75}
                                />
                              );
                            })}
                          </g>
                        )}

                        {/* HVAC Layer */}
                        {layers.hvac && (
                          <g className="pointer-events-none">
                            <path d="M 250 400 L 250 480 L 360 480 L 360 570" fill="none" stroke="#00d8ff" strokeWidth="8" opacity="0.4" />
                            <path d="M 170 340 L 170 280 L 110 280 L 110 210" fill="none" stroke="#00d8ff" strokeWidth="6" opacity="0.4" />
                            <path d="M 130 550 L 50 550 L 50 580" fill="none" stroke="#00d8ff" strokeWidth="10" opacity="0.4" />
                          </g>
                        )}

                        {/* Electrical Layer */}
                        {layers.electrical && (
                          <g className="pointer-events-none" style={{ opacity: neonOpacity }}>
                            <rect x="350" y="36" width="20" height="24" fill="#facc15" stroke="#fff" />
                            <path d="M 360 60 L 360 220 L 320 220" fill="none" stroke="#facc15" strokeWidth="2" strokeDasharray="4,4" />
                            <path d="M 360 150 L 150 150" fill="none" stroke="#facc15" strokeWidth="2" strokeDasharray="4,4" />
                            <path d="M 360 220 L 360 545 L 275 545" fill="none" stroke="#facc15" strokeWidth="3" strokeDasharray="6,4" />
                          </g>
                        )}

                        {/* Furniture, Tables & Simulators Layer */}
                        {layers.furniture && (
                          <g className="transition-all duration-300">
                            {/* Seasonal Street Terrace Tables TS1-TS4 */}
                            {[
                              { id: 'TS1', cx: 70, cy: -46 },
                              { id: 'TS2', cx: 150, cy: -46 },
                              { id: 'TS3', cx: 230, cy: -46 },
                              { id: 'TS4', cx: 310, cy: -46 },
                            ].map(t => (
                              <g
                                key={t.id}
                                onClick={() => handleTableClick(t.id)}
                                className="cursor-pointer hover:opacity-100 opacity-90"
                              >
                                <circle
                                  cx={t.cx}
                                  cy={t.cy}
                                  r="11"
                                  fill={selectedTable === t.id ? 'rgba(225,6,0,0.8)' : 'rgba(34,197,94,0.35)'}
                                  stroke={selectedTable === t.id ? '#fff' : '#22c55e'}
                                  strokeWidth="1.5"
                                />
                                <text x={t.cx} y={t.cy + 3} textAnchor="middle" fill="#fff" fontSize="7" className="font-mono font-bold pointer-events-none">
                                  {t.id}
                                </text>
                              </g>
                            ))}

                            {/* Permanent Covered Terrace Tables TP1-TP4 */}
                            {[
                              { id: 'TP1', cx: 70, cy: 6 },
                              { id: 'TP2', cx: 150, cy: 6 },
                              { id: 'TP3', cx: 250, cy: 6 },
                              { id: 'TP4', cx: 330, cy: 6 },
                            ].map(t => (
                              <g
                                key={t.id}
                                onClick={() => handleTableClick(t.id)}
                                className="cursor-pointer hover:opacity-100 opacity-90"
                              >
                                <circle
                                  cx={t.cx}
                                  cy={t.cy}
                                  r="11"
                                  fill={selectedTable === t.id ? 'rgba(225,6,0,0.8)' : 'rgba(0,216,255,0.3)'}
                                  stroke={selectedTable === t.id ? '#fff' : '#00d8ff'}
                                  strokeWidth="1.5"
                                />
                                <text x={t.cx} y={t.cy + 3} textAnchor="middle" fill="#fff" fontSize="7" className="font-mono font-bold pointer-events-none">
                                  {t.id}
                                </text>
                              </g>
                            ))}

                            {/* Interior Grandstand Lounge Tables T1-T6 */}
                            {[
                              { id: 'T1', cx: 95, cy: 85 },
                              { id: 'T2', cx: 200, cy: 85 },
                              { id: 'T3', cx: 305, cy: 85 },
                              { id: 'T4', cx: 95, cy: 155 },
                              { id: 'T5', cx: 200, cy: 155 },
                              { id: 'T6', cx: 305, cy: 155 },
                            ].map(t => (
                              <g 
                                key={t.id} 
                                onClick={() => handleTableClick(t.id)}
                                className="cursor-pointer transition-all duration-300 hover:opacity-100 opacity-90"
                              >
                                <circle
                                  cx={t.cx}
                                  cy={t.cy}
                                  r="14"
                                  fill={selectedTable === t.id || isBookedToday(t.id) ? 'rgba(225,6,0,0.65)' : 'rgba(34,197,94,0.3)'}
                                  stroke={selectedTable === t.id || isBookedToday(t.id) ? '#E10600' : '#22c55e'}
                                  strokeWidth="2"
                                />
                                <text x={t.cx} y={t.cy + 3} textAnchor="middle" fill="#fff" fontSize="8" className="font-mono font-bold pointer-events-none">
                                  {t.id}
                                </text>
                                <circle cx={t.cx} cy={t.cy-18} r="3" fill="none" stroke="rgba(255,255,255,0.5)" />
                                <circle cx={t.cx} cy={t.cy+18} r="3" fill="none" stroke="rgba(255,255,255,0.5)" />
                                <circle cx={t.cx-18} cy={t.cy} r="3" fill="none" stroke="rgba(255,255,255,0.5)" />
                                <circle cx={t.cx+18} cy={t.cy} r="3" fill="none" stroke="rgba(255,255,255,0.5)" />
                              </g>
                            ))}

                            {/* Espresso Bar Counter & La Marzocco / Grinders */}
                            <rect x="140" y="220" width="220" height="18" fill="rgba(225,6,0,0.2)" stroke="#E10600" strokeWidth="2" />
                            <rect x="160" y="224" width="35" height="10" fill="rgba(255,255,255,0.3)" />
                            <rect x="230" y="224" width="35" height="10" fill="rgba(255,255,255,0.3)" />
                            <rect x="300" y="224" width="35" height="10" fill="rgba(255,255,255,0.3)" />

                            {/* F1 Simulators in Engineering Bay (SIM-1 & SIM-2 in Tomis 65, 4 in Flagship) */}
                            {(venueMode === 'tomis65'
                              ? [
                                  { id: 'SIM-1', x: 95, label: 'SIM-1 (MONZA)' },
                                  { id: 'SIM-2', x: 245, label: 'SIM-2 (MONACO)' }
                                ]
                              : [
                                  { id: 'SIM-1', x: 65, label: 'SIM-1' },
                                  { id: 'SIM-2', x: 145, label: 'SIM-2' },
                                  { id: 'SIM-3', x: 225, label: 'SIM-3' },
                                  { id: 'SIM-4', x: 305, label: 'SIM-4' }
                                ]
                            ).map((sim) => (
                              <g
                                key={sim.id}
                                transform={`translate(${sim.x}, 528)`}
                                onClick={() => handleTableClick(sim.id)}
                                className="cursor-pointer hover:opacity-100 opacity-90"
                              >
                                <rect
                                  x="0"
                                  y="0"
                                  width="55"
                                  height="38"
                                  rx="5"
                                  fill={selectedTable === sim.id ? 'rgba(225,6,0,0.5)' : 'rgba(255,255,255,0.08)'}
                                  stroke={selectedTable === sim.id ? '#fff' : '#E10600'}
                                  strokeWidth="1.5"
                                />
                                {/* Triple Curved Monitor Arc */}
                                <path d="M -4 6 C -4 -4, 59 -4, 59 6" fill="none" stroke="#00d8ff" strokeWidth="2.5" />
                                <text x="27.5" y="22" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="bold" className="font-mono pointer-events-none">
                                  {sim.label}
                                </text>
                              </g>
                            ))}
                          </g>
                        )}

                        {/* Pedestrian & DRS Traffic Layer */}
                        {layers.traffic && (
                          <g className="pointer-events-none">
                            {/* Bd. Tomis Pedestrian Flow */}
                            <path d="M 10 -94 L 390 -94" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeDasharray="6,10" />
                            {/* Entry into DRS Fast-Track & Bar */}
                            <path d="M 200 -80 L 200 210" fill="none" stroke="#00d8ff" strokeWidth="2.5" strokeDasharray="6,12" />
                            <path d="M 200 40 C 120 80, 75 150, 75 240 L 75 390" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeDasharray="6,12" />
                          </g>
                        )}
                      </svg>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB 2: ELEVATION */}
              {activeTab === 'elevation' && (
                <motion.div key="elevation" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }} className="space-y-8">
                  <div className="glass rounded-3xl border border-white/10 p-8 bg-black/60 overflow-hidden relative" style={{ backgroundColor: ambientBg }}>
                    <h3 className="font-orbitron text-xs font-black text-white uppercase tracking-widest mb-6">
                      SECȚIUNE TRANSVERSALĂ: TERASA BD. TOMIS 65 → LOUNGE → BAR → SIM BAY
                    </h3>
                    <div className="w-full">
                      <svg viewBox="0 0 1000 300" className="w-full h-full text-white font-orbitron select-none">
                        <rect width="1000" height="300" fill="rgba(255,255,255,0.01)" />
                        <line x1="0" y1="250" x2="1000" y2="250" stroke="#fff" strokeWidth="4" />
                        {/* Seasonal & Permanent Terraces on Left */}
                        <rect x="60" y="170" width="220" height="80" fill="rgba(34,197,94,0.08)" stroke="#22c55e" strokeWidth="2" strokeDasharray="6,4" />
                        <text x="170" y="210" textAnchor="middle" fill="#22c55e" fontSize="11" fontWeight="bold">2× TERASE BD. TOMIS</text>
                        {/* Interior Space */}
                        <rect x="280" y="90" width="640" height="160" fill="rgba(255,255,255,0.03)" stroke="#fff" strokeWidth="3" />
                        <line x1="280" y1="90" x2="920" y2="90" stroke="#E10600" strokeWidth="5" />
                        <text x="450" y="140" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="bold">LOUNGE &amp; PIT-WALL BAR</text>
                        <rect x="720" y="110" width="180" height="140" fill="rgba(225,6,0,0.1)" stroke="#E10600" strokeWidth="2" />
                        <text x="810" y="180" textAnchor="middle" fill="#E10600" fontSize="11" fontWeight="bold">2× F1 SIM BAY</text>
                      </svg>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB 3: ISOMETRIC 3D */}
              {activeTab === 'isometric' && (
                <motion.div key="isometric" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }} className="space-y-8">
                  <div className="glass rounded-3xl border border-white/10 p-8 bg-black/60 overflow-hidden relative min-h-[550px] flex items-center justify-center">
                    <h3 className="font-orbitron text-xs font-black text-white uppercase tracking-widest absolute top-8 left-8 z-20">
                      PROIECȚIE IZOMETRICĂ 3D (45°) • BD. TOMIS 65
                    </h3>
                    <div className="w-full max-w-[750px]">
                      <svg viewBox="0 0 1000 700" className="w-full h-full text-white font-orbitron select-none">
                        <g transform="translate(500, 90) scale(1, 0.5) rotate(45)">
                          <rect x="0" y="0" width="400" height="600" fill="rgba(255,255,255,0.02)" stroke="#fff" strokeWidth="4" />
                          <rect x="0" y="0" width="400" height="160" fill="rgba(0,216,255,0.08)" stroke="#00d8ff" strokeWidth="2" />
                          <rect x="130" y="210" width="240" height="110" fill="rgba(225,6,0,0.12)" stroke="#E10600" strokeWidth="2" />
                          <rect x="30" y="500" width="340" height="80" fill="rgba(34,197,94,0.1)" stroke="#22c55e" strokeWidth="2" />
                        </g>
                        <g transform="translate(500, -40) scale(1, 0.5) rotate(45)">
                          <rect x="0" y="0" width="400" height="600" fill="rgba(255,255,255,0.03)" stroke="#E10600" strokeWidth="3" opacity="0.7" />
                        </g>
                        <text x="500" y="640" textAnchor="middle" fill="#fff" fontSize="13" className="tracking-widest opacity-60">
                          VEDERE VOLUMETRICĂ: TERASE + BAR + SIMULATOARE
                        </text>
                      </svg>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB 4: SPECS & ROMANIAN COMPLIANCE */}
              {activeTab === 'specs' && (
                <motion.div key="specs" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="glass rounded-3xl border border-white/10 p-8 bg-black/60 space-y-4">
                    <h3 className="font-orbitron text-lg font-black text-white uppercase border-b border-white/10 pb-4">
                      1. Avantaje Tehnice Spațiu Handsome Monk (Bd. Tomis 65)
                    </h3>
                    <ul className="space-y-3 text-white/75 text-xs sm:text-sm font-sans">
                      <li className="flex gap-2"><span className="text-racing-red">▸</span> <strong>Instalații deja executate (2024):</strong> Racord apă, scurgere în pardoseală sub bar, filtrare și rețea electrică pentru espressor comercial + râșnițe.</li>
                      <li className="flex gap-2"><span className="text-racing-red">▸</span> <strong>Două Terase Funcționale:</strong> Terasă permanentă acoperită + terasă sezonieră pe tronsonul pietonal Bd. Tomis nr. 65.</li>
                      <li className="flex gap-2"><span className="text-racing-red">▸</span> <strong>Conversie Rapidă în 14–21 Zile:</strong> Fără șantier greu sau autorizație de construire — doar colantare Forged Carbon, montaj TV-uri telemetrie și instalarea celor 2 simulatoare F1.</li>
                    </ul>
                  </div>

                  <div className="glass rounded-3xl border border-white/10 p-8 bg-black/60 space-y-4">
                    <h3 className="font-orbitron text-lg font-black text-white uppercase border-b border-white/10 pb-4">
                      2. Autorizații &amp; Conformitate România (Constanța)
                    </h3>
                    <ul className="space-y-3 text-white/75 text-xs sm:text-sm font-sans">
                      <li className="flex gap-2"><span className="text-green-400">✓</span> <strong>Coduri CAEN Necesare:</strong> `5630` (Baruri și alte activități de servire a băuturilor), `5610` (Restaurante / Bento), `9329` (Alte activități recreative și distractive — pentru Simulatoarele F1).</li>
                      <li className="flex gap-2"><span className="text-green-400">✓</span> <strong>Avize Locale Constanța:</strong> DSVSA Constanța, DSP, Acord de Funcționare Primăria Municipiului Constanța + Convenție ocupare domeniu public pentru terasa sezonieră de pe Bd. Tomis.</li>
                      <li className="flex gap-2"><span className="text-green-400">✓</span> <strong>Fiscalizare ANAF:</strong> Casă de marcat fiscală conectată la ANAF + integrare e-Factura pentru abonamente B2B și evenimente corporate.</li>
                    </ul>
                  </div>
                </motion.div>
              )}

              {/* TAB 5: BOM (Constanța Turnkey Budget vs Flagship) */}
              {activeTab === 'bom' && (
                <motion.div key="bom" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }} className="space-y-8">
                  <div className="glass rounded-3xl border border-white/10 p-8 bg-black/60">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 border-b border-white/10 pb-6 gap-4">
                      <div>
                        <span className="font-mono text-[10px] text-racing-red uppercase tracking-widest block mb-1">
                          DEVIZ ESTIMATIV DE REBRANDING &amp; ECHIPARE F1
                        </span>
                        <h3 className="font-orbitron text-2xl font-black text-white uppercase">
                          BUGET CONVERSIE BD. TOMIS NR. 65 (CONSTANȚA)
                        </h3>
                        <p className="text-white/50 text-xs sm:text-sm mt-1">
                          Costuri de transformare a cafenelei Handsome Monk în <strong>APEX Coffee × F1</strong> (peste prețul de preluare a afacerii).
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('gear-shift');
                            router.push('/business-plan');
                          }}
                          className="mt-3 px-4 py-2 rounded-xl bg-racing-red/20 hover:bg-racing-red/30 border border-racing-red/50 text-white font-orbitron text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>Deschide Planul de Afaceri Complet (P&amp;L + Amortizare)</span>
                          <ArrowRight size={12} className="text-racing-red" />
                        </button>
                      </div>
                      <div className="text-left md:text-right">
                        <div className="flex items-center gap-2 md:justify-end mb-1">
                          <span className="text-[10px] text-white/50 font-mono tracking-widest uppercase">Total Rebranding &amp; 2 Simulatoare</span>
                          <button
                            type="button"
                            onClick={() => setCurrency(currency === 'RON' ? 'EUR' : 'RON')}
                            className="px-2 py-0.5 rounded bg-white/10 text-[9px] font-orbitron text-amber-300 cursor-pointer"
                          >
                            Schimbă RON/€
                          </button>
                        </div>
                        <div className="font-orbitron text-3xl sm:text-4xl font-black text-[#22c55e]">
                          {totalTomisRon.toLocaleString()} RON <span className="text-lg text-white/60">(€{totalTomisEur.toLocaleString()})</span>
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/10 text-xs font-orbitron tracking-widest text-white/50 uppercase">
                            <th className="p-4 font-normal">Categorie</th>
                            <th className="p-4 font-normal">Descriere Lucrări &amp; Echipamente (Tomis 65)</th>
                            <th className="p-4 font-normal">Cant.</th>
                            <th className="p-4 font-normal text-right">Cost (RON)</th>
                            <th className="p-4 font-normal text-right">Cost (EUR)</th>
                          </tr>
                        </thead>
                        <tbody className="text-xs sm:text-sm">
                          {tomis65BomItems.map((item, idx) => (
                            <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                              <td className="p-4 font-orbitron font-bold text-white">{item.category}</td>
                              <td className="p-4 text-white/70">{item.description}</td>
                              <td className="p-4 text-white/50 font-mono">{item.qty}</td>
                              <td className="p-4 text-right font-mono font-bold text-green-400">
                                {Math.round(item.eur * EUR_TO_RON_RATE).toLocaleString()} RON
                              </td>
                              <td className="p-4 text-right font-mono text-white">
                                €{item.eur.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>
      </main>
      
      {/* VIP Access Modal */}
      <AnimatePresence>
        {isVipModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
              onClick={() => setIsVipModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm glass rounded-3xl border border-white/10 p-8 bg-black/90 shadow-[0_0_50px_rgba(255,215,0,0.15)] overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 rounded-full blur-3xl" />
              
              <div className="flex flex-col items-center text-center relative z-10">
                <div className="w-16 h-16 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center mb-4">
                  <Lock size={24} className="text-yellow-500" />
                </div>
                <h2 className="font-orbitron text-2xl font-black text-white uppercase mb-2">Paddock Suite</h2>
                <p className="text-white/60 text-sm mb-8 font-mono">Introdu codul VIP din 4 cifre (1950).</p>

                <form onSubmit={handleVipSubmit} className="w-full space-y-4">
                  <div className="relative">
                    <Key size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                    <input
                      type="password"
                      value={vipCode}
                      onChange={(e) => setVipCode(e.target.value)}
                      maxLength={4}
                      className={`w-full bg-white/5 border ${vipError ? 'border-racing-red text-racing-red' : 'border-white/10 text-white'} rounded-xl py-3 pl-12 pr-4 font-mono tracking-[0.5em] text-center text-xl focus:outline-none focus:border-yellow-500 transition-colors`}
                      placeholder="****"
                    />
                  </div>
                  
                  {vipError && <p className="text-racing-red text-xs font-mono uppercase">Access Denied</p>}

                  <button
                    type="submit"
                    className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-orbitron font-bold uppercase tracking-widest py-4 rounded-xl transition-colors shadow-[0_0_20px_rgba(255,215,0,0.2)]"
                  >
                    Authenticate
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <BookingModal 
        isOpen={isBookingModalOpen} 
        onClose={() => setIsBookingModalOpen(false)} 
        tableId={selectedTable} 
      />
      <TerminalModal
        isOpen={isTerminalOpen}
        onClose={() => setIsTerminalOpen(false)}
      />
      <Footer />
    </>
  );
}
