'use client';

import React, { useState, useEffect } from 'react';
import { Flag, Thermometer, Wind, Zap, Gauge, Radio, CloudRain } from 'lucide-react';

export default function PitwallTelemetryBar() {
  const [telemetry, setTelemetry] = useState({
    circuit: 'AUTODROMO NAZIONALE MONZA',
    trackTemp: 36.4,
    airTemp: 26.2,
    humidity: 48,
    status: 'GREEN FLAG',
    pitLoss: '21.4s',
    tireGrip: '98.5%',
    rainChance: 12,
    tireRecommendation: 'C3 Medium'
  });

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const res = await fetch('/api/track-weather');
        if (res.ok) {
          const data = await res.json();
          if (data.circuit) {
            setTelemetry(prev => ({
              ...prev,
              circuit: data.circuit,
              trackTemp: data.trackTemp,
              airTemp: data.airTemp,
              humidity: data.humidity,
              status: data.status,
              pitLoss: data.pitLoss,
              rainChance: data.rainChance,
              tireRecommendation: data.tireRecommendation
            }));
          }
        }
      } catch (e) {
        // Fallback gracefully
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 12000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full bg-[#05060a]/90 backdrop-blur-md border-y border-white/5 py-1.5 px-4 overflow-hidden relative select-none z-30 hidden sm:block">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 text-[10px] font-mono">
        {/* Track State Indicator */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          <span className="font-orbitron font-bold text-white flex items-center gap-1.5 tracking-wider uppercase">
            <Flag size={11} className="text-green-400" />
            <span className="hidden sm:inline">{telemetry.circuit} •</span> {telemetry.status}
          </span>
        </div>

        {/* Live Weather & Telemetry Items */}
        <div className="flex items-center gap-4 sm:gap-6 text-white/70 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <Thermometer size={12} className="text-racing-red" />
            <span className="text-white/40 uppercase text-[9px]">Track:</span>
            <span className="font-bold text-white">{telemetry.trackTemp}°C</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <Wind size={12} className="text-cyan-400" />
            <span className="text-white/40 uppercase text-[9px]">Air:</span>
            <span className="font-bold text-white">{telemetry.airTemp}°C</span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 shrink-0">
            <CloudRain size={12} className="text-blue-400" />
            <span className="text-white/40 uppercase text-[9px]">Rain:</span>
            <span className="font-bold text-blue-300">{telemetry.rainChance}%</span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 shrink-0">
            <Gauge size={12} className="text-yellow-400" />
            <span className="text-white/40 uppercase text-[9px]">Compound:</span>
            <span className="font-bold text-yellow-400">{telemetry.tireRecommendation}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Zap size={12} className="text-green-400" />
            <span className="text-white/40 uppercase text-[9px]">Pit Window:</span>
            <span className="font-bold text-green-400">{telemetry.pitLoss}</span>
          </div>
        </div>

        {/* Live Radio Badge */}
        <div className="hidden lg:flex items-center gap-1.5 text-racing-red/80 font-orbitron text-[9px] font-bold tracking-widest uppercase shrink-0">
          <Radio size={11} className="animate-pulse" />
          <span>APEX LIVE TELEMETRY</span>
        </div>
      </div>
    </div>
  );
}
