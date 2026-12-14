'use client';

import React, { useState } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useSound } from '@/context/SoundContext';
import { useCart } from '@/context/CartContext';
import { useDriverLoyalty } from '@/context/DriverLoyaltyContext';
import { triggerHaptic } from '@/lib/haptics';
import { Package, Check, Zap, Award, Flag, Flame, Sparkles, QrCode, Calendar } from 'lucide-react';
import SubscriptionManager from '@/components/SubscriptionManager';
import GpRoastSchedule from '@/components/GpRoastSchedule';

const TIERS = [
  {
    id: 'sub_rookie',
    name: 'Rookie Tier',
    monthlyPrice: 19.99,
    annualPrice: 16.99,
    features: ['1 Bag Monthly (250g)', 'Standard Shipping', 'Digital Telemetry Access', '+150 Monthly Superlicense XP'],
    icon: Package,
    color: 'text-blue-400',
    borderColor: 'border-blue-400',
    bgColor: 'bg-blue-400/10',
    product: {
      id: 901,
      name: 'Rookie Tier Subscription',
      category: 'Subscription',
      price: 19.99,
      image: '/models/baseColor_1.png',
      description: 'Monthly 250g coffee delivery.',
      stats: { intensity: 'N/A', heat: 'N/A' },
      color: '#60a5fa'
    }
  },
  {
    id: 'sub_gp_calendar',
    name: 'Grand Prix Calendar Pass',
    monthlyPrice: 49.99,
    annualPrice: 39.99,
    features: [
      '24 Race-Matched Single-Origin Drops',
      'Dispatched 5 Days Prior to Every FP1',
      'Host Circuit Sensory Telemetry Profile',
      'Race-Weekend Brew Recipe Cards',
      'Priority VIP Shipping Included',
      '+500 Superlicense VIP Points'
    ],
    icon: Flag,
    color: 'text-racing-red',
    borderColor: 'border-racing-red',
    bgColor: 'bg-racing-red/10',
    isFlagship: true,
    isPopular: true,
    product: {
      id: 904,
      name: 'Grand Prix Calendar Pass',
      category: 'Subscription',
      price: 49.99,
      image: '/models/baseColor_4.png',
      description: 'Race-weekend curated single-origin roasts delivered 5 days before each Grand Prix lights out.',
      stats: { intensity: '99%', heat: 'Track-Synced' },
      color: '#E10600'
    }
  },
  {
    id: 'sub_pro',
    name: 'Pro Tier',
    monthlyPrice: 34.99,
    annualPrice: 29.99,
    features: ['2 Bags Monthly (500g)', 'Free Priority Shipping', 'Early Access to New Roasts', 'Monthly Sticker Pack', '+300 Monthly XP'],
    icon: Zap,
    color: 'text-yellow-400',
    borderColor: 'border-yellow-400',
    bgColor: 'bg-yellow-400/10',
    product: {
      id: 902,
      name: 'Pro Tier Subscription',
      category: 'Subscription',
      price: 34.99,
      image: '/models/baseColor_2.png',
      description: 'Monthly 500g coffee delivery with priority shipping.',
      stats: { intensity: 'N/A', heat: 'N/A' },
      color: '#E10600'
    }
  },
  {
    id: 'sub_champ',
    name: 'World Champ VIP',
    monthlyPrice: 79.99,
    annualPrice: 67.99,
    features: ['4 Bags Monthly (1kg)', 'Free Priority Shipping', 'Exclusive VIP Paddock Pass Lanyard', 'Private Factory Tour Access', 'Custom Profile Roasting', '+1,000 VIP XP'],
    icon: Award,
    color: 'text-amber-300',
    borderColor: 'border-amber-300',
    bgColor: 'bg-amber-300/10',
    product: {
      id: 903,
      name: 'World Champ Subscription',
      category: 'Subscription',
      price: 79.99,
      image: '/models/baseColor_3.png',
      description: 'Monthly 1kg VIP coffee delivery with lanyard.',
      stats: { intensity: 'N/A', heat: 'N/A' },
      color: '#facc15'
    }
  }
];

export default function SubscriptionsPage() {
  const { playSound } = useSound();
  const { addItem, openCart } = useCart();
  const { addXp, openWalletModal } = useDriverLoyalty();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [email] = useState('user@apexbrews.com');

  const handleSubscribe = (tier: typeof TIERS[0]) => {
    playSound('gear-shift');
    triggerHaptic('success');
    addXp(300, `Subscribed to ${tier.name}`);
    
    const finalPrice = billingCycle === 'annual' ? tier.annualPrice : tier.monthlyPrice;
    addItem({
      ...tier.product,
      price: finalPrice,
      description: `${tier.name} (${billingCycle === 'annual' ? 'Annual Billed' : 'Monthly'})`
    }, undefined, true);
    
    openCart();
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#050508] pt-28 pb-20 px-4 md:px-8 relative overflow-hidden font-mono text-white">
        {/* Background Gradients */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-5 pointer-events-none" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-racing-red/10 blur-[140px] rounded-full pointer-events-none" />
        
        <div className="max-w-7xl mx-auto space-y-16 relative z-10">
          
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-racing-red/10 border border-racing-red/30 text-racing-red text-xs font-orbitron font-bold uppercase tracking-widest">
              <Sparkles size={12} /> Synchronized with the 2026 Global 24-Race Calendar
            </div>
            <h1 className="font-orbitron text-4xl md:text-6xl font-black text-white italic tracking-tighter uppercase">
              PIT PASS <span className="text-racing-red">SUBSCRIPTIONS</span>
            </h1>
            <p className="text-white/60 font-mono text-sm leading-relaxed">
              Automated high-octane fuel streams delivered straight to your garage. Choose our race-synchronized calendar pass or standard monthly roasts with exclusive paddock telemetry perks.
            </p>

            {/* Monthly vs Annual Toggle */}
            <div className="inline-flex items-center gap-2 p-1 rounded-2xl bg-black/80 border border-white/10 mt-4">
              <button
                onClick={() => { playSound('click'); setBillingCycle('monthly'); }}
                className={`px-5 py-2 rounded-xl text-xs font-orbitron font-bold uppercase tracking-wider transition-all ${
                  billingCycle === 'monthly'
                    ? 'bg-racing-red text-white shadow-md'
                    : 'text-white/50 hover:text-white'
                }`}
              >
                Monthly Fueling
              </button>
              <button
                onClick={() => { playSound('click'); setBillingCycle('annual'); }}
                className={`px-5 py-2 rounded-xl text-xs font-orbitron font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                  billingCycle === 'annual'
                    ? 'bg-yellow-400 text-black font-black shadow-md'
                    : 'text-white/50 hover:text-white'
                }`}
              >
                <span>Full Season Pass</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-black/20 font-mono text-black font-black">
                  -20% OFF
                </span>
              </button>
            </div>
          </div>

          {/* Pricing Tiers Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {TIERS.map(tier => {
              const currentPrice = billingCycle === 'annual' ? tier.annualPrice : tier.monthlyPrice;
              return (
                <div 
                  key={tier.id} 
                  className={`glass rounded-3xl border p-7 flex flex-col relative transition-all duration-300 hover:-translate-y-2 ${
                    tier.isFlagship 
                      ? `border-racing-red shadow-[0_0_35px_rgba(225,6,0,0.25)] bg-gradient-to-b from-racing-red/15 to-black/80 ring-1 ring-racing-red/50` 
                      : `border-white/10 hover:border-white/20 bg-black/60`
                  }`}
                >
                  {tier.isFlagship && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 bg-racing-red text-white text-[10px] font-orbitron font-black uppercase tracking-widest rounded-full shadow-lg shadow-racing-red/40 flex items-center gap-1.5">
                      <Flame size={12} /> 2026 CALENDAR PASS
                    </div>
                  )}
                  
                  <div className={`w-14 h-14 rounded-2xl border ${tier.borderColor} ${tier.bgColor} flex items-center justify-center mb-5`}>
                    <tier.icon size={22} className={tier.color} />
                  </div>
                  
                  <h3 className="font-orbitron text-xl font-bold text-white mb-2 uppercase leading-snug">{tier.name}</h3>
                  <div className="font-orbitron text-3xl font-black text-white mb-6">
                    €{currentPrice.toFixed(2)} <span className="text-xs text-white/50 font-mono tracking-normal block mt-1">/ month</span>
                  </div>

                  <div className="flex-1 space-y-3 mb-8">
                    {tier.features.map((feature, i) => (
                      <div key={i} className="flex items-start gap-2.5">
                        <Check size={15} className={`${tier.color} shrink-0 mt-0.5`} />
                        <span className="text-xs font-mono text-white/80 leading-relaxed">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <button
                      onClick={() => handleSubscribe(tier)}
                      className={`w-full py-3.5 rounded-xl font-orbitron font-bold text-xs uppercase tracking-widest transition-all cursor-pointer ${
                        tier.isFlagship 
                          ? 'bg-racing-red hover:bg-red-700 text-white shadow-[0_0_25px_rgba(225,6,0,0.4)]' 
                          : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
                      }`}
                    >
                      Subscribe Now
                    </button>
                    <button
                      onClick={() => {
                        playSound('click');
                        openWalletModal({
                          id: `SUB-${tier.id.toUpperCase()}`,
                          title: `${tier.name.toUpperCase()} VIP PASS`,
                          type: 'Subscription Pass',
                          bay: 'Grand Prix Pit Stint',
                          time: 'Season 2026',
                          circuit: 'Global Telemetry Roastery',
                          guest: 'VIP Subscriber'
                        });
                      }}
                      className="w-full py-2 text-[10px] text-white/40 hover:text-white font-orbitron uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <QrCode size={12} />
                      <span>View Pass Preview</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Local Constanța Year-Round Commuter & Winter Sim League Pass (Off-Season MRR Engine) */}
          <div className="glass rounded-3xl border border-cyan-400/35 bg-gradient-to-r from-cyan-500/10 via-black/80 to-emerald-500/10 p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-400/15 border border-cyan-400/40 text-cyan-300 text-[10px] font-orbitron font-black uppercase tracking-widest">
                <Calendar size={12} /> BD. TOMIS NR. 65 CONSTANȚA • IN-STORE COMMUTER &amp; WINTER SIM PASS
              </div>
              <h2 className="font-orbitron text-2xl sm:text-3xl font-black text-white uppercase">
                TOMIS 65 DAILY DRS PASS <span className="text-cyan-400">€33.99</span>{' '}
                <span className="text-sm font-mono text-white/60">(169 RON / mo)</span>
              </h2>
              <p className="text-xs sm:text-sm font-mono text-white/75 leading-relaxed">
                Built for Constanța professionals &amp; students year-round: 1× daily weekday Espresso/Americano/Latte via the sub-60s DRS Fast-Track QR lane + 2× 30-min indoor Winter Sim-League stints every month + 400 Superlicense XP.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
              <button
                type="button"
                onClick={() => {
                  playSound('gear-shift');
                  triggerHaptic('success');
                  addXp(400, 'Subscribed to Tomis 65 Daily DRS Pass');
                  addItem(
                    {
                      id: 905,
                      name: 'Tomis 65 Daily DRS Commuter Pass',
                      category: 'Subscription',
                      price: 33.99,
                      image: '/menu_espresso_turbo.png',
                      description: 'Weekday DRS Fast-Track Coffee + 2x 30-min Sim Stints at Bd. Tomis 65, Constanța (169 RON/mo).',
                      stats: { intensity: '98%', heat: '92°C' },
                      color: '#22d3ee',
                    },
                    undefined,
                    true
                  );
                  openCart();
                }}
                className="min-h-[44px] px-6 py-3.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black font-orbitron font-black text-xs uppercase tracking-widest transition-all cursor-pointer"
              >
                Activate Local Pass
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  openWalletModal({
                    id: 'SUB-TOMIS65-DRS',
                    title: 'TOMIS 65 DAILY DRS COMMUTER PASS',
                    type: 'In-Store QR Subscription',
                    bay: 'DRS Fast-Track Lane (Bd. Tomis 65)',
                    time: 'Mon–Fri + 2x Sim Stints/Mo',
                    circuit: 'APEX Constanța Lounge',
                    guest: 'Local Pass Holder',
                  });
                }}
                className="min-h-[44px] px-4 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-orbitron font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <QrCode size={14} className="text-cyan-400" />
                <span>QR Wallet Pass</span>
              </button>
            </div>
          </div>

          {/* Interactive Grand Prix Roast Telemetry Schedule */}
          <GpRoastSchedule />

          {/* Active Subscriptions Dashboard */}
          <div className="max-w-3xl mx-auto pt-6">
            <h2 className="font-orbitron text-2xl font-bold text-white uppercase text-center mb-8">Manage Telemetry Streams</h2>
            <SubscriptionManager email={email} />
          </div>

        </div>
      </main>
      <Footer />
    </>
  );
}
