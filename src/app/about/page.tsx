'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Award, CalendarCheck, Coffee, Flame, Gauge, Layers, MapPin, ShieldCheck } from 'lucide-react';

const GALLERY = [
  {
    src: '/paddock_lounge.png',
    title: 'Main Grandstand Espresso Lounge',
    caption: 'Brushed dark graphite, warm walnut banquettes, and acoustic carbon-weave ceiling baffles.',
  },
  {
    src: '/coffee_split.png',
    title: '9-Bar Telemetry Extraction Counter',
    caption: 'Gravimetric scales, multi-boiler temperature stability, and refractometer quality checks.',
  },
  {
    src: '/circuit_academy.png',
    title: 'Sensory Cupping & Roasting Studio',
    caption: 'Small-batch micro-lot profiling and weekend public tasting workshops.',
  },
  {
    src: '/paddock_tracks.png',
    title: 'Race Weekend Screening Wall',
    caption: 'Synchronized sector timing display and tiered lounge sightlines for Grand Prix Sundays.',
  },
  {
    src: '/tifosi_croissant.png',
    title: 'Morning Viennoiserie & Bistro Pass',
    caption: '72-hour fermented sourdough croissants, brioche plates, and seasonal artisan dishes.',
  },
  {
    src: '/paddock_teams.png',
    title: 'Aero Simulator & Private Booths',
    caption: 'Direct-drive racing rigs alongside intimate group booths for private celebrations.',
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-20">
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 border-b border-white/10">
        <span className="font-mono text-xs uppercase tracking-widest text-racing-red">
          ABOUT APEX PADDOCK CAFÉ &amp; BISTRO
        </span>
        <h1 className="font-orbitron text-3xl sm:text-5xl font-black uppercase tracking-tight mt-2 max-w-4xl">
          Engineered for Specialty Coffee Lovers &amp; Motorsport Enthusiasts.
        </h1>
        <p className="text-base text-white/70 max-w-3xl mt-5 leading-relaxed">
          APEX Paddock Café began on Bulevardul Tomis 65 in Constanța with a clear philosophy: treat every cup of specialty coffee and every plate from our kitchen with the discipline, hospitality, and telemetry precision of an elite racing garage.
        </p>
      </section>

      {/* Brand Story & Future Multi-Location Concept */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-7 space-y-3">
          <Gauge className="text-racing-red" size={26} />
          <h2 className="font-orbitron text-lg font-bold uppercase">Precision Extraction</h2>
          <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
            Every espresso recipe is dialed in each morning for water mineral balance, grind distribution, pressure curve, and brew ratio — delivering repeatable sweetness in every cup.
          </p>
        </div>

        <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-7 space-y-3">
          <Flame className="text-racing-red" size={26} />
          <h2 className="font-orbitron text-lg font-bold uppercase">Café to Full Bistro</h2>
          <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
            From morning laminated croissants and poached brioche eggs to stone-baked rosemary focaccia and dry-aged sliders, our kitchen transitions effortlessly from daytime café to evening bistro.
          </p>
        </div>

        <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-7 space-y-3">
          <Layers className="text-racing-red" size={26} />
          <h2 className="font-orbitron text-lg font-bold uppercase">Multi-Location Architecture</h2>
          <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
            Starting from our Constanța Flagship Café and expanding into București Floreasca Bistro, each venue operates bespoke floor plans, local inventory, and dedicated hospitality teams under one Paddock Pass.
          </p>
        </div>
      </section>

      {/* Atmosphere Breakdown */}
      <section className="bg-zinc-950 border-y border-white/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="font-mono text-xs text-racing-red uppercase tracking-widest">
              THE ATMOSPHERE
            </span>
            <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase">
              Subtle Carbon, Warm Hospitality, Zero Cliché
            </h2>
            <p className="text-sm text-white/70 leading-relaxed">
              Rather than loud memorabilia, APEX pairs matte graphite stonework, subtle anodized red accents, and bespoke telemetry lighting with warm acoustics — equally suited for focused morning laptop sessions, afternoon espresso flights, or thrilling Sunday Grand Prix watch parties.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/reservations"
                className="px-5 py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
              >
                <CalendarCheck size={15} />
                Reserve Your Table
              </Link>
              <Link
                href="/menu"
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-orbitron text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
              >
                <Coffee size={15} />
                Explore RON Menu
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4 text-xs">
            <div className="p-5 rounded-2xl bg-zinc-900 border border-white/10">
              <div className="font-orbitron text-2xl font-black text-racing-red">100%</div>
              <div className="font-orbitron uppercase font-bold mt-1">Specialty Grade</div>
              <p className="text-white/55 mt-1">86+ SCA score single-origin &amp; seasonal blends.</p>
            </div>
            <div className="p-5 rounded-2xl bg-zinc-900 border border-white/10">
              <div className="font-orbitron text-2xl font-black text-white">4 Zones</div>
              <div className="font-orbitron uppercase font-bold mt-1">Distinct Seating</div>
              <p className="text-white/55 mt-1">Interior Lounge, Pit-Wall Terrace, Simulator Bay &amp; VIP Booth.</p>
            </div>
            <div className="p-5 rounded-2xl bg-zinc-900 border border-white/10">
              <div className="font-orbitron text-2xl font-black text-white">72h</div>
              <div className="font-orbitron uppercase font-bold mt-1">Cold Fermentation</div>
              <p className="text-white/55 mt-1">Artisanal sourdough focaccia &amp; French butter pastry doughs.</p>
            </div>
            <div className="p-5 rounded-2xl bg-zinc-900 border border-white/10">
              <div className="font-orbitron text-2xl font-black text-racing-red">Independent</div>
              <div className="font-orbitron uppercase font-bold mt-1">Original Brand</div>
              <p className="text-white/55 mt-1">Crafted from the ground up with original design &amp; identity.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="mb-8">
          <span className="font-mono text-xs text-racing-red uppercase tracking-widest">
            VISUAL GALLERY
          </span>
          <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase mt-1">
            Inside APEX Paddock
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {GALLERY.map((item) => (
            <figure
              key={item.title}
              className="rounded-2xl overflow-hidden bg-zinc-900/80 border border-white/10 flex flex-col"
            >
              <div className="relative h-56 bg-black">
                <Image
                  src={item.src}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="p-5 space-y-1">
                <div className="font-orbitron text-sm font-bold uppercase text-white">{item.title}</div>
                <p className="text-xs text-white/60 leading-relaxed">{item.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </main>
  );
}
