'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Clock, Radio } from 'lucide-react';
import { useDatabase } from '@/context/DatabaseContext';
import { useSound } from '@/context/SoundContext';
import { triggerHaptic } from '@/lib/haptics';

interface F1DriverTiming {
  pos: number;
  code: string;
  name: string;
  team: string;
  gap: string;
  interval: string;
  tire: 'S' | 'M' | 'H' | 'I' | 'W';
  tireAge: number;
  lastLap: string;
  s1: 'purple' | 'green' | 'yellow';
  s2: 'purple' | 'green' | 'yellow';
  s3: 'purple' | 'green' | 'yellow';
  drs: boolean;
  teamColor: string;
}

const INITIAL_DRIVERS: F1DriverTiming[] = [
  { pos: 1, code: 'LEC', name: 'Charles Leclerc', team: 'Ferrari', gap: 'LEADER', interval: '—', tire: 'M', tireAge: 14, lastLap: '1:20.892', s1: 'purple', s2: 'purple', s3: 'purple', drs: false, teamColor: '#E80020' },
  { pos: 2, code: 'NOR', name: 'Lando Norris', team: 'McLaren', gap: '+1.240', interval: '+1.240', tire: 'M', tireAge: 14, lastLap: '1:21.012', s1: 'green', s2: 'green', s3: 'purple', drs: true, teamColor: '#FF8000' },
  { pos: 3, code: 'VER', name: 'Max Verstappen', team: 'Red Bull', gap: '+3.180', interval: '+1.940', tire: 'H', tireAge: 18, lastLap: '1:21.140', s1: 'green', s2: 'purple', s3: 'green', drs: true, teamColor: '#3671C6' },
  { pos: 4, code: 'HAM', name: 'Lewis Hamilton', team: 'Ferrari', gap: '+5.620', interval: '+2.440', tire: 'S', tireAge: 8, lastLap: '1:20.940', s1: 'purple', s2: 'green', s3: 'green', drs: true, teamColor: '#E80020' },
  { pos: 5, code: 'PIA', name: 'Oscar Piastri', team: 'McLaren', gap: '+8.410', interval: '+2.790', tire: 'M', tireAge: 14, lastLap: '1:21.320', s1: 'yellow', s2: 'green', s3: 'green', drs: false, teamColor: '#FF8000' },
  { pos: 6, code: 'RUS', name: 'George Russell', team: 'Mercedes', gap: '+12.890', interval: '+4.480', tire: 'H', tireAge: 19, lastLap: '1:21.480', s1: 'green', s2: 'yellow', s3: 'green', drs: false, teamColor: '#27F4D2' },
  { pos: 7, code: 'SAI', name: 'Carlos Sainz', team: 'Williams', gap: '+16.200', interval: '+3.310', tire: 'M', tireAge: 15, lastLap: '1:21.890', s1: 'yellow', s2: 'green', s3: 'yellow', drs: true, teamColor: '#64C4FF' },
  { pos: 8, code: 'ALO', name: 'Fernando Alonso', team: 'Aston Martin', gap: '+21.450', interval: '+5.250', tire: 'H', tireAge: 22, lastLap: '1:22.010', s1: 'yellow', s2: 'yellow', s3: 'green', drs: false, teamColor: '#229971' },
];

export default function LiveTimingTower() {
  const { orders } = useDatabase();
  const { playSound, playRadioMessage } = useSound();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'f1' | 'roastery'>('f1');
  const [drivers, setDrivers] = useState<F1DriverTiming[]>(INITIAL_DRIVERS);
  const [currentLap, setCurrentLap] = useState(48);

  // Subtle real-time gap jitter simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setDrivers(prev => prev.map((d, i) => {
        if (i === 0) return d;
        const currentGapNum = parseFloat(d.gap.replace('+', ''));
        const jitter = (Math.random() - 0.49) * 0.08;
        const newGap = Math.max(0.2, currentGapNum + jitter).toFixed(3);
        return {
          ...d,
          gap: `+${newGap}`,
          s1: Math.random() > 0.7 ? 'purple' : Math.random() > 0.4 ? 'green' : 'yellow',
          s2: Math.random() > 0.7 ? 'purple' : Math.random() > 0.4 ? 'green' : 'yellow',
          s3: Math.random() > 0.7 ? 'purple' : Math.random() > 0.4 ? 'green' : 'yellow',
        };
      }));
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const displayOrders = orders.slice(0, 8);

  const getSectorColors = (status: string) => {
    if (status === 'SHIPPED') {
      return ['bg-purple-500', 'bg-purple-500', 'bg-purple-500'];
    }
    if (status === 'ROASTING') {
      return ['bg-green-500', 'bg-green-500', 'bg-white/10'];
    }
    return ['bg-green-500', 'bg-white/10', 'bg-white/10'];
  };

  const getTireBadgeColor = (tire: string) => {
    switch (tire) {
      case 'S': return 'bg-red-500 text-white border-red-400';
      case 'M': return 'bg-yellow-400 text-black border-yellow-300';
      case 'H': return 'bg-white text-black border-white';
      case 'I': return 'bg-green-500 text-white border-green-400';
      default: return 'bg-blue-500 text-white border-blue-400';
    }
  };

  const getSectorDot = (color: 'purple' | 'green' | 'yellow') => {
    switch (color) {
      case 'purple': return 'bg-purple-500 shadow-[0_0_6px_rgba(168,85,247,0.8)]';
      case 'green': return 'bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.8)]';
      default: return 'bg-yellow-400';
    }
  };

  const toggleTower = () => {
    playSound('click');
    triggerHaptic('light');
    setIsOpen(!isOpen);
  };

  return (
    <>
      {/* Floating Timing Toggle Trigger */}
      <button 
        onClick={toggleTower}
        className={`fixed top-24 right-4 md:right-8 z-50 p-2.5 rounded-2xl backdrop-blur-xl border transition-all flex items-center gap-2 cursor-pointer ${
          isOpen 
            ? 'bg-racing-red border-racing-red text-white shadow-[0_0_25px_rgba(225,6,0,0.5)]' 
            : 'bg-black/70 border-white/10 text-white/70 hover:text-white hover:border-white/30'
        }`}
        title="Toggle Live Grand Prix Timing Tower"
      >
        <Activity size={16} className={isOpen ? "animate-pulse text-white" : "text-racing-red"} />
        <span className="hidden md:inline-block font-orbitron text-[10px] font-black uppercase tracking-widest">
          {isOpen ? 'CLOSE TOWER' : 'TIMING TOWER'}
        </span>
      </button>

      {/* Slide-in Timing Tower Drawer */}
      <div className={`fixed top-36 right-4 md:right-8 z-40 w-80 max-w-[calc(100vw-2rem)] pointer-events-auto transition-transform duration-500 ${isOpen ? 'translate-x-0' : 'translate-x-[150%]'}`}>
        <div className="glass bg-[#07080d]/95 backdrop-blur-2xl border border-white/10 rounded-3xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.8)] select-none">
          
          {/* Header Bar */}
          <div className="bg-gradient-to-r from-racing-red via-red-600 to-black text-white p-3 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              <span className="font-orbitron text-xs font-black tracking-wider uppercase">
                APEX LIVE LEADERBOARD
              </span>
            </div>
            <span className="font-mono text-[10px] font-bold text-white/80 bg-black/40 px-2 py-0.5 rounded-full">
              LAP {currentLap}/53
            </span>
          </div>

          {/* Subheader Switcher */}
          <div className="flex border-b border-white/10 bg-black/40 p-1 gap-1">
            <button
              onClick={() => { playSound('click'); setActiveTab('f1'); }}
              className={`flex-1 py-1.5 rounded-xl font-orbitron text-[9px] font-black uppercase tracking-wider transition-all ${
                activeTab === 'f1' 
                  ? 'bg-racing-red text-white shadow-md' 
                  : 'text-white/40 hover:text-white'
              }`}
            >
              F1 Grand Prix
            </button>
            <button
              onClick={() => { playSound('click'); setActiveTab('roastery'); }}
              className={`flex-1 py-1.5 rounded-xl font-orbitron text-[9px] font-black uppercase tracking-wider transition-all ${
                activeTab === 'roastery' 
                  ? 'bg-amber-400 text-black font-black shadow-md' 
                  : 'text-white/40 hover:text-white'
              }`}
            >
              Roastery Telemetry ({displayOrders.length})
            </button>
          </div>

          {/* Body Content */}
          <div className="flex flex-col relative h-[360px] overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 p-2 space-y-1">
            {activeTab === 'f1' ? (
              <div className="space-y-1">
                {drivers.map((driver) => (
                  <div
                    key={driver.code}
                    className="flex items-center justify-between p-2 rounded-xl bg-black/40 border border-white/5 hover:border-white/20 transition-all font-mono text-xs"
                  >
                    {/* Left: Position & Driver info */}
                    <div className="flex items-center gap-2.5">
                      <span className={`font-orbitron font-black text-xs w-4 text-center ${driver.pos === 1 ? 'text-yellow-400' : driver.pos === 2 ? 'text-gray-300' : driver.pos === 3 ? 'text-amber-600' : 'text-white/50'}`}>
                        {driver.pos}
                      </span>
                      
                      {/* Team stripe */}
                      <div className="w-1 h-6 rounded-full" style={{ backgroundColor: driver.teamColor }} />

                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="font-orbitron font-bold text-white tracking-wider">
                            {driver.code}
                          </span>
                          {driver.drs && (
                            <span className="text-[7px] font-orbitron font-black text-green-400 bg-green-500/10 px-1 rounded border border-green-500/30">
                              DRS
                            </span>
                          )}
                        </div>
                        {/* Sector mini dots */}
                        <div className="flex gap-1 mt-0.5">
                          <div className={`w-2 h-1 rounded-full ${getSectorDot(driver.s1)}`} />
                          <div className={`w-2 h-1 rounded-full ${getSectorDot(driver.s2)}`} />
                          <div className={`w-2 h-1 rounded-full ${getSectorDot(driver.s3)}`} />
                        </div>
                      </div>
                    </div>

                    {/* Right: Tire & Gap */}
                    <div className="flex items-center gap-2.5 text-right">
                      <span className={`w-4 h-4 rounded-full border text-[8px] font-black flex items-center justify-center ${getTireBadgeColor(driver.tire)}`}>
                        {driver.tire}
                      </span>
                      
                      <div className="flex flex-col items-end min-w-[54px]">
                        <span className={`font-mono text-[10px] font-bold ${driver.pos === 1 ? 'text-purple-400' : 'text-white'}`}>
                          {driver.gap}
                        </span>
                        <span className="text-[8px] text-white/30 font-mono">
                          {driver.lastLap}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Roastery Queue View */
              <div className="space-y-1">
                {displayOrders.map((order, i) => {
                  const sectors = getSectorColors(order.status);
                  return (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex items-center justify-between p-2 rounded-xl border border-white/5 bg-black/40 ${i === 0 ? 'bg-white/5 border-amber-400/30' : ''}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-orbitron font-black text-[10px] w-8 text-white truncate">
                          {order.customer.substring(0, 3).toUpperCase()}
                        </span>
                        <div className="flex flex-col">
                          <span className="font-mono text-[9px] text-white/60 truncate max-w-[120px]">{order.blend}</span>
                          <div className="flex gap-1 mt-0.5">
                            <div className={`w-3 h-1 rounded-full ${sectors[0]}`} />
                            <div className={`w-3 h-1 rounded-full ${sectors[1]}`} />
                            <div className={`w-3 h-1 rounded-full ${sectors[2]}`} />
                          </div>
                        </div>
                      </div>
                      <span className={`font-orbitron text-[9px] font-bold px-2 py-0.5 rounded-full ${order.status === 'SHIPPED' ? 'bg-purple-500/20 text-purple-300' : order.status === 'ROASTING' ? 'bg-yellow-500/20 text-yellow-300' : 'bg-white/10 text-white/50'}`}>
                        {order.status === 'SHIPPED' ? 'DISPATCH' : order.status === 'ROASTING' ? 'ROAST' : 'QUEUE'}
                      </span>
                    </motion.div>
                  );
                })}

                {displayOrders.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-full text-white/30 space-y-2 py-12">
                    <Clock size={24} className="text-white/20" />
                    <span className="font-mono text-[10px] uppercase">No Active Roaster Batches</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Action */}
          <div className="p-2.5 bg-black/60 border-t border-white/10 flex items-center justify-between text-[9px] font-mono">
            <button
              onClick={() => {
                playRadioMessage("Box Box, hard tire compound prepared.");
                triggerHaptic('medium');
              }}
              className="flex items-center gap-1 text-racing-red hover:text-white transition-colors"
            >
              <Radio size={11} className="animate-pulse" />
              <span>TEST PIT RADIO</span>
            </button>
            <span className="text-white/40">20HZ SIM DATA</span>
          </div>

        </div>
      </div>
    </>
  );
}
