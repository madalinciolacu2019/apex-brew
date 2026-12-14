'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  Clock,
  Coffee,
  Flame,
  Gauge,
  MapPin,
  Phone,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import { useLocation } from '@/context/LocationContext';
import { useCart } from '@/context/CartContext';
import { usePwa } from '@/context/PwaContext';
import { resilientFetch } from '@/lib/networkClient';

export default function HomePage() {
  const { activeLocation, locations, raceWeekendMode } = useLocation();
  const { addItem, openCart } = useCart();
  const { networkEpoch } = usePwa();

  const [featuredProducts, setFeaturedProducts] = useState<any[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const locParam = activeLocation?.id ? `?locationId=${activeLocation.id}` : '';
        const [menuRes, evRes] = await Promise.all([
          resilientFetch(`/api/v1/menu${locParam}`),
          resilientFetch(`/api/v1/events${locParam}`),
        ]);
        const [menuData, evData] = await Promise.all([menuRes.json(), evRes.json()]);
        if (!cancelled) {
          const allProds = menuData.products || [];
          setFeaturedProducts(allProds.filter((p: any) => p.isFeatured).slice(0, 6));
          setUpcomingEvents((evData.events || []).slice(0, 3));
        }
      } catch {
        // Offline or weak signal; auto-retried when networkEpoch bumps
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [activeLocation?.id, networkEpoch]);

  const handleQuickAdd = (p: any) => {
    addItem({
      id: p.id,
      name: p.name,
      category: p.categoryName,
      price: p.priceRon,
      image: p.imageUrl,
      description: p.shortDescription,
      stats: { intensity: p.telemetryCode || '9.2 BAR', heat: `${p.prepTimeMin}m` },
      color: '#E10600',
    });
    openCart();
  };

  const hoursObj = activeLocation?.openingHoursParsed || {
    monday: '07:30 - 22:00',
    tuesday: '07:30 - 22:00',
    wednesday: '07:30 - 22:00',
    thursday: '07:30 - 22:30',
    friday: '07:30 - 23:30',
    saturday: '08:30 - 23:30',
    sunday: '08:30 - 22:30',
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-24">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 carbon-pattern opacity-70 pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(225,6,0,0.22),transparent_55%)] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-racing-red/15 border border-racing-red/40 text-xs font-orbitron font-bold uppercase tracking-widest text-racing-red">
              <Gauge size={14} />
              <span>
                {raceWeekendMode
                  ? `Race Weekend Atmosphere • ${activeLocation?.shortName || 'Constanța Flagship'}`
                  : `Precision Specialty Café • ${activeLocation?.shortName || 'Constanța Flagship'}`}
              </span>
            </div>

            <h1 className="font-orbitron text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-[1.06]">
              Where Paddock Engineering Meets{' '}
              <span className="text-racing-red">Specialty Coffee.</span>
            </h1>

            <p className="text-base sm:text-lg text-white/70 max-w-2xl leading-relaxed">
              Calibrated 9.2-bar micro-lot espresso, artisan sourdough viennoiserie, and elevated bistro dining — crafted inside an architectural carbon-and-steel motorsport lounge.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/reservations"
                className="min-h-[52px] px-7 py-3.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center gap-2.5 shadow-[0_0_28px_rgba(225,6,0,0.4)] transition-all"
              >
                <CalendarCheck size={16} />
                <span>Reserve a Table</span>
              </Link>

              <Link
                href="/order-ahead"
                className="min-h-[52px] px-7 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center gap-2.5 transition-all"
              >
                <ShoppingBag size={16} className="text-racing-red" />
                <span>Order Ahead</span>
                <ArrowRight size={15} />
              </Link>

              <Link
                href="/menu"
                className="min-h-[52px] px-5 py-3.5 rounded-xl text-white/75 hover:text-white font-orbitron text-xs font-bold uppercase tracking-widest inline-flex items-center gap-2"
              >
                <span>Explore Full Menu (RON)</span>
              </Link>
            </div>

            {/* Subtle Telemetry Strip */}
            <div className="pt-6 grid grid-cols-3 gap-4 max-w-xl border-t border-white/10">
              <div>
                <div className="font-mono text-[10px] text-white/45 uppercase">EXTRACTION SPEC</div>
                <div className="font-orbitron text-sm sm:text-base font-black text-white mt-0.5">9.2 BAR / 93°C</div>
              </div>
              <div>
                <div className="font-mono text-[10px] text-white/45 uppercase">ORDER AHEAD</div>
                <div className="font-orbitron text-sm sm:text-base font-black text-white mt-0.5">PICKUP &amp; DINE-IN</div>
              </div>
              <div>
                <div className="font-mono text-[10px] text-white/45 uppercase">LOCATIONS</div>
                <div className="font-orbitron text-sm sm:text-base font-black text-racing-red mt-0.5">
                  {locations.length || 2} ACTIVE HUBS
                </div>
              </div>
            </div>
          </motion.div>

          {/* Large Visual Presentation of the Café */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-5 relative"
          >
            <div className="relative rounded-3xl overflow-hidden border border-white/15 shadow-2xl race-weekend-glow aspect-[4/4.3] bg-zinc-900">
              <Image
                src="/paddock_lounge.png"
                alt="APEX Paddock Café interior lounge and espresso bar"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 p-4 rounded-2xl bg-black/75 backdrop-blur-md border border-white/10 flex items-center justify-between gap-4">
                <div>
                  <div className="font-mono text-[10px] text-racing-red uppercase tracking-widest">
                    LIVE HOSPITALITY LOUNGE
                  </div>
                  <div className="font-orbitron text-sm font-bold text-white mt-0.5">
                    {activeLocation?.name || 'APEX Paddock Café — Constanța'}
                  </div>
                  <p className="text-[11px] text-white/60 mt-0.5">
                    {activeLocation?.address || 'Bd. Tomis 65, Constanța'}
                  </p>
                </div>
                <Link
                  href="/about"
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-orbitron font-bold uppercase shrink-0"
                >
                  Tour Space
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. BRAND INTRODUCTION & ARCHITECTURAL SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="font-mono text-xs uppercase tracking-widest text-racing-red">
              01 // THE CONCEPT
            </span>
            <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase tracking-tight">
              Crafted Like a Modern Motorsport Paddock
            </h2>
            <p className="text-sm text-white/70 leading-relaxed">
              APEX was born from a shared obsession: specialty coffee roasting and modern motorsport telemetry both reward tenth-of-a-degree precision. Every espresso shot is weighed to 0.1g, every pastry is laminated in-house, and every seat has a clear view of live sector timing on race weekends.
            </p>
            <p className="text-sm text-white/65 leading-relaxed">
              Designed from day one for multi-location hospitality, you can switch seamlessly between our Constanța Flagship Café and our București Floreasca Café &amp; Bistro.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 text-xs font-orbitron font-bold uppercase tracking-wider text-racing-red hover:underline"
              >
                Read Our Story &amp; View Gallery <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative h-64 rounded-2xl overflow-hidden border border-white/10">
              <Image
                src="/coffee_split.png"
                alt="Precision espresso extraction and bistro plating"
                fill
                sizes="(max-width: 640px) 100vw, 35vw"
                className="object-cover hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-4">
                <div>
                  <div className="font-orbitron text-xs font-bold uppercase">9-Bar Roastery Bar</div>
                  <p className="text-[11px] text-white/65">Single-origin &amp; signature blends</p>
                </div>
              </div>
            </div>
            <div className="relative h-64 rounded-2xl overflow-hidden border border-white/10">
              <Image
                src="/paddock_tracks.png"
                alt="Grand Prix race viewing lounge"
                fill
                sizes="(max-width: 640px) 100vw, 35vw"
                className="object-cover hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-4">
                <div>
                  <div className="font-orbitron text-xs font-bold uppercase">Pit-Wall Viewing Lounge</div>
                  <p className="text-[11px] text-white/65">Reserved race-day screenings &amp; simulators</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2B. FOUR LUXURY CULINARY & ROASTERY MENUS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-amber-300/90">
              02 // CURATED HOSPITALITY MENUS
            </span>
            <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase tracking-tight mt-1">
              Specialty Roastery &amp; All-Day Bistro
            </h2>
          </div>
          <Link
            href="/menu"
            className="text-xs font-orbitron font-bold uppercase tracking-widest text-white/75 hover:text-white inline-flex items-center gap-2"
          >
            <span>Open Interactive Smart Menu</span>
            <ArrowRight size={14} className="text-racing-red" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              title: 'Coffee Menu',
              subtitle: '9.2-Bar Espresso & Micro-Lots',
              desc: 'Single-origin pour-overs, velvet flat whites, custom shots, plant milks & artisan syrups.',
              href: '/menu?category=coffee',
              image: '/menu_flat_white.png',
              tag: 'CUSTOMIZER READY',
            },
            {
              title: 'Food Menu',
              subtitle: 'Sourdough & Hot Bistro Pass',
              desc: 'Stone-baked Pugliese burrata focaccia, dry-aged Black Angus sliders & organic brunch.',
              href: '/menu?category=food',
              image: '/tifosi_croissant.png',
              tag: 'CHEF PLATES',
            },
            {
              title: 'Desserts Menu',
              subtitle: 'Artisan Pâtisserie & Ganache',
              desc: 'Basque burnt vanilla bean cheesecake, yuzu meringue tarts & 70% dark chocolate brownie.',
              href: '/menu?category=desserts',
              image: '/cheesecake.png',
              tag: 'PÂTISSERIE',
            },
            {
              title: 'Seasonal Specials',
              subtitle: 'Limited Race-Weekend Editions',
              desc: '3-stage Panama Pacamara tasting flights and seasonal grand prix chef collaborations.',
              href: '/menu?category=specials',
              image: '/brake_dust_latte.png',
              tag: 'SEASONAL',
            },
          ].map((sec) => (
            <Link
              key={sec.title}
              href={sec.href}
              className="luxury-card rounded-3xl overflow-hidden group flex flex-col justify-between"
            >
              <div>
                <div className="relative h-48 bg-black overflow-hidden">
                  <Image
                    src={sec.image}
                    alt={sec.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 25vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full metallic-badge font-mono text-[10px] font-bold uppercase tracking-wider">
                    {sec.tag}
                  </span>
                </div>
                <div className="p-5 space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-racing-red">
                    {sec.subtitle}
                  </div>
                  <h3 className="font-orbitron text-base font-bold uppercase text-white group-hover:text-amber-200 transition-colors">
                    {sec.title}
                  </h3>
                  <p className="text-xs text-white/65 leading-relaxed">{sec.desc}</p>
                </div>
              </div>
              <div className="px-5 pb-5 pt-2 flex items-center justify-between text-[11px] font-orbitron font-bold uppercase text-white/80 group-hover:text-white">
                <span>Explore &amp; Customize</span>
                <ArrowRight size={14} className="text-racing-red group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. FEATURED MENU ITEMS (IN RON) */}
      <section className="bg-zinc-950/80 border-y border-white/10 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-racing-red">
                02 // SIGNATURE SELECTIONS
              </span>
              <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase tracking-tight mt-1">
                Featured Café &amp; Bistro Menu
              </h2>
            </div>
            <Link
              href="/menu"
              className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 font-orbitron text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 self-start"
            >
              <span>Full Menu &amp; Customizations</span>
              <ArrowRight size={14} className="text-racing-red" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-80 rounded-2xl bg-zinc-900/60 border border-white/5 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProducts.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-racing-red/50 overflow-hidden flex flex-col transition-all group"
                >
                  <div className="relative h-52 bg-black overflow-hidden">
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md border border-white/10 font-mono text-[10px] text-white/85 uppercase">
                        {item.categoryName}
                      </span>
                      {item.isBestseller && (
                        <span className="px-2.5 py-1 rounded-full metallic-badge font-orbitron text-[9px] font-bold uppercase">
                          Bestseller
                        </span>
                      )}
                      {item.isSeasonal && (
                        <span className="px-2.5 py-1 rounded-full bg-red-900/90 border border-red-400/40 font-orbitron text-[9px] font-bold uppercase text-white">
                          Seasonal
                        </span>
                      )}
                    </div>
                    {item.telemetryCode && (
                      <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-racing-red/90 font-mono text-[10px] font-bold text-white">
                        {item.telemetryCode}
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-orbitron text-sm font-bold uppercase tracking-wide text-white">
                          {item.name}
                        </h3>
                        <span className="font-orbitron text-base font-black text-racing-red shrink-0">
                          {item.priceRon} RON
                        </span>
                      </div>
                      <p className="text-xs text-white/65 mt-2 leading-relaxed">
                        {item.shortDescription}
                      </p>
                      <p className="text-[11px] text-white/45 mt-2 font-mono">
                        Allergens: {item.allergens}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(item)}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        Add to Order
                      </button>
                      <Link
                        href={`/menu?highlight=${item.slug}`}
                        className="py-2.5 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-orbitron uppercase text-white/80"
                      >
                        Customize
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. UPCOMING RACING EVENTS & PADDOCK PASS BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-16">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-racing-red">
                03 // WATCH PARTIES &amp; SENSORY NIGHTS
              </span>
              <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase tracking-tight mt-1">
                Upcoming Racing &amp; Café Events
              </h2>
            </div>
            <Link
              href="/racing-experience"
              className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 font-orbitron text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 self-start"
            >
              <span>All Events &amp; Seat Booking</span>
              <ArrowRight size={14} className="text-racing-red" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {upcomingEvents.map((ev) => (
              <article
                key={ev.id}
                className="rounded-2xl bg-zinc-900/80 border border-white/10 p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-racing-red font-bold uppercase">
                      {ev.category.replace(/_/g, ' ')}
                    </span>
                    <span className="text-white/60">
                      {new Date(ev.eventDate).toLocaleDateString('ro-RO', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <h3 className="font-orbitron text-base font-bold uppercase text-white">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-white/65 leading-relaxed line-clamp-3">
                    {ev.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                  <div>
                    <div className="font-orbitron text-sm font-black text-white">
                      {ev.priceRon > 0 ? `${ev.priceRon} RON` : 'Free Entry'}
                    </div>
                    <div className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                      <Users size={12} />
                      <span>{ev.remainingSeats} seats remaining</span>
                    </div>
                  </div>
                  <Link
                    href={`/racing-experience#event-${ev.id}`}
                    className="px-4 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[11px] font-bold uppercase tracking-wider"
                  >
                    Reserve Seat
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Paddock Pass CTA */}
        <div className="rounded-3xl bg-gradient-to-r from-racing-red/20 via-zinc-900 to-zinc-900 border border-racing-red/35 p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-orbitron font-bold uppercase tracking-widest text-racing-red">
              <Award size={15} />
              <span>Paddock Pass Loyalty Program</span>
            </div>
            <h2 className="font-orbitron text-2xl sm:text-3xl font-black uppercase">
              Progress From Rookie to Legend
            </h2>
            <p className="text-sm text-white/70">
              Earn 1 point for every RON spent. Unlock complimentary telemetry espressos, brunch vouchers, priority race-day booths, and annual birthday rewards.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/paddock-pass"
              className="px-6 py-3.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest"
            >
              Explore Paddock Pass
            </Link>
            <Link
              href="/auth"
              className="px-6 py-3.5 rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-white font-orbitron text-xs font-bold uppercase tracking-widest"
            >
              Join Free (+50 Pts)
            </Link>
          </div>
        </div>
      </section>

      {/* 5. OPENING HOURS & LOCATION INFORMATION */}
      <section className="bg-zinc-950 border-t border-white/10 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-8 space-y-5">
            <div className="flex items-center gap-2 text-racing-red font-orbitron text-xs font-bold uppercase tracking-widest">
              <Clock size={16} />
              <span>Opening Hours — {activeLocation?.shortName || 'Constanța Flagship'}</span>
            </div>
            <dl className="divide-y divide-white/10 text-sm">
              {Object.entries(hoursObj).map(([day, hrs]) => (
                <div key={day} className="py-2.5 flex items-center justify-between">
                  <dt className="capitalize text-white/70">{day}</dt>
                  <dd className="font-mono text-white font-semibold">{String(hrs)}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-3xl bg-zinc-900/80 border border-white/10 p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-racing-red font-orbitron text-xs font-bold uppercase tracking-widest">
                <MapPin size={16} />
                <span>Our Hospitality Locations</span>
              </div>
              <div className="space-y-4">
                {(locations.length > 0 ? locations : activeLocation ? [activeLocation] : []).map((loc) => (
                  <div
                    key={loc.id}
                    className={`p-4 rounded-2xl border ${
                      loc.id === activeLocation?.id
                        ? 'bg-racing-red/10 border-racing-red/40'
                        : 'bg-black/40 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-orbitron text-sm font-bold uppercase">{loc.name}</h3>
                      <span className="px-2 py-0.5 rounded bg-white/10 font-mono text-[10px] uppercase">
                        {loc.type}
                      </span>
                    </div>
                    <p className="text-xs text-white/70 mt-1">
                      {loc.address}, {loc.city}, {loc.country}
                    </p>
                    <div className="flex flex-wrap gap-4 mt-2 text-xs text-white/60 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Phone size={12} className="text-racing-red" />
                        {loc.phone}
                      </span>
                      <span>{loc.email}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/reservations"
                className="px-5 py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase tracking-wider"
              >
                Book Floor Plan Table
              </Link>
              <Link
                href="/contact"
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-orbitron text-xs font-bold uppercase tracking-wider"
              >
                Directions &amp; Contact
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
