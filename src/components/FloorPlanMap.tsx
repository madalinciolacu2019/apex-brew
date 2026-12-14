'use client';

import React from 'react';
import { Crown, Gamepad2, Lock, Sparkles, Sun, Users } from 'lucide-react';

export interface FloorTableItem {
  id: string;
  code: string;
  name: string;
  zone: string;
  capacity: number;
  isWindow?: boolean;
  hasSimulator?: boolean;
  isVip?: boolean;
  posX: number;
  posY: number;
  shape: string;
  isBlocked: boolean;
  blockReason?: string | null;
  fitsParty?: boolean;
  isConflict?: boolean;
  isAvailable?: boolean;
  isRecommended?: boolean;
  unavailableReason?: string | null;
}

interface FloorPlanMapProps {
  tables: FloorTableItem[];
  selectedTableId: string | null;
  onSelectTable: (table: FloorTableItem) => void;
  adminMode?: boolean;
}

export const ZONE_LABELS: Record<string, string> = {
  WINDOW_PANORAMA: 'Window Panorama Seating',
  INTERIOR_LOUNGE: 'Interior Grandstand Lounge',
  PITWALL_TERRACE: 'Pit-Wall Covered Terrace',
  SIMULATOR_BAY: 'Racing Simulator Seating',
  VIP_PADDOCK: 'VIP Paddock Suite',
};

export default function FloorPlanMap({
  tables,
  selectedTableId,
  onSelectTable,
  adminMode = false,
}: FloorPlanMapProps) {
  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-[11px] font-mono text-white/70">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-emerald-500/30 border border-emerald-400" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-cyan-500/30 border border-cyan-300" />
          Auto-Recommended
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-racing-red border border-white" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-amber-500/25 border border-amber-400/70" />
          Reserved in Slot
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-zinc-800 border border-red-500/60" />
          Blocked / Capacity
        </span>
      </div>

      {/* Architectural Floor Plan Blueprint Canvas (horizontally scrollable on narrow phones to prevent node overlap) */}
      <p className="sm:hidden text-[11px] font-mono text-white/50">
        Swipe floor plan ↔ to inspect all 5 seating zones
      </p>
      <div
        role="region"
        aria-label="Interactive Restaurant Floor Plan"
        tabIndex={0}
        className="overflow-x-auto pb-2 rounded-3xl"
      >
        <div className="relative w-full min-w-[560px] h-[460px] sm:h-[500px] rounded-3xl bg-[#090910] border border-white/15 overflow-hidden select-none shadow-inner">
        {/* Subtle Architectural Grid */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        {/* Window Panorama Façade Strip */}
        <div className="absolute left-[4%] top-[3%] w-[46%] h-[18%] rounded-2xl border border-dashed border-sky-400/30 bg-sky-500/[0.03] px-3 py-1.5 pointer-events-none">
          <span className="font-orbitron text-[9px] uppercase tracking-widest text-sky-300/65">
            Boulevard Glass Façade • Window Seating
          </span>
        </div>

        {/* Interior Lounge */}
        <div className="absolute left-[4%] top-[23%] w-[46%] h-[71%] rounded-2xl border border-dashed border-white/15 bg-white/[0.01] p-3 pointer-events-none">
          <span className="font-orbitron text-[9px] uppercase tracking-widest text-white/35">
            Interior Grandstand &amp; 9-Bar Espresso Counter
          </span>
        </div>

        {/* Terrace & Simulator Bay */}
        <div className="absolute right-[4%] top-[3%] w-[44%] h-[60%] rounded-2xl border border-dashed border-cyan-400/25 bg-cyan-500/[0.02] p-3 pointer-events-none">
          <span className="font-orbitron text-[9px] uppercase tracking-widest text-cyan-300/50">
            Pit-Wall Terrace &amp; Racing Simulator Bay
          </span>
        </div>

        {/* VIP Paddock Suite */}
        <div className="absolute right-[4%] bottom-[6%] w-[44%] h-[28%] rounded-2xl border border-dashed border-racing-red/35 bg-racing-red/[0.04] p-3 pointer-events-none">
          <span className="font-orbitron text-[9px] uppercase tracking-widest text-racing-red/75">
            Parc Fermé VIP Paddock Suite
          </span>
        </div>

        {/* Interactive Table Nodes */}
        {tables.map((t) => {
          const isSelected = selectedTableId === t.id;
          const canClick = adminMode || Boolean(t.isAvailable);

          let statusClasses =
            'bg-emerald-500/20 border-emerald-400/80 text-white hover:bg-emerald-500/35';
          if (isSelected) {
            statusClasses =
              'bg-racing-red border-white text-white shadow-[0_0_24px_rgba(225,6,0,0.65)] scale-105 z-20';
          } else if (t.isRecommended && t.isAvailable) {
            statusClasses =
              'bg-cyan-500/25 border-cyan-300 text-white shadow-[0_0_20px_rgba(34,211,238,0.45)] z-10 hover:bg-cyan-500/35';
          } else if (t.isBlocked) {
            statusClasses = 'bg-zinc-900/90 border-red-500/60 text-white/45';
          } else if (t.isConflict) {
            statusClasses = 'bg-amber-500/20 border-amber-400/70 text-amber-200/80';
          } else if (t.fitsParty === false && !adminMode) {
            statusClasses = 'bg-zinc-900/80 border-white/15 text-white/40';
          }

          const shapeRadius =
            t.shape === 'ROUND'
              ? 'rounded-full w-16 h-16 sm:w-20 sm:h-20'
              : t.shape === 'VIP'
              ? 'rounded-2xl w-28 h-16 sm:w-32 sm:h-20'
              : 'rounded-xl w-20 h-16 sm:w-24 sm:h-16';

          return (
            <button
              key={t.id}
              type="button"
              disabled={!canClick}
              onClick={() => onSelectTable(t)}
              style={{
                left: `${t.posX}%`,
                top: `${t.posY}%`,
                transform: 'translate(-50%, -50%)',
              }}
              title={
                t.unavailableReason
                  ? `${t.code} (${t.name}) — ${t.unavailableReason}`
                  : `${t.code} (${t.name}) — Up to ${t.capacity} guests (${ZONE_LABELS[t.zone] || t.zone})`
              }
              className={`absolute border-2 flex flex-col items-center justify-center transition-all p-1 ${shapeRadius} ${statusClasses} ${
                canClick ? 'cursor-pointer' : 'cursor-not-allowed'
              }`}
            >
              {t.isRecommended && t.isAvailable && !isSelected && (
                <span className="absolute -top-2.5 px-1.5 py-0.5 rounded-full bg-cyan-400 text-black font-orbitron text-[8px] font-black uppercase tracking-wider flex items-center gap-0.5">
                  <Sparkles size={8} />
                  BEST
                </span>
              )}
              <div className="font-orbitron text-[11px] sm:text-xs font-black leading-none flex items-center gap-1">
                {t.isBlocked && <Lock size={10} className="text-red-400" />}
                {(t.isVip || t.zone === 'VIP_PADDOCK') && <Crown size={10} className="text-amber-300" />}
                {(t.hasSimulator || t.zone === 'SIMULATOR_BAY') && <Gamepad2 size={10} className="text-cyan-300" />}
                {(t.isWindow || t.zone === 'WINDOW_PANORAMA') && <Sun size={10} className="text-sky-300" />}
                <span>{t.code}</span>
              </div>
              <div className="text-[10px] font-mono opacity-85 flex items-center gap-0.5 mt-1">
                <Users size={10} />
                <span>{t.capacity}p</span>
              </div>
            </button>
          );
        })}
        </div>
      </div>
    </div>
  );
}
