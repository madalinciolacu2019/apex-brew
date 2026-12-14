'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Flame, CheckCircle2, Mail, User, ArrowRight, Copy, Check } from 'lucide-react';
import { useSound } from '@/context/SoundContext';
import { triggerHaptic } from '@/lib/haptics';
import { useDriverLoyalty } from '@/context/DriverLoyaltyContext';

export default function VipWaitlistModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [favoriteTeam, setFavoriteTeam] = useState('Rosso Corsa Aero');
  const [preferredRoast, setPreferredRoast] = useState('Monza High-Torque Dark');
  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  const { playSound } = useSound();
  const { addXp, openWalletModal } = useDriverLoyalty();

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-vip-waitlist', handleOpen);
    return () => window.removeEventListener('open-vip-waitlist', handleOpen);
  }, []);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    playSound('gear-shift');
    triggerHaptic('medium');

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, favoriteTeam, preferredRoast })
      });

      const data = await res.json();
      if (data.success) {
        playSound('pit-stop');
        triggerHaptic('success');
        addXp(250, 'Joined Founding Driver Club');
        setSuccessData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (successData?.discountCode) {
      navigator.clipboard.writeText(successData.discountCode);
      setCopied(true);
      playSound('click');
      triggerHaptic('light');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsOpen(false)}
          className="absolute inset-0 bg-black/90 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 25 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 25 }}
          className="relative w-full max-w-lg bg-[#07080d] border border-racing-red/30 rounded-3xl p-6 sm:p-8 shadow-[0_0_80px_rgba(225,6,0,0.35)] overflow-hidden space-y-6 select-none"
        >
          {/* Background Ambient Glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-racing-red/15 blur-[80px] rounded-full pointer-events-none" />

          {/* Header */}
          <div className="flex justify-between items-start border-b border-white/10 pb-4 relative z-10">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-racing-red/10 border border-racing-red/30 text-racing-red text-[9px] font-orbitron font-black uppercase tracking-widest mb-1.5">
                <Flame size={12} /> FOUNDING DRIVER BATCH • LIMITED 500 SLOTS
              </div>
              <h3 className="font-orbitron font-black text-xl sm:text-2xl text-white uppercase tracking-wide">
                APEX VIP EARLY ACCESS
              </h3>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 rounded-xl bg-white/5 text-white/40 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>

          {!successData ? (
            <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
              <p className="text-white/60 text-xs font-mono leading-relaxed">
                Join the exclusive pre-launch roster. Get <span className="text-yellow-400 font-bold">20% off your first roast</span>, instant +250 Superlicense XP, and priority Paddock Bento trackside delivery.
              </p>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-orbitron font-bold text-white/70 uppercase">
                    Your Full Name
                  </label>
                  <div className="relative">
                    <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex Rossi"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-racing-red"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-orbitron font-bold text-white/70 uppercase">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
                    <input
                      type="email"
                      required
                      placeholder="alex@grandprix.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-racing-red"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-orbitron font-bold text-white/70 uppercase">
                      Favorite F1 Team
                    </label>
                    <select
                      value={favoriteTeam}
                      onChange={(e) => setFavoriteTeam(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-racing-red"
                    >
                      <option value="Rosso Corsa Aero">Rosso Corsa Aero</option>
                      <option value="Silver-Teal Telemetry">Silver-Teal Telemetry</option>
                      <option value="Midnight Downforce">Midnight Downforce</option>
                      <option value="Papaya Slipstream">Papaya Slipstream</option>
                      <option value="British Racing Green">British Racing Green</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-orbitron font-bold text-white/70 uppercase">
                      Preferred Roast
                    </label>
                    <select
                      value={preferredRoast}
                      onChange={(e) => setPreferredRoast(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-racing-red"
                    >
                      <option value="Monza Dark Roast">Monza High-Torque Dark</option>
                      <option value="Silverstone Apex Medium">Silverstone Apex Medium</option>
                      <option value="Suzuka Nitro Light">Suzuka Nitro Citrus Light</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-racing-red via-red-600 to-amber-500 hover:opacity-90 text-white font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_30px_rgba(225,6,0,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {loading ? 'CALIBRATING TELEMETRY...' : 'CLAIM FOUNDING DRIVER PASS (-20%)'}
                <ArrowRight size={14} />
              </button>
            </form>
          ) : (
            /* ── SUCCESS CONFIRMATION STATE ── */
            <div className="space-y-5 text-center py-2 relative z-10">
              <div className="w-16 h-16 rounded-2xl bg-green-500/10 border border-green-500/40 text-green-400 mx-auto flex items-center justify-center">
                <CheckCircle2 size={36} />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest block">
                  TELEMETRY ACCESS GRANTED
                </span>
                <h4 className="font-orbitron font-black text-2xl text-white uppercase tracking-wider">
                  {successData.founderId}
                </h4>
                <p className="text-white/60 text-xs font-mono">
                  Welcome to the APEX Pit-Wall Club, {name || 'Driver'}!
                </p>
              </div>

              {/* Promo Coupon Box */}
              <div className="p-4 rounded-2xl bg-black/60 border border-yellow-400/30 flex items-center justify-between">
                <div className="text-left">
                  <span className="text-[8px] font-mono text-white/40 uppercase block">20% Promo Code</span>
                  <span className="font-orbitron font-black text-base text-yellow-400 tracking-wider">
                    {successData.discountCode}
                  </span>
                </div>
                <button
                  onClick={handleCopyCode}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-mono flex items-center gap-1.5 transition-colors"
                >
                  {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    openWalletModal({
                      id: successData.founderId,
                      title: 'APEX FOUNDING DRIVER PASS',
                      type: 'Founding Member Access',
                      bay: 'VIP Early Access Stream',
                      time: 'Season 2026',
                      circuit: 'Global Telemetry Network',
                      guest: name || 'VIP Founding Driver',
                      code: successData.discountCode
                    });
                  }}
                  className="w-full py-3 bg-racing-red text-white font-orbitron text-xs font-black uppercase tracking-wider rounded-xl shadow-lg"
                >
                  VIEW DIGITAL WALLET PASS
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
