'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flag, Coffee, Compass, CheckCircle, Package, Timer, QrCode, ArrowLeft } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useSound } from '@/context/SoundContext';
import { useDriverLoyalty } from '@/context/DriverLoyaltyContext';
import { triggerHaptic } from '@/lib/haptics';
import Link from 'next/link';

export default function OrderTrackingPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;
  const { playSound } = useSound();
  const { openWalletModal } = useDriverLoyalty();

  const [order, setOrder] = useState<any>(null);
  const [status, setStatus] = useState<string>('pending');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;

    const loadOrder = async () => {
      if (orderId.startsWith('demo_')) {
        const stored = localStorage.getItem(`order_${orderId}`);
        if (stored) setOrder(JSON.parse(stored));
        const currentStatus = localStorage.getItem(`status_${orderId}`) || 'pending';
        setStatus(currentStatus);
        setLoading(false);
      } else {
        try {
          const res = await fetch(`/api/fulfillment/${orderId}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('apex-brews-token') || ''}`
            }
          });
          if (res.ok) {
            const data = await res.json();
            setOrder({ 
              id: data.orderId, 
              status: data.status, 
              trackingNumber: data.trackingNumber, 
              trackingUrl: data.trackingUrl,
              total_amount: data.totalAmount || 24.90
            });
            setStatus(data.status || 'pending');
          } else {
            const stored = localStorage.getItem(`order_${orderId}`);
            if (stored) {
              setOrder(JSON.parse(stored));
              const currentStatus = localStorage.getItem(`status_${orderId}`) || 'pending';
              setStatus(currentStatus);
            }
          }
        } catch {
          const stored = localStorage.getItem(`order_${orderId}`);
          if (stored) {
            setOrder(JSON.parse(stored));
            const currentStatus = localStorage.getItem(`status_${orderId}`) || 'pending';
            setStatus(currentStatus);
          }
        } finally {
          setLoading(false);
        }
      }
    };

    loadOrder();
    
    // Poll for status changes
    const interval = setInterval(async () => {
      if (orderId.startsWith('demo_')) {
        const currentStatus = localStorage.getItem(`status_${orderId}`) || 'pending';
        setStatus(currentStatus);
      } else {
        try {
          const res = await fetch(`/api/fulfillment/${orderId}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('apex-brews-token') || ''}`
            }
          });
          if (res.ok) {
            const data = await res.json();
            setStatus(data.status || 'pending');
          }
        } catch {
          // ignore
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="w-10 h-10 border-2 border-racing-red border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#050508] pt-32 pb-20 px-4 text-center">
        <h1 className="text-white font-orbitron font-black text-3xl">ORDER NOT FOUND</h1>
        <Link href="/menu" className="inline-block mt-4 text-racing-red font-mono text-sm underline">
          Return to Menu
        </Link>
      </div>
    );
  }

  const steps = [
    { id: 'pending', title: 'SECTOR 1: GRID START', desc: 'Order secured, batch profile queued in telemetry', icon: Timer, color: 'text-white' },
    { id: 'preparing', title: 'SECTOR 2: THERMAL ROAST', desc: 'Beans extracting at 9.0 bar with nitrogen seal', icon: Coffee, color: 'text-blue-400' },
    { id: 'ready', title: 'SECTOR 3: TRACKSIDE DISPATCH', desc: 'Out for rapid courier delivery to pit-lane', icon: Compass, color: 'text-yellow-400' },
    { id: 'completed', title: 'CHECKERED FLAG: DELIVERED', desc: 'Successfully delivered to customer cockpit', icon: Flag, color: 'text-green-400' }
  ];

  const getMappedStatus = (rawStatus: string) => {
    const s = (rawStatus || '').toLowerCase();
    if (s === 'completed' || s === 'delivered' || s === 'fulfilled') return 'completed';
    if (s === 'ready' || s === 'dispatched' || s === 'shipped' || s === 'sent') return 'ready';
    if (s === 'preparing' || s === 'processing' || s === 'draft' || s === 'brewing') return 'preparing';
    return 'pending';
  };

  const mappedStatus = getMappedStatus(status);
  const currentStepIndex = steps.findIndex(s => s.id === mappedStatus);
  const safeIndex = currentStepIndex >= 0 ? currentStepIndex : 0;
  const progressPercent = (safeIndex / (steps.length - 1)) * 100;

  return (
    <main className="min-h-screen bg-[#050508] pt-28 pb-20 px-4 sm:px-8 overflow-hidden relative font-mono text-white">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-racing-red/10 to-transparent pointer-events-none" />

      <div className="max-w-4xl mx-auto relative z-10 space-y-8">
        
        {/* Top Header */}
        <div className="text-center space-y-3">
          <Link href="/paddock-club" className="inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-white mb-2 transition-colors">
            <ArrowLeft size={13} /> Back to Paddock Club
          </Link>
          <h1 className="font-orbitron text-4xl sm:text-5xl font-black italic text-white tracking-tighter uppercase">
            LIVE <span className="text-racing-red">TELEMETRY</span> DISPATCH
          </h1>
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-racing-red animate-pulse" />
            <span className="text-white/70 tracking-widest text-[10px] uppercase font-mono">
              TELEMETRY REF: #{order.id?.slice(-8) || orderId.slice(-8)}
            </span>
          </div>
        </div>

        {/* Telemetry Panel */}
        <div className="glass border-white/10 rounded-3xl p-6 sm:p-10 relative overflow-hidden bg-[#07080d]/90 shadow-[0_0_60px_rgba(225,6,0,0.15)]">
          <div className="absolute top-0 right-0 w-64 h-64 bg-racing-red/5 rounded-full blur-3xl pointer-events-none" />

          {/* Header Status Row */}
          <div className="flex justify-between items-center border-b border-white/10 pb-6 mb-10">
            <div>
              <span className="font-orbitron text-[10px] font-black tracking-widest text-white/50 uppercase block mb-1">
                CURRENT STAGE STATUS
              </span>
              <span className={`font-orbitron text-base sm:text-lg font-black tracking-widest uppercase ${steps[safeIndex].color}`}>
                {steps[safeIndex].title}
              </span>
            </div>
            <div className={`p-3 rounded-2xl bg-white/5 border border-white/10 ${steps[safeIndex].color} shadow-[0_0_20px_currentColor]`}>
              {React.createElement(steps[safeIndex].icon, { size: 24 })}
            </div>
          </div>

          {/* Animated 4-Stage Progress Line */}
          <div className="relative mb-20 mt-12 px-4 sm:px-8">
            <div className="absolute top-1/2 left-0 w-full h-1.5 bg-white/10 -translate-y-1/2 rounded-full" />
            
            <motion.div 
              className="absolute top-1/2 left-0 h-1.5 bg-racing-red -translate-y-1/2 rounded-full shadow-[0_0_15px_#E10600]"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 1, ease: 'easeInOut' }}
            />

            <motion.div
              className="absolute top-1/2 -translate-y-1/2 -mt-4 text-3xl drop-shadow-[0_0_15px_rgba(255,255,255,0.5)] z-20"
              initial={{ left: '0%' }}
              animate={{ left: `calc(${progressPercent}% - 16px)` }}
              transition={{ duration: 1, ease: 'easeInOut' }}
            >
              🏎️
            </motion.div>

            <div className="relative z-10 flex justify-between items-center">
              {steps.map((step, idx) => (
                <div key={step.id} className="flex flex-col items-center gap-3 relative">
                  <motion.div 
                    initial={false}
                    animate={{ 
                      backgroundColor: idx <= safeIndex ? '#E10600' : '#1A1A1A',
                      borderColor: idx <= safeIndex ? '#E10600' : '#333333',
                      scale: idx === safeIndex ? 1.3 : 1
                    }}
                    className={`w-4 h-4 rounded-full border-2 z-10 flex items-center justify-center`}
                  >
                    {idx < safeIndex && <CheckCircle size={10} className="text-white" />}
                  </motion.div>
                  
                  <div className={`absolute top-6 w-28 text-center transition-all ${idx <= safeIndex ? 'opacity-100' : 'opacity-40'}`}>
                    <span className="font-orbitron text-[8px] sm:text-[9px] font-black tracking-widest text-white uppercase block">
                      Sector {idx + 1}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Current Stage Details Box */}
          <div className="bg-white/5 rounded-2xl p-6 border border-white/5 relative overflow-hidden mb-8">
            <div className="absolute -left-2 top-0 w-1 h-full bg-racing-red" />
            <AnimatePresence mode="wait">
              <motion.div
                key={status}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-start sm:items-center gap-4"
              >
                <div className={`p-3 rounded-full bg-white/5 ${steps[safeIndex].color} shrink-0`}>
                  {React.createElement(steps[safeIndex].icon, { size: 20 })}
                </div>
                <div>
                  <h3 className="font-orbitron font-black text-white text-base sm:text-lg uppercase tracking-tight">
                    {steps[safeIndex].title}
                  </h3>
                  <p className="text-white/60 font-mono text-xs mt-1">
                    {steps[safeIndex].desc}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Action Buttons: Pass & Invoice */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/10">
            <button
              onClick={() => {
                playSound('click');
                triggerHaptic('selection');
                openWalletModal({
                  id: order.id || orderId,
                  title: 'ORDER DISPATCH PASS',
                  type: 'Specialty Coffee Order',
                  bay: 'Pit Lane Dispatch Bay 04',
                  time: 'Active Telemetry',
                  circuit: 'Global Courier Stream',
                  guest: 'APEX Customer'
                });
              }}
              className="py-3 px-4 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-orbitron text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <QrCode size={14} />
              <span>Digital Order Pass</span>
            </button>

            <button
              onClick={() => router.push('/menu')}
              className="py-3 px-4 rounded-xl bg-racing-red hover:bg-red-600 text-white font-orbitron text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <Package size={14} />
              <span>Order More Fuel</span>
            </button>
          </div>

        </div>
      </div>
    </main>
  );
}
