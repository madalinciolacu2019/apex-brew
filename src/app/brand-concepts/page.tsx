'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Columns3, Layers, Palette, ShieldCheck, Sparkles, Square } from 'lucide-react';
import F1BrandConceptStage, { BrandConceptSpec } from '@/components/F1BrandConceptStage';

const CONCEPTS: BrandConceptSpec[] = [
  {
    id: 'silver-teal',
    code: 'CONCEPT 01',
    title: 'Silver-Arrow & Electric Teal',
    inspirationTitle: 'Mercedes-AMG Petronas Inspired',
    inspirationNote:
      'Brushed liquid silver bodywork, exposed obsidian carbon-weave wings, and razor-sharp electric emerald-teal aero pinstriping with tightly tapered undercut sidepods and pushrod front suspension.',
    subtitle: 'PRECISION SPECIALTY ROASTERY',
    bodyColor: '#aeb6c4',
    secondaryCarbon: '#111319',
    accentPrimary: '#00d2be',
    accentSecondary: '#e5e9f0',
    tireRingColor: '#00d2be',
    studioGlowColor: '#00d2be',
    metalness: 0.88,
    roughness: 0.22,
    clearcoat: 0.9,
    aeroNote: 'SCULPTED UNDERCUT • CARBON PUSHROD',
    renderImageUrl: '/brand-concepts/concept-1-silver-teal.jpg',
  },
  {
    id: 'crimson-carbon',
    code: 'CONCEPT 02',
    title: 'Rosso Corsa & Satin Carbon',
    inspirationTitle: 'Scuderia Ferrari Inspired',
    inspirationNote:
      'Iconic Italian satin racing crimson red paired with raw exposed carbon aero planes, warm champagne-espresso gold pin-lines, deeply sculpted in-wash sidepods, and sleek red sidewall slicks.',
    subtitle: 'ARTISANAL MOTORSPORT HOSPITALITY',
    bodyColor: '#c80815',
    secondaryCarbon: '#101016',
    accentPrimary: '#ff2800',
    accentSecondary: '#f3e5ab',
    tireRingColor: '#ff2800',
    studioGlowColor: '#e10600',
    metalness: 0.42,
    roughness: 0.28,
    clearcoat: 0.95,
    aeroNote: 'IN-WASH SIDEPODS • ESPRESSO GOLD ACCENT',
    renderImageUrl: '/brand-concepts/concept-2-crimson-carbon.jpg',
  },
  {
    id: 'navy-crimson-gold',
    code: 'CONCEPT 03',
    title: 'Midnight Navy, Crimson & Gold',
    inspirationTitle: 'Oracle Red Bull Racing Inspired',
    inspirationNote:
      'Stealth matte midnight navy chassis, raw carbon floor strakes, vibrant crimson leading-edge highlights, and warm sunburst gold nose & roll-hoop accents framing aggressive downwash sidepods.',
    subtitle: 'HIGH-OCTANE ROASTERY & PADDOCK',
    bodyColor: '#121933',
    secondaryCarbon: '#0d0f17',
    accentPrimary: '#e10600',
    accentSecondary: '#f5b800',
    tireRingColor: '#f5b800',
    studioGlowColor: '#e10600',
    metalness: 0.35,
    roughness: 0.56,
    clearcoat: 0.22,
    aeroNote: 'DOWNWASH SIDEPODS • MATTE STEALTH COAT',
    renderImageUrl: '/brand-concepts/concept-3-navy-crimson-gold.jpg',
  },
];

export default function BrandConceptsPage() {
  const [layoutMode, setLayoutMode] = useState<'compare' | 'spotlight'>('compare');
  const [selectedId, setSelectedId] = useState<BrandConceptSpec['id']>('silver-teal');
  const [viewMode, setViewMode] = useState<'studio' | '3d'>('studio');

  const activeConcept = CONCEPTS.find((c) => c.id === selectedId) || CONCEPTS[0];

  const renderVisual = (concept: BrandConceptSpec) => {
    if (viewMode === 'studio' && concept.renderImageUrl) {
      return (
        <div className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden bg-[#06070c] border border-white/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={concept.renderImageUrl}
            alt={`Coffee x F1 — ${concept.title}`}
            className="w-full h-full object-cover"
          />
        </div>
      );
    }
    return <F1BrandConceptStage spec={concept} interactive />;
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-racing-red/15 border border-racing-red/40 font-mono text-[10px] uppercase tracking-widest text-racing-red">
              <Sparkles size={12} />
              <span>Original Automotive Identity Exploration</span>
            </div>
            <h1 className="font-orbitron text-3xl sm:text-4xl font-black uppercase tracking-wider text-white">
              Coffee × F1 Brand Identity Concepts
            </h1>
            <p className="text-sm text-white/70 leading-relaxed">
              Three separate studio visual concepts showcasing authentic ground-effect Formula 1 proportions from a front three-quarter angle — featuring sculpted front wings, wishbone suspension, titanium Halo cockpit, undercut sidepods, DRS rear wing, and slick racing tires paired cleanly with the original Coffee × F1 lockup.
            </p>
          </div>

          {/* Layout & View Toggles */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 bg-zinc-900/90 border border-white/10 p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => setViewMode('studio')}
                className={`px-3 py-2 rounded-xl font-orbitron text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  viewMode === 'studio'
                    ? 'bg-white text-black'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                Studio Render
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`px-3 py-2 rounded-xl font-orbitron text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  viewMode === '3d'
                    ? 'bg-white text-black'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                Interactive 3D
              </button>
            </div>

            <div className="flex items-center gap-1 bg-zinc-900/90 border border-white/10 p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => setLayoutMode('compare')}
                className={`px-4 py-2 rounded-xl font-orbitron text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  layoutMode === 'compare'
                    ? 'bg-racing-red text-white shadow-[0_0_16px_rgba(225,6,0,0.3)]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <Columns3 size={14} />
                <span>Compare All 3</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('spotlight')}
                className={`px-4 py-2 rounded-xl font-orbitron text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  layoutMode === 'spotlight'
                    ? 'bg-racing-red text-white shadow-[0_0_16px_rgba(225,6,0,0.3)]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <Square size={14} />
                <span>Studio Focus</span>
              </button>
            </div>
          </div>
        </header>

        {/* Compliance Notice */}
        <div className="rounded-2xl bg-zinc-900/80 border border-white/10 p-4 flex items-start gap-3 text-xs text-white/75">
          <ShieldCheck size={18} className="text-emerald-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-white">Original Creative Direction:</strong> Each concept takes visual palette and aerodynamic proportion cues only. No constructor trademarks, badges, third-party sponsors, or official licensed liveries are reproduced.
          </p>
        </div>

        {layoutMode === 'spotlight' ? (
          <section className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {CONCEPTS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`px-4 py-2.5 rounded-xl border font-orbitron text-xs font-bold uppercase tracking-wider cursor-pointer transition-all ${
                    selectedId === c.id
                      ? 'bg-racing-red/20 border-racing-red text-white'
                      : 'bg-zinc-900/75 border-white/10 text-white/65 hover:text-white'
                  }`}
                >
                  {c.code}: {c.inspirationTitle}
                </button>
              ))}
            </div>

            <div className="rounded-3xl bg-zinc-900/85 border border-white/10 p-5 sm:p-6 space-y-5 shadow-2xl">
              {renderVisual(activeConcept)}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
                <div className="space-y-1">
                  <div className="font-mono text-xs uppercase text-racing-red">
                    {activeConcept.code} • {activeConcept.inspirationTitle}
                  </div>
                  <h2 className="font-orbitron text-xl font-black uppercase text-white">
                    {activeConcept.title}
                  </h2>
                  <p className="text-sm text-white/70 max-w-3xl leading-relaxed">
                    {activeConcept.inspirationNote}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {[
                    activeConcept.bodyColor,
                    activeConcept.secondaryCarbon,
                    activeConcept.accentPrimary,
                    activeConcept.accentSecondary,
                  ].map((hex, i) => (
                    <div key={`${activeConcept.id}-sw-${i}`} className="text-center space-y-1">
                      <div
                        className="w-9 h-9 rounded-xl border border-white/20 shadow-inner"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                      <span className="block font-mono text-[9px] text-white/45 uppercase">
                        {hex}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="space-y-8">
            {CONCEPTS.map((concept) => (
              <article
                key={concept.id}
                className="rounded-3xl bg-zinc-900/85 border border-white/10 overflow-hidden shadow-2xl"
              >
                <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-racing-red to-transparent" />
                <div className="p-5 sm:p-7 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="font-mono text-[11px] uppercase tracking-widest text-racing-red">
                        {concept.code} • {concept.inspirationTitle}
                      </span>
                      <h2 className="font-orbitron text-xl sm:text-2xl font-black uppercase text-white mt-0.5">
                        {concept.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Palette size={14} className="text-white/45" />
                      {[
                        concept.bodyColor,
                        concept.secondaryCarbon,
                        concept.accentPrimary,
                        concept.accentSecondary,
                      ].map((hex, idx) => (
                        <span
                          key={`${concept.id}-chip-${idx}`}
                          title={hex}
                          className="w-6 h-6 rounded-lg border border-white/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {renderVisual(concept)}

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
                    <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-3xl">
                      {concept.inspirationNote}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(concept.id);
                        setLayoutMode('spotlight');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-racing-red border border-white/15 hover:border-racing-red text-white font-orbitron text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 self-start md:self-auto"
                    >
                      <Layers size={13} />
                      <span>Inspect in Focus Mode</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}

        <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 text-xs text-white/60">
          <span>
            Interactive 3D studio stages rendered locally in real-time WebGL PBR lighting with zero external trademarks.
          </span>
          <Link
            href="/"
            className="font-orbitron text-[11px] font-bold uppercase tracking-wider text-racing-red hover:underline"
          >
            Return to Coffee × F1 Home →
          </Link>
        </div>
      </div>
    </main>
  );
}
