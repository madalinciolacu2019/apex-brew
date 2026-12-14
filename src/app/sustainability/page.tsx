'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Coffee,
  FileCheck2,
  Handshake,
  HeartHandshake,
  Leaf,
  Recycle,
  ShieldCheck,
  Zap,
} from 'lucide-react';

const PILLARS: Record<
  string,
  { label: string; icon: React.ComponentType<{ size?: number; className?: string }> }
> = {
  WASTE_REDUCTION: { label: 'Waste Reduction', icon: Recycle },
  REUSABLE_PACKAGING: { label: 'Reusable Packaging', icon: Coffee },
  RESPONSIBLE_SOURCING: { label: 'Responsible Sourcing', icon: Leaf },
  ENERGY_EFFICIENCY: { label: 'Energy Efficiency', icon: Zap },
  COMMUNITY_PROJECTS: { label: 'Community Projects', icon: HeartHandshake },
  ROAD_SAFETY_EDUCATION: { label: 'Road Safety Education', icon: ShieldCheck },
};

export default function SustainabilityPage() {
  const [initiatives, setInitiatives] = useState<any[]>([]);
  const [verifiedContext, setVerifiedContext] = useState<any | null>(null);
  const [legalDisclaimer, setLegalDisclaimer] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/v1/sustainability', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          setInitiatives(data.initiatives || []);
          setVerifiedContext(data.verifiedContext || null);
          setLegalDisclaimer(data.legalDisclaimer || '');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    if (selectedCategory === 'ALL') return initiatives;
    return initiatives.filter((i) => i.category === selectedCategory);
  }, [initiatives, selectedCategory]);

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-14">
        {/* Hero */}
        <section className="rounded-3xl bg-gradient-to-br from-emerald-950/35 via-zinc-900 to-black border border-white/15 p-8 sm:p-12 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-orbitron text-xs font-bold uppercase tracking-widest">
                <Leaf size={14} />
                <span>Evidence-Based Hospitality &amp; Community Impact</span>
              </div>
              <h1 className="font-orbitron text-3xl sm:text-5xl font-black uppercase tracking-tight">
                Sustainability &amp; Road Safety
              </h1>
              <p className="text-sm sm:text-base text-white/70 max-w-3xl leading-relaxed">
                Every environmental, sourcing, energy, and road-safety educational initiative operated across APEX Paddock Café &amp; Bistro is documented with a verifiable operational or invoice basis and updated directly through our administration console.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/partnerships"
                className="px-5 py-3.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-wider inline-flex items-center gap-2"
              >
                <Handshake size={15} />
                <span>Partner on Sustainability</span>
              </Link>
              <Link
                href="/contact?category=CORPORATE_PARTNERSHIP"
                className="px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white font-orbitron text-xs font-bold uppercase tracking-wider"
              >
                Request Audit Documentation
              </Link>
            </div>
          </div>

          {/* Verified Operational Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-black/60 border border-white/10">
              <div className="font-mono text-[10px] text-white/50 uppercase">
                ACTIVE AUDITED VENUES
              </div>
              <div className="font-orbitron text-2xl font-black text-white mt-0.5">
                {verifiedContext?.activeLocationsCount ?? 2} Venues
              </div>
              <p className="text-[11px] text-white/50 mt-0.5">Constanța &amp; București operations</p>
            </div>
            <div className="p-4 rounded-2xl bg-black/60 border border-white/10">
              <div className="font-mono text-[10px] text-white/50 uppercase">
                PUBLISHED EVIDENCE-BASED PROGRAMS
              </div>
              <div className="font-orbitron text-2xl font-black text-emerald-400 mt-0.5">
                {verifiedContext?.publishedInitiativesCount ?? initiatives.length} Initiatives
              </div>
              <p className="text-[11px] text-white/50 mt-0.5">Each backed by operational log basis</p>
            </div>
            <div className="p-4 rounded-2xl bg-black/60 border border-white/10">
              <div className="font-mono text-[10px] text-white/50 uppercase">
                COMMUNITY &amp; EDUCATIONAL EVENTS
              </div>
              <div className="font-orbitron text-2xl font-black text-racing-red mt-0.5">
                {verifiedContext?.activeCommunityEventsCount ?? 0} Active Sessions
              </div>
              <p className="text-[11px] text-white/50 mt-0.5">Simulator reflexes &amp; responsible culture</p>
            </div>
          </div>
        </section>

        {/* Pillar Filter */}
        <section className="space-y-6">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Sustainability pillars">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase cursor-pointer ${
                selectedCategory === 'ALL'
                  ? 'bg-racing-red text-white'
                  : 'bg-zinc-900 border border-white/10 text-white/70 hover:text-white'
              }`}
            >
              All 6 Pillars ({initiatives.length})
            </button>
            {Object.entries(PILLARS).map(([key, meta]) => {
              const Icon = meta.icon;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCategory(key)}
                  className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase inline-flex items-center gap-2 cursor-pointer ${
                    selectedCategory === key
                      ? 'bg-racing-red text-white'
                      : 'bg-zinc-900 border border-white/10 text-white/70 hover:text-white'
                  }`}
                >
                  <Icon size={14} />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-72 rounded-3xl bg-zinc-900/60 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item) => {
                const pillar = PILLARS[item.category] || {
                  label: item.category,
                  icon: Leaf,
                };
                const Icon = pillar.icon;

                return (
                  <article
                    key={item.id}
                    className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-emerald-300">
                          <Icon size={13} />
                          {pillar.label}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-white/10 font-mono text-[10px] uppercase text-white/80">
                          {item.status}
                        </span>
                      </div>

                      <h2 className="font-orbitron text-base font-bold uppercase text-white leading-snug">
                        {item.title}
                      </h2>

                      <p className="text-xs text-white/70 leading-relaxed">{item.summary}</p>

                      {/* Verified Metric & Target Progress */}
                      <div className="p-3.5 rounded-2xl bg-black/55 border border-white/10 space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase text-white/50">
                            {item.metricLabel}
                          </span>
                          <span className="font-orbitron text-sm font-black text-emerald-400">
                            {item.metricValue}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${Math.min(100, Math.max(0, item.progressPct || 0))}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-white/45">
                          <span>Progress: {item.progressPct}%</span>
                          {item.targetValue && <span>Target: {item.targetValue}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Evidence Basis Footer */}
                    <div className="pt-3 border-t border-white/10 space-y-1 text-[11px]">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-racing-red">
                        <FileCheck2 size={12} />
                        <span>Evidence Basis • {item.reportPeriod}</span>
                      </div>
                      <p className="text-white/60 leading-snug">{item.evidenceBasis}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Sustainability Progress Report Ledger */}
        <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 sm:p-8 space-y-5">
          <div>
            <span className="font-mono text-xs text-racing-red uppercase">
              TRANSPARENCY LEDGER
            </span>
            <h2 className="font-orbitron text-2xl font-black uppercase mt-1">
              Sustainability Progress Report Summary
            </h2>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-black/60 font-orbitron text-[10px] uppercase text-white/70">
                <tr>
                  <th className="py-3.5 px-4">Pillar</th>
                  <th className="py-3.5 px-4">Initiative</th>
                  <th className="py-3.5 px-4">Verified Metric</th>
                  <th className="py-3.5 px-4">Progress</th>
                  <th className="py-3.5 px-4">Reporting Period</th>
                  <th className="py-3.5 px-4">Verification Methodology</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {initiatives.map((item) => (
                  <tr key={item.id} className="hover:bg-white/5">
                    <td className="py-3.5 px-4 font-mono text-emerald-300">
                      {PILLARS[item.category]?.label || item.category}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-white">{item.title}</td>
                    <td className="py-3.5 px-4 font-mono text-white">
                      {item.metricLabel}: <strong>{item.metricValue}</strong>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-emerald-400">{item.progressPct}%</td>
                    <td className="py-3.5 px-4 font-mono text-white/65">{item.reportPeriod}</td>
                    <td className="py-3.5 px-4 text-white/60 max-w-xs">{item.evidenceBasis}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {legalDisclaimer && (
            <p className="text-[11px] font-mono text-white/45 pt-2 flex items-start gap-2">
              <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
              <span>{legalDisclaimer}</span>
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
