'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, QrCode, Download, Share2, Radio, Smartphone } from 'lucide-react';
import { useDriverLoyalty } from '@/context/DriverLoyaltyContext';
import { useSound } from '@/context/SoundContext';
import { triggerHaptic } from '@/lib/haptics';

export default function WalletPassModal() {
  const { isWalletModalOpen, closeWalletModal, activePassData, driverName, driverNumber } = useDriverLoyalty();
  const { playSound } = useSound();

  if (!isWalletModalOpen) return null;

  const pass = activePassData || {
    id: 'GP-2026-XF88',
    title: 'APEX BISTRO VIP LOUNGE PASS',
    type: 'Paddock Bento & Dining Access',
    bay: 'Bay 04 — Pit Lane Fast Track',
    time: 'Race Day • 13:30 CET',
    circuit: 'Monaco Grand Prix • Port Hercule',
    guest: driverName || 'SIR CHARLES LECLERC',
    driverNumber: driverNumber || 16,
    code: 'FIA-PASS-9942-8812'
  };

  const handleDownloadPass = () => {
    playSound('pit-stop');
    triggerHaptic('success');
    
    // Generate text/json pass blob for download
    const passBlob = new Blob([JSON.stringify({
      formatVersion: 1,
      passTypeIdentifier: "pass.com.apexbrews.f1paddock",
      serialNumber: pass.id,
      teamIdentifier: "APEX-F1",
      organizationName: "APEX F1 Grand Prix Hospitality",
      description: pass.title,
      locations: [{ latitude: 43.7347, longitude: 7.4206 }],
      barcode: {
        message: pass.code,
        format: "PKBarcodeFormatQR",
        messageEncoding: "iso-8859-1"
      },
      fields: pass
    }, null, 2)], { type: 'application/json' });

    const url = URL.createObjectURL(passBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pass.id}-Paddock-Pass.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeWalletModal}
          className="absolute inset-0 bg-black/90 backdrop-blur-xl"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 30 }}
          className="relative w-full max-w-sm bg-[#050508] border border-white/15 rounded-3xl p-6 shadow-[0_0_80px_rgba(225,6,0,0.35)] overflow-hidden space-y-6 select-none"
        >
          {/* Header Close */}
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-1.5">
              <Smartphone size={12} className="text-racing-red" />
              DIGITAL WALLET EXTRACTION
            </span>
            <button
              onClick={closeWalletModal}
              className="p-1.5 rounded-full bg-white/5 text-white/40 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          {/* ── AUTHENTIC APPLE / GOOGLE WALLET PASS UI ── */}
          <div className="relative rounded-2xl bg-gradient-to-b from-[#14151f] via-[#0a0b12] to-[#040407] border border-white/20 p-5 shadow-2xl space-y-4 overflow-hidden">
            {/* Top Red Accent Strip */}
            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-racing-red via-red-500 to-amber-400" />

            {/* Header / Brand */}
            <div className="flex justify-between items-start pt-1">
              <div>
                <span className="text-[8px] font-orbitron font-black text-racing-red tracking-widest uppercase block">
                  APEX GRAND PRIX
                </span>
                <h4 className="font-orbitron font-black text-xs text-white uppercase tracking-wider">
                  {pass.title}
                </h4>
              </div>
              <div className="px-2 py-0.5 rounded bg-white/10 text-[9px] font-orbitron font-black text-yellow-400 border border-yellow-400/30">
                #{pass.driverNumber} VIP
              </div>
            </div>

            {/* Coordinates Grid */}
            <div className="grid grid-cols-2 gap-3 py-2 border-y border-white/5 text-[10px] font-mono">
              <div>
                <span className="text-white/40 uppercase text-[8px] block">VIP GUEST</span>
                <span className="font-bold text-white uppercase truncate block">{pass.guest}</span>
              </div>
              <div>
                <span className="text-white/40 uppercase text-[8px] block">PIT BAY / LOCATION</span>
                <span className="font-bold text-green-400 uppercase truncate block">{pass.bay}</span>
              </div>
              <div>
                <span className="text-white/40 uppercase text-[8px] block">TIME & ACCESS</span>
                <span className="font-bold text-white block">{pass.time}</span>
              </div>
              <div>
                <span className="text-white/40 uppercase text-[8px] block">CIRCUIT</span>
                <span className="font-bold text-cyan-400 uppercase truncate block">{pass.circuit}</span>
              </div>
            </div>

            {/* Simulated High-Tech QR Barcode Box */}
            <div className="p-4 rounded-xl bg-white flex flex-col items-center justify-center space-y-2 text-black shadow-inner">
              <QrCode size={110} className="text-black" />
              <span className="font-mono text-[9px] font-black tracking-[0.25em] text-black/80">
                {pass.code}
              </span>
            </div>

            {/* Pass Footer NFC Wave */}
            <div className="flex items-center justify-between text-[8px] font-mono text-white/40 pt-1">
              <span className="flex items-center gap-1">
                <Radio size={10} className="text-racing-red animate-pulse" />
                NFC Tap-to-Redeem Active
              </span>
              <span>PASS ID: {pass.id}</span>
            </div>
          </div>

          {/* Action Buttons: Add to Apple Wallet / Google Pay */}
          <div className="space-y-2">
            <button
              onClick={handleDownloadPass}
              className="w-full py-3.5 rounded-2xl bg-black border border-white/20 hover:border-white text-white font-orbitron text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              <Download size={14} />
              DOWNLOAD DIGITAL WALLET PASS
            </button>

            <button
              onClick={() => {
                playSound('click');
                triggerHaptic('light');
                alert('Wallet Pass link copied to clipboard!');
              }}
              className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white font-mono text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
            >
              <Share2 size={12} />
              Share Telemetry Pass
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
