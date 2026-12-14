'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Award, Zap, Trophy, Crown, CheckCircle2 } from 'lucide-react';
import { useDriverLoyalty } from '@/context/DriverLoyaltyContext';
import { useSound } from '@/context/SoundContext';

export default function DriverPassportModal() {
  const { 
    driverName, 
    driverNumber, 
    xp, 
    tier, 
    nextTierXp, 
    discountPercentage, 
    trophies, 
    isPassportOpen, 
    closePassport,
    setDriverName,
    setDriverNumber,
    addXp
  } = useDriverLoyalty();

  const { playSound } = useSound();
  const [editing, setEditing] = useState(false);
  const [tempName, setTempName] = useState(driverName);
  const [tempNum, setTempNum] = useState(driverNumber);

  if (!isPassportOpen) return null;

  const progressPercent = Math.min(100, Math.round((xp / nextTierXp) * 100));

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempName) setDriverName(tempName.toUpperCase());
    if (tempNum) setDriverNumber(Number(tempNum));
    setEditing(false);
    playSound('click');
  };

  const getTierColor = () => {
    switch (tier) {
      case 'World Champion': return 'from-amber-400 via-yellow-500 to-amber-600 text-yellow-400 border-yellow-400/50';
      case 'Grand Prix Winner': return 'from-red-600 via-rose-600 to-red-800 text-racing-red border-red-500/50';
      case 'Test Driver': return 'from-cyan-500 via-teal-600 to-blue-700 text-cyan-400 border-cyan-400/50';
      default: return 'from-zinc-600 via-zinc-700 to-zinc-900 text-white/70 border-white/20';
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closePassport}
          className="absolute inset-0 bg-black/85 backdrop-blur-md"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          className="relative w-full max-w-2xl bg-[#08090f] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-[0_0_80px_rgba(0,0,0,0.9)] overflow-hidden space-y-6 max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-racing-red/10 border border-racing-red/30 rounded-xl text-racing-red">
                <Crown size={20} />
              </div>
              <div>
                <span className="text-[10px] font-mono text-white/40 tracking-widest uppercase block">APEX PIT-WALL PASSPORT</span>
                <h2 className="font-orbitron font-black text-lg sm:text-xl text-white tracking-wide uppercase">
                  DRIVER SUPERLICENSE
                </h2>
              </div>
            </div>
            <button
              onClick={closePassport}
              className="p-2 rounded-xl bg-white/5 border border-white/10 text-white/40 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Holographic Passport Card */}
          <div className="relative rounded-2xl p-6 bg-gradient-to-br from-[#151624] via-[#0e0f18] to-[#08080d] border border-white/15 overflow-hidden shadow-2xl space-y-5">
            {/* Background Carbon Weave */}
            <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-20 pointer-events-none" />
            <div className="absolute top-0 right-0 w-48 h-48 bg-racing-red/10 blur-[60px] rounded-full pointer-events-none" />

            {/* Top Bar of Passport */}
            <div className="flex justify-between items-start relative z-10">
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 rounded-full text-[8px] font-orbitron font-black uppercase tracking-widest bg-white/10 border border-white/15 text-white inline-block">
                  APEX CERTIFIED • #XF-2026
                </span>
                <h3 className="font-orbitron font-black text-xl sm:text-2xl text-white tracking-wider uppercase">
                  {driverName}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-racing-red/20 border border-racing-red/40 flex items-center justify-center font-orbitron font-black text-2xl text-white shadow-[0_0_20px_rgba(225,6,0,0.4)]">
                #{driverNumber}
              </div>
            </div>

            {/* Tier & XP Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-10 pt-2">
              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <span className="text-[9px] font-mono text-white/40 uppercase tracking-wider block">Current Superlicense Tier</span>
                <div className="flex items-center gap-2">
                  <Award size={16} className={getTierColor().split(' ')[3]} />
                  <span className="font-orbitron font-black text-sm text-white uppercase">{tier}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <span className="text-[9px] font-mono text-white/40 uppercase tracking-wider block">Grand Prix Driver Perks</span>
                <span className="font-orbitron font-bold text-sm text-green-400">
                  {discountPercentage > 0 ? `${discountPercentage}% OFF ALL ORDERS` : 'Rookie Telemetry Access'}
                </span>
              </div>
            </div>

            {/* XP Progression Bar */}
            <div className="space-y-1.5 relative z-10 pt-1">
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-white/60">{xp} XP EARNED</span>
                <span className="text-racing-red font-bold">{nextTierXp} XP NEXT TIER</span>
              </div>
              <div className="h-2.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/10 p-0.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-racing-red via-red-500 to-amber-400 rounded-full shadow-[0_0_12px_#E10600]"
                />
              </div>
            </div>
          </div>

          {/* Trophy Cabinet Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-orbitron font-bold text-xs text-white uppercase tracking-wider flex items-center gap-2">
                <Trophy size={14} className="text-yellow-400" />
                TROPHY ROOM & ACHIEVEMENTS
              </h4>
              <span className="text-[10px] font-mono text-white/40">
                {trophies.filter(t => t.unlocked).length} / {trophies.length} Unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {trophies.map((trophy) => (
                <div
                  key={trophy.id}
                  className={`p-3.5 rounded-2xl border flex items-start gap-3 transition-all ${
                    trophy.unlocked
                      ? 'bg-amber-500/5 border-amber-500/30 text-white'
                      : 'bg-black/30 border-white/5 text-white/30 opacity-60'
                  }`}
                >
                  <div className="text-2xl shrink-0 p-1.5 rounded-xl bg-white/5">
                    {trophy.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-orbitron font-bold text-xs uppercase tracking-wide text-white truncate">
                        {trophy.title}
                      </span>
                      {trophy.unlocked && <CheckCircle2 size={12} className="text-green-400 shrink-0" />}
                    </div>
                    <p className="text-[9px] font-mono text-white/50 mt-0.5 leading-relaxed">
                      {trophy.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Driver Edit Form / Actions */}
          <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            {editing ? (
              <form onSubmit={handleSaveName} className="flex flex-wrap items-center gap-2 w-full">
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  placeholder="DRIVER NAME"
                  className="bg-black/60 border border-white/20 rounded-xl px-3 py-2 text-xs font-orbitron font-bold uppercase text-white focus:outline-none focus:border-racing-red"
                />
                <input
                  type="number"
                  value={tempNum}
                  onChange={(e) => setTempNum(Number(e.target.value))}
                  placeholder="NO."
                  className="w-16 bg-black/60 border border-white/20 rounded-xl px-3 py-2 text-xs font-orbitron font-bold text-white focus:outline-none focus:border-racing-red"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-racing-red text-white text-xs font-orbitron font-bold rounded-xl"
                >
                  SAVE
                </button>
              </form>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="text-[10px] font-mono text-white/50 hover:text-white underline uppercase"
              >
                Customize Driver Name & Number
              </button>
            )}

            <button
              onClick={() => {
                addXp(120, 'Practice Session Lap');
                playSound('pit-stop');
              }}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-orbitron text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ml-auto transition-all"
            >
              <Zap size={12} className="text-yellow-400" />
              +120 XP Quick Test
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
