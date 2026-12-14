'use client';

import React, { useRef } from 'react';
import dynamic from 'next/dynamic';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Utensils, Smartphone, Coffee, Wrench, Flag } from 'lucide-react';
import { useSound } from '@/context/SoundContext';
import Link from 'next/link';

// Dynamically import the fully isolated WebGL/Three.js module bypassing all SSR compile boundaries
const Hero3DWrapper = dynamic(() => import('./Hero3DWrapper'), { ssr: false });

export default function Hero() {
  const { playSound } = useSound();

  const containerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"]
  });

  const backgroundY = useTransform(scrollYProgress, [0, 1], ['0%', '40%']);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [0.3, 0]);
  const textY = useTransform(scrollYProgress, [0, 1], ['0%', '50%']);

  return (
    <section ref={containerRef} className="relative min-h-[92vh] sm:min-h-[100dvh] w-full flex items-center justify-center overflow-hidden bg-[#050508]">
      
      {/* Dynamic Background Noise / Gradient Mesh */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.12),transparent_50%)] pointer-events-none mix-blend-screen" />
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_bottom_left,rgba(255,215,0,0.06),transparent_40%)] pointer-events-none mix-blend-screen" />

      {/* 2D Fallback Layer */}
      <motion.div 
        style={{ y: backgroundY, opacity }}
        className="absolute inset-0 z-0 pointer-events-none"
      >
        <img 
          src="/f1-car-fallback.png" 
          alt="Apex Brews F1 Car" 
          className="absolute inset-0 w-full h-full object-cover saturate-0 brightness-50 transition-all duration-1000"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050508] via-transparent to-[#050508] opacity-80" />
      </motion.div>

      {/* Pure Client-Side Three.js Module Wrapper */}
      <div className="absolute inset-0 z-10 w-full h-full pointer-events-none md:pointer-events-auto">
        <Hero3DWrapper />
      </div>

      {/* Premium Typography & Dual-Action HUD Overlay */}
      <div className="relative z-20 w-full h-full max-w-7xl mx-auto px-4 md:px-12 flex flex-col justify-end pointer-events-none pb-20 sm:pb-28 pt-16 sm:pt-32">
        <motion.div style={{ y: textY }} className="w-full pointer-events-auto grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-end">
          
          {/* Main Title Area (Span 8) */}
          <div className="lg:col-span-12 space-y-4 sm:space-y-6">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
              className="space-y-2.5 sm:space-y-4"
            >
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="w-6 sm:w-8 h-[2px] bg-racing-red" />
                <span className="font-orbitron text-racing-red font-bold tracking-[0.25em] sm:tracking-[0.35em] text-[9px] sm:text-xs uppercase flex items-center gap-2">
                  APEX PIT-WALL COFFEE &amp; SIM HOSPITALITY
                </span>
              </div>
              
              <h1 className="font-orbitron text-3xl sm:text-6xl md:text-7xl lg:text-8xl font-black italic text-white uppercase tracking-tighter leading-[0.95] sm:leading-[0.9]">
                THE APEX OF <br />
                <span className="text-racing-red drop-shadow-[0_0_40px_rgba(225,6,0,0.5)]">
                  MOTORSPORT LUXURY
                </span>
              </h1>
              
              <p className="text-white/60 text-xs md:text-sm max-w-lg font-light tracking-wide leading-relaxed border-l-2 border-racing-red/60 pl-3 sm:pl-4 py-0.5 sm:py-1">
                Where aerodynamic telemetry meets world-class specialty coffee, 25Nm racing simulators, and fast-fine Paddock Bento gastronomy.
              </p>
            </motion.div>

            {/* Dual Primary Call to Actions */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-4 pt-1 sm:pt-2">
                <Link href="/menu" className="w-full sm:w-auto">
                  <button 
                    className="w-full px-3 py-3 sm:px-8 sm:py-4 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron font-black text-[10px] sm:text-xs uppercase tracking-wider sm:tracking-widest shadow-[0_0_35px_rgba(225,6,0,0.5)] transition-all flex items-center justify-center gap-2 group cursor-pointer active:scale-95"
                    onClick={() => playSound('gear-shift')}
                  >
                    <span>ROASTERY</span>
                    <ArrowRight size={12} className="group-hover:translate-x-1.5 transition-transform" />
                  </button>
                </Link>

                <Link href="/restaurant" className="w-full sm:w-auto">
                  <button 
                    className="w-full px-3 py-3 sm:px-8 sm:py-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 hover:border-white/40 text-white font-orbitron font-black text-[10px] sm:text-xs uppercase tracking-wider sm:tracking-widest backdrop-blur-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                    onClick={() => playSound('click')}
                  >
                    <Utensils size={12} className="text-amber-400" />
                    <span>VIP DINING</span>
                  </button>
                </Link>

                <Link href="/phone" className="hidden md:inline-flex">
                  <button 
                    className="px-8 py-4 rounded-xl bg-gradient-to-r from-red-600/20 via-black/40 to-black/80 hover:from-red-600/40 hover:to-black border border-racing-red/60 hover:border-racing-red text-white font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_25px_rgba(225,6,0,0.25)] hover:shadow-[0_0_35px_rgba(225,6,0,0.5)] transition-all items-center gap-2.5 group cursor-pointer"
                    onClick={() => playSound('click')}
                  >
                    <Smartphone size={15} className="text-racing-red group-hover:scale-110 transition-transform" />
                    <span>PHONE SCREEN</span>
                  </button>
                </Link>
              </div>

              {/* Mobile App Quick Hub Cards */}
              <div className="grid grid-cols-3 gap-2 pt-1 sm:hidden w-full">
                <Link 
                  href="/menu" 
                  onClick={() => playSound('click')}
                  className="p-2 rounded-xl bg-black/60 border border-white/10 flex flex-col items-center text-center gap-1 active:scale-95 transition-all shadow-md"
                >
                  <Coffee size={15} className="text-amber-400" />
                  <span className="text-[8px] font-orbitron font-bold text-white uppercase">Coffee</span>
                </Link>
                <Link 
                  href="/restaurant" 
                  onClick={() => playSound('click')}
                  className="p-2 rounded-xl bg-black/60 border border-white/10 flex flex-col items-center text-center gap-1 active:scale-95 transition-all shadow-md"
                >
                  <Utensils size={15} className="text-yellow-400" />
                  <span className="text-[8px] font-orbitron font-bold text-white uppercase">Dining</span>
                </Link>
                <Link 
                  href="/pit-stop/simulator" 
                  onClick={() => playSound('click')}
                  className="p-2 rounded-xl bg-black/60 border border-white/10 flex flex-col items-center text-center gap-1 active:scale-95 transition-all shadow-md"
                >
                  <Flag size={15} className="text-racing-red" />
                  <span className="text-[8px] font-orbitron font-bold text-white uppercase">Pit Stop</span>
                </Link>
              </div>
            </motion.div>
          </div>

        </motion.div>
      </div>

    </section>
  );
}
