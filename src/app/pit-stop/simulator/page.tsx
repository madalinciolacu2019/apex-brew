'use client';

import React, { useState, useEffect, useRef } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Flag, Play, Cpu, Activity, Gauge, 
  Thermometer, ShieldCheck, ArrowLeft, RefreshCw, Layers,
  Trophy, ShoppingCart, QrCode, Copy, Check
} from 'lucide-react';
import { useSound } from '@/context/SoundContext';
import { useCart } from '@/context/CartContext';
import { useDriverLoyalty } from '@/context/DriverLoyaltyContext';
import { triggerHaptic } from '@/lib/haptics';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import Link from 'next/link';

interface TelemetryPoint {
  sector: string;
  progress: number;
  speed: number;
  extraction: number;
  temp: number;
}

const TRACKS = [
  { id: 'monza', name: 'Autodromo di Monza', type: 'High Speed', length: '5.793 km', baseSpeed: 280, speedJitter: 50, desc: 'Requires aerodynamically optimized roasting profiles.' },
  { id: 'monaco', name: 'Circuit de Monaco', type: 'Slow / Twisty', length: '3.337 km', baseSpeed: 140, speedJitter: 40, desc: 'Intense micro-extraction pressure zones.' },
  { id: 'spa', name: 'Spa-Francorchamps', type: 'Elevation / Rain', length: '7.004 km', baseSpeed: 220, speedJitter: 70, desc: 'Extreme thermal output shifts at Eau Rouge.' }
];

export default function SimulatorPage() {
  const { playSound } = useSound();
  const { addItem, openCart } = useCart();
  const { addXp, openWalletModal } = useDriverLoyalty();

  const [selectedTrack, setSelectedTrack] = useState(TRACKS[0]);
  const [force, setForce] = useState(9.0);
  const [heat, setHeat] = useState(92.0);
  const [compound, setCompound] = useState<'slicks' | 'inters' | 'wets'>('slicks');
  
  const [isSimulating, setIsSimulating] = useState(false);
  const [simProgress, setSimProgress] = useState(0);
  const [chartData, setChartData] = useState<TelemetryPoint[]>([]);
  const [logs, setLogs] = useState<Array<{ time: string; text: string; type: 'info' | 'success' | 'warn' }>>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [completionResult, setCompletionResult] = useState<{
    speed: number;
    extraction: number;
    discountCode: string;
    xpEarned: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  
  const simInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setIsMounted(true);
    addLog('System initialized. Ready for chassis diagnostics.', 'info');
  }, []);

  const addLog = (text: string, type: 'info' | 'success' | 'warn') => {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs(prev => [{ time: timestamp, text, type }, ...prev].slice(0, 50));
  };

  const startSimulation = () => {
    if (isSimulating) return;
    
    playSound('engine-rev');
    triggerHaptic('medium');
    setIsSimulating(true);
    setSimProgress(0);
    setChartData([]);
    setLogs([]);
    setCompletionResult(null);
    
    addLog(`[UPLINK] connecting to Apex Telemetry hub...`, 'info');
    
    setTimeout(() => {
      addLog(`[GPS] Track telemetry loaded: ${selectedTrack.name} (${selectedTrack.type})`, 'info');
      addLog(`[Roaster] Calibrating Thermal Core: ${heat}°C | Pressure: ${force} BAR`, 'info');
      addLog(`[Chassis] Tire Compound sync: ${compound.toUpperCase()}`, 'info');
    }, 600);

    let currentStep = 0;
    const totalSteps = 20;
    
    simInterval.current = setInterval(() => {
      currentStep++;
      const progressPercent = Math.min(100, Math.floor((currentStep / totalSteps) * 100));
      setSimProgress(progressPercent);

      // Generate sector name
      let sectorName = `S1-${Math.floor(progressPercent / 5) + 1}`;
      if (progressPercent >= 33 && progressPercent < 66) sectorName = `S2-${Math.floor((progressPercent - 33) / 5) + 1}`;
      else if (progressPercent >= 66) sectorName = `S3-${Math.floor((progressPercent - 66) / 5) + 1}`;
      if (progressPercent === 100) sectorName = `FINISH`;

      // Sim Math
      const trackBaseSpeed = selectedTrack.baseSpeed;
      const speedJitter = Math.sin(currentStep) * selectedTrack.speedJitter;
      const compoundModifier = compound === 'slicks' ? 1.05 : compound === 'inters' ? 0.95 : 0.85;
      const currentSpeed = Math.floor((trackBaseSpeed + speedJitter) * compoundModifier);

      // Roast/Extraction yield math
      const forceDelta = Math.abs(force - 9.0);
      const tempDelta = Math.abs(heat - 93.0);
      const extractionQuality = Math.max(0, 100 - (forceDelta * 12) - (tempDelta * 4));
      
      const currentExtraction = parseFloat(((progressPercent / 100) * extractionQuality + Math.random() * 2).toFixed(1));
      const liveTemp = parseFloat((heat + Math.sin(currentStep * 2) * (15 - force) * 0.15).toFixed(1));

      const newPoint: TelemetryPoint = {
        sector: sectorName,
        progress: progressPercent,
        speed: currentSpeed,
        extraction: Math.min(100, currentExtraction),
        temp: liveTemp
      };

      setChartData(prev => [...prev, newPoint]);

      // Sound feedback
      if (currentStep % 4 === 0) {
        playSound('gear-shift');
        triggerHaptic('selection');
      }

      // Logging updates
      if (progressPercent === 15) {
        addLog(`[Sector 1] Launch complete. Apex roast speed: ${currentSpeed} km/h.`, 'info');
      } else if (progressPercent === 35) {
        addLog(`[Sector 2] High speed transition. Air cooling rate stabilized. Live Temp: ${liveTemp}°C.`, 'info');
      } else if (progressPercent === 55) {
        if (extractionQuality > 85) {
          addLog(`[Extraction] OPTIMAL YIELD detected. Telemetry sync: ${currentExtraction}%.`, 'success');
        } else if (extractionQuality < 60) {
          addLog(`[Extraction] WARNING: Low extraction yield detected. Under-roasted outputs.`, 'warn');
        } else {
          addLog(`[Extraction] Nominal roast level: ${currentExtraction}%.`, 'info');
        }
      } else if (progressPercent === 75) {
        addLog(`[Sector 3] DRS system active. Dynamic pressure: ${force} BAR.`, 'info');
      } else if (progressPercent === 100) {
        clearInterval(simInterval.current!);
        setIsSimulating(false);
        playSound('success');
        triggerHaptic('success');
        addLog(`[Telemetry] Lap simulated successfully! Final extraction efficiency: ${currentExtraction}%.`, 'success');

        addXp(150, `Calibrated ${selectedTrack.name} Lap`);
        setCompletionResult({
          speed: currentSpeed,
          extraction: Math.min(100, currentExtraction),
          discountCode: 'TELEMETRY10',
          xpEarned: 150
        });
      }

    }, 450);
  };

  const resetSimulation = () => {
    if (simInterval.current) clearInterval(simInterval.current);
    setIsSimulating(false);
    setSimProgress(0);
    setChartData([]);
    setLogs([]);
    setCompletionResult(null);
    playSound('click');
    addLog('Simulation deck reset. Ready to deploy new chassis profile.', 'info');
  };

  const handleCopyCode = () => {
    if (completionResult?.discountCode) {
      navigator.clipboard.writeText(completionResult.discountCode);
      setCopied(true);
      playSound('click');
      triggerHaptic('light');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleAddCalibratedRoast = () => {
    playSound('pit-stop');
    triggerHaptic('medium');
    addItem({
      id: Date.now(),
      name: `${selectedTrack.name} Calibrated Roast`,
      category: 'Telemetry Blend',
      price: 18.00,
      image: '/menu_espresso_turbo.png',
      description: `Precision-roasted for ${selectedTrack.name} (${selectedTrack.type}) at ${heat}°C & ${force.toFixed(1)} BAR.`,
      stats: { intensity: `${completionResult?.extraction || 95}%`, heat: `${heat}°C` },
      color: 'red'
    });
    openCart();
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#050508] pt-28 pb-20 px-4 md:px-8 relative overflow-hidden font-mono text-white">
        {/* Background grids */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03] pointer-events-none mix-blend-overlay" />
        <div className="absolute top-0 right-0 w-2/3 h-full bg-racing-red/5 skew-x-[-15deg] pointer-events-none" />
        
        {/* Decorative Grid Lines */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

        <div className="max-w-7xl mx-auto space-y-8 relative z-10">
          
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-white/10 pb-6 gap-4">
            <div>
              <Link 
                href="/pit-stop" 
                className="inline-flex items-center gap-2 text-white/50 hover:text-white text-xs mb-3 transition-colors"
              >
                <ArrowLeft size={14} /> Back to Pit Lane
              </Link>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-racing-red/10 border border-racing-red/30 text-racing-red text-[10px] font-orbitron font-bold uppercase tracking-widest mb-2 block w-fit">
                <Cpu size={12} /> APEX CHASSIS &amp; THERMAL TELEMETRY
              </div>
              <h1 className="text-3xl md:text-5xl font-orbitron font-black tracking-tight text-white uppercase italic">
                RACE SIMULATOR <span className="text-racing-red">&amp;</span> BENCH
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[10px] font-mono text-white/40 uppercase">ENGINE STATE:</span>
              <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-mono rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
                ONLINE
              </span>
            </div>
          </div>

          {/* SIMULATION SUCCESS REWARD BANNER */}
          {completionResult && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 rounded-3xl bg-gradient-to-r from-racing-red/20 via-black/80 to-amber-500/20 border border-amber-500/40 shadow-[0_0_50px_rgba(245,158,11,0.2)] flex flex-col md:flex-row items-center justify-between gap-6"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 shrink-0">
                  <Trophy size={28} />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-orbitron font-black text-lg text-white uppercase">
                      Lap Telemetry Calibrated!
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-green-500/20 text-green-400 text-[10px] font-bold">
                      +{completionResult.xpEarned} XP
                    </span>
                  </div>
                  <p className="text-white/60 text-xs font-mono">
                    Efficiency: <strong className="text-amber-400">{completionResult.extraction}%</strong> • Top Speed: <strong className="text-white">{completionResult.speed} km/h</strong> • Promo Code: <strong className="text-yellow-400">{completionResult.discountCode}</strong> (-10%)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 w-full md:w-auto">
                <button
                  onClick={handleCopyCode}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-mono flex items-center gap-1.5 transition-colors"
                >
                  {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy Code'}</span>
                </button>
                <button
                  onClick={handleAddCalibratedRoast}
                  className="px-5 py-2.5 rounded-xl bg-racing-red hover:bg-red-600 text-white font-orbitron text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg transition-all"
                >
                  <ShoppingCart size={14} />
                  <span>Order Calibrated Roast</span>
                </button>
                <button
                  onClick={() => openWalletModal({
                    id: `SIM-${Math.floor(Math.random() * 8999 + 1000)}`,
                    title: 'TELEMETRY CALIBRATION PASS',
                    type: 'Simulator Superlicense',
                    bay: selectedTrack.name,
                    time: `${completionResult.extraction}% Yield`,
                    circuit: selectedTrack.name,
                    guest: 'APEX Test Driver'
                  })}
                  className="px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 font-orbitron text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                >
                  <QrCode size={14} />
                  <span>Pass</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* Main Grid Deck */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Control Column (Span 4) */}
            <div className="lg:col-span-4 glass rounded-3xl border border-white/10 p-6 flex flex-col justify-between bg-black/60">
              <div className="space-y-6">
                <div>
                  <h3 className="font-orbitron text-xs font-bold text-white/50 uppercase tracking-widest mb-1 flex items-center gap-2">
                    <Flag size={14} className="text-racing-red" />
                    Track Environment
                  </h3>
                  <p className="text-[9px] text-white/30 uppercase tracking-widest leading-relaxed">
                    Select target circuit for aerothermal load profiling.
                  </p>
                </div>

                {/* Track Selector buttons */}
                <div className="grid grid-cols-1 gap-2">
                  {TRACKS.map(t => {
                    const isSelected = selectedTrack.id === t.id;
                    return (
                      <button
                        key={t.id}
                        disabled={isSimulating}
                        onClick={() => { setSelectedTrack(t); playSound('click'); }}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          isSelected 
                            ? 'border-racing-red bg-racing-red/10 shadow-[0_0_20px_rgba(225,6,0,0.15)]' 
                            : 'border-white/5 bg-white/2 hover:border-white/20'
                        } disabled:opacity-50`}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-orbitron text-xs font-bold text-white uppercase">{t.name}</span>
                          <span className="text-[8px] bg-white/10 px-2 py-0.5 rounded text-white/60">{t.type}</span>
                        </div>
                        <p className="text-[9px] text-white/40 leading-tight">{t.desc}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Tire Compound Selector */}
                <div className="space-y-2">
                  <label className="text-[9px] text-white/40 uppercase tracking-widest font-bold">Tire Compound Blend</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['slicks', 'inters', 'wets'] as const).map(c => (
                      <button
                        key={c}
                        disabled={isSimulating}
                        onClick={() => { setCompound(c); playSound('click'); }}
                        className={`py-2 text-[9px] font-bold uppercase rounded-xl border transition-all ${
                          compound === c 
                            ? c === 'slicks' ? 'border-racing-red bg-racing-red/20 text-white'
                              : c === 'inters' ? 'border-green-500 bg-green-500/20 text-green-400'
                              : 'border-blue-500 bg-blue-500/20 text-blue-400'
                            : 'border-white/5 bg-white/2 text-white/40'
                        } disabled:opacity-50`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Thermal Core Temperature Slider */}
                <div className="space-y-2.5 pt-2">
                  <div className="flex justify-between items-end">
                    <label className="text-[9px] text-white/40 uppercase tracking-widest font-bold flex items-center gap-1.5">
                      <Thermometer size={12} className="text-racing-red" /> Thermal Core (Water Temp)
                    </label>
                    <span className="font-mono text-xs font-bold text-racing-red">{heat.toFixed(1)}°C</span>
                  </div>
                  <input
                    type="range" min="88.0" max="98.0" step="0.5"
                    disabled={isSimulating}
                    value={heat} onChange={(e) => { setHeat(parseFloat(e.target.value)); playSound('click'); }}
                    className="w-full accent-racing-red cursor-ew-resize disabled:opacity-50"
                  />
                </div>

                {/* Extraction Force Slider */}
                <div className="space-y-2.5">
                  <div className="flex justify-between items-end">
                    <label className="text-[9px] text-white/40 uppercase tracking-widest font-bold flex items-center gap-1.5">
                      <Gauge size={12} className="text-yellow-400" /> Extraction Force
                    </label>
                    <span className="font-mono text-xs font-bold text-yellow-400">{force.toFixed(1)} BAR</span>
                  </div>
                  <input
                    type="range" min="8.0" max="12.0" step="0.1"
                    disabled={isSimulating}
                    value={force} onChange={(e) => { setForce(parseFloat(e.target.value)); playSound('click'); }}
                    className="w-full accent-yellow-400 cursor-ew-resize disabled:opacity-50"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-6 border-t border-white/5 flex gap-3 mt-6">
                <button
                  disabled={isSimulating}
                  onClick={startSimulation}
                  className="flex-1 btn-racing uppercase tracking-widest text-[10px] py-4 rounded-xl flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Play size={12} className="group-hover:scale-110 transition-transform" />
                  <span>Launch Sim</span>
                </button>
                <button
                  onClick={resetSimulation}
                  className="px-4 border border-white/10 hover:border-white/20 bg-white/2 hover:bg-white/5 rounded-xl transition-all flex items-center justify-center cursor-pointer"
                  title="Reset Simulation"
                >
                  <RefreshCw size={14} className={isSimulating ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>

            {/* Center Live Telemetry Graph (Span 5) */}
            <div className="lg:col-span-5 glass rounded-3xl border border-white/10 p-6 flex flex-col justify-between bg-black/60 min-h-[460px]">
              
              <div className="space-y-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-orbitron text-xs font-bold text-white/50 uppercase tracking-widest mb-1 flex items-center gap-2">
                    <Activity size={14} className="text-racing-red animate-pulse" />
                    Live Telemetry Broadcast
                  </h3>
                  <p className="text-[9px] text-white/30 uppercase tracking-widest leading-relaxed">
                    Graphing lap speed (km/h) and extraction rate (%) dynamically during sim cycle.
                  </p>
                </div>

                {/* Simulation Progress bar */}
                {isSimulating && (
                  <div className="w-full space-y-1 mt-2">
                    <div className="flex justify-between text-[8px] text-white/40 uppercase">
                      <span>Simulating chassis pass...</span>
                      <span>{simProgress}%</span>
                    </div>
                    <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-racing-red transition-all duration-300" style={{ width: `${simProgress}%` }} />
                    </div>
                  </div>
                )}

                {/* Telemetry Line Chart */}
                <div className="h-64 mt-4 relative w-full flex-1 min-w-0 min-h-[250px]">
                  {isMounted && (
                    <ResponsiveContainer width="100%" height="100%" minWidth={100} minHeight={200}>
                      <LineChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                        <XAxis dataKey="sector" stroke="rgba(255,255,255,0.2)" fontSize={8} fontFamily="monospace" />
                        <YAxis stroke="rgba(255,255,255,0.2)" fontSize={8} fontFamily="monospace" />
                        <Tooltip
                          contentStyle={{ backgroundColor: 'rgba(10, 10, 15, 0.95)', borderColor: 'rgba(255,255,255,0.1)', color: '#fff', fontSize: 9, fontFamily: 'monospace', borderRadius: '12px' }}
                        />
                        <Line type="monotone" dataKey="speed" stroke="#E10600" strokeWidth={2.5} dot={false} name="Speed (km/h)" />
                        <Line type="monotone" dataKey="extraction" stroke="#facc15" strokeWidth={2} dot={false} name="Extraction (%)" />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                  {chartData.length === 0 && (
                    <div className="absolute inset-0 flex items-center justify-center border border-dashed border-white/5 rounded-xl bg-black/20">
                      <span className="text-[10px] text-white/20 uppercase tracking-widest">Awaiting Simulation Ignition</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Secure data rate identifier */}
              <div className="pt-6 border-t border-white/5 flex justify-between items-center text-[8px] text-white/30 font-mono mt-4">
                <span className="flex items-center gap-1.5"><ShieldCheck size={10} className="text-green-400" /> SECURE DATALOG FEED</span>
                <span>RATE: 20HZ INTERNAL LINK</span>
              </div>
            </div>

            {/* Right Diagnostic Console Column (Span 3) */}
            <div className="lg:col-span-3 glass rounded-3xl border border-white/10 p-5 bg-black/60 flex flex-col h-[460px] lg:h-auto">
              <h3 className="font-orbitron text-xs font-bold text-white/50 uppercase tracking-widest border-b border-white/10 pb-4 mb-4 flex items-center gap-2">
                <Layers size={14} className="text-racing-red" />
                Console Logs
              </h3>
              
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-white/10 flex flex-col-reverse text-[10px] leading-relaxed">
                {logs.map((log, idx) => (
                  <div key={idx} className="border-l border-white/10 pl-2 py-0.5">
                    <span className="text-white/30 mr-2">[{log.time}]</span>
                    <span className={log.type === 'success' ? 'text-green-400' : log.type === 'warn' ? 'text-yellow-400 font-bold' : 'text-white/60'}>
                      {log.text}
                    </span>
                  </div>
                ))}
                {logs.length === 0 && (
                  <div className="h-full flex items-center justify-center text-white/20 italic text-center text-[9px] py-12">
                    Diagnostic log feed inactive. Launch simulation to link diagnostics.
                  </div>
                )}
              </div>
            </div>

          </div>

        </div>
      </main>
      <Footer />
    </>
  );
}
