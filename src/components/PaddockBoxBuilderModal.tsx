'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { useSound } from '@/context/SoundContext';
import { useEmailDispatch } from '@/context/EmailDispatchContext';
import { restaurantMenu, RestaurantDish } from '@/lib/restaurantMenu';
import { 
  X, 
  Package, 
  Check, 
  Flame, 
  Sparkles, 
  ShoppingCart, 
  Send, 
  Coffee
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getRuntimeOrigin } from '@/lib/siteConfig';

interface PaddockBoxBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPickupBay?: string;
}

export default function PaddockBoxBuilderModal({
  isOpen,
  onClose,
  defaultPickupBay = 'Bay 04 - Pit Lane Hospitality Walkway'
}: PaddockBoxBuilderModalProps) {
  const { addItem, openCart } = useCart();
  const { playSound } = useSound();
  const { sendPersonalizedEmail } = useEmailDispatch();

  // Filtered menu choices
  const mains = restaurantMenu.filter(d => 
    d.category === 'Grill & Steaks' || 
    d.category === 'Burgers & Rolls' || 
    d.category === 'Pizza & Pasta' ||
    d.category === 'Seafood'
  );

  const sides = restaurantMenu.filter(d => 
    d.category === 'Starters & Greens' ||
    d.name.toLowerCase().includes('fries') ||
    d.name.toLowerCase().includes('calamari') ||
    d.name.toLowerCase().includes('burrata')
  );

  const drinks = restaurantMenu.filter(d => d.category === 'Mixology' || d.category === 'Desserts');

  // Selections
  const [selectedMain, setSelectedMain] = useState<RestaurantDish>(mains[0]);
  const [selectedSide, setSelectedSide] = useState<RestaurantDish>(sides[0]);
  const [selectedDrink, setSelectedDrink] = useState<RestaurantDish>(drinks[0]);
  const [packaging, setPackaging] = useState<string>('Thermal Carbon-Fibre Bento (Keeps 65°C)');
  const [pickupBay, setPickupBay] = useState<string>(defaultPickupBay);
  const [pickupTime, setPickupTime] = useState<string>('ASAP (15-20 Mins Express)');
  const [driverName, setDriverName] = useState<string>('Driver Alex');
  const [driverEmail, setDriverEmail] = useState<string>('');
  const [specialNotes, setSpecialNotes] = useState<string>('');

  // Generated Pass State
  const [generatedPassCode, setGeneratedPassCode] = useState<string | null>(null);

  if (!isOpen) return null;

  const packagingOptions = [
    { id: 'Thermal Carbon-Fibre Bento (Keeps 65°C)', label: 'Thermal Carbon Bento', price: 0, desc: 'Aero insulated, maintains 65°C for 90 mins' },
    { id: 'Eco-Kraft Grand Prix Box', label: 'Eco-Kraft Box', price: 0, desc: '100% biodegradable sustainable race packaging' },
    { id: 'VIP Paddock Wooden Crate with Gold Ribbon', label: 'VIP Presentation Crate', price: 8, desc: 'Handcrafted cedar crate with gold ribbon & cutlery' },
  ];

  const pickupBayOptions = [
    'Bay 04 - Pit Lane Hospitality Walkway',
    'Turn 1 - Grand Prix Express Window',
    'VIP Skybox Curbside Hub',
    'Grandstand Direct Seat Delivery'
  ];

  const pickupTimeOptions = [
    'ASAP (15-20 Mins Express)',
    'Next Race Session Break (40 mins)',
    'Post-Qualifying (18:30)',
    'Evening GP Warm-up (20:00)'
  ];

  const packagingExtra = packagingOptions.find(p => p.id === packaging)?.price || 0;
  // Apply a 15% Paddock Box combo discount on the combined food
  const rawTotal = selectedMain.price + selectedSide.price + selectedDrink.price + packagingExtra;
  const discountedTotal = Math.round((rawTotal * 0.88) * 100) / 100;

  const handleBuildBox = (e: React.FormEvent) => {
    e.preventDefault();
    playSound('pit-stop');

    const passCode = `PDK-BOX-${Math.floor(1000 + Math.random() * 9000)}`;
    setGeneratedPassCode(passCode);

    const comboName = `Grand Prix Paddock Box: ${selectedMain.name}`;
    const comboCustomization = `Main: ${selectedMain.name} • Side: ${selectedSide.name} • Drink: ${selectedDrink.name} • Pack: ${packaging} • Pickup: ${pickupBay} (${pickupTime}) • Pass: #${passCode}`;

    const cartProduct = {
      id: 990000 + Math.floor(Math.random() * 1000),
      name: comboName,
      category: 'Paddock Box Takeout',
      price: discountedTotal,
      image: selectedMain.image,
      description: `Complete 3-Course Race Bento Box with ${selectedMain.name}, ${selectedSide.name}, ${selectedDrink.name} in ${packaging}.`,
      stats: {
        intensity: '15 Min Express',
        heat: `${selectedMain.prepTime} • Pit Box 04`
      },
      color: 'red'
    };

    addItem(cartProduct, comboCustomization);

    // Send personalized Takeout confirmation email
    if (driverEmail && driverEmail.includes('@')) {
      sendPersonalizedEmail({
        brand: 'restaurant',
        recipientName: driverName || 'VIP Driver',
        recipientEmail: driverEmail,
        subject: `🏁 Paddock Box Ready for Extraction: Pass #${passCode}`,
        category: 'paddock_takeout_order',
        customDetails: {
          reservationId: passCode,
          guestsCount: 1,
          date: new Date().toISOString().split('T')[0],
          timeSlot: pickupTime,
          seatingArea: pickupBay,
          occasion: 'Paddock Box Takeout',
          specialRequests: `Combo: ${selectedMain.name} + ${selectedSide.name} + ${selectedDrink.name} [${packaging}] • Notes: ${specialNotes || 'None'}`
        }
      });
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 md:p-6 bg-black/90 backdrop-blur-xl overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-4xl bg-[#0a0c12] border border-racing-red/40 rounded-3xl shadow-[0_0_60px_rgba(225,6,0,0.25)] overflow-hidden my-6 z-10 flex flex-col max-h-[90vh]"
        >
          {/* Top Racing Header Stripe */}
          <div className="h-1.5 w-full bg-gradient-to-r from-racing-red via-amber-400 to-racing-red" />

          {/* Modal Header */}
          <div className="px-6 py-4 border-b border-white/10 bg-[#0d1017] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-racing-red/20 text-racing-red border border-racing-red/30">
                <Package size={22} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-orbitron font-black text-[10px] tracking-[0.25em] text-racing-red uppercase">
                    PIT LANE EXPRESS TAKEOUT HUD
                  </span>
                  <span className="bg-racing-red text-white font-mono text-[9px] font-bold px-1.5 py-0.5 rounded">
                    12% COMBO SAVINGS
                  </span>
                </div>
                <h2 className="font-orbitron font-black text-xl text-white uppercase tracking-tight">
                  Paddock Box Bento Builder
                </h2>
              </div>
            </div>

            <button
              onClick={() => { playSound('click'); onClose(); }}
              className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
            
            {generatedPassCode ? (
              /* ── SUCCESS & PICKUP PASS HUD ── */
              <div className="space-y-6 text-center py-4">
                <div className="inline-flex p-4 rounded-full bg-green-500/20 text-green-400 border border-green-500/30 mb-2">
                  <Check size={36} />
                </div>

                <div className="space-y-2">
                  <span className="font-orbitron text-xs font-black tracking-widest text-racing-red uppercase">
                    EXTRACTION TELEMETRY ACTIVE
                  </span>
                  <h3 className="font-orbitron text-2xl md:text-3xl font-black text-white uppercase italic">
                    Your Paddock Box Has Been Dispatched!
                  </h3>
                  <p className="text-white/60 text-xs font-mono max-w-md mx-auto">
                    The kitchen pass is searing and packing your thermal bento box. Present this QR telemetry pass at your selected pit bay.
                  </p>
                </div>

                {/* Telemetry QR Card */}
                <div className="max-w-md mx-auto glass rounded-2xl border border-racing-red/40 p-6 bg-black/80 shadow-2xl space-y-4 text-left">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div>
                      <span className="text-[10px] font-orbitron font-bold text-white/40 uppercase">PASS CODE</span>
                      <div className="font-orbitron font-black text-lg text-racing-red">#{generatedPassCode}</div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-orbitron font-bold text-white/40 uppercase">STATUS</span>
                      <div className="text-xs font-mono font-bold text-green-400 flex items-center gap-1 justify-end">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-ping inline-block" />
                        PREPPING (15 MIN)
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-center py-2">
                    <div className="p-3 bg-white rounded-xl shadow-lg">
                      <QRCodeSVG
                        value={`${getRuntimeOrigin()}/paddock-pass?code=${encodeURIComponent(generatedPassCode)}`}
                        size={130}
                      />
                    </div>
                  </div>

                  <div className="space-y-2 text-xs font-mono pt-2 border-t border-white/10 text-white/70">
                    <div className="flex justify-between">
                      <span className="text-white/40">Pickup Bay:</span>
                      <span className="text-white font-bold">{pickupBay}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/40">Pickup Window:</span>
                      <span className="text-amber-400 font-bold">{pickupTime}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/40">Main Dish:</span>
                      <span className="text-white">{selectedMain.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/40">Insulation Spec:</span>
                      <span className="text-white">{packaging}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-white/10">
                      <span className="text-white/40">Combo Total:</span>
                      <span className="text-racing-red font-bold font-orbitron text-sm">€{discountedTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => { playSound('click'); openCart(); onClose(); }}
                    className="px-6 py-3 rounded-xl bg-racing-red hover:bg-red-600 text-white font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_20px_rgba(225,6,0,0.4)] transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <ShoppingCart size={15} />
                    <span>View in Cart &amp; Checkout</span>
                  </button>

                  <button
                    onClick={() => { setGeneratedPassCode(null); onClose(); }}
                    className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-orbitron text-xs font-bold uppercase transition-all cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              /* ── FORM & BENTO CONFIGURATOR ── */
              <form onSubmit={handleBuildBox} className="space-y-6">
                
                {/* ── LIVE BENTO TRAY HUD SIMULATION ── */}
                <div className={`p-4 md:p-5 rounded-3xl border transition-all relative overflow-hidden shadow-2xl ${
                  packaging.includes('Carbon') 
                    ? 'bg-gradient-to-br from-[#12131c] via-[#090a0f] to-black border-racing-red/40 shadow-[0_0_30px_rgba(225,6,0,0.15)]'
                    : packaging.includes('VIP')
                    ? 'bg-gradient-to-br from-[#1c1810] via-[#0e0c08] to-black border-amber-500/40 shadow-[0_0_30px_rgba(245,158,11,0.15)]'
                    : 'bg-gradient-to-br from-[#141512] via-[#0c0d0a] to-black border-green-500/30'
                }`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-white/10 gap-2">
                    <div className="flex items-center gap-2">
                      <Package size={16} className={packaging.includes('Carbon') ? 'text-racing-red' : packaging.includes('VIP') ? 'text-amber-400' : 'text-green-400'} />
                      <span className="font-orbitron font-black text-xs text-white uppercase tracking-wider">
                        LIVE BENTO TRAY SIMULATION
                      </span>
                      <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-white/10 text-white/70">
                        {packaging.split(' (')[0]}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-mono line-through text-white/40">€{rawTotal.toFixed(2)}</span>
                      <span className="font-orbitron font-black text-sm text-racing-red">€{discountedTotal.toFixed(2)}</span>
                      <span className="text-[9px] font-orbitron font-black text-black bg-yellow-400 px-2 py-0.5 rounded-full">
                        SAVE 12%
                      </span>
                    </div>
                  </div>

                  {/* 3-Compartment Tray Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-3">
                    {/* Compartment 1: Main Course (7 Cols) */}
                    <div className="sm:col-span-7 bg-black/60 border border-white/10 rounded-2xl p-3 flex gap-3 items-center group relative overflow-hidden">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-black/40 flex-shrink-0 relative">
                        <img src={selectedMain.image} alt={selectedMain.name} className="w-full h-full object-cover" />
                        <span className="absolute bottom-0 inset-x-0 bg-black/70 text-[7px] font-mono text-center text-white/80 py-0.5 uppercase">
                          MAIN
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[8px] font-orbitron font-bold text-racing-red uppercase tracking-widest block">
                          PRIMARY FUEL COURSE
                        </span>
                        <h4 className="font-orbitron font-bold text-xs text-white truncate">{selectedMain.name}</h4>
                        <div className="flex items-center gap-2 mt-1 text-[9px] font-mono text-white/50">
                          <span>{selectedMain.prepTime}</span>
                          <span>•</span>
                          <span className="text-amber-400 font-bold">€{selectedMain.price.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Compartments 2 & 3: Side & Drink (5 Cols, stacked) */}
                    <div className="sm:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {/* Compartment 2: Side */}
                      <div className="bg-black/60 border border-white/10 rounded-2xl p-2.5 flex items-center gap-2 relative overflow-hidden">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-black/40 flex-shrink-0">
                          <img src={selectedSide.image} alt={selectedSide.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[7px] font-mono text-white/40 uppercase block">SIDE</span>
                          <h5 className="font-orbitron font-bold text-[10px] text-white truncate">{selectedSide.name}</h5>
                          <span className="text-[9px] font-mono text-white/50 block">€{selectedSide.price.toFixed(2)}</span>
                        </div>
                      </div>

                      {/* Compartment 3: Drink */}
                      <div className="bg-black/60 border border-white/10 rounded-2xl p-2.5 flex items-center gap-2 relative overflow-hidden">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-black/40 flex-shrink-0">
                          <img src={selectedDrink.image} alt={selectedDrink.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[7px] font-mono text-white/40 uppercase block">DRINK</span>
                          <h5 className="font-orbitron font-bold text-[10px] text-white truncate">{selectedDrink.name}</h5>
                          <span className="text-[9px] font-mono text-white/50 block">€{selectedDrink.price.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 1. Pick Main Course */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-orbitron text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-2">
                      <Flame size={14} /> 1. Select High-Octane Main Course
                    </span>
                    <span className="text-[11px] font-mono text-white/40">Selected: {selectedMain.name} (€{selectedMain.price.toFixed(2)})</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {mains.slice(0, 8).map((main) => {
                      const isSelected = selectedMain.id === main.id;
                      return (
                        <div
                          key={main.id}
                          onClick={() => { playSound('click'); setSelectedMain(main); }}
                          className={`cursor-pointer rounded-2xl p-3 border transition-all relative overflow-hidden flex flex-col justify-between ${
                            isSelected
                              ? 'bg-gradient-to-b from-racing-red/20 to-black/80 border-racing-red shadow-[0_0_15px_rgba(225,6,0,0.3)]'
                              : 'bg-white/2 border-white/5 hover:border-white/20'
                          }`}
                        >
                          <div className="aspect-video w-full rounded-xl overflow-hidden mb-2 relative bg-black/40">
                            <img src={main.image} alt={main.name} className="w-full h-full object-cover" />
                            {isSelected && (
                              <div className="absolute top-1.5 right-1.5 bg-racing-red text-white p-1 rounded-full shadow">
                                <Check size={10} />
                              </div>
                            )}
                          </div>
                          <div>
                            <h4 className="font-orbitron font-bold text-xs text-white truncate">{main.name}</h4>
                            <div className="flex justify-between items-center mt-1 text-[10px] font-mono text-white/50">
                              <span>{main.prepTime}</span>
                              <span className="text-amber-400 font-bold">€{main.price.toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Pick Gourmet Side */}
                <div className="space-y-3 pt-4 border-t border-white/5">
                  <div className="flex items-center justify-between">
                    <span className="font-orbitron text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-2">
                      <Sparkles size={14} /> 2. Select Gourmet Paddock Side
                    </span>
                    <span className="text-[11px] font-mono text-white/40">Selected: {selectedSide.name} (€{selectedSide.price.toFixed(2)})</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {sides.slice(0, 4).map((side) => {
                      const isSelected = selectedSide.id === side.id;
                      return (
                        <div
                          key={side.id}
                          onClick={() => { playSound('click'); setSelectedSide(side); }}
                          className={`cursor-pointer rounded-2xl p-3 border transition-all relative overflow-hidden flex flex-col justify-between ${
                            isSelected
                              ? 'bg-gradient-to-b from-amber-500/20 to-black/80 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                              : 'bg-white/2 border-white/5 hover:border-white/20'
                          }`}
                        >
                          <div className="aspect-video w-full rounded-xl overflow-hidden mb-2 relative bg-black/40">
                            <img src={side.image} alt={side.name} className="w-full h-full object-cover" />
                            {isSelected && (
                              <div className="absolute top-1.5 right-1.5 bg-amber-400 text-black p-1 rounded-full shadow">
                                <Check size={10} />
                              </div>
                            )}
                          </div>
                          <div>
                            <h4 className="font-orbitron font-bold text-xs text-white truncate">{side.name}</h4>
                            <div className="flex justify-between items-center mt-1 text-[10px] font-mono text-white/50">
                              <span>Side Dish</span>
                              <span className="text-amber-400 font-bold">€{side.price.toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Pick Drink / Dessert */}
                <div className="space-y-3 pt-4 border-t border-white/5">
                  <div className="flex items-center justify-between">
                    <span className="font-orbitron text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-2">
                      <Coffee size={14} /> 3. Select Craft Drink / Podium Sweet
                    </span>
                    <span className="text-[11px] font-mono text-white/40">Selected: {selectedDrink.name} (€{selectedDrink.price.toFixed(2)})</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {drinks.slice(0, 4).map((drink) => {
                      const isSelected = selectedDrink.id === drink.id;
                      return (
                        <div
                          key={drink.id}
                          onClick={() => { playSound('click'); setSelectedDrink(drink); }}
                          className={`cursor-pointer rounded-2xl p-3 border transition-all relative overflow-hidden flex flex-col justify-between ${
                            isSelected
                              ? 'bg-gradient-to-b from-cyan-500/20 to-black/80 border-cyan-400 shadow-[0_0_15px_rgba(0,240,255,0.3)]'
                              : 'bg-white/2 border-white/5 hover:border-white/20'
                          }`}
                        >
                          <div className="aspect-video w-full rounded-xl overflow-hidden mb-2 relative bg-black/40">
                            <img src={drink.image} alt={drink.name} className="w-full h-full object-cover" />
                            {isSelected && (
                              <div className="absolute top-1.5 right-1.5 bg-cyan-400 text-black p-1 rounded-full shadow">
                                <Check size={10} />
                              </div>
                            )}
                          </div>
                          <div>
                            <h4 className="font-orbitron font-bold text-xs text-white truncate">{drink.name}</h4>
                            <div className="flex justify-between items-center mt-1 text-[10px] font-mono text-white/50">
                              <span>Refresher</span>
                              <span className="text-cyan-400 font-bold">€{drink.price.toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Thermal Packaging & Pickup Telemetry Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/5">
                  <div>
                    <label className="block text-[10px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-2">
                      Thermal Insulation Packaging Spec
                    </label>
                    <div className="space-y-2">
                      {packagingOptions.map(p => (
                        <div
                          key={p.id}
                          onClick={() => { playSound('click'); setPackaging(p.id); }}
                          className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between text-xs ${
                            packaging === p.id 
                              ? 'bg-racing-red/10 border-racing-red text-white' 
                              : 'bg-white/2 border-white/5 text-white/60 hover:text-white'
                          }`}
                        >
                          <div>
                            <div className="font-orbitron font-bold">{p.label}</div>
                            <div className="text-[10px] text-white/40">{p.desc}</div>
                          </div>
                          <span className="font-mono text-xs font-bold text-amber-400">
                            {p.price > 0 ? `+€${p.price.toFixed(2)}` : 'Included'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-1.5">
                        Pit Stop Pickup Bay Location
                      </label>
                      <select
                        value={pickupBay}
                        onChange={(e) => setPickupBay(e.target.value)}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:border-racing-red outline-none"
                      >
                        {pickupBayOptions.map(bay => (
                          <option key={bay} value={bay}>{bay}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-1.5">
                        Pickup Time Window
                      </label>
                      <select
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:border-racing-red outline-none"
                      >
                        {pickupTimeOptions.map(time => (
                          <option key={time} value={time}>{time}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-1">
                          Driver Name
                        </label>
                        <input
                          type="text"
                          required
                          value={driverName}
                          onChange={(e) => setDriverName(e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-racing-red"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-1">
                          Email (For Pass)
                        </label>
                        <input
                          type="email"
                          placeholder="driver@gmail.com"
                          value={driverEmail}
                          onChange={(e) => setDriverEmail(e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-racing-red"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Action Bar */}
                <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <div className="text-[10px] font-orbitron uppercase text-white/40">Combo Value Bundle</div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-orbitron font-black text-2xl text-amber-400">€{discountedTotal.toFixed(2)}</span>
                      <span className="text-xs text-white/30 line-through font-mono">€{rawTotal.toFixed(2)}</span>
                      <span className="text-[10px] text-green-400 font-mono font-bold">(Saved €{(rawTotal - discountedTotal).toFixed(2)})</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => { playSound('click'); onClose(); }}
                      className="flex-1 sm:flex-initial px-5 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white font-orbitron text-xs font-bold uppercase transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="flex-2 sm:flex-initial px-8 py-3.5 rounded-xl bg-gradient-to-r from-racing-red to-red-600 hover:from-red-600 hover:to-racing-red text-white font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_30px_rgba(225,6,0,0.5)] transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
                    >
                      <Package size={15} />
                      <span>PACK PADDOCK BOX &amp; GENERATE PASS</span>
                    </button>
                  </div>
                </div>

              </form>
            )}

          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
