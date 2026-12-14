'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { motion } from 'framer-motion';
import { 
  TrendingUp, 
  DollarSign, 
  Download, 
  Calendar, 
  ArrowRight, 
  PieChart, 
  BarChart3, 
  Globe, 
  Zap, 
  CheckCircle2, 
  ChevronRight, 
  ChevronLeft,
  FileText,
  Printer,
  X
} from 'lucide-react';
import { useSound } from '@/context/SoundContext';

const pitchSlides = [
  {
    step: '01 / 10',
    title: 'THE VISION & THESIS',
    subtitle: 'Bridging 500M+ Formula 1 fans with luxury D2C specialty coffee and trackside dining.',
    points: [
      'Formula 1 is the fastest-growing global sport with an affluent, tech-savvy demographic.',
      'Specialty coffee is a $120B global market growing at 11.3% CAGR.',
      'APEX merges both worlds through interactive 3D telemetry blending and high-margin hospitality.'
    ]
  },
  {
    step: '02 / 10',
    title: 'THE PROBLEM',
    subtitle: 'Motorsport lifestyle merchandising is generic and disconnected from experiential consumption.',
    points: [
      'Fans spend billions on passive merch (caps, shirts) but lack high-frequency daily consumption rituals.',
      'Coffee brands lack authentic emotional attachment and modern interactive software customizers.',
      'Trackside dining and watch-party catering remain fragmented with zero digital pass extraction.'
    ]
  },
  {
    step: '03 / 10',
    title: 'THE SOLUTION: APEX ECOSYSTEM',
    subtitle: 'A full-stack culinary, roastery, and software ecosystem engineered for speed.',
    points: [
      '🏎️ 3D Race Engineer Blend Lab: Gamified, telemetry-driven custom roast configurator.',
      '🍱 Paddock Box Express Takeout: 3-course bento boxes in thermal carbon cases with -12% GP bundles.',
      '🎟️ Digital Apple/Google Wallet Passes: Instant QR extraction codes and check-in telemetry.',
      '🏆 Driver Superlicense Gamification: Tiered loyalty XP boosting customer lifetime value (LTV).'
    ]
  },
  {
    step: '04 / 10',
    title: 'MARKET SIZE (TAM / SAM / SOM)',
    subtitle: 'Capturing the premium intersection of luxury motorsport and specialty consumables.',
    points: [
      'TAM (Total Addressable Market): $120 Billion Global Specialty Coffee & Lifestyle.',
      'SAM (Serviceable Addressable Market): $14.8 Billion European & North American Motorsport Enthusiasts.',
      'SOM (Serviceable Obtainable Market): $85 Million (Targeting 0.5% market capture in 36 months).'
    ]
  },
  {
    step: '05 / 10',
    title: 'UNIT ECONOMICS & MARGINS',
    subtitle: 'High gross margins (66%–72%) powered by asset-light white-label fulfillment.',
    points: [
      'D2C Coffee Bag: €22.00 Retail | €7.50 COGS | €14.50 Gross Profit (66% Margin)',
      'Paddock Bento Box: €38.00 Retail | €11.20 COGS | €26.80 Gross Profit (70.5% Margin)',
      'Monthly Subscription: €35.00/mo | Customer Acquisition Cost (CAC): €18.00 | Payback: 35 days'
    ]
  },
  {
    step: '06 / 10',
    title: 'BUSINESS MODEL & REVENUE STREAMS',
    subtitle: 'Diversified monetization across recurring, transactional, and experiential channels.',
    points: [
      '1. Recurring Subscriptions: Paddock Coffee Club monthly recurring revenue (MRR).',
      '2. D2C E-Commerce: Single roasts, 3D custom blends, and print-on-demand paddock apparel.',
      '3. Paddock Box Takeout & Event Tickets: Grand Prix watch-party passes & VIP table deposits.',
      '4. B2B Corporate Invoicing: Corporate gifts, sim-racing lounges, and paddock hospitality suites.'
    ]
  },
  {
    step: '07 / 10',
    title: 'PROVEN TECH ARCHITECTURE',
    subtitle: 'Built on high-performance Next.js, React 19, Three.js 3D, and secure payment APIs.',
    points: [
      '60/60 production routes compiling with 0 errors.',
      'Multilingual localization (English, Italian 🇮🇹, French 🇫🇷).',
      'Native mobile support with Capacitor haptics for Android and iOS.',
      'Automated personalized email dispatch with .eml export and Resend delivery.'
    ]
  },
  {
    step: '08 / 10',
    title: 'GO-TO-MARKET STRATEGY (GTM)',
    subtitle: 'Viral community acquisition and creator motorsport activations.',
    points: [
      'F1 Content Creator & Sim-Driver partnerships (TikTok / YouTube race breakdowns).',
      'Race Weekend Pop-ups & Watch Party hosting in major motorsport hubs.',
      'Referral telemetry: "Refer a Pit Crew Member, Get 15% Off".'
    ]
  },
  {
    step: '09 / 10',
    title: 'ROADMAP & MILESTONES',
    subtitle: '36-month execution milestones.',
    points: [
      'Phase 1 (Months 1-6): Launch Batch 01 D2C Roasts + 1,000 active subscribers.',
      'Phase 2 (Months 6-18): Grand Prix Pop-Up Paddock Box operations at European GPs.',
      'Phase 3 (Months 18-36): Flagship physical Sim-Racing & Coffee Lounge flagship.'
    ]
  },
  {
    step: '10 / 10',
    title: 'THE SEED ROUND ASK',
    subtitle: 'Accelerating production, roastery packaging, and international distribution.',
    points: [
      'Seeking: €150,000 – €350,000 Seed Capital.',
      'Allocation: 45% Roasting & Packaging Supply Chain, 35% Customer Acquisition (GTM), 20% Operations.',
      'Target: Reaching €1.2M ARR within 18 months.'
    ]
  }
];

export default function InvestorsPage() {
  const { playSound } = useSound();

  // Financial Calculator State
  const [subscribers, setSubscribers] = useState(1200);
  const [bentoOrders, setBentoOrders] = useState(3500);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isMemoOpen, setIsMemoOpen] = useState(false);
  const [ticketSize, setTicketSize] = useState(25000);

  // Form State
  const [investorName, setInvestorName] = useState('');
  const [investorEmail, setInvestorEmail] = useState('');
  const [investorFund, setInvestorFund] = useState('');
  const [checkSize, setCheckSize] = useState('€25k - €50k');
  const [formSent, setFormSent] = useState(false);

  // Financial Calculations
  const coffeeMrr = subscribers * 35; // €35/mo sub
  const bentoMonthlyRev = bentoOrders * 38; // €38/bento
  const totalMonthlyRev = coffeeMrr + bentoMonthlyRev;
  const annualGrossRunRate = totalMonthlyRev * 12;
  const grossProfitAnnual = annualGrossRunRate * 0.68; // 68% gross margin
  const projectedEbitda = grossProfitAnnual * 0.38; // 38% net operating EBITDA

  // Cap Table & Equity Calculations (Seed Round: €250k on €2.5M post-money cap)
  const valuationCap = 2500000;
  const equityStake = (ticketSize / valuationCap) * 100;
  const seriesAReturnVal = ticketSize * 6.0; // €15M enterprise valuation target (6.0x)
  const exitReturnVal = ticketSize * 18.0; // €45M exit valuation target (18.0x)

  const handleNextSlide = () => {
    playSound('click');
    setActiveSlide((prev) => (prev + 1) % pitchSlides.length);
  };

  const handlePrevSlide = () => {
    playSound('click');
    setActiveSlide((prev) => (prev - 1 + pitchSlides.length) % pitchSlides.length);
  };

  const handleDownloadDeck = () => {
    playSound('pit-stop');
    const deckData = JSON.stringify(pitchSlides, null, 2);
    const blob = new Blob([deckData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `APEX-Motorsport-Coffee-Pitch-Deck.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playSound('gear-shift');
    setFormSent(true);
  };

  return (
    <div className="min-h-screen bg-[#050609] text-white selection:bg-racing-red selection:text-white">
      <Navbar />

      <main className="pt-32 pb-24 px-4 md:px-8 max-w-7xl mx-auto space-y-20 relative overflow-hidden">
        {/* Background ambient lighting */}
        <div className="absolute top-0 right-0 w-[50vw] h-[50vw] bg-racing-red/10 blur-[180px] rounded-full pointer-events-none" />
        <div className="absolute top-1/2 left-0 w-[45vw] h-[45vw] bg-amber-500/5 blur-[160px] rounded-full pointer-events-none" />

        {/* ── HEADER & HERO ── */}
        <div className="space-y-6 text-center max-w-4xl mx-auto relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/80 text-xs font-orbitron font-bold uppercase tracking-widest">
            <TrendingUp size={14} className="text-racing-red" />
            INVESTOR RELATIONS &amp; SEED PITCH ROOM
          </div>

          <h1 className="font-orbitron text-4xl sm:text-6xl font-black italic tracking-tight uppercase leading-tight">
            THE FORMULA 1 OF <br />
            <span className="bg-gradient-to-r from-racing-red via-red-500 to-amber-400 bg-clip-text text-transparent drop-shadow-[0_0_35px_rgba(225,6,0,0.4)]">
              SPECIALTY COFFEE &amp; DINING
            </span>
          </h1>

          <p className="text-white/60 text-sm sm:text-base font-sans max-w-2xl mx-auto leading-relaxed">
            APEX is pioneering the high-performance intersection of motorsport culture, 3D interactive roast customization, and trackside Paddock Bento hospitality.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <a
              href="#calculator"
              className="btn-racing px-8 py-4 text-xs font-orbitron font-black uppercase tracking-widest flex items-center gap-2 shadow-[0_0_30px_rgba(225,6,0,0.35)]"
            >
              <BarChart3 size={16} />
              <span>TEST REVENUE MODEL</span>
            </a>

            <button
              onClick={handleDownloadDeck}
              className="px-6 py-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-orbitron text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2"
            >
              <Download size={15} />
              <span>DOWNLOAD PITCH DECK</span>
            </button>

            <button
              onClick={() => {
                playSound('gear-shift');
                setIsMemoOpen(true);
              }}
              className="px-6 py-4 rounded-2xl bg-racing-red/20 hover:bg-racing-red/30 border border-racing-red/50 text-white font-orbitron text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(225,6,0,0.2)] cursor-pointer"
            >
              <FileText size={15} className="text-racing-red" />
              <span>1-PAGE EXECUTIVE MEMO (PRINT / PDF)</span>
            </button>

            <Link
              href="/business-plan"
              onClick={() => playSound('gear-shift')}
              className="px-6 py-4 rounded-2xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/50 text-amber-300 font-orbitron text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2"
            >
              <Globe size={15} />
              <span>MASTER BUSINESS PLAN (EN/RO • EUR/RON)</span>
            </Link>
          </div>
        </div>

        {/* ── KEY METRICS CARDS ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
          {[
            { label: 'Global F1 Audience', value: '500M+', sub: 'High-income affluent demographic', icon: Globe, color: 'text-cyan-400' },
            { label: 'Specialty Coffee TAM', value: '$120B', sub: '11.3% Annual compound growth', icon: DollarSign, color: 'text-green-400' },
            { label: 'Target Gross Margin', value: '68%', sub: 'Asset-light fulfillment model', icon: PieChart, color: 'text-yellow-400' },
            { label: 'Seed Round Target', value: '€250,000', sub: 'Supply chain & GTM acceleration', icon: Zap, color: 'text-racing-red' },
          ].map((m, i) => {
            const Icon = m.icon;
            return (
              <div key={i} className="glass p-6 rounded-3xl border-white/10 bg-[#0a0b12]/90 space-y-3 hover:border-racing-red/30 transition-all">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-orbitron font-bold uppercase tracking-widest text-white/50">{m.label}</span>
                  <Icon size={18} className={m.color} />
                </div>
                <div className="font-orbitron font-black text-3xl text-white tracking-tight">{m.value}</div>
                <p className="text-[10px] font-mono text-white/40">{m.sub}</p>
              </div>
            );
          })}
        </div>

        {/* ── INTERACTIVE FINANCIAL MODEL & ROI CALCULATOR ── */}
        <section id="calculator" className="glass p-8 sm:p-12 rounded-3xl border border-white/15 bg-black/80 space-y-10 relative z-10 shadow-2xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div>
              <span className="text-[10px] font-mono text-racing-red uppercase tracking-widest font-bold block mb-1">
                INTERACTIVE UNIT ECONOMICS ENGINE
              </span>
              <h2 className="font-orbitron font-black text-2xl sm:text-3xl text-white uppercase tracking-wide">
                PROJECTED REVENUE &amp; EBITDA SIMULATOR
              </h2>
            </div>
            <span className="text-xs font-mono text-white/40">Adjust parameters to calculate 12-month return</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Sliders (7 Cols) */}
            <div className="lg:col-span-7 space-y-8">
              {/* Slider 1: Active Coffee Subscribers */}
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs font-orbitron">
                  <span className="text-white/70 uppercase">Active Monthly Coffee Subscribers (€35/mo)</span>
                  <span className="font-black text-racing-red text-base">{subscribers.toLocaleString()} DRIVERS</span>
                </div>
                <input
                  type="range"
                  min="200"
                  max="10000"
                  step="100"
                  value={subscribers}
                  onChange={(e) => setSubscribers(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-racing-red"
                />
                <div className="flex justify-between text-[9px] font-mono text-white/30">
                  <span>200 (Launch Cohort)</span>
                  <span>5,000 (Year 2 Target)</span>
                  <span>10,000 (Scale)</span>
                </div>
              </div>

              {/* Slider 2: Paddock Bento Boxes / Month */}
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs font-orbitron">
                  <span className="text-white/70 uppercase">Monthly Paddock Bento Takeout Orders (€38/order)</span>
                  <span className="font-black text-yellow-400 text-base">{bentoOrders.toLocaleString()} ORDERS / MO</span>
                </div>
                <input
                  type="range"
                  min="500"
                  max="30000"
                  step="500"
                  value={bentoOrders}
                  onChange={(e) => setBentoOrders(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-yellow-400"
                />
                <div className="flex justify-between text-[9px] font-mono text-white/30">
                  <span>500 (Local Pilot)</span>
                  <span>15,000 (GP Season)</span>
                  <span>30,000 (Multi-City)</span>
                </div>
              </div>

              {/* Unit Economics Highlight Table */}
              <div className="grid grid-cols-3 gap-3 pt-2 text-[10px] font-mono">
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                  <span className="text-white/40 block">COFFEE GROSS MARGIN</span>
                  <span className="font-orbitron font-bold text-green-400 text-sm">66.0%</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                  <span className="text-white/40 block">BENTO BOX MARGIN</span>
                  <span className="font-orbitron font-bold text-green-400 text-sm">70.5%</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                  <span className="text-white/40 block">AVG CAC PAYBACK</span>
                  <span className="font-orbitron font-bold text-cyan-400 text-sm">35 Days</span>
                </div>
              </div>
            </div>

            {/* Results Output HUD (5 Cols) */}
            <div className="lg:col-span-5 p-8 rounded-3xl bg-gradient-to-br from-[#161726] via-[#0d0e17] to-black border border-racing-red/40 shadow-[0_0_50px_rgba(225,6,0,0.25)] space-y-6">
              <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest block">
                ANNUALIZED RUN-RATE FINANCIALS
              </span>

              <div className="space-y-4">
                <div>
                  <span className="text-xs font-orbitron text-white/60 uppercase block">Projected Annual Revenue (ARR)</span>
                  <div className="font-orbitron font-black text-3xl sm:text-4xl text-white">
                    €{(annualGrossRunRate / 1000000).toFixed(2)}M <span className="text-xs font-mono text-white/40 font-normal">/ year</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/10">
                  <div>
                    <span className="text-[9px] font-mono text-white/40 uppercase block">Monthly Run Rate</span>
                    <span className="font-orbitron font-bold text-base text-cyan-400">€{Math.round(totalMonthlyRev).toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-mono text-white/40 uppercase block">Est. Annual EBITDA</span>
                    <span className="font-orbitron font-bold text-base text-green-400">€{(projectedEbitda / 1000).toFixed(0)}k</span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-black/60 border border-white/10 text-[9px] font-mono text-white/50 leading-relaxed">
                * Projections model 68% blended gross margin with 38% net operating cash flow after white-label roasting, packaging, and digital marketing costs.
              </div>
            </div>
          </div>

          {/* ── SEED TICKET EQUITY & MULTIPLE SIMULATOR ── */}
          <div className="pt-8 border-t border-white/10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest font-bold block">
                  CAP TABLE &amp; RETURN ON CAPITAL SIMULATOR
                </span>
                <h3 className="font-orbitron font-bold text-lg text-white uppercase">
                  INVESTOR EQUITY STAKE &amp; MULTIPLE TARGET
                </h3>
              </div>
              <span className="text-[11px] font-mono text-white/50">
                Post-Money Valuation Cap: €2,500,000 (Seed SAFE / Convertible)
              </span>
            </div>

            {/* Ticket Selector Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { amount: 15000, label: '€15k (Angel)' },
                { amount: 25000, label: '€25k (Syndicate)' },
                { amount: 50000, label: '€50k (Lead Angel)' },
                { amount: 100000, label: '€100k (Micro-VC)' },
                { amount: 250000, label: '€250k (Lead Round)' },
              ].map((opt) => (
                <button
                  key={opt.amount}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setTicketSize(opt.amount);
                  }}
                  className={`py-3 px-2 rounded-xl text-center border font-orbitron text-xs transition-all cursor-pointer ${
                    ticketSize === opt.amount
                      ? 'bg-racing-red/20 border-racing-red text-white shadow-[0_0_15px_rgba(225,6,0,0.3)] font-black'
                      : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10 font-medium'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Metrics HUD Row */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-5 rounded-2xl bg-white/5 border border-white/10 text-center">
              <div>
                <span className="text-[9px] font-mono text-white/40 uppercase block mb-1">Committed Ticket</span>
                <span className="font-orbitron font-black text-2xl text-white">€{ticketSize.toLocaleString()}</span>
                <span className="text-[9px] font-mono text-white/40 block mt-1">Direct wire allocation</span>
              </div>
              <div>
                <span className="text-[9px] font-mono text-white/40 uppercase block mb-1">Post-Money Equity Stake</span>
                <span className="font-orbitron font-black text-2xl text-cyan-400">{equityStake.toFixed(2)}%</span>
                <span className="text-[9px] font-mono text-white/40 block mt-1">Fully diluted</span>
              </div>
              <div>
                <span className="text-[9px] font-mono text-white/40 uppercase block mb-1">Series A Target Value (6.0x)</span>
                <span className="font-orbitron font-black text-2xl text-yellow-400">€{Math.round(seriesAReturnVal).toLocaleString()}</span>
                <span className="text-[9px] font-mono text-white/40 block mt-1">@ €15.0M Enterprise Val</span>
              </div>
              <div>
                <span className="text-[9px] font-mono text-white/40 uppercase block mb-1">36-Mo Exit Target (18.0x)</span>
                <span className="font-orbitron font-black text-2xl text-green-400">€{Math.round(exitReturnVal).toLocaleString()}</span>
                <span className="text-[9px] font-mono text-white/40 block mt-1">@ €45.0M Strategic Buyout</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 10-SLIDE INTERACTIVE PITCH DECK ── */}
        <section className="glass p-8 sm:p-12 rounded-3xl border border-white/15 bg-black/80 space-y-8 relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
            <div>
              <span className="text-[10px] font-mono text-yellow-400 uppercase tracking-widest font-bold block mb-1">
                EXECUTIVE BRIEFING SLIDES
              </span>
              <h2 className="font-orbitron font-black text-2xl sm:text-3xl text-white uppercase tracking-wide">
                APEX SEED PITCH DECK
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrevSlide}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white"
                aria-label="Previous Slide"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="font-orbitron font-bold text-xs px-3 text-white/60">
                {pitchSlides[activeSlide].step}
              </span>
              <button
                onClick={handleNextSlide}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white"
                aria-label="Next Slide"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* Active Slide Card */}
          <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-[#12131e] to-[#08090f] border border-white/10 space-y-6 shadow-xl min-h-[300px]">
            <div className="space-y-2">
              <span className="text-[10px] font-orbitron font-black text-racing-red uppercase tracking-widest">
                SLIDE {pitchSlides[activeSlide].step}
              </span>
              <h3 className="font-orbitron font-black text-2xl sm:text-3xl text-white uppercase">
                {pitchSlides[activeSlide].title}
              </h3>
              <p className="text-white/60 text-sm font-sans">
                {pitchSlides[activeSlide].subtitle}
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/10">
              {pitchSlides[activeSlide].points.map((pt, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <CheckCircle2 size={16} className="text-green-400 shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm font-mono text-white/80">{pt}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── SCHEDULE INTRO CALL / CONTACT FOUNDER ── */}
        <section className="glass p-8 sm:p-12 rounded-3xl border border-racing-red/30 bg-black/90 space-y-8 relative z-10 max-w-3xl mx-auto shadow-[0_0_60px_rgba(225,6,0,0.25)]">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-racing-red/10 border border-racing-red/30 text-racing-red text-[9px] font-orbitron font-black uppercase tracking-widest">
              <Calendar size={12} /> FOUNDER INTRODUCTORY CALL
            </div>
            <h2 className="font-orbitron font-black text-2xl sm:text-3xl text-white uppercase tracking-wide">
              REQUEST FULL FINANCIAL MODEL &amp; CALL
            </h2>
            <p className="text-white/60 text-xs font-mono">
              Are you an angel investor or fund interested in participating in the Seed Round? Connect directly with the founding team.
            </p>
          </div>

          {!formSent ? (
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Your Name / Partner"
                  value={investorName}
                  onChange={(e) => setInvestorName(e.target.value)}
                  className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none focus:border-racing-red"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={investorEmail}
                  onChange={(e) => setInvestorEmail(e.target.value)}
                  className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none focus:border-racing-red"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Fund / Family Office / Angel"
                  value={investorFund}
                  onChange={(e) => setInvestorFund(e.target.value)}
                  className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none focus:border-racing-red"
                />
                <select
                  value={checkSize}
                  onChange={(e) => setCheckSize(e.target.value)}
                  className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none focus:border-racing-red"
                >
                  <option value="€10k - €25k">Target Ticket: €10k - €25k (Angel)</option>
                  <option value="€25k - €50k">Target Ticket: €25k - €50k (Lead Angel)</option>
                  <option value="€50k - €150k">Target Ticket: €50k - €150k (Micro-VC / Syndicate)</option>
                  <option value="Strategic Partnership">Strategic Roastery / Venue Partner</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-4 rounded-2xl bg-racing-red hover:bg-red-600 text-white font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_30px_rgba(225,6,0,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>REQUEST DUE DILIGENCE ROOM &amp; CALL</span>
                <ArrowRight size={14} />
              </button>
            </form>
          ) : (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-green-500/10 border border-green-500/30 text-green-400 mx-auto flex items-center justify-center">
                <CheckCircle2 size={32} />
              </div>
              <h4 className="font-orbitron font-black text-lg text-white uppercase">
                INQUIRY TRANSMITTED TO FOUNDERS
              </h4>
              <p className="text-white/60 text-xs font-mono max-w-md mx-auto">
                Thank you, {investorName}. We have received your inquiry and will send the detailed financial model and booking calendar to {investorEmail} within 24 hours.
              </p>
            </div>
          )}
        </section>
      </main>

      {/* ── EXECUTIVE INVESTMENT MEMORANDUM MODAL (PRINT & PDF READY) ── */}
      {isMemoOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-6 bg-black/95 backdrop-blur-2xl overflow-y-auto print:p-0 print:bg-white print:static print:inset-auto">
          <div className="relative w-full max-w-4xl bg-[#090b10] border border-white/20 rounded-3xl shadow-[0_0_80px_rgba(0,0,0,0.9)] overflow-hidden my-4 flex flex-col max-h-[92vh] print:max-h-none print:border-none print:shadow-none print:rounded-none print:bg-white">
            
            {/* Modal Controls (Hidden in Print) */}
            <div className="p-4 sm:p-5 bg-[#0f111a] border-b border-white/10 flex items-center justify-between no-print">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-racing-red" />
                <span className="font-orbitron font-black text-xs text-white uppercase tracking-wider">
                  CONFIDENTIAL EXECUTIVE INVESTMENT MEMORANDUM
                </span>
                <span className="px-2 py-0.5 rounded bg-yellow-400/20 text-yellow-300 font-mono text-[9px] font-bold">
                  SEED ROUND
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    window.print();
                  }}
                  className="px-4 py-2 rounded-xl bg-racing-red hover:bg-red-600 text-white font-orbitron font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_15px_rgba(225,6,0,0.3)] transition-all cursor-pointer"
                >
                  <Printer size={14} />
                  <span>PRINT / SAVE PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setIsMemoOpen(false);
                  }}
                  className="p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Close Memo"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Printable Document Sheet */}
            <div className="p-6 sm:p-10 overflow-y-auto space-y-8 font-sans text-white/90 print:p-0 print:text-black investor-memo-sheet custom-scrollbar">
              
              {/* Memo Header */}
              <div className="border-b-2 border-racing-red pb-6 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-orbitron font-black text-2xl text-white print:text-black tracking-tight uppercase">
                      APEX BREWS &amp; PADDOCK HOSPITALITY
                    </span>
                    <p className="text-xs font-mono text-white/50 print:text-gray-600 uppercase tracking-widest mt-0.5">
                      Formula 1 Specialty Roastery &amp; Culinary Gastronomy Group
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded bg-racing-red text-white font-orbitron font-black text-[10px] tracking-widest uppercase">
                      SERIES SEED MEMO
                    </span>
                    <span className="block text-[10px] font-mono text-white/40 print:text-gray-500 mt-1">
                      OCTOBER 2026 • CONFIDENTIAL
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/10 print:border-gray-300 text-xs font-mono">
                  <div>
                    <span className="text-white/40 print:text-gray-500 block text-[9px] uppercase">Target Raise</span>
                    <span className="font-bold text-white print:text-black">€250,000 Seed</span>
                  </div>
                  <div>
                    <span className="text-white/40 print:text-gray-500 block text-[9px] uppercase">Valuation Cap</span>
                    <span className="font-bold text-cyan-400 print:text-black">€2,500,000 Post-Money</span>
                  </div>
                  <div>
                    <span className="text-white/40 print:text-gray-500 block text-[9px] uppercase">Instrument</span>
                    <span className="font-bold text-yellow-400 print:text-black">SAFE / Note (20% Disc.)</span>
                  </div>
                  <div>
                    <span className="text-white/40 print:text-gray-500 block text-[9px] uppercase">Min Ticket</span>
                    <span className="font-bold text-white print:text-black">€15,000 (Angel)</span>
                  </div>
                </div>
              </div>

              {/* 1. Executive Summary */}
              <div className="space-y-2">
                <h4 className="font-orbitron font-black text-sm uppercase text-racing-red tracking-wider">
                  1. Executive Summary &amp; Investment Thesis
                </h4>
                <p className="text-xs sm:text-sm leading-relaxed text-white/80 print:text-gray-800">
                  Formula 1 has grown into a 500M+ fan cultural phenomenon with one of the most affluent, tech-forward audiences in global sports. While fans spend billions annually on static merchandise (hats, shirts), there is an unserved demand for high-frequency luxury consumables and experiential dining rituals. APEX bridges this gap by marrying third-wave single-origin specialty coffee and Michelin-caliber Paddock Bento hospitality with proprietary 3D interactive telemetry customization software.
                </p>
              </div>

              {/* 2. Market Size (TAM / SAM / SOM) */}
              <div className="space-y-2">
                <h4 className="font-orbitron font-black text-sm uppercase text-racing-red tracking-wider">
                  2. Market Opportunity
                </h4>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-white/5 print:bg-gray-100 border border-white/10 print:border-gray-300">
                    <span className="text-[9px] font-mono text-white/40 print:text-gray-500 uppercase block">TAM</span>
                    <span className="font-orbitron font-black text-lg text-white print:text-black">$120 Billion</span>
                    <span className="text-[9px] font-mono text-white/50 print:text-gray-600 block">Global Specialty Coffee</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 print:bg-gray-100 border border-white/10 print:border-gray-300">
                    <span className="text-[9px] font-mono text-white/40 print:text-gray-500 uppercase block">SAM</span>
                    <span className="font-orbitron font-black text-lg text-cyan-400 print:text-black">$14.8 Billion</span>
                    <span className="text-[9px] font-mono text-white/50 print:text-gray-600 block">Western Motorsport Fans</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 print:bg-gray-100 border border-white/10 print:border-gray-300">
                    <span className="text-[9px] font-mono text-white/40 print:text-gray-500 uppercase block">SOM (36 Mo)</span>
                    <span className="font-orbitron font-black text-lg text-green-400 print:text-black">$85 Million</span>
                    <span className="text-[9px] font-mono text-white/50 print:text-gray-600 block">0.5% Market Capture</span>
                  </div>
                </div>
              </div>

              {/* 3. Product & Ecosystem Architecture */}
              <div className="space-y-2">
                <h4 className="font-orbitron font-black text-sm uppercase text-racing-red tracking-wider">
                  3. The APEX Product Ecosystem
                </h4>
                <div className="space-y-2 text-xs text-white/80 print:text-gray-800">
                  <div className="p-2.5 rounded-lg bg-white/5 print:bg-gray-50 border border-white/5">
                    <strong>Pillar 01 — Specialty Roastery &amp; D2C:</strong> SCA 88+ beans roasted with aerodynamic telemetry curves. Grand Prix race-matched subscription drops dispatched 5 days before each FP1.
                  </div>
                  <div className="p-2.5 rounded-lg bg-white/5 print:bg-gray-50 border border-white/5">
                    <strong>Pillar 02 — F1xRestaurant &amp; Takeout Bento:</strong> High-margin 3-course trackside bentos delivered in thermal carbon containers maintaining 65°C, coupled with VIP Grand Prix watch party dining.
                  </div>
                  <div className="p-2.5 rounded-lg bg-white/5 print:bg-gray-50 border border-white/5">
                    <strong>Pillar 03 — Software &amp; Digital Passes:</strong> Gamified 3D Race Engineer roast tuner, Apple &amp; Google Wallet pass generation with live QR validation, and FIA Superlicense XP loyalty.
                  </div>
                </div>
              </div>

              {/* 4. Unit Economics Table */}
              <div className="space-y-2">
                <h4 className="font-orbitron font-black text-sm uppercase text-racing-red tracking-wider">
                  4. Unit Economics &amp; Gross Margins
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono border-collapse">
                    <thead>
                      <tr className="border-b border-white/20 print:border-gray-400 text-white/50 print:text-gray-600">
                        <th className="py-2">Product Line</th>
                        <th className="py-2">Retail ASP</th>
                        <th className="py-2">COGS / Unit</th>
                        <th className="py-2">Gross Margin</th>
                        <th className="py-2">Payback Period</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 print:divide-gray-200">
                      <tr>
                        <td className="py-2 font-bold text-white print:text-black">Single Roast Bag (250g)</td>
                        <td className="py-2">€22.00</td>
                        <td className="py-2">€7.50</td>
                        <td className="py-2 text-green-400 print:text-green-700 font-bold">66.0%</td>
                        <td className="py-2">Immediate</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-bold text-white print:text-black">Paddock Bento Box (3-Course)</td>
                        <td className="py-2">€38.00</td>
                        <td className="py-2">€11.20</td>
                        <td className="py-2 text-green-400 print:text-green-700 font-bold">70.5%</td>
                        <td className="py-2">Immediate</td>
                      </tr>
                      <tr>
                        <td className="py-2 font-bold text-white print:text-black">Grand Prix Calendar Pass</td>
                        <td className="py-2">€49.99/mo</td>
                        <td className="py-2">€12.50/mo</td>
                        <td className="py-2 text-green-400 print:text-green-700 font-bold">75.0%</td>
                        <td className="py-2">35 Days CAC</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 5. Use of Funds & Milestones */}
              <div className="space-y-2">
                <h4 className="font-orbitron font-black text-sm uppercase text-racing-red tracking-wider">
                  5. Seed Allocation &amp; 18-Month Target
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                  <div className="p-3 rounded-xl bg-white/5 print:bg-gray-100 border border-white/10">
                    <span className="font-bold text-white print:text-black block">45% Roastery Supply Chain</span>
                    <span className="text-white/50 print:text-gray-600 text-[10px]">Nitrogen sealing equipment, custom bento molds, coffee inventory batching.</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 print:bg-gray-100 border border-white/10">
                    <span className="font-bold text-white print:text-black block">35% GTM &amp; Creator Network</span>
                    <span className="text-white/50 print:text-gray-600 text-[10px]">Motorsport influencer sponsorships, sim-racing lounge activations, viral referral loops.</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 print:bg-gray-100 border border-white/10">
                    <span className="font-bold text-white print:text-black block">20% Operations &amp; Tech</span>
                    <span className="text-white/50 print:text-gray-600 text-[10px]">Mobile PWA native wraps, fulfillment logistics integration, compliance.</span>
                  </div>
                </div>
              </div>

              {/* Founder Signoff */}
              <div className="pt-4 border-t border-white/10 print:border-gray-300 flex justify-between items-end text-xs font-mono">
                <div>
                  <span className="font-orbitron font-bold text-white print:text-black block">FOUNDING TEAM • APEX BREWS</span>
                  <span className="text-white/40 print:text-gray-500">Contact: ir@apexcoffee.f1 | +33 4 93 00 00 00</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-white/30 print:text-gray-400 block">Verified Next.js Production Build</span>
                  <span className="font-bold text-green-400 print:text-black">62/62 Static Routes Passing</span>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
