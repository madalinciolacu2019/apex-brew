'use client';

import React, { useState } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { restaurantMenu, RestaurantDish } from '@/lib/restaurantMenu';
import { useCart } from '@/context/CartContext';
import { useSound } from '@/context/SoundContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Utensils, 
  Wine, 
  Sparkles, 
  Clock, 
  ShoppingCart, 
  Coffee, 
  Flame, 
  Calendar, 
  Crown,
  Search,
  X,
  MapPin,
  Edit3,
  Mail,
  Send,
  Package
} from 'lucide-react';
import Link from 'next/link';
import BookingModal from '@/components/BookingModal';
import PaddockBoxBuilderModal from '@/components/PaddockBoxBuilderModal';
import { useEmailDispatch } from '@/context/EmailDispatchContext';
import { useLanguage } from '@/context/LanguageContext';
import { useDriverLoyalty } from '@/context/DriverLoyaltyContext';
import { RestaurantJsonLd } from '@/components/JsonLd';
import { triggerHaptic } from '@/lib/haptics';

export default function RestaurantMenuPage() {
  const { playSound } = useSound();
  const { addItem, openCart } = useCart();
  const { openEmailModal } = useEmailDispatch();
  const { t } = useLanguage();
  const { xp, tier, openPassport, openWalletModal } = useDriverLoyalty();
  
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [dietaryFilter, setDietaryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingInitialMode, setBookingInitialMode] = useState<'create' | 'modify'>('create');
  const [diningMode, setDiningMode] = useState<'dine-in' | 'paddock-pickup'>('dine-in');
  const [isPaddockBoxBuilderOpen, setIsPaddockBoxBuilderOpen] = useState(false);
  const [selectedPickupBay, setSelectedPickupBay] = useState<string>('Bay 04 - Pit Lane Hospitality Walkway');
  const [activeInspectorDish, setActiveInspectorDish] = useState<RestaurantDish | null>(null);

  // Inspector customization state
  const [selectedTemp, setSelectedTemp] = useState<string>('Medium Rare');
  const [selectedSide, setSelectedSide] = useState<string>('');
  const [specialNotes, setSpecialNotes] = useState<string>('');

  const categories = [
    { id: 'All', label: 'All Courses', count: restaurantMenu.length },
    { id: 'Grill & Steaks', label: 'Grill & Steaks', count: restaurantMenu.filter(d => d.category === 'Grill & Steaks').length },
    { id: 'Burgers & Rolls', label: 'Burgers & Sandwiches', count: restaurantMenu.filter(d => d.category === 'Burgers & Rolls').length },
    { id: 'Pizza & Pasta', label: 'Pizza & Pasta', count: restaurantMenu.filter(d => d.category === 'Pizza & Pasta').length },
    { id: 'Seafood', label: 'Coastal Seafood', count: restaurantMenu.filter(d => d.category === 'Seafood').length },
    { id: 'Starters & Greens', label: 'Starters & Greens', count: restaurantMenu.filter(d => d.category === 'Starters & Greens').length },
    { id: 'Desserts', label: 'Podium Sweets', count: restaurantMenu.filter(d => d.category === 'Desserts').length },
    { id: 'Mixology', label: 'Pit Wall Mixology', count: restaurantMenu.filter(d => d.category === 'Mixology').length },
  ];

  const filteredDishes = restaurantMenu.filter(dish => {
    const matchesCat = selectedCategory === 'All' || dish.category === selectedCategory;
    const matchesDietary = dietaryFilter === 'All' || dish.dietary.some(d => d.toLowerCase().includes(dietaryFilter.toLowerCase()));
    const matchesSearch = searchQuery === '' || 
      dish.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      dish.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dish.ingredients.some(i => i.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesDietary && matchesSearch;
  });

  const handleOpenInspector = (dish: RestaurantDish) => {
    playSound('gear-shift');
    triggerHaptic('selection');
    setActiveInspectorDish(dish);
    setSelectedTemp(dish.options?.temperatures ? dish.options.temperatures[0] : '');
    setSelectedSide(dish.options?.sides ? dish.options.sides[0] : '');
    setSpecialNotes('');
  };

  const handleAddDish = (dish: RestaurantDish, customNotes?: string, temperature?: string, side?: string) => {
    playSound('pit-stop');
    triggerHaptic('medium');
    
    // Construct customization summary
    const customizations = [
      temperature ? `Temp: ${temperature}` : null,
      side ? `Side: ${side}` : null,
      customNotes ? `Note: ${customNotes}` : null,
      diningMode === 'dine-in' ? 'Table Service' : `Paddock Box Takeout (${selectedPickupBay})`
    ].filter(Boolean).join(' • ');

    const cartProduct = {
      id: dish.id,
      name: dish.name,
      category: dish.category,
      price: dish.price,
      image: dish.image,
      description: dish.description,
      stats: {
        intensity: dish.prepTime,
        heat: dish.calories || dish.pairing
      },
      color: dish.color
    };

    addItem(cartProduct, customizations);
    if (activeInspectorDish) {
      setActiveInspectorDish(null);
    }
    openCart();
  };

  return (
    <>
      <RestaurantJsonLd />
      <Navbar />
      <main className="min-h-screen bg-[#06070a] pt-28 pb-24 px-4 md:px-8 relative overflow-hidden">
        {/* Background ambient lighting */}
        <div className="absolute top-0 right-0 w-[55vw] h-[55vw] bg-amber-500/5 blur-[180px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 left-0 w-[45vw] h-[45vw] bg-racing-red/5 blur-[150px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto space-y-12 relative z-10">
          
          {/* ── TOP MENU SWITCHER BAR ── */}
          <div className="glass rounded-2xl border border-white/10 p-2 md:p-3 bg-black/60 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Link 
                href="/menu" 
                onClick={() => playSound('click')}
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-white/50 hover:text-white hover:bg-white/5 font-orbitron text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2"
              >
                <Coffee size={15} /> Coffee & Fuel Station
              </Link>

              <div className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-racing-red/20 border border-amber-500/40 text-amber-300 font-orbitron text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.2)] flex items-center justify-center gap-2">
                <Utensils size={15} className="text-amber-400" />
                <span>F1xRESTAURANT GASTRONOMY</span>
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse hidden md:inline-block" />
              </div>
            </div>

            {/* Table Service Switcher */}
            <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10 w-full sm:w-auto justify-center">
              <button
                onClick={() => { playSound('click'); setDiningMode('dine-in'); }}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-orbitron font-bold uppercase tracking-wider transition-all ${
                  diningMode === 'dine-in'
                    ? 'bg-amber-400 text-black shadow-md font-black'
                    : 'text-white/50 hover:text-white'
                }`}
              >
                Table Dining
              </button>
              <button
                onClick={() => { playSound('click'); setDiningMode('paddock-pickup'); }}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-orbitron font-bold uppercase tracking-wider transition-all ${
                  diningMode === 'paddock-pickup'
                    ? 'bg-racing-red text-white shadow-md font-black'
                    : 'text-white/50 hover:text-white'
                }`}
              >
                Paddock Box Takeout
              </button>
            </div>
          </div>

          {/* ── HERO BANNER (ADAPTIVE DINE-IN / TAKEOUT) ── */}
          {diningMode === 'dine-in' ? (
            <div className="glass rounded-3xl border border-amber-500/20 p-8 md:p-12 relative overflow-hidden bg-gradient-to-br from-[#121118]/90 via-[#0a0a0f]/95 to-black shadow-[0_20px_60px_rgba(212,175,55,0.12)]">
              <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 blur-[130px] rounded-full pointer-events-none" />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
                <div className="lg:col-span-8 space-y-6">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-orbitron font-bold uppercase tracking-widest">
                    <Crown size={13} /> REAL PADDOCK CULINARY DINING
                  </div>

                  <h1 className="font-orbitron text-3xl md:text-5xl font-black italic text-white uppercase tracking-tight leading-tight">
                    F1xRESTAURANT <br />
                    <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent drop-shadow-[0_0_25px_rgba(245,158,11,0.4)]">
                      PADDOCK BISTRO &amp; GASTRONOMY
                    </span>
                  </h1>

                  <p className="text-white/60 text-sm font-sans leading-relaxed max-w-2xl">
                    Step into our trackside restaurant. Handcrafted real food featuring 45-day dry-aged Tomahawks, A5 Miyazaki Wagyu, wood-fired artisan truffle pizzas, poached Maine lobster tagliolini, gourmet double Wagyu smash burgers, and table-side smoked mixology.
                  </p>

                  {/* Primary VIP Actions */}
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <button
                      onClick={() => { playSound('engine-rev'); setBookingInitialMode('create'); setIsBookingOpen(true); }}
                      className="px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-500 hover:brightness-110 text-black font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_30px_rgba(245,158,11,0.4)] transition-all flex items-center gap-2.5 cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                    >
                      <Calendar size={16} />
                      <span>RESERVE VIP PADDOCK TABLE</span>
                    </button>

                    <button
                      onClick={() => {
                        playSound('click');
                        openWalletModal({
                          id: 'VIP-MONACO-2026',
                          title: 'VIP PADDOCK TABLE RESERVATION',
                          type: 'Grand Prix Dining Pass',
                          bay: 'Table 07 — Pit Wall Terrace',
                          time: 'Tonight • 20:00 CET',
                          circuit: 'Monaco GP • Port Hercule',
                          guest: 'VIP PADDOCK GUEST',
                          code: 'FIA-VIP-8842-MC'
                        });
                      }}
                      className="px-6 py-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-orbitron text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Crown size={15} className="text-amber-400" />
                      <span>DIGITAL VIP PASS</span>
                    </button>
                  </div>

                  {/* Concierge & Service Telemetry Bar */}
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <button
                      onClick={() => { playSound('click'); setBookingInitialMode('modify'); setIsBookingOpen(true); }}
                      className="px-3.5 py-1.5 rounded-lg bg-black/40 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white font-mono text-[11px] transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 size={13} className="text-amber-400" />
                      <span>Modify Reservation</span>
                    </button>

                    <button
                      onClick={() => { playSound('gear-shift'); openEmailModal('restaurant', 'table_reservation'); }}
                      className="px-3.5 py-1.5 rounded-lg bg-black/40 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white font-mono text-[11px] transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Mail size={13} className="text-racing-red" />
                      <span>Hospitality Concierge</span>
                    </button>

                    <div className="flex items-center gap-2 font-mono text-[11px] text-white/50 bg-black/40 px-3.5 py-1.5 rounded-lg border border-white/5">
                      <Clock size={13} className="text-amber-400" />
                      <span>Service: 11:30 — 02:00 Daily</span>
                    </div>
                  </div>
                </div>

                {/* Chef Degustation Box */}
                <div className="lg:col-span-4">
                  <div className="glass rounded-2xl border border-amber-500/30 p-6 bg-black/70 shadow-2xl relative space-y-4">
                    <div className="flex justify-between items-center text-xs font-orbitron font-black text-amber-400">
                      <span className="flex items-center gap-1.5"><Sparkles size={13} /> CHEF'S TASTING FLIGHT</span>
                      <span className="text-white/40">7 COURSES</span>
                    </div>
                    <div>
                      <h3 className="font-orbitron font-black text-lg text-white uppercase">Grand Prix Degustation</h3>
                      <p className="text-white/60 text-xs font-mono mt-1">A5 Wagyu, Black Truffle, Maine Lobster &amp; Grand Cru pairing.</p>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-white/10">
                      <span className="font-orbitron font-black text-xl text-amber-400">€165.00 <span className="text-[10px] text-white/40 font-mono">/ Guest</span></span>
                      <button 
                        onClick={() => { setBookingInitialMode('create'); setIsBookingOpen(true); }}
                        className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg text-[10px] font-orbitron font-bold uppercase transition-all cursor-pointer"
                      >
                        Book Table
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          ) : (
            /* ── PADDOCK BOX TAKEOUT HERO BANNER ── */
            <div className="glass rounded-3xl border border-racing-red/40 p-8 md:p-12 relative overflow-hidden bg-gradient-to-br from-[#1a0507]/90 via-[#0c0507]/95 to-black shadow-[0_20px_60px_rgba(225,6,0,0.2)]">
              <div className="absolute top-0 right-0 w-96 h-96 bg-racing-red/15 blur-[130px] rounded-full pointer-events-none" />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
                <div className="lg:col-span-8 space-y-6">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-racing-red/20 border border-racing-red/40 text-racing-red text-xs font-orbitron font-bold uppercase tracking-widest">
                    <Package size={13} /> PIT LANE EXPRESS TAKEOUT &amp; THERMAL BENTO
                  </div>

                  <h1 className="font-orbitron text-3xl md:text-5xl font-black italic text-white uppercase tracking-tight leading-tight">
                    PADDOCK BOX <br />
                    <span className="bg-gradient-to-r from-red-500 via-amber-400 to-red-500 bg-clip-text text-transparent drop-shadow-[0_0_25px_rgba(225,6,0,0.5)]">
                      PIT STOP EXPRESS TAKEAWAY
                    </span>
                  </h1>

                  <p className="text-white/60 text-sm font-sans leading-relaxed max-w-2xl">
                    Speed through our Pit Lane Express Window. Precision-packed gourmet meals sealed in aero-insulated carbon thermal bento carriers (maintaining 65°C for 90 mins). Grab your meal in ~15 minutes at Pit Bay 04 or have it delivered directly to your grandstand seat.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      onClick={() => { playSound('engine-rev'); setIsPaddockBoxBuilderOpen(true); }}
                      className="px-8 py-4 rounded-2xl bg-gradient-to-r from-racing-red to-red-600 hover:from-red-600 hover:to-racing-red text-white font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_30px_rgba(225,6,0,0.5)] transition-all flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
                    >
                      <Package size={15} />
                      <span>BUILD 3-COURSE PADDOCK BENTO BOX (SAVE 12%)</span>
                    </button>

                    <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-xs font-mono text-white/70">
                      <MapPin size={14} className="text-racing-red" />
                      <span>Bay:</span>
                      <select
                        value={selectedPickupBay}
                        onChange={(e) => setSelectedPickupBay(e.target.value)}
                        className="bg-transparent text-white font-bold outline-none cursor-pointer"
                      >
                        <option value="Bay 04 - Pit Lane Hospitality Walkway" className="bg-black">Bay 04 - Pit Lane Walkway</option>
                        <option value="Turn 1 - Grand Prix Express Window" className="bg-black">Turn 1 - Express Window</option>
                        <option value="VIP Skybox Curbside Hub" className="bg-black">VIP Skybox Curbside</option>
                        <option value="Grandstand Direct Seat Delivery" className="bg-black">Grandstand Seat Delivery</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono text-green-400 bg-green-500/10 border border-green-500/20 px-4 py-3 rounded-2xl">
                      <Clock size={14} />
                      <span>Turnaround: ~15 Mins</span>
                    </div>
                  </div>
                </div>

                {/* Quick Bento Box Preview Card */}
                <div className="lg:col-span-4">
                  <div className="glass rounded-2xl border border-racing-red/40 p-6 bg-black/80 shadow-2xl relative space-y-4">
                    <div className="flex justify-between items-center text-xs font-orbitron font-black text-racing-red">
                      <span className="flex items-center gap-1.5"><Flame size={13} /> SIGNATURE PIT BOX</span>
                      <span className="text-green-400">READY IN 15M</span>
                    </div>
                    <div>
                      <h3 className="font-orbitron font-black text-lg text-white uppercase">Wagyu &amp; Truffle Bento</h3>
                      <p className="text-white/60 text-xs font-mono mt-1">Double Smash Wagyu Burger + Hand-Cut Truffle Fries + Overcut Nitro Martini in Carbon Bento.</p>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-white/10">
                      <span className="font-orbitron font-black text-xl text-amber-400">€38.00 <span className="text-[10px] text-white/40 line-through font-mono">€46.00</span></span>
                      <button 
                        onClick={() => { playSound('pit-stop'); setIsPaddockBoxBuilderOpen(true); }}
                        className="px-3.5 py-2 bg-racing-red hover:bg-red-600 text-white font-orbitron font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-[0_0_15px_rgba(225,6,0,0.4)]"
                      >
                        Customize Box
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ── SEARCH & FILTER HUD ── */}
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-md">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                <input 
                  type="text"
                  placeholder="Search steaks, burgers, pizza, pasta, seafood..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-black/60 border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white p-1"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Dietary Dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-white/40 uppercase">Dietary Filter:</span>
                <select
                  value={dietaryFilter}
                  onChange={(e) => { playSound('click'); setDietaryFilter(e.target.value); }}
                  className="bg-black/60 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="All">All Diets</option>
                  <option value="High Protein">High Protein</option>
                  <option value="Gluten Free">Gluten Free</option>
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Seafood">Seafood / Pescatarian</option>
                  <option value="Special">Chef Special</option>
                  <option value="Alcoholic">Cocktails</option>
                </select>
              </div>
            </div>

            {/* Category Navigation Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-2 overflow-x-auto pb-1">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => { playSound('click'); setSelectedCategory(cat.id); }}
                    className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 ${
                      isSelected
                        ? 'bg-amber-400 text-black shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                        : 'bg-white/5 hover:bg-white/10 text-white/60 hover:text-white border border-white/5'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${isSelected ? 'bg-black/20 text-black' : 'bg-white/10 text-white/40'}`}>
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── DISHES GRID ── */}
          {filteredDishes.length === 0 ? (
            <div className="glass rounded-3xl border border-white/10 p-16 text-center space-y-4">
              <Utensils size={40} className="mx-auto text-white/20" />
              <h3 className="font-orbitron text-xl font-black text-white/60 uppercase">No culinary items match your search</h3>
              <p className="text-white/40 text-xs font-mono">Try adjusting your keyword or dietary filter to see the full menu.</p>
              <button
                onClick={() => { setSearchQuery(''); setSelectedCategory('All'); setDietaryFilter('All'); }}
                className="px-6 py-2.5 rounded-xl bg-white/10 text-white hover:bg-white/20 font-orbitron text-xs uppercase tracking-wider"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDishes.map((dish) => (
                <motion.div
                  key={dish.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`glass rounded-3xl border p-5 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 group ${
                    dish.isChefSignature
                      ? 'border-amber-500/40 bg-gradient-to-b from-amber-500/5 to-black/90 shadow-[0_10px_30px_rgba(245,158,11,0.1)]'
                      : 'border-white/10 hover:border-white/25 bg-black/70 shadow-lg'
                  }`}
                >
                  <div>
                    {/* Top Course Badge Row */}
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[9px] font-orbitron font-black text-amber-400 tracking-wider uppercase flex items-center gap-1.5">
                        <Utensils size={11} /> {dish.course}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {dish.isChefSignature && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[8px] font-orbitron font-black uppercase tracking-wider flex items-center gap-1">
                            <Crown size={9} /> Signature
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-white/5 text-white/50 text-[8px] font-mono">
                          {dish.prepTime}
                        </span>
                      </div>
                    </div>

                    {/* High-Resolution Real Food Image */}
                    <div 
                      onClick={() => handleOpenInspector(dish)}
                      className="aspect-[16/10] w-full rounded-2xl overflow-hidden mb-4 relative bg-black/40 border border-white/10 cursor-pointer group/img"
                    >
                      <img
                        src={dish.image}
                        alt={dish.name}
                        className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-700 brightness-95 group-hover/img:brightness-105"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800';
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover/img:opacity-40 transition-opacity" />

                      {/* Calories & Dietary Tags */}
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                        <div className="flex flex-wrap gap-1">
                          {dish.dietary.slice(0, 2).map((tag, i) => (
                            <span key={i} className="px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-md text-[8px] font-mono text-white/90 border border-white/10">
                              {tag}
                            </span>
                          ))}
                        </div>
                        {dish.calories && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/30 backdrop-blur-md text-[8px] font-mono text-amber-300 font-bold border border-amber-500/40">
                            {dish.calories}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Title & Description */}
                    <h3 
                      onClick={() => handleOpenInspector(dish)}
                      className="font-orbitron text-base md:text-lg font-black text-white uppercase italic tracking-tight mb-2 group-hover:text-amber-300 transition-colors cursor-pointer"
                    >
                      {dish.name}
                    </h3>
                    <p className="text-white/60 text-xs font-sans leading-relaxed mb-4 line-clamp-3">
                      {dish.description}
                    </p>

                    {/* Farm / Origin Info */}
                    {dish.origin && (
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-white/40 mb-3">
                        <MapPin size={11} className="text-amber-400 shrink-0" />
                        <span className="truncate">{dish.origin}</span>
                      </div>
                    )}

                    {/* Sommelier Pairing */}
                    <div className="bg-black/50 border border-white/5 rounded-xl p-2.5 mb-4 space-y-0.5">
                      <span className="text-[8px] font-orbitron font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                        <Wine size={10} /> Sommelier Pairing
                      </span>
                      <span className="text-[11px] font-mono text-white/75 block truncate">
                        {dish.pairing}
                      </span>
                    </div>
                  </div>

                  {/* Pricing & Add / Customize Actions */}
                  <div className="flex items-center justify-between pt-3 border-t border-white/10 gap-2">
                    <div>
                      <span className="text-[8px] font-mono text-white/40 block uppercase">Price</span>
                      <span className="font-orbitron text-xl font-black text-amber-400">
                        €{dish.price.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenInspector(dish)}
                        className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 font-orbitron text-[10px] font-bold uppercase transition-all"
                        title="Customize & Nutrition Telemetry"
                      >
                        Details
                      </button>

                      <button
                        onClick={() => handleAddDish(dish)}
                        className={`px-4 py-2.5 rounded-xl font-orbitron font-black text-[10px] uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95 ${
                          diningMode === 'paddock-pickup'
                            ? 'bg-gradient-to-r from-racing-red to-red-600 hover:from-red-600 hover:to-racing-red text-white shadow-[0_0_15px_rgba(225,6,0,0.4)]'
                            : 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                        }`}
                      >
                        {diningMode === 'paddock-pickup' ? <Package size={13} /> : <ShoppingCart size={13} />}
                        <span>{diningMode === 'paddock-pickup' ? 'Pack Box' : 'Order'}</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* ── DISH INSPECTOR & CUSTOMIZATION MODAL ── */}
          <AnimatePresence>
            {activeInspectorDish && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto"
              >
                <motion.div
                  initial={{ scale: 0.95, y: 20 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.95, y: 20 }}
                  className="bg-[#0c0c14] border border-amber-500/40 rounded-3xl p-6 md:p-8 w-full max-w-2xl shadow-[0_0_60px_rgba(245,158,11,0.25)] relative my-8"
                >
                  {/* Close button */}
                  <button 
                    onClick={() => setActiveInspectorDish(null)} 
                    className="absolute top-5 right-5 z-20 text-white/50 hover:text-white bg-black/60 p-2 rounded-full border border-white/10 transition-colors"
                  >
                    <X size={18} />
                  </button>

                  {/* Header Image */}
                  <div className="aspect-[16/9] w-full rounded-2xl overflow-hidden relative mb-6 border border-white/10 shadow-xl">
                    <img 
                      src={activeInspectorDish.image} 
                      alt={activeInspectorDish.name} 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
                    <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
                      <div>
                        <span className="text-[10px] font-orbitron font-black text-amber-400 uppercase tracking-widest block">
                          {activeInspectorDish.course}
                        </span>
                        <h2 className="font-orbitron text-2xl font-black text-white uppercase italic">
                          {activeInspectorDish.name}
                        </h2>
                      </div>
                      <span className="font-orbitron text-2xl font-black text-amber-400">
                        €{activeInspectorDish.price.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Nutrition & Specs HUD */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
                    <div className="bg-black/50 border border-white/5 p-2.5 rounded-xl text-center">
                      <span className="text-[8px] font-orbitron font-bold text-white/40 block uppercase">Prep Time</span>
                      <span className="text-xs font-mono text-white font-bold">{activeInspectorDish.prepTime}</span>
                    </div>
                    {activeInspectorDish.calories && (
                      <div className="bg-black/50 border border-white/5 p-2.5 rounded-xl text-center">
                        <span className="text-[8px] font-orbitron font-bold text-white/40 block uppercase">Energy</span>
                        <span className="text-xs font-mono text-amber-300 font-bold">{activeInspectorDish.calories}</span>
                      </div>
                    )}
                    {activeInspectorDish.protein && (
                      <div className="bg-black/50 border border-white/5 p-2.5 rounded-xl text-center">
                        <span className="text-[8px] font-orbitron font-bold text-white/40 block uppercase">Protein</span>
                        <span className="text-xs font-mono text-green-400 font-bold">{activeInspectorDish.protein}</span>
                      </div>
                    )}
                    <div className="bg-black/50 border border-white/5 p-2.5 rounded-xl text-center">
                      <span className="text-[8px] font-orbitron font-bold text-white/40 block uppercase">Dining Mode</span>
                      <span className="text-xs font-mono text-cyan-400 font-bold capitalize">{diningMode === 'dine-in' ? 'Table Service' : 'Paddock Box'}</span>
                    </div>
                  </div>

                  {/* Description & Farm Origin */}
                  <div className="space-y-4 mb-6">
                    <p className="text-white/70 text-sm leading-relaxed">
                      {activeInspectorDish.description}
                    </p>

                    {activeInspectorDish.origin && (
                      <div className="flex items-center gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs font-mono text-amber-300">
                        <MapPin size={14} className="shrink-0" />
                        <span><strong>Source & Farm Origin:</strong> {activeInspectorDish.origin}</span>
                      </div>
                    )}
                  </div>

                  {/* Fresh Ingredients */}
                  <div className="mb-6">
                    <span className="text-[10px] font-orbitron font-bold text-white/40 uppercase tracking-widest block mb-2">
                      Key Ingredients
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeInspectorDish.ingredients.map((ing, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-mono text-white/80">
                          {ing}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Steak Cooking Doneness Selector (if applicable) */}
                  {activeInspectorDish.options?.temperatures && (
                    <div className="mb-6">
                      <span className="text-[10px] font-orbitron font-bold text-amber-400 uppercase tracking-widest block mb-2">
                        Select Grill Doneness
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {activeInspectorDish.options.temperatures.map((temp) => (
                          <button
                            key={temp}
                            onClick={() => setSelectedTemp(temp)}
                            className={`py-2 px-3 rounded-xl font-orbitron text-xs font-bold uppercase transition-all ${
                              selectedTemp === temp
                                ? 'bg-racing-red text-white border border-racing-red shadow-[0_0_15px_rgba(225,6,0,0.4)]'
                                : 'bg-black/50 text-white/60 hover:text-white border border-white/10'
                            }`}
                          >
                            {temp}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Side Selection (if applicable) */}
                  {activeInspectorDish.options?.sides && (
                    <div className="mb-6">
                      <span className="text-[10px] font-orbitron font-bold text-amber-400 uppercase tracking-widest block mb-2">
                        Select Complimentary Side
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {activeInspectorDish.options.sides.map((side) => (
                          <button
                            key={side}
                            onClick={() => setSelectedSide(side)}
                            className={`py-2 px-3 rounded-xl font-mono text-xs transition-all ${
                              selectedSide === side
                                ? 'bg-amber-400 text-black font-bold border border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                                : 'bg-black/50 text-white/60 hover:text-white border border-white/10'
                            }`}
                          >
                            {side}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Special Chef Notes */}
                  <div className="mb-6">
                    <label className="text-[10px] font-orbitron font-bold text-white/40 uppercase tracking-widest block mb-2">
                      Special Dietary Request / Chef Notes
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Extra sauce on side, no onions, dressing separate..."
                      value={specialNotes}
                      onChange={(e) => setSpecialNotes(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  {/* Footer Actions */}
                  <div className="flex gap-3 pt-4 border-t border-white/10">
                    <button
                      onClick={() => setActiveInspectorDish(null)}
                      className="flex-1 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/50 hover:text-white font-orbitron text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleAddDish(activeInspectorDish, specialNotes, selectedTemp, selectedSide)}
                      className={`flex-2 py-3.5 rounded-xl font-orbitron font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
                        diningMode === 'paddock-pickup'
                          ? 'bg-gradient-to-r from-racing-red to-red-600 hover:from-red-600 hover:to-racing-red text-white shadow-[0_0_25px_rgba(225,6,0,0.5)]'
                          : 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black shadow-[0_0_25px_rgba(245,158,11,0.4)]'
                      }`}
                    >
                      {diningMode === 'paddock-pickup' ? <Package size={15} /> : <ShoppingCart size={15} />}
                      <span>{diningMode === 'paddock-pickup' ? `Pack in Paddock Box (€${activeInspectorDish.price.toFixed(2)})` : `Add to Order (€${activeInspectorDish.price.toFixed(2)})`}</span>
                    </button>
                  </div>

                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── EMAIL CONCIERGE TELEMETRY CARD ── */}
          <div className="glass rounded-3xl border border-racing-red/30 p-8 md:p-10 relative overflow-hidden bg-gradient-to-r from-[#140608] via-black to-[#0e0812] shadow-[0_0_50px_rgba(225,6,0,0.15)]">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center relative z-10">
              <div className="md:col-span-8 space-y-3">
                <div className="flex items-center gap-2 text-racing-red font-orbitron text-xs font-black uppercase tracking-widest">
                  <Mail size={14} />
                  <span>DIRECT HOSPITALITY EMAIL UPLINK</span>
                </div>
                <h3 className="font-orbitron text-2xl md:text-3xl font-black text-white uppercase italic">
                  Have a Custom Request or VIP Inquiries?
                </h3>
                <p className="text-white/60 text-xs font-sans leading-relaxed max-w-2xl">
                  Send a direct message to Chef Alessandro Rossi and our Maître D' brigade. You will receive an authentic personalized confirmation email with custom dining allocations, tasting notes, and telemetry clearance.
                </p>
              </div>

              <div className="md:col-span-4 flex flex-col gap-3">
                <button
                  onClick={() => { playSound('gear-shift'); openEmailModal('restaurant', 'table_reservation'); }}
                  className="w-full py-3.5 px-6 rounded-xl bg-racing-red hover:bg-red-600 text-white font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_25px_rgba(225,6,0,0.5)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send size={14} />
                  <span>EMAIL F1xRESTAURANT</span>
                </button>

                <button
                  onClick={() => { playSound('click'); openEmailModal('restaurant', 'general_inquiry'); }}
                  className="w-full py-3 px-6 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/10 font-orbitron font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Mail size={14} className="text-amber-400" />
                  <span>VIEW TELEMETRY INBOX</span>
                </button>
              </div>
            </div>
          </div>

          {/* ── BOTTOM BANNER: TABLE RESERVATION PROMPT ── */}
          <div className="glass rounded-3xl border border-white/10 p-8 md:p-10 text-center relative overflow-hidden bg-gradient-to-r from-black via-[#0f0e16] to-black space-y-4">
            <h3 className="font-orbitron text-2xl md:text-3xl font-black text-white uppercase italic">
              Planning a Grand Prix Race Weekend Dinner?
            </h3>
            <p className="text-white/60 text-xs font-mono max-w-xl mx-auto">
              Tables at the Paddock Bistro fill up quickly during qualifying and race nights. Reserve your trackside view table with complimentary welcome Champagne.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => { playSound('engine-rev'); setBookingInitialMode('create'); setIsBookingOpen(true); }}
                className="px-8 py-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_30px_rgba(245,158,11,0.4)] transition-all flex items-center gap-2 cursor-pointer"
              >
                <Calendar size={15} />
                <span>BOOK A VIP TABLE</span>
              </button>

              <button
                onClick={() => { playSound('click'); setBookingInitialMode('modify'); setIsBookingOpen(true); }}
                className="px-6 py-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-orbitron text-xs font-bold uppercase tracking-widest border border-white/10 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Edit3 size={15} className="text-amber-400" />
                <span>MODIFY / DISCUSS EXISTING BOOKING</span>
              </button>
            </div>
          </div>

        </div>
      </main>

      {/* Booking Modal */}
      {isBookingOpen && (
        <BookingModal 
          isOpen={isBookingOpen} 
          onClose={() => setIsBookingOpen(false)}
          tableId="PADDOCK-VIP-TABLE"
          initialMode={bookingInitialMode}
        />
      )}

      {/* Paddock Box Takeout Bento Builder Modal */}
      {isPaddockBoxBuilderOpen && (
        <PaddockBoxBuilderModal
          isOpen={isPaddockBoxBuilderOpen}
          onClose={() => setIsPaddockBoxBuilderOpen(false)}
          defaultPickupBay={selectedPickupBay}
        />
      )}

      <Footer />
    </>
  );
}
