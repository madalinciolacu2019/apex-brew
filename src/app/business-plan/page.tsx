'use client';

import React, { useState, useId } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  FileText,
  Printer,
  Download,
  Globe,
  DollarSign,
  TrendingUp,
  MapPin,
  Coffee,
  Cpu,
  ShieldAlert,
  Rocket,
  CalendarCheck,
  CheckCircle2,
  Sliders,
  ArrowUpRight,
  Building2,
  Award,
  Layers,
} from 'lucide-react';
import { useLanguage, EUR_TO_RON_RATE } from '@/context/LanguageContext';
import { useSound } from '@/context/SoundContext';

type PlanLang = 'en' | 'ro';

const BOM_ITEMS = [
  {
    id: 'bar',
    eur: 4800,
    en: {
      cat: '1. Bar & Interior Rebrand',
      desc: '3M Forged Carbon wrap on existing bar, Carbon Matte (#121318) walls, LED neon circuit silhouettes & aluminum QR table plaques (T1–T6)',
    },
    ro: {
      cat: '1. Rebranding Bar & Interior',
      desc: 'Colantare bar existent în 3M Forged Carbon, pereți Carbon Mat (#121318), siluete circuite LED neon & plăcuțe QR aluminiu mese (T1–T6)',
    },
  },
  {
    id: 'sims',
    eur: 11500,
    en: {
      cat: '2. Engineering Sim Bay (2× Rigs)',
      desc: '2× Complete F1 Simulators (Formula chassis, 25Nm Direct-Drive wheelbases, Load-Cell pedals, 49" OLED curved displays, RTX 4080 PCs)',
    },
    ro: {
      cat: '2. Bay Simulatoare F1 (2× Posturi)',
      desc: '2× Simulatoare F1 complete (șasiu Formula, Direct-Drive 25Nm, pedale Load-Cell, monitoare curbate OLED 49", PC-uri RTX 4080)',
    },
  },
  {
    id: 'tvs',
    eur: 3800,
    en: {
      cat: '3. Telemetry & Race Displays',
      desc: '2× 55" 4K overhead bar telemetry kiosks (/storefront-telemetry) + 1× 85" QLED Lounge display + 1× 65" Covered Terrace TV',
    },
    ro: {
      cat: '3. Ecrane Telemetrie & Transmisiuni',
      desc: '2× TV 55" 4K telemetrie deasupra barului (/storefront-telemetry) + 1× TV 85" QLED Lounge + 1× TV 65" Terasa Acoperită',
    },
  },
  {
    id: 'terraces',
    eur: 3500,
    en: {
      cat: '4. Dual Terraces (75 sqm)',
      desc: 'Carbon & Racing Red awnings/umbrellas, FIA red-white kerbs, outdoor asphalt-grey carpeting & directional audio on Bd. Tomis 65',
    },
    ro: {
      cat: '4. Cele 2 Terase (75 mp)',
      desc: 'Copertine/umbrele Carbon & Racing Red, borduri FIA roșu-alb, covor outdoor gri-asfalt & sonorizare direcțională pe Bd. Tomis 65',
    },
  },
  {
    id: 'bento',
    eur: 2200,
    en: {
      cat: '5. Garage Ventless Bento Prep',
      desc: 'High-speed catalytic ventless oven (no heavy hood ductwork required) + initial batch of 1,000 thermal Paddock Bento boxes',
    },
    ro: {
      cat: '5. Stație Bento Ventless (Fără Hotă)',
      desc: 'Cuptor rapid ventless catalitic (fără tubulatură grea de evacuare) + primul lot de 1.000 cutii termoizolante Paddock Bento',
    },
  },
  {
    id: 'pos',
    eur: 1000,
    en: {
      cat: '6. ANAF Fiscal POS & KDS',
      desc: 'ANAF-connected fiscal register (Datecs/Tremol), 80mm thermal bar printer, 2D QR pass scanner & barista KDS tablet',
    },
    ro: {
      cat: '6. POS Fiscal ANAF & KDS Bar',
      desc: 'Casă de marcat fiscală conectată ANAF (Datecs/Tremol), imprimantă termică 80mm, scanner QR 2D & tabletă KDS barista',
    },
  },
];

const ZONES = [
  {
    sqm: 35,
    en: {
      name: '1. Seasonal Pedestrian Terrace (Bd. Tomis 65)',
      role: 'Tables TS1–TS4 + weekend mobile F1 simulator for "Fastest Lap of Tomis" pedestrian street challenges.',
    },
    ro: {
      name: '1. Terasa Pietonală Sezonieră (Bd. Tomis 65)',
      role: 'Mesele TS1–TS4 + simulator mobil în weekendurile pietonale pentru competiția stradală „Fastest Lap of Tomis”.',
    },
  },
  {
    sqm: 40,
    en: {
      name: '2. Covered Pit-Wall Terrace (Year-Round)',
      role: 'Retractable glass enclosure, infrared heaters, tables TP1–TP4 & 65" 4K outdoor race screen.',
    },
    ro: {
      name: '2. Terasa Acoperită Pit-Wall (Permanentă)',
      role: 'Sticlă retractabilă, încălzitoare cu infraroșu, mesele TP1–TP4 & ecran exterior 65" 4K pentru curse.',
    },
  },
  {
    sqm: 55,
    en: {
      name: '3. Interior Grandstand Lounge',
      role: 'Carbon Matte (#121318) seating, aluminum QR table plaques (T1–T6) & flagship 85" QLED broadcast screen.',
    },
    ro: {
      name: '3. Lounge Interior Grandstand',
      role: 'Design Carbon Mat (#121318), plăcuțe QR din aluminiu (T1–T6) & ecran principal 85" QLED pentru Grand Prix.',
    },
  },
  {
    sqm: 25,
    en: {
      name: '4. Existing Pit-Wall Espresso Bar',
      role: 'Pre-installed water, RO filtration, floor drains & 380V 3-phase power wrapped in 3M Forged Carbon + 2× 55" telemetry TVs.',
    },
    ro: {
      name: '4. Barul Espresso Pit-Wall (Existent)',
      role: 'Racord apă, osmoză inversă, scurgeri și curent trifazic 380V deja instalate, colantat 3M Forged Carbon + 2× TV 55" telemetrie.',
    },
  },
  {
    sqm: 18,
    en: {
      name: '5. Garage Ventless Bento Prep',
      role: 'Food-grade stainless steel DSVSA station with ventless high-speed ovens for 3-course hot Paddock Bentos.',
    },
    ro: {
      name: '5. Bucătărie Rapidă Garage Bento',
      role: 'Zonă inox conformă DSVSA/DSP dotată cu cuptoare ventless de mare viteză pentru cutiile calde Paddock Bento.',
    },
  },
  {
    sqm: 12,
    en: {
      name: '6. DRS Fast-Track Pickup Lane',
      role: 'Green LED-guided commuter lane delivering mobile pre-ordered espressos via QR scan in under 60 seconds.',
    },
    ro: {
      name: '6. Culoar Rapid DRS Fast-Track',
      role: 'Culoar ghidat LED verde pentru ridicarea comenzilor mobile pe bază de cod QR în mai puțin de 60 de secunde.',
    },
  },
  {
    sqm: 20,
    en: {
      name: '7. Engineering Simulator Bay',
      role: 'STC 55+ acoustic panels housing SIM-1 & SIM-2 (25Nm Direct-Drive cockpits) synced to live cafe leaderboards.',
    },
    ro: {
      name: '7. Engineering Simulator Bay',
      role: 'Panouri fonoabsorbante STC 55+ cu SIM-1 & SIM-2 (cockpituri Direct-Drive 25Nm) conectate la clasamentul live.',
    },
  },
  {
    sqm: 15,
    en: {
      name: '8. VIP Paddock Suite (Code 1950)',
      role: 'Private Alcantara & smart-glass suite for corporate team-building, private meetings & Sunday GP buyouts.',
    },
    ro: {
      name: '8. Separeu VIP Paddock (Cod 1950)',
      role: 'Separeu privat cu Alcantara și sticlă smart pentru ședințe corporate, grupuri VIP și pachete duminicale de Grand Prix.',
    },
  },
];

const UNIT_ECONOMICS = [
  {
    priceEur: 5.2,
    cogsEur: 1.15,
    margin: '77.9%',
    en: { item: 'Specialty Coffee (Avg Cup)', note: 'SCA 88+ beans, milk, cup, RO water' },
    ro: { item: 'Cafea de Specialitate (Medie/Ceașcă)', note: 'Boabe SCA 88+, lapte, pahar, apă RO' },
  },
  {
    priceEur: 18.0,
    cogsEur: 1.4,
    margin: '92.2%',
    en: { item: 'F1 Simulator Stint (30 min)', note: 'Electricity + rig wear reserve' },
    ro: { item: 'Sesiune Simulator F1 (30 min)', note: 'Curent electric + fond uzură echipament' },
  },
  {
    priceEur: 22.0,
    cogsEur: 7.5,
    margin: '66.0%',
    en: { item: 'D2C Roast Bag / 3D Blend (250g)', note: 'White-label roast + nitrogen valve bag' },
    ro: { item: 'Pungă Cafea D2C / Blend 3D (250g)', note: 'Prăjire white-label + ambalaj cu azot' },
  },
  {
    priceEur: 38.0,
    cogsEur: 11.2,
    margin: '70.5%',
    en: { item: 'Paddock Bento Box (3-Course)', note: 'Ventless prep + insulated carbon box' },
    ro: { item: 'Cutie Paddock Bento (3 Feluri)', note: 'Preparare ventless + cutie termo carbon' },
  },
  {
    priceEur: 49.99,
    cogsEur: 12.5,
    margin: '75.0%',
    en: { item: 'GP Calendar Subscription (/mo)', note: '€18 CAC → 35-day payback period' },
    ro: { item: 'Abonament GP Calendar (/lună)', note: 'CAC €18 → amortizare în 35 zile' },
  },
];

const YEARLY_FORECAST = [
  {
    yearEn: 'Year 1 (Constanța + D2C Launch)',
    yearRo: 'Anul 1 (Lansare Constanța + D2C)',
    subs: '650',
    venuesEn: '1 (Bd. Tomis 65)',
    venuesRo: '1 (Bd. Tomis 65)',
    d2cEur: 165000,
    venueEur: 515000,
    totalEur: 680000,
    ebitdaEur: 195000,
    ebitdaPct: '28.7%',
  },
  {
    yearEn: 'Year 2 (Scale + GP Pop-Ups)',
    yearRo: 'Anul 2 (Scalare + Pop-Up GP)',
    subs: '2,200',
    venuesEn: '1 + EU GP Pop-Ups',
    venuesRo: '1 + Pop-Up-uri GP',
    d2cEur: 840000,
    venueEur: 810000,
    totalEur: 1650000,
    ebitdaEur: 510000,
    ebitdaPct: '30.9%',
  },
  {
    yearEn: 'Year 3 (2nd Flagship + EU Scale)',
    yearRo: 'Anul 3 (Flagship #2 București + UE)',
    subs: '5,200',
    venuesEn: '2 (+ Bucharest 450m²)',
    venuesRo: '2 (+ București 450m²)',
    d2cEur: 1920000,
    venueEur: 1500000,
    totalEur: 3420000,
    ebitdaEur: 1120000,
    ebitdaPct: '32.7%',
  },
];

export default function BusinessPlanPage() {
  const { language, setLanguage, currency, setCurrency } = useLanguage();
  const { playSound } = useSound();
  const prefersReducedMotion = useReducedMotion();

  const planLang: PlanLang = language === 'ro' ? 'ro' : 'en';
  const isRo = planLang === 'ro';

  // Unique IDs for accessible table regions
  const marketTableId = useId();
  const zonesTableId = useId();
  const unitTableId = useId();
  const capexTableId = useId();
  const pnlTableId = useId();
  const forecastTableId = useId();
  const riskTableId = useId();

  // Interactive Constanța + D2C Payback Simulator State
  const [dailyCups, setDailyCups] = useState(140);
  const [dailyBentos, setDailyBentos] = useState(38);
  const [simUtilization, setSimUtilization] = useState(50);
  const [monthlyRentEur, setMonthlyRentEur] = useState(3500);
  const [d2cSubscribers, setD2cSubscribers] = useState(250);

  // Format currency dynamically in EUR or RON
  const fmtMoney = (eur: number, decimals = 0): string => {
    if (currency === 'RON') {
      const ron = eur * EUR_TO_RON_RATE;
      return `${ron.toLocaleString('ro-RO', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })} RON`;
    }
    return `€${eur.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
  };

  // Simulator Math (Monthly)
  const monthlyCoffeeRevEur = dailyCups * 4.8 * 30;
  const monthlyFoodRevEur = dailyBentos * 18.0 * 30;
  const monthlySimRevEur = (simUtilization / 100) * 9000; // 100% util = €9,000/mo across 2 rigs
  const monthlyEventsEur = 3600;
  const monthlyD2cRevEur = d2cSubscribers * 35.0;

  const totalMonthlyRevEur =
    monthlyCoffeeRevEur +
    monthlyFoodRevEur +
    monthlySimRevEur +
    monthlyEventsEur +
    monthlyD2cRevEur;

  const grossProfitEur = totalMonthlyRevEur * 0.7; // 70% blended gross profit
  const fixedOpexEur = monthlyRentEur + 8400 + 1550 + 1800 + d2cSubscribers * 2.5;
  const monthlyEbitdaEur = grossProfitEur - fixedOpexEur;
  const ebitdaMarginPct = totalMonthlyRevEur > 0 ? (monthlyEbitdaEur / totalMonthlyRevEur) * 100 : 0;

  const turnkeyCapexEur = 26800;
  const workingCapEur = 11200;
  const allInLaunchEur = turnkeyCapexEur + workingCapEur; // €38,000
  const paybackMonths = monthlyEbitdaEur > 0 ? allInLaunchEur / monthlyEbitdaEur : 99;

  const handleSetLang = (next: PlanLang) => {
    playSound('click');
    setLanguage(next);
  };

  const handleSetCurr = (next: 'EUR' | 'RON') => {
    playSound('click');
    setCurrency(next);
  };

  const handlePrint = () => {
    playSound('pit-stop');
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleDownloadMarkdown = () => {
    playSound('gear-shift');
    const title = isRo
      ? '# APEX BREWS (Coffee × F1) — Plan de Afaceri Master (Constanța & Omnichannel D2C)\n\n'
      : '# APEX BREWS (Coffee × F1) — Master Business Plan (Constanța & Omnichannel D2C)\n\n';
    const summary = isRo
      ? `Locație Fizică: Bd. Tomis nr. 65, Constanța (220 mp, 8 zone)\nCAPEX Rebranding & 2 Simulatoare F1: ${fmtMoney(turnkeyCapexEur)} | Buget Total Lansare (cu capital de lucru): ${fmtMoney(allInLaunchEur)}\nVenit Lunar Simulat: ${fmtMoney(Math.round(totalMonthlyRevEur))} | EBITDA Lunară Estimată: ${fmtMoney(Math.round(monthlyEbitdaEur))} (${ebitdaMarginPct.toFixed(1)}%)\nPerioadă Estimată de Amortizare: ${paybackMonths < 50 ? `${paybackMonths.toFixed(1)} luni` : 'N/A'}\n`
      : `Physical Flagship: Bd. Tomis nr. 65, Constanța, Romania (220 sqm, 8 zones)\nTurnkey Fit-Out & 2 F1 Simulators CAPEX: ${fmtMoney(turnkeyCapexEur)} | All-In Launch Budget (incl. working capital): ${fmtMoney(allInLaunchEur)}\nSimulated Monthly Revenue: ${fmtMoney(Math.round(totalMonthlyRevEur))} | Est. Monthly EBITDA: ${fmtMoney(Math.round(monthlyEbitdaEur))} (${ebitdaMarginPct.toFixed(1)}%)\nEstimated Payback Period: ${paybackMonths < 50 ? `${paybackMonths.toFixed(1)} months` : 'N/A'}\n`;

    const bomLines = BOM_ITEMS.map(
      (b) => `- ${b[planLang].cat}: ${fmtMoney(b.eur)} — ${b[planLang].desc}`
    ).join('\n');

    const unitLines = UNIT_ECONOMICS.map(
      (u) =>
        `- ${u[planLang].item}: ${fmtMoney(u.priceEur, 2)} | COGS ${fmtMoney(u.cogsEur, 2)} | Margin ${u.margin}`
    ).join('\n');

    const mdContent = `${title}${summary}\n## CAPEX Breakdown (Bd. Tomis nr. 65)\n${bomLines}\n\n## Unit Economics\n${unitLines}\n`;
    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `APEX-Brews-Business-Plan-${planLang.toUpperCase()}-${currency}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const navSections = [
    { href: '#executive-summary', labelEn: '01. Summary', labelRo: '01. Rezumat' },
    { href: '#market', labelEn: '02. Market', labelRo: '02. Piață' },
    { href: '#tomis65', labelEn: '03. Tomis 65 Venue', labelRo: '03. Spațiu Tomis 65' },
    { href: '#unit-economics', labelEn: '04. Revenue & Margins', labelRo: '04. Venituri & Marje' },
    { href: '#financials', labelEn: '05. CAPEX & P&L', labelRo: '05. Buget & P&L' },
    { href: '#simulator', labelEn: '06. Payback Sim', labelRo: '06. Simulator ROI' },
    { href: '#forecast', labelEn: '07. 3-Yr Forecast', labelRo: '07. Proiecție 3 Ani' },
    { href: '#gtm-risks', labelEn: '08. GTM & Risks', labelRo: '08. Lansare & Riscuri' },
  ];

  return (
    <main className="min-h-screen bg-[#050508] text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8 relative overflow-x-hidden">
      {/* Ambient Motorsport Lighting (Hidden in Print) */}
      <div className="no-print absolute top-0 right-0 w-[45vw] h-[45vw] bg-racing-red/10 blur-[170px] rounded-full pointer-events-none" />
      <div className="no-print absolute top-1/3 left-0 w-[40vw] h-[40vw] bg-cyan-500/5 blur-[160px] rounded-full pointer-events-none" />

      <div className="max-w-6xl mx-auto space-y-10 relative z-10 investor-memo-sheet">
        {/* ── STICKY CONTROL BAR (EN/RO + EUR/RON + PRINT) ── */}
        <div className="no-print glass rounded-3xl border border-white/15 bg-[#0a0b12]/90 backdrop-blur-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xl">
          <div className="flex flex-wrap items-center gap-3">
            {/* EN / RO Toggle */}
            <div
              role="group"
              aria-label={isRo ? 'Selectează limba planului' : 'Select business plan language'}
              className="inline-flex items-center p-1 rounded-2xl bg-black/80 border border-white/10"
            >
              <button
                type="button"
                aria-pressed={planLang === 'en'}
                onClick={() => handleSetLang('en')}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                  planLang === 'en'
                    ? 'bg-racing-red text-white border border-white/40 shadow-[0_0_15px_rgba(225,6,0,0.4)]'
                    : 'text-white/60 hover:text-white border border-transparent'
                }`}
              >
                <Globe size={14} />
                <span>EN</span>
              </button>
              <button
                type="button"
                aria-pressed={planLang === 'ro'}
                onClick={() => handleSetLang('ro')}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                  planLang === 'ro'
                    ? 'bg-racing-red text-white border border-white/40 shadow-[0_0_15px_rgba(225,6,0,0.4)]'
                    : 'text-white/60 hover:text-white border border-transparent'
                }`}
              >
                <Globe size={14} />
                <span>RO</span>
              </button>
            </div>

            {/* EUR / RON Toggle */}
            <div
              role="group"
              aria-label={isRo ? 'Selectează moneda' : 'Select display currency'}
              className="inline-flex items-center p-1 rounded-2xl bg-black/80 border border-white/10"
            >
              <button
                type="button"
                aria-pressed={currency === 'EUR'}
                onClick={() => handleSetCurr('EUR')}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 ${
                  currency === 'EUR'
                    ? 'bg-amber-400 text-black border border-white font-black shadow-md'
                    : 'text-white/60 hover:text-white border border-transparent'
                }`}
              >
                <DollarSign size={14} />
                <span>EUR (€)</span>
              </button>
              <button
                type="button"
                aria-pressed={currency === 'RON'}
                onClick={() => handleSetCurr('RON')}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 ${
                  currency === 'RON'
                    ? 'bg-amber-400 text-black border border-white font-black shadow-md'
                    : 'text-white/60 hover:text-white border border-transparent'
                }`}
              >
                <span>RON (Lei)</span>
              </button>
            </div>

            <span className="text-[11px] font-mono text-white/45 hidden sm:inline">
              1 EUR = {EUR_TO_RON_RATE} RON
            </span>
          </div>

          {/* Export & Related Route Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/cafe-design"
              onClick={() => playSound('click')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-orbitron text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
            >
              <MapPin size={14} className="text-cyan-400" />
              <span>{isRo ? 'Schiță CAD Tomis 65' : 'Tomis 65 CAD Blueprint'}</span>
            </Link>

            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-orbitron text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download size={14} className="text-amber-400" />
              <span>{isRo ? 'Descarcă .MD' : 'Export .MD'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-racing-red hover:bg-red-600 text-white font-orbitron text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-[0_0_25px_rgba(225,6,0,0.35)] transition-all cursor-pointer"
            >
              <Printer size={15} />
              <span>{isRo ? 'Printează / Salvează PDF A4' : 'Print / Save A4 PDF'}</span>
            </button>
          </div>
        </div>

        {/* ── SECTION JUMP NAVIGATION (Standard <nav>, hidden in print) ── */}
        <nav
          aria-label={isRo ? 'Cuprins plan de afaceri' : 'Business plan sections'}
          className="no-print flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none"
        >
          {navSections.map((sec) => (
            <a
              key={sec.href}
              href={sec.href}
              onClick={() => playSound('click')}
              className="flex-none min-h-[40px] px-3.5 py-2 rounded-full bg-white/[0.04] hover:bg-racing-red/20 border border-white/10 hover:border-racing-red/50 font-orbitron text-[10px] font-bold uppercase tracking-widest text-white/75 hover:text-white transition-colors flex items-center"
            >
              {isRo ? sec.labelRo : sec.labelEn}
            </a>
          ))}
        </nav>

        {/* ── DOCUMENT MASTHEAD ── */}
        <motion.section
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          className="glass rounded-3xl border border-white/15 bg-gradient-to-br from-[#10121d] via-[#090a10] to-black p-6 sm:p-10 space-y-6 print-avoid-break"
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-white/15 pb-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-racing-red/15 border border-racing-red/40 text-racing-red text-[10px] font-orbitron font-black uppercase tracking-widest">
                <FileText size={12} />
                <span>
                  {isRo
                    ? 'PLAN DE AFACERI MASTER • BANCABIL & INVESTITORI'
                    : 'MASTER BUSINESS PLAN • BANK & INVESTOR GRADE'}
                </span>
              </div>
              <h1 className="font-orbitron text-3xl sm:text-5xl font-black italic uppercase tracking-tight text-white">
                APEX <span className="text-racing-red">BREWS</span> (COFFEE × F1)
              </h1>
              <p className="text-white/65 text-sm sm:text-base max-w-3xl leading-relaxed">
                {isRo
                  ? 'Ecosistem hibrid de cafea de specialitate SCA 88+, simulatoare profesionale Formula 1, gastronomie rapidă Paddock Bento (Bd. Tomis nr. 65, Constanța) și abonamente recurente D2C.'
                  : 'Hybrid specialty coffee roastery (SCA 88+), Direct-Drive F1 simulator lounge, fast-fine Paddock Bento venue (Bd. Tomis nr. 65, Constanța), and recurring D2C telemetry subscription platform.'}
              </p>
            </div>

            <div className="text-left md:text-right font-mono text-xs space-y-1 shrink-0">
              <div className="px-3 py-1 rounded bg-racing-red text-white font-orbitron font-black text-[10px] uppercase tracking-widest inline-block">
                {isRo ? 'EDIȚIA NOIEMBRIE 2026' : 'NOVEMBER 2026 EDITION'}
              </div>
              <div className="text-white/60 block">Bd. Tomis nr. 65, Constanța, RO</div>
              <div className="text-cyan-400 font-bold block">
                {isRo ? 'Monedă activă:' : 'Active Currency:'} {currency}
              </div>
            </div>
          </div>

          {/* 4 Headline KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: isRo ? 'CAPEX Conversie Tomis 65' : 'Tomis 65 Turnkey CAPEX',
                value: fmtMoney(turnkeyCapexEur),
                sub: isRo
                  ? 'Bar carbon, 2× Sim F1, 4× TV, cuptor ventless'
                  : 'Carbon bar, 2× F1 Sims, 4× TVs, ventless oven',
                color: 'text-green-400',
                icon: Building2,
              },
              {
                label: isRo ? 'Buget Total Lansare Locală' : 'All-In Local Launch',
                value: fmtMoney(allInLaunchEur),
                sub: isRo
                  ? 'Include stoc inițial, avize & rezervă 2 luni'
                  : 'Includes initial stock, permits & 2-mo buffer',
                color: 'text-cyan-400',
                icon: Rocket,
              },
              {
                label: isRo ? 'Marjă Brută Medie' : 'Blended Gross Margin',
                value: '68.0% – 71.0%',
                sub: isRo
                  ? 'Cafea 78% • Bento 70.5% • Sim 92% • Sub 75%'
                  : 'Coffee 78% • Bento 70.5% • Sim 92% • Sub 75%',
                color: 'text-amber-400',
                icon: TrendingUp,
              },
              {
                label: isRo ? 'Amortizare Estimată (Base)' : 'Est. Payback (Base Case)',
                value: isRo ? '2.5 – 5.5 Luni' : '2.5 – 5.5 Months',
                sub: isRo
                  ? 'Conversie rapidă în 14–21 zile fără șantier greu'
                  : '14–21 day rapid fit-out with zero heavy works',
                color: 'text-racing-red',
                icon: Award,
              },
            ].map((kpi, idx) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2 print-avoid-break"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-orbitron text-[10px] font-bold uppercase tracking-widest text-white/50">
                      {kpi.label}
                    </span>
                    <Icon size={16} className={kpi.color} />
                  </div>
                  <div className={`font-orbitron text-2xl font-black ${kpi.color}`}>{kpi.value}</div>
                  <p className="text-[11px] font-mono text-white/50 leading-snug">{kpi.sub}</p>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* ── 01. EXECUTIVE SUMMARY & DUAL-ENGINE THESIS ── */}
        <section
          id="executive-summary"
          className="glass rounded-3xl border border-white/10 bg-black/70 p-6 sm:p-10 space-y-5 scroll-mt-28 print-avoid-break"
        >
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
            <span className="px-2.5 py-1 rounded-lg bg-racing-red/20 border border-racing-red/40 font-orbitron font-black text-xs text-racing-red">
              01
            </span>
            <h2 className="font-orbitron text-xl sm:text-2xl font-black text-white uppercase">
              {isRo ? 'Rezumat Executiv & Teza de Investiție' : 'Executive Summary & Investment Thesis'}
            </h2>
          </div>

          <p className="text-sm sm:text-base text-white/80 leading-relaxed">
            {isRo
              ? 'Formula 1 a depășit 500 de milioane de fani la nivel global, având unul dintre cele mai tinere, digitale și solvabile publicuri din sportul mondial. În timp ce fanii cheltuiesc miliarde pe produse statice (șepci, tricouri), lipsește un ritual zilnic de consum premium și un hub fizic dedicat celor 24 de weekenduri de cursă pe an. APEX BREWS rezolvă această oportunitate printr-un model cu două motoare:'
              : 'Formula 1 has surpassed 500 million global fans with one of the youngest, most affluent, tech-savvy demographics in sports. While fans spend billions annually on low-frequency apparel, they lack a daily specialty consumption ritual and a dedicated physical hub for the 24 Grand Prix weekends each year. APEX BREWS captures this gap via a dual-engine model:'}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
              <h3 className="font-orbitron text-sm font-black text-cyan-400 uppercase">
                {isRo
                  ? 'Motorul 1 — Flagship Fizic la Cheie (Constanța)'
                  : 'Engine 1 — Turnkey Physical Flagship (Constanța)'}
              </h3>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                {isRo
                  ? 'Preluarea și conversia în 14–21 zile a fostei cafenele Handsome Monk din Bulevardul Tomis nr. 65 (220 mp, instalații de apă, osmoză și 380V deja trase, plus 2 terase pietonale) într-un Pit-Wall Espresso Bar cu 2 simulatoare F1 Direct-Drive, stație Paddock Bento ventless și seri oficiale Watch-Party.'
                  : 'Rapid 14–21 day conversion of the former Handsome Monk café at Bulevardul Tomis nr. 65 (220 sqm with commercial water, RO filtration, drains, 380V power, and two pedestrian terraces already in place) into an F1 Pit-Wall Espresso Bar, 2-Cockpit Direct-Drive Sim Lounge, Ventless Bento Kitchen, and Watch-Party Destination.'}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
              <h3 className="font-orbitron text-sm font-black text-amber-400 uppercase">
                {isRo
                  ? 'Motorul 2 — Platformă Digitală & Abonamente D2C'
                  : 'Engine 2 — Omnichannel Digital & D2C Subscriptions'}
              </h3>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                {isRo
                  ? 'Platformă software proprietară deja dezvoltată (Next.js 16, configurator 3D Three.js, Apple/Google Wallet QR Passes, loialitate FIA Superlicense XP și aplicații mobile iOS/Android) care generează venituri recurente din abonamente lunare de cafea (€19.99–€79.99/lună) și merchandising print-on-demand fără stoc blocat.'
                  : 'Already-built proprietary software stack (Next.js 16, Three.js 3D blend configurator, Apple/Google Wallet QR passes, Superlicense XP gamification, and iOS/Android Capacitor apps) driving high-margin recurring Pit Pass coffee subscriptions (€19.99–€79.99/mo) and zero-inventory print-on-demand apparel.'}
              </p>
            </div>
          </div>
        </section>

        {/* ── 02. MARKET OPPORTUNITY (TAM / SAM / SOM & LOCAL BEACHHEAD) ── */}
        <section
          id="market"
          className="glass rounded-3xl border border-white/10 bg-black/70 p-6 sm:p-10 space-y-6 scroll-mt-28 print-avoid-break"
        >
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
            <span className="px-2.5 py-1 rounded-lg bg-racing-red/20 border border-racing-red/40 font-orbitron font-black text-xs text-racing-red">
              02
            </span>
            <h2 className="font-orbitron text-xl sm:text-2xl font-black text-white uppercase">
              {isRo
                ? 'Analiza Pieței (TAM / SAM / SOM & Vadul Comercial Constanța)'
                : 'Market Opportunity (TAM / SAM / SOM & Local Beachhead)'}
            </h2>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby={marketTableId}
            className="bp-table-wrapper"
          >
            <table
              style={
                {
                  '--label-2': JSON.stringify(isRo ? 'Dimensiune' : 'Valuation'),
                  '--label-3': JSON.stringify(isRo ? 'Segment & Dinamică' : 'Scope & Dynamics'),
                } as React.CSSProperties
              }
              className="text-left text-xs sm:text-sm"
            >
              <caption id={marketTableId} className="sr-only">
                {isRo ? 'Dimensiunea pieței TAM SAM SOM' : 'Market sizing TAM SAM SOM'}
              </caption>
              <thead>
                <tr className="border-b border-white/10 font-orbitron text-[10px] uppercase tracking-widest text-white/60">
                  <th scope="col" className="p-4">
                    {isRo ? 'Nivel Piață' : 'Market Tier'}
                  </th>
                  <th scope="col" className="p-4">
                    {isRo ? 'Dimensiune' : 'Valuation'}
                  </th>
                  <th scope="col" className="p-4">
                    {isRo ? 'Segment & Dinamică Demografică' : 'Target Segment & Growth Drivers'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                <tr>
                  <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                    TAM (Global)
                  </th>
                  <td className="p-4 font-mono font-bold text-green-400">$120.0B</td>
                  <td className="p-4 text-white/75">
                    {isRo
                      ? 'Piața globală de cafea de specialitate și consumabile lifestyle (creștere 11.3% CAGR).'
                      : 'Global specialty coffee & experiential lifestyle consumables (growing at 11.3% CAGR).'}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                    SAM (EU &amp; NA)
                  </th>
                  <td className="p-4 font-mono font-bold text-cyan-400">$14.8B</td>
                  <td className="p-4 text-white/75">
                    {isRo
                      ? 'Pasionați de motorsport și sim-racing din Europa & America de Nord (segment 18–44 ani cu venituri peste medie).'
                      : 'European & North American motorsport enthusiasts (affluent 18–44 demographic with high digital spend).'}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                    SOM (36 {isRo ? 'Luni' : 'Months'})
                  </th>
                  <td className="p-4 font-mono font-bold text-amber-400">$85.0M</td>
                  <td className="p-4 text-white/75">
                    {isRo
                      ? 'Țintă de 0.5% cotă de piață la scară omnichannel (abonamente D2C, locații flagship și pop-up-uri Grand Prix).'
                      : '0.5% SAM capture target across D2C subscriptions, flagship lounges, and European GP pop-up units.'}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                    {isRo ? 'Vad Local Constanța' : 'Constanța Beachhead'}
                  </th>
                  <td className="p-4 font-mono font-bold text-racing-red">300k + 1.5M</td>
                  <td className="p-4 text-white/75">
                    {isRo
                      ? '300k+ rezidenți & studenți + 1.5M+ turiști pe litoral; Bd. Tomis nr. 65 devine pietonal în weekendurile de sezon.'
                      : '300k+ urban residents & university students + 1.5M+ coastal tourists; Bd. Tomis 65 features weekend pedestrian promenades.'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* ── 03. PHYSICAL FLAGSHIP: BD. TOMIS NR. 65, CONSTANȚA ── */}
        <section
          id="tomis65"
          className="glass rounded-3xl border border-white/10 bg-black/70 p-6 sm:p-10 space-y-6 scroll-mt-28"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-racing-red/20 border border-racing-red/40 font-orbitron font-black text-xs text-racing-red">
                03
              </span>
              <h2 className="font-orbitron text-xl sm:text-2xl font-black text-white uppercase">
                {isRo
                  ? 'Locația Fizică: Bd. Tomis nr. 65, Constanța (220 mp)'
                  : 'Physical Flagship: Bd. Tomis nr. 65, Constanța (220 sqm)'}
              </h2>
            </div>
            <Link
              href="/cafe-design"
              onClick={() => playSound('click')}
              className="no-print text-xs font-orbitron font-bold text-cyan-400 hover:text-cyan-300 uppercase tracking-wider inline-flex items-center gap-1"
            >
              <span>{isRo ? 'Vezi Planul Interactiv 2D/3D' : 'Open Interactive 2D/3D Floorplan'}</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby={zonesTableId}
            className="bp-table-wrapper"
          >
            <table
              style={
                {
                  '--label-2': JSON.stringify(isRo ? 'Suprafață' : 'Area'),
                  '--label-3': JSON.stringify(isRo ? 'Rol Operațional & Venit' : 'Operational & Revenue Role'),
                } as React.CSSProperties
              }
              className="text-left text-xs sm:text-sm"
            >
              <caption id={zonesTableId} className="sr-only">
                {isRo ? 'Cele 8 zone arhitecturale Bd. Tomis 65' : '8 architectural zones of Bd. Tomis 65'}
              </caption>
              <thead>
                <tr className="border-b border-white/10 font-orbitron text-[10px] uppercase tracking-widest text-white/60">
                  <th scope="col" className="p-4">
                    {isRo ? 'Zonă Funcțională' : 'Functional Zone'}
                  </th>
                  <th scope="col" className="p-4 text-right">
                    {isRo ? 'Suprafață' : 'Area'}
                  </th>
                  <th scope="col" className="p-4">
                    {isRo ? 'Dotări & Rol în Monetizare' : 'Fit-Out & Monetization Role'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {ZONES.map((z, idx) => (
                  <tr key={idx}>
                    <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                      {z[planLang].name}
                    </th>
                    <td className="p-4 text-right font-mono font-bold text-amber-400 whitespace-nowrap">
                      {z.sqm} m²
                    </td>
                    <td className="p-4 text-white/75">{z[planLang].role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Romanian Regulatory Box */}
          <div className="p-5 rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/25 space-y-2 print-avoid-break">
            <h3 className="font-orbitron text-xs sm:text-sm font-black text-emerald-400 uppercase flex items-center gap-2">
              <CheckCircle2 size={16} />
              <span>
                {isRo
                  ? 'Conformitate Juridică & Autorizare România (Constanța)'
                  : 'Romanian Legal, Sanitary & Fiscal Compliance (Constanța)'}
              </span>
            </h3>
            <p className="text-xs sm:text-sm text-white/80 font-mono leading-relaxed">
              {isRo
                ? '• Coduri CAEN SRL: 5630 (Cafenea/Bar), 5610 (Restaurante/Bento), 9329 (Activități recreative — Simulatoare F1), 4791 (Comerț online D2C).\n• Avize Locale: Înregistrare DSVSA Constanța, conformitate DSP, Acord de Funcționare Primăria Constanța + Convenție ocupare domeniu public terasă sezonieră Bd. Tomis.\n• Fiscalizare: Casă de marcat conectată ANAF + integrare automată RO e-Factura pentru clienți corporate B2B.'
                : '• SRL CAEN Codes: 5630 (Bars/Specialty Coffee), 5610 (Restaurants/Bento), 9329 (Recreation — F1 Simulators), 4791 (Online D2C Retail).\n• Local Permits: DSVSA Constanța food safety registration, DSP sanitary clearance, Primăria Constanța Operating Permit + seasonal pedestrian terrace agreement.\n• Fiscalization: ANAF-connected fiscal POS register + automated RO e-Factura XML invoicing for B2B corporate accounts.'}
            </p>
          </div>
        </section>

        {/* ── 04. FIVE-PILLAR REVENUE MODEL & UNIT ECONOMICS ── */}
        <section
          id="unit-economics"
          className="glass rounded-3xl border border-white/10 bg-black/70 p-6 sm:p-10 space-y-6 scroll-mt-28 print-avoid-break"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-racing-red/20 border border-racing-red/40 font-orbitron font-black text-xs text-racing-red">
                04
              </span>
              <h2 className="font-orbitron text-xl sm:text-2xl font-black text-white uppercase">
                {isRo
                  ? 'Cele 5 Fluxuri de Venit & Economia pe Unitate'
                  : 'Five-Pillar Revenue Ecosystem & Unit Economics'}
              </h2>
            </div>
            <div className="no-print flex flex-wrap gap-3 text-xs font-orbitron font-bold">
              <Link href="/menu" className="text-amber-400 hover:underline inline-flex items-center gap-1">
                <Coffee size={13} /> {isRo ? 'Meniu Cafea' : 'Coffee Menu'}
              </Link>
              <Link href="/subscriptions" className="text-racing-red hover:underline inline-flex items-center gap-1">
                <Layers size={13} /> {isRo ? 'Abonamente Pit Pass' : 'Pit Pass Subs'}
              </Link>
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby={unitTableId}
            className="bp-table-wrapper"
          >
            <table
              style={
                {
                  '--label-2': JSON.stringify(isRo ? 'Preț Retail' : 'Retail Price'),
                  '--label-3': JSON.stringify(isRo ? 'Cost Direct (COGS)' : 'Direct COGS'),
                  '--label-4': JSON.stringify(isRo ? 'Profit Brut' : 'Gross Profit'),
                  '--label-5': JSON.stringify(isRo ? 'Marjă Brută' : 'Gross Margin'),
                  '--label-6': JSON.stringify(isRo ? 'Detalii' : 'Notes'),
                } as React.CSSProperties
              }
              className="text-left text-xs sm:text-sm"
            >
              <caption id={unitTableId} className="sr-only">
                {isRo ? 'Economia pe unitate și marjele brute' : 'Unit economics and gross margins'}
              </caption>
              <thead>
                <tr className="border-b border-white/10 font-orbitron text-[10px] uppercase tracking-widest text-white/60">
                  <th scope="col" className="p-4">
                    {isRo ? 'Produs / Serviciu' : 'Product / Revenue Line'}
                  </th>
                  <th scope="col" className="p-4 text-right">
                    {isRo ? 'Preț Vânzare' : 'Retail Price'}
                  </th>
                  <th scope="col" className="p-4 text-right">
                    COGS
                  </th>
                  <th scope="col" className="p-4 text-right">
                    {isRo ? 'Profit Brut' : 'Gross Profit'}
                  </th>
                  <th scope="col" className="p-4 text-right">
                    {isRo ? 'Marjă %' : 'Margin %'}
                  </th>
                  <th scope="col" className="p-4">
                    {isRo ? 'Structură Cost' : 'Cost Structure'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {UNIT_ECONOMICS.map((u, idx) => {
                  const grossEur = u.priceEur - u.cogsEur;
                  return (
                    <tr key={idx}>
                      <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                        {u[planLang].item}
                      </th>
                      <td className="p-4 text-right font-mono text-white whitespace-nowrap">
                        {fmtMoney(u.priceEur, 2)}
                      </td>
                      <td className="p-4 text-right font-mono text-white/60 whitespace-nowrap">
                        {fmtMoney(u.cogsEur, 2)}
                      </td>
                      <td className="p-4 text-right font-mono font-bold text-cyan-400 whitespace-nowrap">
                        {fmtMoney(grossEur, 2)}
                      </td>
                      <td className="p-4 text-right font-mono font-black text-green-400 whitespace-nowrap">
                        {u.margin}
                      </td>
                      <td className="p-4 text-white/65 text-xs">{u[planLang].note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── 05. TURNKEY CAPEX BOM & STANDALONE STORE P&L SCENARIOS ── */}
        <section
          id="financials"
          className="glass rounded-3xl border border-white/10 bg-black/70 p-6 sm:p-10 space-y-8 scroll-mt-28"
        >
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
            <span className="px-2.5 py-1 rounded-lg bg-racing-red/20 border border-racing-red/40 font-orbitron font-black text-xs text-racing-red">
              05
            </span>
            <h2 className="font-orbitron text-xl sm:text-2xl font-black text-white uppercase">
              {isRo
                ? 'Buget Conversie CAPEX & P&L Lunar Constanța'
                : 'Turnkey CAPEX Budget & Monthly Constanța Store P&L'}
            </h2>
          </div>

          {/* CAPEX Table */}
          <div className="space-y-3 print-avoid-break">
            <h3 className="font-orbitron text-sm font-bold text-amber-400 uppercase tracking-wider">
              {isRo
                ? '5.1 Deviz Rebranding & Echipare Bd. Tomis nr. 65'
                : '5.1 Turnkey Fit-Out & Equipment BOM — Bd. Tomis nr. 65'}
            </h3>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby={capexTableId}
              className="bp-table-wrapper"
            >
              <table
                style={
                  {
                    '--label-2': JSON.stringify(isRo ? 'Specificații' : 'Scope & Specs'),
                    '--label-3': JSON.stringify(isRo ? `Cost (${currency})` : `Cost (${currency})`),
                  } as React.CSSProperties
                }
                className="text-left text-xs sm:text-sm"
              >
                <caption id={capexTableId} className="sr-only">
                  {isRo ? 'Deviz CAPEX conversie Constanța' : 'Constanța turnkey CAPEX breakdown'}
                </caption>
                <thead>
                  <tr className="border-b border-white/10 font-orbitron text-[10px] uppercase tracking-widest text-white/60">
                    <th scope="col" className="p-4">
                      {isRo ? 'Categorie Investiție' : 'CAPEX Category'}
                    </th>
                    <th scope="col" className="p-4">
                      {isRo ? 'Lucrări & Echipamente Incluse' : 'Included Works & Hardware'}
                    </th>
                    <th scope="col" className="p-4 text-right">
                      {isRo ? `Buget (${currency})` : `Allocation (${currency})`}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {BOM_ITEMS.map((item) => (
                    <tr key={item.id}>
                      <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                        {item[planLang].cat}
                      </th>
                      <td className="p-4 text-white/75">{item[planLang].desc}</td>
                      <td className="p-4 text-right font-mono font-bold text-green-400 whitespace-nowrap">
                        {fmtMoney(item.eur)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-white/[0.03]">
                    <th scope="row" className="p-4 font-orbitron font-bold text-cyan-400 text-left">
                      {isRo ? '7. Capital de Lucru & Rezervă' : '7. Working Capital & Launch Buffer'}
                    </th>
                    <td className="p-4 text-white/75">
                      {isRo
                        ? 'Stoc inițial cafea/ambalaje, taxe autorizare, campanie lansare & rezervă chirie 2 luni'
                        : 'Initial coffee/packaging inventory, local permits, opening GTM & 2-month rent reserve'}
                    </td>
                    <td className="p-4 text-right font-mono font-bold text-cyan-400 whitespace-nowrap">
                      {fmtMoney(workingCapEur)}
                    </td>
                  </tr>
                  <tr className="bg-racing-red/15">
                    <th scope="row" className="p-4 font-orbitron font-black text-white text-left">
                      {isRo
                        ? 'TOTAL BUGET OPERAȚIONAL LANSARE'
                        : 'TOTAL ALL-IN OPERATIONAL LAUNCH'}
                    </th>
                    <td className="p-4 font-mono text-xs text-white/80">
                      {isRo
                        ? 'La cheie în 14–21 zile (exclusiv eventualul preț de preluare a contractului)'
                        : 'Turnkey in 14–21 days (excluding any optional lease-assignment fee)'}
                    </td>
                    <td className="p-4 text-right font-orbitron font-black text-base text-amber-300 whitespace-nowrap">
                      {fmtMoney(allInLaunchEur)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 3-Scenario Monthly Store P&L Table */}
          <div className="space-y-3 print-avoid-break">
            <h3 className="font-orbitron text-sm font-bold text-cyan-400 uppercase tracking-wider">
              {isRo
                ? '5.2 Contul de Profit și Pierdere Lunar (P&L Locație Fizică Constanța)'
                : '5.2 Monthly Standalone Venue P&L Scenarios (Bd. Tomis nr. 65)'}
            </h3>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby={pnlTableId}
              className="bp-table-wrapper"
            >
              <table
                style={
                  {
                    '--label-2': JSON.stringify(isRo ? 'Conservator (Iarnă)' : 'Conservative (Winter)'),
                    '--label-3': JSON.stringify(isRo ? 'Mediu Anual (Base)' : 'Base Case (Avg)'),
                    '--label-4': JSON.stringify(isRo ? 'Vârf (Vară + GP)' : 'Peak (Summer + GP)'),
                  } as React.CSSProperties
                }
                className="text-left text-xs sm:text-sm"
              >
                <caption id={pnlTableId} className="sr-only">
                  {isRo ? 'Scenarii lunare P&L Constanța' : 'Monthly P&L scenarios for Constanța venue'}
                </caption>
                <thead>
                  <tr className="border-b border-white/10 font-orbitron text-[10px] uppercase tracking-widest text-white/60">
                    <th scope="col" className="p-4">
                      {isRo ? 'Indicator Lunar' : 'Monthly Line Item'}
                    </th>
                    <th scope="col" className="p-4 text-right">
                      {isRo ? 'Conservator (Extrasezon)' : 'Conservative (Off-Peak)'}
                    </th>
                    <th scope="col" className="p-4 text-right">
                      {isRo ? 'Scenariu Mediu (Base)' : 'Base Case (Annual Avg)'}
                    </th>
                    <th scope="col" className="p-4 text-right">
                      {isRo ? 'Vârf (Vară + 2 GP)' : 'Peak (Summer + 2 GPs)'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono">
                  <tr>
                    <th scope="row" className="p-4 font-sans font-bold text-white text-left">
                      {isRo
                        ? 'Cafea & Bar (85 / 140 / 240 cești/zi)'
                        : 'Specialty Coffee & Bar (85 / 140 / 240 cups/day)'}
                    </th>
                    <td className="p-4 text-right text-white/80">{fmtMoney(12240)}</td>
                    <td className="p-4 text-right text-white">{fmtMoney(20160)}</td>
                    <td className="p-4 text-right text-white">{fmtMoney(34560)}</td>
                  </tr>
                  <tr>
                    <th scope="row" className="p-4 font-sans font-bold text-white text-left">
                      {isRo
                        ? 'Paddock Bento & Gustări (20 / 38 / 70/zi)'
                        : 'Paddock Bento & Food (20 / 38 / 70 orders/day)'}
                    </th>
                    <td className="p-4 text-right text-white/80">{fmtMoney(10800)}</td>
                    <td className="p-4 text-right text-white">{fmtMoney(20520)}</td>
                    <td className="p-4 text-right text-white">{fmtMoney(37800)}</td>
                  </tr>
                  <tr>
                    <th scope="row" className="p-4 font-sans font-bold text-white text-left">
                      {isRo
                        ? '2× Simulatoare F1 (30% / 50% / 75% grad ocupare)'
                        : '2× F1 Simulators (30% / 50% / 75% utilization)'}
                    </th>
                    <td className="p-4 text-right text-white/80">{fmtMoney(2700)}</td>
                    <td className="p-4 text-right text-white">{fmtMoney(4500)}</td>
                    <td className="p-4 text-right text-white">{fmtMoney(6750)}</td>
                  </tr>
                  <tr>
                    <th scope="row" className="p-4 font-sans font-bold text-white text-left">
                      {isRo
                        ? 'Watch Parties GP, VIP Suite & Pungi Cafea'
                        : 'GP Watch Parties, VIP Suite & Retail Beans'}
                    </th>
                    <td className="p-4 text-right text-white/80">{fmtMoney(1800)}</td>
                    <td className="p-4 text-right text-white">{fmtMoney(3600)}</td>
                    <td className="p-4 text-right text-white">{fmtMoney(6400)}</td>
                  </tr>
                  <tr className="bg-white/[0.04]">
                    <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                      {isRo ? 'VENIT BRUT LUNAR LOCAȚIE' : 'GROSS MONTHLY VENUE REVENUE'}
                    </th>
                    <td className="p-4 text-right font-bold text-white">{fmtMoney(27540)}</td>
                    <td className="p-4 text-right font-bold text-cyan-400">{fmtMoney(48780)}</td>
                    <td className="p-4 text-right font-bold text-amber-300">{fmtMoney(85510)}</td>
                  </tr>
                  <tr>
                    <th scope="row" className="p-4 font-sans text-white/70 text-left">
                      {isRo ? 'Minus Cost Materii Prime COGS (~29%)' : 'Less Blended Food & Bev COGS (~29%)'}
                    </th>
                    <td className="p-4 text-right text-red-300">-{fmtMoney(7987)}</td>
                    <td className="p-4 text-right text-red-300">-{fmtMoney(14146)}</td>
                    <td className="p-4 text-right text-red-300">-{fmtMoney(24798)}</td>
                  </tr>
                  <tr>
                    <th scope="row" className="p-4 font-sans text-white/70 text-left">
                      {isRo
                        ? 'Minus OPEX Fix (Chirie, 6 Angajați, Utilități, Marketing)'
                        : 'Less Fixed OPEX (Rent, 6 Staff, Utilities, Licensing, Ads)'}
                    </th>
                    <td className="p-4 text-right text-red-300">-{fmtMoney(12850)}</td>
                    <td className="p-4 text-right text-red-300">-{fmtMoney(15250)}</td>
                    <td className="p-4 text-right text-red-300">-{fmtMoney(18350)}</td>
                  </tr>
                  <tr className="bg-emerald-500/15">
                    <th scope="row" className="p-4 font-orbitron font-black text-emerald-300 text-left">
                      {isRo ? 'PROFIT OPERAȚIONAL NET (EBITDA)' : 'MONTHLY NET EBITDA (CASH FLOW)'}
                    </th>
                    <td className="p-4 text-right font-black text-emerald-400">
                      {fmtMoney(6703)} (24.3%)
                    </td>
                    <td className="p-4 text-right font-black text-emerald-400">
                      {fmtMoney(19384)} (39.7%)
                    </td>
                    <td className="p-4 text-right font-black text-emerald-400">
                      {fmtMoney(42362)} (49.5%)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ── 06. INTERACTIVE PAYBACK & SENSITIVITY SIMULATOR (Hidden only if desired, kept printable summary) ── */}
        <section
          id="simulator"
          className="no-print glass rounded-3xl border border-racing-red/35 bg-gradient-to-br from-[#12131f] to-[#07080d] p-6 sm:p-10 space-y-8 scroll-mt-28 shadow-[0_0_50px_rgba(225,6,0,0.15)]"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-racing-red text-white font-orbitron font-black text-xs">
                06
              </span>
              <h2 className="font-orbitron text-xl sm:text-2xl font-black text-white uppercase flex items-center gap-2">
                <Sliders size={20} className="text-racing-red" />
                <span>
                  {isRo
                    ? 'Simulator Interactiv Cash-Flow & Amortizare'
                    : 'Interactive Store + D2C Payback Simulator'}
                </span>
              </h2>
            </div>
            <span className="text-xs font-mono text-white/50">
              {isRo
                ? 'Testează sensibilitatea la chirie și trafic zilnic'
                : 'Stress-test daily footfall, sim hours & rent'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              {/* Cups/day */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-orbitron">
                  <label htmlFor="sim-cups" className="text-white/75 uppercase">
                    {isRo ? 'Cafele Vândute / Zi (Tomis 65)' : 'Daily Specialty Coffees Sold'}
                  </label>
                  <span className="font-black text-racing-red">{dailyCups} / {isRo ? 'zi' : 'day'}</span>
                </div>
                <input
                  id="sim-cups"
                  type="range"
                  min={60}
                  max={350}
                  step={10}
                  value={dailyCups}
                  onChange={(e) => setDailyCups(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg cursor-pointer accent-racing-red"
                />
              </div>

              {/* Bentos/day */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-orbitron">
                  <label htmlFor="sim-bentos" className="text-white/75 uppercase">
                    {isRo ? 'Comenzi Bento & Bistro / Zi' : 'Daily Bento & Bistro Orders'}
                  </label>
                  <span className="font-black text-amber-400">{dailyBentos} / {isRo ? 'zi' : 'day'}</span>
                </div>
                <input
                  id="sim-bentos"
                  type="range"
                  min={15}
                  max={100}
                  step={5}
                  value={dailyBentos}
                  onChange={(e) => setDailyBentos(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg cursor-pointer accent-amber-400"
                />
              </div>

              {/* Sim utilization */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-orbitron">
                  <label htmlFor="sim-rigs" className="text-white/75 uppercase">
                    {isRo ? 'Grad Ocupare 2× Simulatoare F1' : '2× F1 Simulator Utilization'}
                  </label>
                  <span className="font-black text-cyan-400">{simUtilization}%</span>
                </div>
                <input
                  id="sim-rigs"
                  type="range"
                  min={15}
                  max={90}
                  step={5}
                  value={simUtilization}
                  onChange={(e) => setSimUtilization(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg cursor-pointer accent-cyan-400"
                />
              </div>

              {/* Monthly Rent */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-orbitron">
                  <label htmlFor="sim-rent" className="text-white/75 uppercase">
                    {isRo ? 'Chirie Lunară + Taxă Terasă' : 'Monthly Venue Rent + Terrace Fee'}
                  </label>
                  <span className="font-black text-white">{fmtMoney(monthlyRentEur)}</span>
                </div>
                <input
                  id="sim-rent"
                  type="range"
                  min={2000}
                  max={6500}
                  step={250}
                  value={monthlyRentEur}
                  onChange={(e) => setMonthlyRentEur(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg cursor-pointer accent-white"
                />
              </div>

              {/* D2C Subscribers */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-orbitron">
                  <label htmlFor="sim-subs" className="text-white/75 uppercase">
                    {isRo ? 'Abonați Activi Online D2C' : 'Active D2C Pit Pass Subscribers'}
                  </label>
                  <span className="font-black text-emerald-400">{d2cSubscribers.toLocaleString()}</span>
                </div>
                <input
                  id="sim-subs"
                  type="range"
                  min={0}
                  max={3000}
                  step={50}
                  value={d2cSubscribers}
                  onChange={(e) => setD2cSubscribers(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg cursor-pointer accent-emerald-400"
                />
              </div>
            </div>

            {/* Live Simulated Output HUD */}
            <div className="lg:col-span-5 p-6 sm:p-8 rounded-3xl bg-black/80 border border-white/15 space-y-5">
              <span className="font-mono text-[10px] uppercase tracking-widest text-white/45 block">
                {isRo ? 'REZULTATE FINANCIARE LIVE' : 'LIVE SIMULATED TELEMETRY'}
              </span>

              <div>
                <span className="text-xs font-orbitron text-white/60 uppercase block">
                  {isRo ? 'Venit Brut Lunar Total' : 'Total Monthly Gross Revenue'}
                </span>
                <div className="font-orbitron text-3xl font-black text-white mt-1">
                  {fmtMoney(Math.round(totalMonthlyRevEur))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                <div>
                  <span className="text-[10px] font-mono text-white/45 uppercase block">
                    {isRo ? 'EBITDA Lunară Netă' : 'Monthly Net EBITDA'}
                  </span>
                  <span
                    className={`font-orbitron text-lg font-black ${
                      monthlyEbitdaEur >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {fmtMoney(Math.round(monthlyEbitdaEur))}
                  </span>
                  <span className="block text-[10px] font-mono text-white/45">
                    {ebitdaMarginPct.toFixed(1)}% {isRo ? 'marjă' : 'margin'}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-mono text-white/45 uppercase block">
                    {isRo ? 'Recuperare Investiție' : 'CAPEX Payback'}
                  </span>
                  <span className="font-orbitron text-lg font-black text-amber-400">
                    {paybackMonths < 50
                      ? `${paybackMonths.toFixed(1)} ${isRo ? 'Luni' : 'Mos'}`
                      : 'N/A'}
                  </span>
                  <span className="block text-[10px] font-mono text-white/45">
                    {isRo ? 'raportat la' : 'on'} {fmtMoney(allInLaunchEur)}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                <span className="text-white/50">
                  {isRo ? 'Run-Rate Anualizat (ARR):' : 'Annualized Run-Rate:'}
                </span>
                <span className="font-orbitron font-bold text-cyan-400">
                  {fmtMoney(Math.round(totalMonthlyRevEur * 12))}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 07. 36-MONTH OMNICHANNEL FORECAST & SEED SAFE OPTION ── */}
        <section
          id="forecast"
          className="glass rounded-3xl border border-white/10 bg-black/70 p-6 sm:p-10 space-y-6 scroll-mt-28 print-avoid-break"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-racing-red/20 border border-racing-red/40 font-orbitron font-black text-xs text-racing-red">
                07
              </span>
              <h2 className="font-orbitron text-xl sm:text-2xl font-black text-white uppercase">
                {isRo
                  ? 'Proiecție Omnichannel pe 36 Luni & Runda Seed'
                  : '36-Month Omnichannel Forecast & Seed Round Option'}
              </h2>
            </div>
            <Link
              href="/investors"
              onClick={() => playSound('click')}
              className="no-print text-xs font-orbitron font-bold text-racing-red hover:text-red-400 uppercase tracking-wider inline-flex items-center gap-1"
            >
              <span>{isRo ? 'Camera Investitorilor & Pitch Deck' : 'Open Investor Pitch Room'}</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby={forecastTableId}
            className="bp-table-wrapper"
          >
            <table
              style={
                {
                  '--label-2': JSON.stringify(isRo ? 'Abonați D2C' : 'Active Subs'),
                  '--label-3': JSON.stringify(isRo ? 'Locații' : 'Venues'),
                  '--label-4': JSON.stringify(isRo ? 'Venit Online D2C' : 'Online D2C Rev'),
                  '--label-5': JSON.stringify(isRo ? 'Venit Locații' : 'Physical Venue Rev'),
                  '--label-6': JSON.stringify(isRo ? 'Total / EBITDA' : 'Total / EBITDA'),
                } as React.CSSProperties
              }
              className="text-left text-xs sm:text-sm"
            >
              <caption id={forecastTableId} className="sr-only">
                {isRo ? 'Proiecție financiară pe 3 ani' : '3-year omnichannel financial forecast'}
              </caption>
              <thead>
                <tr className="border-b border-white/10 font-orbitron text-[10px] uppercase tracking-widest text-white/60">
                  <th scope="col" className="p-4">
                    {isRo ? 'Orizont' : 'Horizon'}
                  </th>
                  <th scope="col" className="p-4 text-right">
                    {isRo ? 'Abonați D2C' : 'D2C Subs'}
                  </th>
                  <th scope="col" className="p-4">
                    {isRo ? 'Amprentă Fizică' : 'Physical Footprint'}
                  </th>
                  <th scope="col" className="p-4 text-right">
                    {isRo ? 'Venit D2C' : 'D2C Revenue'}
                  </th>
                  <th scope="col" className="p-4 text-right">
                    {isRo ? 'Venit Locații' : 'Venue Revenue'}
                  </th>
                  <th scope="col" className="p-4 text-right">
                    {isRo ? 'Total / EBITDA' : 'Total / EBITDA'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono">
                {YEARLY_FORECAST.map((yr, idx) => (
                  <tr key={idx}>
                    <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                      {isRo ? yr.yearRo : yr.yearEn}
                    </th>
                    <td className="p-4 text-right text-cyan-400 font-bold">{yr.subs}</td>
                    <td className="p-4 font-sans text-white/75">
                      {isRo ? yr.venuesRo : yr.venuesEn}
                    </td>
                    <td className="p-4 text-right text-white/85 whitespace-nowrap">
                      {fmtMoney(yr.d2cEur)}
                    </td>
                    <td className="p-4 text-right text-white/85 whitespace-nowrap">
                      {fmtMoney(yr.venueEur)}
                    </td>
                    <td className="p-4 text-right whitespace-nowrap">
                      <span className="font-bold text-white block">{fmtMoney(yr.totalEur)}</span>
                      <span className="text-xs text-emerald-400 font-bold">
                        EBITDA: {fmtMoney(yr.ebitdaEur)} ({yr.ebitdaPct})
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs font-mono">
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
              <span className="font-orbitron font-bold text-racing-red uppercase block">
                {isRo ? 'Opțiunea Seed: €250k SAFE' : 'Optional Seed: €250k SAFE'}
              </span>
              <p className="text-white/65">
                {isRo
                  ? 'Evaluare plafonată €2.5M post-money (discount 20%, tichet minim angel €15k) pentru scalare europeană.'
                  : '€2.5M post-money valuation cap (20% discount, €15k min angel ticket) to accelerate EU D2C scale.'}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
              <span className="font-orbitron font-bold text-amber-400 uppercase block">
                {isRo ? '45% Lanț Aprovizionare & Prăjire' : '45% Supply Chain & Packaging'}
              </span>
              <p className="text-white/65">
                {isRo
                  ? 'Ambalare cu azot, contracte forward boabe verzi SCA 88+, matrițe cutii Bento și echipare flagship.'
                  : 'Nitrogen-flushed packaging runs, forward SCA 88+ bean lots, custom Bento tooling & flagship hardware.'}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
              <span className="font-orbitron font-bold text-cyan-400 uppercase block">
                {isRo ? '35% Achiziție Clienți + 20% Operațional' : '35% GTM CAC + 20% Operations'}
              </span>
              <p className="text-white/65">
                {isRo
                  ? 'Parteneriate cu creatori motorsport/sim-racing (CAC țintă €18) și pop-up-uri la Marile Premii europene.'
                  : 'Motorsport & sim-creator sponsorships (€18 target CAC), B2B corporate leagues & European GP pop-ups.'}
              </p>
            </div>
          </div>
        </section>

        {/* ── 08. GO-TO-MARKET, RISK MITIGATION & 90-DAY ROADMAP ── */}
        <section
          id="gtm-risks"
          className="glass rounded-3xl border border-white/10 bg-black/70 p-6 sm:p-10 space-y-8 scroll-mt-28"
        >
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
            <span className="px-2.5 py-1 rounded-lg bg-racing-red/20 border border-racing-red/40 font-orbitron font-black text-xs text-racing-red">
              08
            </span>
            <h2 className="font-orbitron text-xl sm:text-2xl font-black text-white uppercase">
              {isRo
                ? 'Strategie Go-To-Market, Mitigare Riscuri & Plan 90 Zile'
                : 'Go-To-Market Playbook, Risk Guardrails & 90-Day Roadmap'}
            </h2>
          </div>

          {/* 90-Day Execution Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print-avoid-break">
            {[
              {
                step: isRo ? 'Zilele 1–14' : 'Days 1–14',
                title: isRo ? 'Contract & Comenzi Sim' : 'Lease & Hardware Lock',
                desc: isRo
                  ? 'Semnare spațiu Bd. Tomis 65, înființare SRL (CAEN 5630/5610/9329/4791), comandă 2× Simulatoare F1 și cuptor ventless.'
                  : 'Sign Bd. Tomis 65 lease, register SRL (CAEN 5630/5610/9329/4791), order 2× Direct-Drive Simulators & ventless oven.',
              },
              {
                step: isRo ? 'Zilele 15–30' : 'Days 15–30',
                title: isRo ? 'Amenajare Carbon & Avize' : 'Turnkey Fit-Out & Permits',
                desc: isRo
                  ? 'Colantare 3M Forged Carbon, montaj 4× TV, plăcuțe QR mese, depunere dosare DSVSA/DSP/Primărie & teaser QR în vitrină.'
                  : 'Apply 3M Forged Carbon wraps, mount 4× TVs, install QR plaques, file DSVSA/DSP/City Hall permits & window QR waitlist.',
              },
              {
                step: isRo ? 'Zilele 31–45' : 'Days 31–45',
                title: isRo ? 'Calibrare & Soft Launch' : 'Calibration & Soft Launch',
                desc: isRo
                  ? 'Calibrare rețete espresso și Bento, testare flux QR → KDS bar, training echipă și seară privată cu cluburile auto/sim.'
                  : 'Calibrate espresso & Bento recipes, test QR-to-KDS flow, train baristas/sim host & host invite-only Car Club preview.',
              },
              {
                step: isRo ? 'Zilele 46–90' : 'Days 46–90',
                title: isRo ? 'Lights Out & Scalare D2C' : 'Lights Out & D2C Ignition',
                desc: isRo
                  ? 'Marea deschidere sincronizată cu un weekend de Grand Prix, turneu „Fastest Lap of Tomis” și campanii abonamente D2C.'
                  : 'Grand Opening timed with a live Grand Prix weekend, "Fastest Lap of Tomis" challenge & paid D2C subscription ads.',
              },
            ].map((m, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold text-racing-red uppercase">
                    {m.step}
                  </span>
                  <CalendarCheck size={14} className="text-amber-400" />
                </div>
                <h3 className="font-orbitron text-xs font-black text-white uppercase">{m.title}</h3>
                <p className="text-xs text-white/70 leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </div>

          {/* Risk Mitigation Table */}
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={riskTableId}
            className="bp-table-wrapper print-avoid-break"
          >
            <table
              style={
                {
                  '--label-2': JSON.stringify(isRo ? 'Impact' : 'Impact'),
                  '--label-3': JSON.stringify(isRo ? 'Măsură Concretă de Protecție' : 'Mitigation Strategy'),
                } as React.CSSProperties
              }
              className="text-left text-xs sm:text-sm"
            >
              <caption id={riskTableId} className="sr-only">
                {isRo ? 'Matricea riscurilor și măsurilor de protecție' : 'Risk matrix and mitigation guardrails'}
              </caption>
              <thead>
                <tr className="border-b border-white/10 font-orbitron text-[10px] uppercase tracking-widest text-white/60">
                  <th scope="col" className="p-4">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldAlert size={13} className="text-amber-400" />
                      {isRo ? 'Categorie Risc' : 'Risk Area'}
                    </span>
                  </th>
                  <th scope="col" className="p-4">
                    {isRo ? 'Impact' : 'Severity'}
                  </th>
                  <th scope="col" className="p-4">
                    {isRo ? 'Strategie Operațională & Juridică de Mitigare' : 'Operational & Legal Guardrail'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                <tr>
                  <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                    {isRo ? '1. Mărci Înregistrate F1 / Echipe' : '1. Motorsport IP & Trademarks'}
                  </th>
                  <td className="p-4 font-mono font-bold text-racing-red">
                    {isRo ? 'Ridicat' : 'High'}
                  </td>
                  <td className="p-4 text-white/75">
                    {isRo
                      ? 'Operare sub marca proprie APEX BREWS folosind termeni generici din fizică și motorsport (Apex, Telemetry, Pit Wall, Downforce). Orice articol oficial de echipă este achiziționat exclusiv de la distribuitori autorizați cu factură de revânzare, iar transmisiunile TV folosesc licență comercială HoReCa.'
                      : 'Operate strictly under proprietary APEX BREWS branding with generic racing/physics nomenclature (Apex, Telemetry, Pit Wall, Slipstream). Team merchandise is sourced solely via authorized wholesale distributors with resale invoices; race broadcasts use commercial HoReCa public-viewing licenses.'}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                    {isRo ? '2. Sezonalitatea de Iarnă în Constanța' : '2. Coastal Off-Season (Nov–Feb)'}
                  </th>
                  <td className="p-4 font-mono font-bold text-amber-400">
                    {isRo ? 'Mediu' : 'Medium'}
                  </td>
                  <td className="p-4 text-white/75">
                    {isRo
                      ? 'Compensată prin terasa acoperită încălzită cu infraroșu (40 mp), campionatele de iarnă pe cele 2 simulatoare F1, seri corporate B2B și abonamentele online naționale/internaționale D2C.'
                      : 'Mitigated via the 40 sqm infrared-heated enclosed terrace, indoor winter Sim-Racing Championship Leagues, corporate B2B tournament nights, and location-independent D2C subscriptions.'}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="p-4 font-orbitron font-bold text-white text-left">
                    {isRo ? '3. Restricții Tubulatură / Vecini' : '3. Building Hood / Exhaust Limits'}
                  </th>
                  <td className="p-4 font-mono font-bold text-emerald-400">
                    {isRo ? 'Scăzut' : 'Low'}
                  </td>
                  <td className="p-4 text-white/75">
                    {isRo
                      ? 'Eliminat arhitectural prin utilizarea cuptoarelor catalitice ventless în zona de 18 mp — zero fum, zero miros și fără necesitatea unei hote industriale pe fațada clădirii.'
                      : 'Solved architecturally with catalytic ventless high-speed ovens in the 18 sqm prep bay—producing hot 3-course Bentos with zero external grease ductwork or odor issues.'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Document Sign-Off Footer */}
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono text-white/50">
            <div className="flex items-center gap-2">
              <Cpu size={14} className="text-racing-red" />
              <span>
                APEX BREWS SRL • Bd. Tomis nr. 65, Constanța •{' '}
                {isRo ? 'Document Confidențial' : 'Confidential Business Plan'}
              </span>
            </div>
            <div>
              {isRo
                ? 'Sincronizat cu arhitectura Next.js 16 & Devizul CAD'
                : 'Synchronized with Next.js 16 Architecture & CAD BOM'}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
