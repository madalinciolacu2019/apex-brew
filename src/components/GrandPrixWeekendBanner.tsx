'use client';

import React, { useState } from 'react';
import { Clock, ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export default function GrandPrixWeekendBanner() {
  const [visible, setVisible] = useState(true);
  const { language } = useLanguage();

  if (!visible) return null;

  const content = {
    ro: {
      tag: 'WEEKEND GRAND PRIX LIVE • TOMIS 65',
      race: 'MONACO GP • WATCH PARTY CONSTANȚA',
      session: 'START CURSĂ ÎN 03H 24M',
      cta: 'REZERVĂ MASĂ / BENTO',
    },
    en: {
      tag: 'GRAND PRIX LIVE WEEKEND',
      race: 'MONACO GP • PORT HERCULE',
      session: 'RACE PREPARATION IN 03H 24M',
      cta: 'ORDER PADDOCK BENTO',
    },
    it: {
      tag: 'WEEKEND GRAND PRIX LIVE',
      race: 'GP MONACO • PORTO ERCOLE',
      session: 'PREPARAZIONE GARA TRA 03H 24M',
      cta: 'ORDINA BENTO PADDOCK',
    },
    fr: {
      tag: 'WEEK-END GRAND PRIX EN DIRECT',
      race: 'GP DE MONACO • PORT HERCULE',
      session: 'PRÉPARATION COURSE DANS 03H 24M',
      cta: 'COMMANDER BENTO PADDOCK',
    },
  }[language] || {
    tag: 'GRAND PRIX LIVE WEEKEND',
    race: 'MONACO GP • PORT HERCULE',
    session: 'RACE PREPARATION IN 03H 24M',
    cta: 'ORDER PADDOCK BENTO',
  };

  return (
    <div className="relative bg-gradient-to-r from-[#E10600] via-[#990400] to-[#120202] text-white py-2 px-4 shadow-lg overflow-hidden border-b border-white/10 z-30 select-none">
      {/* Carbon Texture */}
      <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-15 pointer-events-none" />

      <div className="max-w-7xl mx-auto flex items-center justify-between gap-1.5 text-xs">
        {/* Live Race Tag */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2 py-0.5 rounded-full bg-black/40 text-yellow-300 border border-yellow-400/40 text-[9px] font-orbitron font-black uppercase tracking-widest flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping inline-block" />
            {content.tag}
          </span>
          <span className="font-orbitron text-[9px] sm:text-xs font-black tracking-wider text-white truncate max-w-[80px] sm:max-w-none">
            {content.race}
          </span>
        </div>

        {/* Live Countdown & Session */}
        <div className="flex items-center gap-2 font-mono text-[10px] text-white/90">
          <Clock size={12} className="text-yellow-300 shrink-0" />
          <span className="truncate">{content.session}</span>
        </div>

        {/* CTA Link & Close */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/restaurant"
            className="px-2 py-0.5 sm:px-3 sm:py-1 rounded-lg sm:rounded-xl bg-white text-black font-orbitron text-[9px] font-black tracking-wider uppercase hover:bg-yellow-400 transition-colors flex items-center gap-1 shadow-md"
          >
            <span>{content.cta}</span>
            <ArrowRight size={10} />
          </Link>
          <button
            onClick={() => setVisible(false)}
            className="text-white/60 hover:text-white p-1"
            aria-label="Close race weekend banner"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
