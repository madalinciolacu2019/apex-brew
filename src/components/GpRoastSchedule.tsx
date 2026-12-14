'use client';

import React, { useState } from 'react';
import { getFullRoastCalendar, getCurrentOrNextRoastDrop, GpRoastDrop } from '@/lib/gpRoasts';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MapPin, Flame, Mountain, Clock, ChevronDown, ChevronUp, Sparkles, CheckCircle2, Flag } from 'lucide-react';
import { useSound } from '@/context/SoundContext';

export default function GpRoastSchedule({ onSelectRoast }: { onSelectRoast?: (roast: GpRoastDrop) => void }) {
  const { playSound } = useSound();
  const [expanded, setExpanded] = useState(false);
  const calendar = getFullRoastCalendar();
  const { current, next } = getCurrentOrNextRoastDrop();
  const activeHeroDrop = current || next;

  const toggleExpand = () => {
    playSound('click');
    setExpanded(prev => !prev);
  };

  const getRoastColor = (level: string) => {
    switch (level) {
      case 'Light Aero': return 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10';
      case 'Medium Apex': return 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10';
      case 'Dark Downforce': return 'text-racing-red border-racing-red/30 bg-racing-red/10';
      default: return 'text-white border-white/20 bg-white/5';
    }
  };

  return (
    <section className="glass rounded-3xl border border-racing-red/20 p-6 md:p-10 relative overflow-hidden bg-gradient-to-b from-[#0e0e16] to-[#08080c] shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
      {/* Background neon accents */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-racing-red/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-pit-yellow/5 blur-[100px] rounded-full pointer-events-none" />

      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-8 border-b border-white/10 relative z-10">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="px-3 py-1 bg-racing-red/20 border border-racing-red/40 rounded-full text-racing-red text-[10px] font-orbitron font-black uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-racing-red animate-ping" />
              RACE-SYNCED DISPATCH
            </span>
            <span className="text-white/40 font-mono text-xs">2026 Season • 24 Grand Prix Drops</span>
          </div>
          <h2 className="font-orbitron text-2xl md:text-4xl font-black italic text-white uppercase tracking-tight">
            GRAND PRIX <span className="text-gradient-red text-glow-red">ROAST TELEMETRY</span>
          </h2>
          <p className="text-white/60 text-sm font-sans mt-2 max-w-xl">
            Single-origin micro-lots curated to embody each host circuit. Roasted and dispatched 5 days before Friday FP1 so you brew fresh on lights out.
          </p>
        </div>

        {activeHeroDrop && (
          <div className="bg-black/60 border border-racing-red/30 rounded-2xl p-4 flex items-center gap-4 shrink-0 shadow-[0_0_25px_rgba(225,6,0,0.15)]">
            <div className="w-12 h-12 rounded-xl bg-racing-red/20 border border-racing-red/50 flex flex-col items-center justify-center font-orbitron text-racing-red font-black">
              <span className="text-[10px] opacity-70">RD</span>
              <span className="text-lg leading-none">{activeHeroDrop.round}</span>
            </div>
            <div>
              <span className="text-[10px] font-orbitron font-bold uppercase tracking-wider text-pit-yellow block">
                {activeHeroDrop.isCurrent ? '● CURRENT DISPATCH' : '▶ NEXT DROP'}
              </span>
              <span className="font-orbitron font-black text-white text-sm block">
                {activeHeroDrop.roastName}
              </span>
              <span className="text-white/50 text-xs font-mono">
                {activeHeroDrop.track} • {activeHeroDrop.dispatchDate}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Featured Current/Next Spotlight */}
      {activeHeroDrop && (
        <div className="mb-10 relative z-10 bg-black/40 border border-white/10 rounded-2xl p-6 md:p-8 hover:border-racing-red/40 transition-colors">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-white/50 text-xs font-mono">
                <MapPin size={14} className="text-racing-red" />
                <span>{activeHeroDrop.location}</span>
                <span>•</span>
                <Flag size={14} className="text-pit-yellow" />
                <span>{activeHeroDrop.countryCode}</span>
              </div>
              <h3 className="font-orbitron text-2xl font-black text-white uppercase italic">
                {activeHeroDrop.roastName}
              </h3>
              <p className="text-white/70 text-xs font-mono leading-relaxed">
                Origin: <strong className="text-white">{activeHeroDrop.beanOrigin}</strong>
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <span className={`px-2.5 py-1 rounded-md text-[10px] font-orbitron font-black uppercase border ${getRoastColor(activeHeroDrop.roastLevel)}`}>
                  {activeHeroDrop.roastLevel}
                </span>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-orbitron font-bold text-white/80 border border-white/10 bg-white/5 flex items-center gap-1">
                  <Mountain size={11} className="text-racing-red" /> {activeHeroDrop.altitude}
                </span>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-orbitron font-bold text-white/80 border border-white/10 bg-white/5 flex items-center gap-1">
                  <Flame size={11} className="text-yellow-400" /> {activeHeroDrop.process}
                </span>
              </div>
            </div>

            {/* Tasting Notes */}
            <div className="space-y-3 lg:border-x lg:border-white/10 lg:px-6">
              <span className="text-[11px] font-orbitron font-black text-white/40 uppercase tracking-wider block">
                SENSORY TELEMETRY & FLAVOR PROFILE
              </span>
              <div className="flex flex-wrap gap-2">
                {activeHeroDrop.tastingNotes.map((note, i) => (
                  <span key={i} className="px-3 py-1.5 rounded-lg bg-racing-red/10 border border-racing-red/30 text-white text-xs font-mono font-medium flex items-center gap-1.5 shadow-[0_0_10px_rgba(225,6,0,0.1)]">
                    <Sparkles size={11} className="text-racing-red" />
                    {note}
                  </span>
                ))}
              </div>
              <span className="text-[11px] text-white/40 font-mono block pt-2">
                Engineered for maximum alertness and sensory clarity during telemetry and qualifying sessions.
              </span>
            </div>

            {/* Timing specs */}
            <div className="space-y-3 bg-white/2 p-5 rounded-xl border border-white/5">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-white/40 flex items-center gap-1.5"><Calendar size={13} /> Dispatch Window:</span>
                <span className="text-white font-bold">{activeHeroDrop.dispatchDate}</span>
              </div>
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-white/40 flex items-center gap-1.5"><Clock size={13} /> Race Weekend:</span>
                <span className="text-racing-red font-bold">{activeHeroDrop.raceStartDate}</span>
              </div>
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-white/40 flex items-center gap-1.5"><CheckCircle2 size={13} /> Paddock Logistics:</span>
                <span className="text-green-400 font-bold">Guaranteed Fresh</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toggle Full Season Schedule */}
      <div className="text-center relative z-10 mb-4">
        <button
          onClick={toggleExpand}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-racing-red/40 text-white text-xs font-orbitron font-bold uppercase tracking-widest transition-all"
        >
          <span>{expanded ? 'Hide Full 24-Race Calendar' : 'View Full 2026 24-Race Schedule'}</span>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* Expanded 24-Race Grid */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden relative z-10"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-6">
              {calendar.map(item => (
                <div
                  key={item.round}
                  className={`p-4 rounded-xl border transition-all ${
                    item.isCurrent
                      ? 'border-racing-red bg-racing-red/10 shadow-[0_0_20px_rgba(225,6,0,0.2)]'
                      : 'border-white/5 bg-black/40 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-orbitron font-bold text-racing-red tracking-wider">
                      ROUND {item.round < 10 ? `0${item.round}` : item.round}
                    </span>
                    <span className="text-[10px] font-mono text-white/40">
                      {item.dispatchDate}
                    </span>
                  </div>
                  <h4 className="font-orbitron font-bold text-white text-sm uppercase mb-1">
                    {item.roastName}
                  </h4>
                  <div className="text-[11px] font-mono text-white/50 mb-2 truncate">
                    {item.raceName} • {item.location}
                  </div>
                  <div className="flex flex-wrap gap-1 mb-3">
                    {item.tastingNotes.slice(0, 2).map((note, i) => (
                      <span key={i} className="text-[9px] font-mono px-2 py-0.5 rounded bg-white/5 text-white/70 border border-white/10">
                        {note}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono border-t border-white/5 pt-2 text-white/40">
                    <span>{item.beanOrigin}</span>
                    <span className={item.roastLevel === 'Dark Downforce' ? 'text-racing-red' : item.roastLevel === 'Medium Apex' ? 'text-yellow-400' : 'text-cyan-400'}>
                      {item.roastLevel.split(' ')[0]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
