'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Flag,
  Gauge,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Users,
  Wrench,
} from 'lucide-react';
import { useLocation } from '@/context/LocationContext';
import { useAuth } from '@/context/AuthContext';

const ApexSteeringWheel3D = dynamic(() => import('@/components/ApexSteeringWheel3D'), {
  ssr: false,
  loading: () => (
    <div className="h-96 rounded-3xl bg-zinc-900/60 border border-white/10 animate-pulse flex items-center justify-center font-orbitron text-xs uppercase text-white/50">
      Initializing 3D Telemetry Steering Yoke...
    </div>
  ),
});

// Original motorsport editorial & sample telemetry showcase (100% independent, zero copyrighted logos or trademarks)
const SAMPLE_CALENDAR = [
  { round: 'R01', grandPrix: 'Melbourne Park Opener', location: 'Australia', dates: 'Mar 14 – 16', watchTimeRo: '06:00 EET', roastPairing: 'Flash-Iced Kenya AA V60' },
  { round: 'R02', grandPrix: 'Suzuka Figure-Eight Classic', location: 'Japan', dates: 'Apr 04 – 06', watchTimeRo: '08:00 EEST', roastPairing: 'Uji Ceremonial Matcha Latte' },
  { round: 'R03', grandPrix: 'Emilia Heritage Circuit Round', location: 'Italy', dates: 'May 16 – 18', watchTimeRo: '16:00 EEST', roastPairing: 'Apex Double Ristretto' },
  { round: 'R04', grandPrix: 'Harbor Street Circuit Classic', location: 'Monaco', dates: 'May 23 – 25', watchTimeRo: '16:00 EEST', roastPairing: 'Grand Prix 3-Stage Flight' },
  { round: 'R05', grandPrix: 'Northampton High-Speed Sweepers', location: 'United Kingdom', dates: 'Jul 04 – 06', watchTimeRo: '17:00 EEST', roastPairing: 'Aged Cheddar Scone & Cortado' },
  { round: 'R06', grandPrix: 'Ardennes Forest Endurance Round', location: 'Belgium', dates: 'Jul 25 – 27', watchTimeRo: '16:00 EEST', roastPairing: 'Carbon-Weave Espresso Brownie' },
  { round: 'R07', grandPrix: 'Northern Italian Speed Cathedral', location: 'Italy', dates: 'Sep 05 – 07', watchTimeRo: '16:00 EEST', roastPairing: 'Burrata Focaccia & Espresso' },
  { round: 'R08', grandPrix: 'Marina Twilight Season Finale', location: 'UAE', dates: 'Dec 05 – 07', watchTimeRo: '15:00 EET', roastPairing: 'Wet-Compound Citrus Cold Brew Tonic' },
];

const SAMPLE_DRIVERS = [
  { number: '#04', name: 'Luca Moretti (Original APEX Archetype)', style: 'Late-braking qualifying specialist', avgReactionMs: 184, favoriteBrew: 'Double Ristretto • 93°C' },
  { number: '#16', name: 'Henrik Lindqvist (Original APEX Archetype)', style: 'Smooth tire-whisperer & wet-weather master', avgReactionMs: 191, favoriteBrew: 'V60 Washed Ethiopia Pour-Over' },
  { number: '#27', name: 'Mateo Álvarez (Original APEX Archetype)', style: 'High-downforce sector-2 attack', avgReactionMs: 188, favoriteBrew: 'Pit-Wall Precision Cortado' },
  { number: '#81', name: 'Oliver Vance (Original APEX Archetype)', style: 'Data-driven endurance strategist', avgReactionMs: 195, favoriteBrew: 'Citrus Cold Brew Tonic' },
];

const SAMPLE_TEAMS = [
  { name: 'Rosso Corsa Dynamics (Original Concept)', philosophy: 'High-revving power unit focus & aggressive undercut pit windows', color: '#E10600' },
  { name: 'AeroVector Engineering (Original Concept)', philosophy: 'Low-drag floor efficiency & long-stint hard-compound consistency', color: '#00D2BE' },
  { name: 'Solaris Motorsport Works (Original Concept)', philosophy: 'Front-axle mechanical grip & rapid sub-2.2s pit crew choreography', color: '#FF8000' },
  { name: 'Verde Telemetry Lab (Original Concept)', philosophy: 'Wind-tunnel diffuser downforce & adaptive weather strategy', color: '#22C55E' },
];

const ARTICLES = [
  {
    tag: 'COFFEE × TELEMETRY',
    readTime: '4 min read',
    title: 'Why 9.2 Bars of Pressure Matters in Both Hydraulics and Espresso',
    excerpt:
      'Exploring flow-rate profiling: how pre-infusion saturation mirrors progressive throttle application out of slow-speed chicanes to prevent channeling.',
  },
  {
    tag: 'CIRCUIT ANALYSIS',
    readTime: '5 min read',
    title: 'Thermal Windows: Soft-Compound Racing Rubber vs. Drum Roaster Curves',
    excerpt:
      'Managing exothermic first-crack heat transfer in specialty coffee shares surprising physics with keeping racing slicks inside their 95°C operating window.',
  },
  {
    tag: 'RACE DAY HOSPITALITY',
    readTime: '3 min read',
    title: 'How Our Constanța Lounge Synchronizes Multi-Screen Sector Timing',
    excerpt:
      'Inside the acoustics, sightlines, and table pre-ordering workflow that ensures hot focaccia arrives strictly during formation laps — never mid-overtake.',
  },
];

const WHEEL_CORNERS = [
  { id: 'FL', label: 'Front Left' },
  { id: 'FR', label: 'Front Right' },
  { id: 'RL', label: 'Rear Left' },
  { id: 'RR', label: 'Rear Right' },
] as const;

export default function RacingExperiencePage() {
  const { activeLocation, raceWeekendMode, setRaceWeekendOverride } = useLocation();
  const { user } = useAuth();

  const [events, setEvents] = useState<any[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [seats, setSeats] = useState(2);
  const [notes, setNotes] = useState('');
  const [bookingFeedback, setBookingFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Live Race Weekend Countdown state
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Animated Pit Stop Timer Challenge state
  const [pitPhase, setPitPhase] = useState<'IDLE' | 'LIGHTS' | 'LIVE' | 'DONE' | 'JUMP'>('IDLE');
  const [litLights, setLitLights] = useState<number>(0);
  const [lockedWheels, setLockedWheels] = useState<Record<string, boolean>>({});
  const [pitElapsedMs, setPitElapsedMs] = useState<number>(0);
  const [bestPitMs, setBestPitMs] = useState<number | null>(null);
  const pitStartRef = useRef<number>(0);
  const lightTimersRef = useRef<NodeJS.Timeout[]>([]);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Tick pit stopwatch at 30ms resolution while LIVE
  useEffect(() => {
    if (pitPhase !== 'LIVE') return;
    const t = setInterval(() => {
      setPitElapsedMs(Date.now() - pitStartRef.current);
    }, 30);
    return () => clearInterval(t);
  }, [pitPhase]);

  const clearPitTimers = () => {
    lightTimersRef.current.forEach(clearTimeout);
    lightTimersRef.current = [];
  };

  useEffect(() => () => clearPitTimers(), []);

  const startPitStopSequence = () => {
    clearPitTimers();
    setLockedWheels({});
    setPitElapsedMs(0);
    setLitLights(1);
    setPitPhase('LIGHTS');

    for (let i = 2; i <= 5; i++) {
      const tm = setTimeout(() => setLitLights(i), (i - 1) * 550);
      lightTimersRef.current.push(tm);
    }

    const randomHold = 2600 + Math.floor(Math.random() * 900);
    const goTimer = setTimeout(() => {
      setLitLights(0);
      pitStartRef.current = Date.now();
      setPitPhase('LIVE');
    }, randomHold);
    lightTimersRef.current.push(goTimer);
  };

  const handleWheelGunClick = (cornerId: string) => {
    if (pitPhase === 'LIGHTS') {
      clearPitTimers();
      setPitPhase('JUMP');
      setLitLights(0);
      return;
    }
    if (pitPhase !== 'LIVE') return;

    setLockedWheels((prev) => {
      if (prev[cornerId]) return prev;
      const next = { ...prev, [cornerId]: true };
      if (Object.keys(next).length === WHEEL_CORNERS.length) {
        const finalMs = Date.now() - pitStartRef.current;
        setPitElapsedMs(finalMs);
        setPitPhase('DONE');
        setBestPitMs((prevBest) => (prevBest === null || finalMs < prevBest ? finalMs : prevBest));
      }
      return next;
    });
  };

  const loadEvents = useCallback(async () => {
    try {
      const q = activeLocation?.id ? `?locationId=${activeLocation.id}` : '';
      const res = await fetch(`/api/v1/events${q}`, { cache: 'no-store' });
      const data = await res.json();
      setEvents(data.events || []);
    } catch {
      // ignore
    }
  }, [activeLocation?.id]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (user) {
      setGuestName(user.fullName || '');
      setGuestEmail(user.email || '');
      setGuestPhone(user.phone || '');
    }
  }, [user]);

  // Next upcoming race weekend event for live countdown
  const nextUpcomingEvent = useMemo(() => {
    const future = events
      .filter((e) => new Date(e.eventDate).getTime() > nowMs)
      .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());
    if (future.length > 0) return future[0];
    // Fallback to next Sunday 16:00 if no future DB event in current window
    const fallbackDate = new Date(nowMs + 3 * 24 * 3600 * 1000);
    return {
      id: 'upcoming-watch-party',
      title: 'Grand Prix Live Screening & Specialty Espresso Flight',
      eventDate: fallbackDate.toISOString(),
      location: { shortName: activeLocation?.shortName || 'Constanța Flagship' },
    };
  }, [events, nowMs, activeLocation?.shortName]);

  const countdown = useMemo(() => {
    const diff = Math.max(0, new Date(nextUpcomingEvent.eventDate).getTime() - nowMs);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    return { days, hours, minutes, seconds };
  }, [nextUpcomingEvent.eventDate, nowMs]);

  const handleBookEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setSubmitting(true);
    setBookingFeedback(null);

    try {
      const res = await fetch('/api/v1/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reserve',
          eventId: selectedEvent.id,
          guestName,
          guestEmail,
          guestPhone,
          seats,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingFeedback({ type: 'err', text: data.error || 'Could not reserve event seats.' });
      } else {
        setBookingFeedback({
          type: 'ok',
          text: `Confirmed! Code ${data.reservation.confirmationCode} for ${seats} seat(s) at "${selectedEvent.title}".`,
        });
        await loadEvents();
      }
    } catch {
      setBookingFeedback({ type: 'err', text: 'Network error while reserving seats.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-20">
      {/* Header + Race Weekend Mode Theme Switch */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 border-b border-white/10 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-racing-red/15 border border-racing-red/40 text-racing-red font-orbitron text-[11px] font-bold uppercase tracking-widest mb-4">
              <Compass size={14} />
              <span>APEX Racing Experience</span>
            </div>
            <h1 className="font-orbitron text-3xl sm:text-5xl font-black uppercase tracking-tight">
              Telemetry, 3D Cockpit &amp; Live Watch Parties
            </h1>
            <p className="text-sm sm:text-base text-white/65 max-w-2xl mt-3">
              Track the live race weekend countdown, test our 3D telemetry steering wheel and pit-stop stopwatch challenge, and reserve lounge seats for upcoming screenings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start">
            <button
              type="button"
              onClick={() => setRaceWeekendOverride(!raceWeekendMode)}
              aria-pressed={raceWeekendMode}
              className={`px-5 py-3 rounded-2xl border font-orbitron text-xs font-bold uppercase tracking-wider flex items-center gap-2.5 cursor-pointer transition-all ${
                raceWeekendMode
                  ? 'bg-racing-red text-white border-racing-red shadow-[0_0_24px_rgba(225,6,0,0.4)]'
                  : 'bg-zinc-900 text-white/75 border-white/15 hover:text-white'
              }`}
            >
              <Sparkles size={15} />
              <span>Race Weekend Mode: {raceWeekendMode ? 'ON' : 'OFF'}</span>
            </button>

            <Link
              href="/reservations"
              className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 font-orbitron text-xs font-bold uppercase tracking-wider"
            >
              Book Simulator / Event Table
            </Link>
          </div>
        </div>

        {/* Live Race Weekend Countdown Bar */}
        <div className="rounded-3xl bg-gradient-to-r from-racing-red/20 via-zinc-900 to-black border border-racing-red/40 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-racing-red">
              <Clock size={14} />
              <span>NEXT RACE WEEKEND COUNTDOWN • {nextUpcomingEvent.location?.shortName || 'ALL VENUES'}</span>
            </div>
            <h2 className="font-orbitron text-xl sm:text-2xl font-black uppercase text-white">
              {nextUpcomingEvent.title}
            </h2>
            <p className="text-xs text-white/60 font-mono">
              Lights Out: {new Date(nextUpcomingEvent.eventDate).toLocaleString('ro-RO')}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2.5 sm:gap-4 shrink-0">
            {[
              { label: 'DAYS', val: countdown.days },
              { label: 'HRS', val: countdown.hours },
              { label: 'MIN', val: countdown.minutes },
              { label: 'SEC', val: countdown.seconds },
            ].map((unit) => (
              <div
                key={unit.label}
                className="px-3.5 sm:px-5 py-3 rounded-2xl bg-black/75 border border-white/15 text-center min-w-[68px]"
              >
                <div className="font-orbitron text-xl sm:text-3xl font-black text-white">
                  {String(unit.val).padStart(2, '0')}
                </div>
                <div className="font-mono text-[10px] text-racing-red uppercase tracking-widest mt-0.5">
                  {unit.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[11px] font-mono text-white/45">
          Compliance Notice: All 3D graphics, telemetry visualizations, driver archetypes, constructor concepts, and circuit analyses on this page are 100% original APEX Paddock creative works — independently operated and unaffiliated with Formula 1 or the FIA.
        </p>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-20">
        {/* 1. INTERACTIVE 3D TELEMETRY STEERING WHEEL */}
        <section aria-label="Interactive 3D Steering Wheel">
          <ApexSteeringWheel3D />
        </section>

        {/* 2. ANIMATED PIT STOP TIMER & TELEMETRY GRAPHICS */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Interactive Pit Stop Timer */}
          <div className="lg:col-span-7 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-xs uppercase text-racing-red">
                  <Timer size={14} />
                  <span>INTERACTIVE PIT CREW CHALLENGE</span>
                </div>
                <h2 className="font-orbitron text-2xl font-black uppercase mt-1">
                  Animated Pit Stop Timer
                </h2>
                <p className="text-xs text-white/65 mt-1 max-w-xl">
                  Wait for the 5 gantry lights to go out, then lock all 4 wheel guns as fast as possible. Sub-2.40s earns Crew Chief status!
                </p>
              </div>
              {bestPitMs !== null && (
                <div className="px-4 py-2 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-right">
                  <div className="font-mono text-[10px] text-emerald-300 uppercase">SESSION BEST</div>
                  <div className="font-orbitron text-lg font-black text-white">
                    {(bestPitMs / 1000).toFixed(3)}s
                  </div>
                </div>
              )}
            </div>

            {/* 5 Start Gantry Lights + Live Millisecond Clock */}
            <div className="p-5 rounded-2xl bg-black/70 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-5">
              <div className="flex items-center gap-2.5" aria-label="Pit gantry lights">
                {[1, 2, 3, 4, 5].map((n) => {
                  const active = litLights >= n;
                  return (
                    <div
                      key={n}
                      className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 transition-all ${
                        active
                          ? 'bg-racing-red border-red-300 shadow-[0_0_20px_rgba(225,6,0,0.85)]'
                          : pitPhase === 'LIVE'
                          ? 'bg-emerald-500/25 border-emerald-400'
                          : 'bg-zinc-900 border-white/15'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="text-center sm:text-right">
                <div className="font-mono text-[10px] uppercase text-white/45">
                  {pitPhase === 'IDLE'
                    ? 'READY IN PIT BOX'
                    : pitPhase === 'LIGHTS'
                    ? 'HOLD FOR GREEN...'
                    : pitPhase === 'JUMP'
                    ? 'UNSAFE RELEASE (FALSE START!)'
                    : pitPhase === 'LIVE'
                    ? 'LOCK ALL 4 WHEEL GUNS!'
                    : 'BOX CLEAR — GREEN LIGHT!'}
                </div>
                <div
                  className={`font-orbitron text-3xl sm:text-4xl font-black tracking-tight ${
                    pitPhase === 'JUMP'
                      ? 'text-amber-400'
                      : pitPhase === 'DONE'
                      ? 'text-emerald-400'
                      : 'text-white'
                  }`}
                >
                  {(pitElapsedMs / 1000).toFixed(3)}s
                </div>
              </div>
            </div>

            {/* 4 Wheel Gun Stations */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {WHEEL_CORNERS.map((corner) => {
                const locked = Boolean(lockedWheels[corner.id]);
                return (
                  <button
                    key={corner.id}
                    type="button"
                    disabled={pitPhase === 'IDLE' || pitPhase === 'DONE' || locked}
                    onClick={() => handleWheelGunClick(corner.id)}
                    className={`p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                      locked
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : pitPhase === 'LIVE'
                        ? 'bg-racing-red/20 hover:bg-racing-red border-racing-red text-white shadow-[0_0_18px_rgba(225,6,0,0.3)]'
                        : 'bg-black/45 border-white/10 text-white/50'
                    }`}
                  >
                    <Wrench size={18} className="mx-auto mb-1.5" />
                    <div className="font-orbitron text-xs font-black uppercase">{corner.id}</div>
                    <div className="font-mono text-[10px] mt-0.5">
                      {locked ? 'LOCKED ✓' : corner.label}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={startPitStopSequence}
                className="px-6 py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center gap-2 cursor-pointer"
              >
                {pitPhase === 'IDLE' ? <Play size={14} /> : <RotateCcw size={14} />}
                <span>{pitPhase === 'IDLE' ? 'Launch Pit Stop Sequence' : 'Run Another Pit Stop'}</span>
              </button>
              <span className="font-mono text-[11px] text-white/50">
                {pitPhase === 'DONE' && pitElapsedMs <= 2400
                  ? 'Podium-grade crew stop! Show at the bar for bragging rights.'
                  : 'Target Crew Benchmark: < 2.400s'}
              </span>
            </div>
          </div>

          {/* Interactive Telemetry-Inspired Graphics Panel */}
          <div className="lg:col-span-5 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 sm:p-8 flex flex-col justify-between space-y-5">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase text-racing-red">
                <Gauge size={14} />
                <span>TELEMETRY TRACE COMPARISON</span>
              </div>
              <h3 className="font-orbitron text-xl font-black uppercase mt-1">
                Espresso Pressure vs. Sector Throttle
              </h3>
              <p className="text-xs text-white/65 mt-1 leading-relaxed">
                Original SVG telemetry curve comparing a 9.2-bar pre-infused espresso extraction profile with an apex exit throttle trace.
              </p>
            </div>

            {/* Original SVG Telemetry Chart */}
            <div className="p-4 rounded-2xl bg-[#07070d] border border-white/10">
              <svg
                viewBox="0 0 360 170"
                className="w-full h-44"
                role="img"
                aria-label="Original telemetry curve comparing espresso pressure and throttle application"
              >
                {/* Grid lines */}
                {[30, 70, 110, 150].map((y) => (
                  <line
                    key={y}
                    x1="20"
                    y1={y}
                    x2="345"
                    y2={y}
                    stroke="rgba(255,255,255,0.08)"
                    strokeDasharray="4 4"
                  />
                ))}
                {/* Throttle trace (Cyan) */}
                <path
                  d="M 20 145 Q 65 140, 95 95 T 175 45 T 260 35 L 345 30"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                />
                {/* 9.2-Bar Espresso Pressure curve (Racing Red) */}
                <path
                  d="M 20 150 Q 55 125, 85 122 Q 115 118, 140 52 L 285 50 Q 320 55, 345 92"
                  fill="none"
                  stroke="#E10600"
                  strokeWidth="3"
                />
                <circle cx="140" cy="52" r="4" fill="#E10600" />
                <circle cx="260" cy="35" r="4" fill="#38bdf8" />
                <text x="24" y="20" fill="#E10600" fontSize="9" fontFamily="monospace">
                  ● 9.2 BAR EXTRACTION CURVE
                </text>
                <text x="195" y="20" fill="#38bdf8" fontSize="9" fontFamily="monospace">
                  ● APEX THROTTLE %
                </text>
              </svg>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="font-mono text-[10px] text-white/45">PRE-INFUSION</div>
                <div className="font-orbitron text-sm font-black text-white mt-0.5">3.2 BAR</div>
              </div>
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="font-mono text-[10px] text-white/45">PEAK BREW</div>
                <div className="font-orbitron text-sm font-black text-racing-red mt-0.5">9.2 BAR</div>
              </div>
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="font-mono text-[10px] text-white/45">WATER TEMP</div>
                <div className="font-orbitron text-sm font-black text-cyan-300 mt-0.5">93.4°C</div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. UPCOMING RACE VIEWING EVENTS (DB-BACKED SEAT RESERVATION) */}
        <section>
          <div className="mb-8">
            <span className="font-mono text-xs text-racing-red uppercase tracking-widest">
              LIVE AT {activeLocation?.shortName?.toUpperCase() || 'CONSTANȚA FLAGSHIP'}
            </span>
            <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase mt-1">
              Upcoming Race Viewing &amp; Tasting Events
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {events.map((ev) => (
              <article
                id={`event-${ev.id}`}
                key={ev.id}
                className={`rounded-3xl bg-zinc-900/85 border overflow-hidden flex flex-col justify-between transition-all ${
                  selectedEvent?.id === ev.id
                    ? 'border-racing-red shadow-[0_0_25px_rgba(225,6,0,0.25)]'
                    : 'border-white/10'
                }`}
              >
                <div>
                  <div className="relative h-48 bg-black">
                    <Image
                      src={ev.imageUrl || '/paddock_tracks.png'}
                      alt={ev.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      className="object-cover"
                    />
                    {ev.isRaceWeekend && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-racing-red text-white font-orbitron text-[10px] font-bold uppercase">
                        Race Weekend Special
                      </span>
                    )}
                  </div>
                  <div className="p-6 space-y-2.5">
                    <div className="text-[11px] font-mono text-white/55">
                      {new Date(ev.eventDate).toLocaleString('ro-RO', {
                        weekday: 'short',
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      • {ev.location?.shortName}
                    </div>
                    <h3 className="font-orbitron text-base font-bold uppercase">{ev.title}</h3>
                    {ev.subtitle && <p className="text-xs text-racing-red font-medium">{ev.subtitle}</p>}
                    <p className="text-xs text-white/65 leading-relaxed">{ev.description}</p>
                  </div>
                </div>

                <div className="p-6 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-orbitron text-base font-black">
                      {ev.priceRon > 0 ? `${ev.priceRon} RON / seat` : 'Complimentary'}
                    </div>
                    <div className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                      <Users size={12} />
                      <span>
                        {ev.remainingSeats} of {ev.totalSeats} seats open
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={ev.remainingSeats <= 0}
                    onClick={() => {
                      setSelectedEvent(ev);
                      setBookingFeedback(null);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-40 text-white font-orbitron text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    {ev.remainingSeats <= 0 ? 'Sold Out' : 'Book Seats'}
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Inline Event Seat Reservation Form */}
          {selectedEvent && (
            <form
              onSubmit={handleBookEvent}
              className="mt-8 rounded-3xl bg-zinc-900 border border-racing-red/40 p-6 sm:p-8 space-y-5"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-[11px] text-racing-red uppercase">SEAT RESERVATION</span>
                  <h3 className="font-orbitron text-lg font-bold uppercase">{selectedEvent.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="text-xs text-white/60 hover:text-white cursor-pointer"
                >
                  Close ✕
                </button>
              </div>

              {bookingFeedback && (
                <div
                  className={`p-4 rounded-xl text-xs flex items-center gap-2 ${
                    bookingFeedback.type === 'ok'
                      ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-200'
                      : 'bg-red-500/15 border border-red-500/40 text-red-200'
                  }`}
                >
                  {bookingFeedback.type === 'ok' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  <span>{bookingFeedback.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="ev-name" className="block text-xs font-semibold uppercase text-white/80 mb-1">
                    Full Name *
                  </label>
                  <input
                    id="ev-name"
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                  />
                </div>
                <div>
                  <label htmlFor="ev-email" className="block text-xs font-semibold uppercase text-white/80 mb-1">
                    Email *
                  </label>
                  <input
                    id="ev-email"
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                  />
                </div>
                <div>
                  <label htmlFor="ev-phone" className="block text-xs font-semibold uppercase text-white/80 mb-1">
                    Phone *
                  </label>
                  <input
                    id="ev-phone"
                    type="tel"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+40 744 000 000"
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                  />
                </div>
                <div>
                  <label htmlFor="ev-seats" className="block text-xs font-semibold uppercase text-white/80 mb-1">
                    Seats (Max {Math.min(12, selectedEvent.remainingSeats)}) *
                  </label>
                  <input
                    id="ev-seats"
                    type="number"
                    min={1}
                    max={Math.min(12, selectedEvent.remainingSeats)}
                    required
                    value={seats}
                    onChange={(e) => setSeats(Number(e.target.value))}
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ev-notes" className="block text-xs font-semibold uppercase text-white/80 mb-1">
                  Seating / Beverage Notes (Optional)
                </label>
                <input
                  id="ev-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Front screen sightline, non-dairy welcome drink..."
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase tracking-widest cursor-pointer"
              >
                {submitting ? 'Confirming Seats...' : `Confirm ${seats} Seat(s) • Pay at Venue`}
              </button>
            </form>
          )}
        </section>

        {/* 4. CIRCUIT INFORMATION */}
        <section className="rounded-3xl bg-zinc-900/80 border border-white/10 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-racing-red">
              <Gauge size={15} />
              <span>CIRCUIT OF THE WEEK (ORIGINAL TELEMETRY PROFILE)</span>
            </div>
            <h2 className="font-orbitron text-2xl sm:text-4xl font-black uppercase">
              High-Velocity Low-Downforce Circuit Profile
            </h2>
            <p className="text-sm text-white/70 leading-relaxed">
              Characterized by long full-throttle straights (77% of the lap) followed by heavy 5.4G chicane braking zones. Our roastery honors this contrast with high-clarity espresso shots paired alongside artisan burrata focaccia.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
                <div className="text-[10px] font-mono text-white/45">TRACK LENGTH</div>
                <div className="font-orbitron text-base font-black mt-0.5">5.793 KM</div>
              </div>
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
                <div className="text-[10px] font-mono text-white/45">FULL THROTTLE</div>
                <div className="font-orbitron text-base font-black text-racing-red mt-0.5">77% LAP</div>
              </div>
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
                <div className="text-[10px] font-mono text-white/45">PEAK BRAKING</div>
                <div className="font-orbitron text-base font-black mt-0.5">5.4 G</div>
              </div>
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
                <div className="text-[10px] font-mono text-white/45">CAFÉ PAIRING</div>
                <div className="font-orbitron text-xs font-bold text-amber-400 mt-1">9.2 BAR RISTRETTO</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative h-64 sm:h-72 rounded-2xl overflow-hidden border border-white/10 bg-[#08080e] flex items-center justify-center p-6">
            {/* 100% Original Vector Circuit Diagram */}
            <svg
              viewBox="0 0 320 200"
              className="w-full h-full"
              role="img"
              aria-label="Original high-speed circuit vector diagram"
            >
              <path
                d="M 45 155 L 235 155 Q 275 155 275 120 L 275 75 Q 275 45 240 45 L 185 45 L 155 75 L 95 75 Q 60 75 55 110 Z"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="12"
                strokeLinejoin="round"
              />
              <path
                d="M 45 155 L 235 155 Q 275 155 275 120 L 275 75 Q 275 45 240 45 L 185 45 L 155 75 L 95 75 Q 60 75 55 110 Z"
                fill="none"
                stroke="#E10600"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <circle cx="140" cy="155" r="5" fill="#ffffff" />
              <text x="115" y="176" fill="#ffffff" fontSize="9" fontFamily="monospace">
                START / PIT WALL
              </text>
              <text x="195" y="34" fill="#38bdf8" fontSize="9" fontFamily="monospace">
                SECTOR 2 CHICANE
              </text>
            </svg>
          </div>
        </section>

        {/* 5. RACING SCREENING CALENDAR */}
        <section>
          <div className="flex items-center gap-2 text-racing-red font-mono text-xs uppercase tracking-widest mb-2">
            <Calendar size={14} />
            <span>SEASON VIEWING SCHEDULE</span>
          </div>
          <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase mb-6">
            Motorsport Café Screening Calendar
          </h2>

          <div
            tabIndex={0}
            role="region"
            aria-label="Season race screening calendar"
            className="overflow-x-auto rounded-2xl border border-white/10 bg-zinc-900/70"
          >
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-black/60 font-orbitron text-[11px] uppercase tracking-wider text-white/70">
                <tr>
                  <th className="py-3.5 px-4">Round</th>
                  <th className="py-3.5 px-4">Circuit Event</th>
                  <th className="py-3.5 px-4">Country</th>
                  <th className="py-3.5 px-4">Dates</th>
                  <th className="py-3.5 px-4">Screening (RO)</th>
                  <th className="py-3.5 px-4">Barista Pairing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {SAMPLE_CALENDAR.map((row) => (
                  <tr key={row.round} className="hover:bg-white/5">
                    <th className="py-3.5 px-4 font-mono text-racing-red font-bold">{row.round}</th>
                    <td className="py-3.5 px-4 font-semibold text-white">{row.grandPrix}</td>
                    <td className="py-3.5 px-4 text-white/65">{row.location}</td>
                    <td className="py-3.5 px-4 font-mono text-white/75">{row.dates}</td>
                    <td className="py-3.5 px-4 font-mono text-emerald-400">{row.watchTimeRo}</td>
                    <td className="py-3.5 px-4 text-white/75">{row.roastPairing}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 6. DRIVER & TEAM PROFILES */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-racing-red">
              <Flag size={14} />
              <span>ORIGINAL DRIVER PROFILES</span>
            </div>
            <h2 className="font-orbitron text-xl font-black uppercase">Driver Telemetry Archetypes</h2>
            <div className="space-y-3">
              {SAMPLE_DRIVERS.map((d) => (
                <div key={d.number} className="p-4 rounded-2xl bg-black/45 border border-white/10 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-orbitron text-sm font-black text-racing-red">{d.number}</span>
                      <span className="font-orbitron text-xs font-bold uppercase">{d.name}</span>
                    </div>
                    <p className="text-xs text-white/60 mt-1">{d.style}</p>
                    <p className="text-[11px] text-amber-300/90 font-mono mt-1">Café Order: {d.favoriteBrew}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-mono text-white/45">START REACTION</div>
                    <div className="font-mono text-sm font-bold text-white">{d.avgReactionMs} ms</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-racing-red">
              <Gauge size={14} />
              <span>ORIGINAL TEAM PROFILES</span>
            </div>
            <h2 className="font-orbitron text-xl font-black uppercase">Constructor Engineering Philosophies</h2>
            <div className="space-y-3">
              {SAMPLE_TEAMS.map((t) => (
                <div key={t.name} className="p-4 rounded-2xl bg-black/45 border border-white/10 flex items-start gap-3.5">
                  <span
                    className="w-2 h-12 rounded-full shrink-0 mt-0.5"
                    style={{ backgroundColor: t.color }}
                  />
                  <div>
                    <h3 className="font-orbitron text-xs font-bold uppercase text-white">{t.name}</h3>
                    <p className="text-xs text-white/65 mt-1 leading-relaxed">{t.philosophy}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. RACING-THEMED ARTICLES */}
        <section>
          <div className="flex items-center gap-2 text-racing-red font-mono text-xs uppercase tracking-widest mb-2">
            <BookOpen size={14} />
            <span>PADDOCK JOURNAL</span>
          </div>
          <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase mb-6">
            Motorsport &amp; Roastery Articles
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ARTICLES.map((art) => (
              <article
                key={art.title}
                className="rounded-2xl bg-zinc-900/80 border border-white/10 p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-racing-red font-bold">{art.tag}</span>
                    <span className="text-white/45">{art.readTime}</span>
                  </div>
                  <h3 className="font-orbitron text-sm font-bold uppercase leading-snug text-white">
                    {art.title}
                  </h3>
                  <p className="text-xs text-white/65 leading-relaxed">{art.excerpt}</p>
                </div>
                <span className="text-[11px] font-orbitron uppercase tracking-wider text-white/50">
                  Original APEX Editorial
                </span>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
