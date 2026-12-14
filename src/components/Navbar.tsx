'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  Bell,
  CalendarCheck,
  ChefHat,
  Coffee,
  Compass,
  Download,
  Flag,
  Handshake,
  LayoutDashboard,
  Leaf,
  LifeBuoy,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Palette,
  Phone,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useLocation } from '@/context/LocationContext';
import { usePwa } from '@/context/PwaContext';

const PRIMARY_NAV_LINKS = [
  { href: '/', label: 'Home', icon: Flag },
  { href: '/menu', label: 'Menu', icon: Coffee },
  { href: '/reservations', label: 'Reservations', icon: CalendarCheck },
  { href: '/order-ahead', label: 'Order Ahead', icon: ShoppingBag },
  { href: '/racing-experience', label: 'Racing', icon: Compass },
  { href: '/paddock-pass', label: 'Loyalty', icon: Award },
  { href: '/support', label: 'AI Support', icon: LifeBuoy },
];

const SECONDARY_LINKS = [
  { href: '/about', label: 'About', icon: Sparkles },
  { href: '/brand-concepts', label: 'Brand Concepts', icon: Palette },
  { href: '/partnerships', label: 'Partnerships', icon: Handshake },
  { href: '/sustainability', label: 'Sustainability', icon: Leaf },
  { href: '/contact', label: 'Contact', icon: Phone },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems, openCart } = useCart();
  const { user, unreadNotifications, signOut } = useAuth();
  const { locations, activeLocation, activeLocationId, setActiveLocationId, raceWeekendMode } =
    useLocation();
  const { isStandalone, triggerInstall, updateAvailable, updateDeferred, reopenUpdateModal } = usePwa();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const isStaff = isAdmin || user?.role === 'KITCHEN' || user?.role === 'STAFF';

  const handleQuickLogout = async () => {
    await signOut();
    setMobileMenuOpen(false);
    router.push('/');
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#07070b]/95 backdrop-blur-xl border-b border-white/10 pt-[env(safe-area-inset-top)]">
      {/* Top Telemetry, Secondary Links & Multi-Location Bar */}
      <div className="bg-black/80 border-b border-white/5 px-4 py-1.5 text-[11px]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5 text-white/80">
              <MapPin size={12} className="text-racing-red shrink-0" />
              <label htmlFor="global-location-select" className="sr-only">
                Select Café Location
              </label>
              <select
                id="global-location-select"
                value={activeLocationId}
                onChange={(e) => setActiveLocationId(e.target.value)}
                className="bg-transparent text-white font-medium focus:outline-none cursor-pointer pr-2 text-[11px]"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id} className="bg-zinc-900 text-white">
                    {loc.shortName} ({loc.type})
                  </option>
                ))}
              </select>
            </div>
            {raceWeekendMode && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-racing-red/20 border border-racing-red/40 text-racing-red font-orbitron text-[9px] font-bold uppercase tracking-widest">
                <span className="w-1.5 h-1.5 rounded-full bg-racing-red animate-pulse" />
                Race Weekend
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 sm:gap-4 text-white/65 font-mono text-[10px] shrink-0">
            <div className="hidden lg:flex items-center gap-3 border-r border-white/10 pr-3">
              {SECONDARY_LINKS.map((sec) => (
                <Link
                  key={sec.href}
                  href={sec.href}
                  className={`hover:text-white transition-colors uppercase ${
                    pathname === sec.href ? 'text-racing-red font-bold' : ''
                  }`}
                >
                  {sec.label}
                </Link>
              ))}
            </div>

            {activeLocation && (
              <span className="hidden xl:inline text-white/50">{activeLocation.address}</span>
            )}

            {!isStandalone && (
              <button
                type="button"
                onClick={triggerInstall}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 hover:bg-racing-red text-white font-orbitron text-[9px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <Download size={10} />
                <span>Install App</span>
              </button>
            )}

            {updateAvailable && updateDeferred && (
              <button
                type="button"
                onClick={reopenUpdateModal}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-racing-red text-white font-orbitron text-[9px] font-bold uppercase tracking-wider cursor-pointer animate-pulse"
              >
                <RefreshCw size={10} />
                <span>Update Ready</span>
              </button>
            )}

            {isStaff && (
              <Link
                href="/kitchen"
                className="text-amber-400 hover:text-amber-300 font-orbitron font-bold uppercase tracking-wider flex items-center gap-1"
              >
                <ChefHat size={12} />
                Kitchen
              </Link>
            )}
            {isAdmin && (
              <Link
                href="/admin"
                className="text-racing-red hover:text-red-400 font-orbitron font-bold uppercase tracking-wider flex items-center gap-1"
              >
                <LayoutDashboard size={12} />
                Admin
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <nav
        aria-label="Main navigation"
        className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4"
      >
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="bg-racing-red px-2.5 sm:px-3 py-1.5 rounded-lg shadow-[0_0_18px_rgba(225,6,0,0.35)] group-hover:scale-105 transition-transform">
            <span className="font-orbitron font-black text-sm sm:text-base tracking-tighter text-white">
              APEX
            </span>
          </div>
          <div className="hidden md:flex flex-col leading-none">
            <span className="font-orbitron text-xs font-bold tracking-[0.18em] text-white uppercase">
              Paddock Café
            </span>
            <span className="font-mono text-[9px] text-white/45 tracking-widest uppercase mt-0.5">
              Roastery &amp; Bistro
            </span>
          </div>
        </Link>

        {/* Desktop Primary Links — compact so right actions are never pushed off-screen */}
        <div className="hidden lg:flex items-center gap-1 min-w-0">
          {PRIMARY_NAV_LINKS.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`px-2.5 py-2 rounded-lg text-[11px] font-orbitron font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-racing-red text-white shadow-[0_0_14px_rgba(225,6,0,0.3)]'
                    : 'text-white/75 hover:text-white hover:bg-white/5'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Right Action Buttons — shrink-0 guarantees Log In & Cart are ALWAYS visible */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open cart (${totalItems} items)`}
            className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer shadow-[0_0_16px_rgba(225,6,0,0.3)]"
          >
            <ShoppingBag size={14} />
            <span className="hidden sm:inline">Cart</span>
            <span className="px-1.5 py-0.5 rounded-full bg-black/40 font-mono text-[10px]">
              {totalItems}
            </span>
          </button>

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link
                href="/account"
                aria-label="Open customer account"
                className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/20 text-white text-xs font-medium whitespace-nowrap"
              >
                <User size={14} className="text-racing-red shrink-0" />
                <span className="max-w-[90px] truncate font-orbitron text-[10px] uppercase font-bold">
                  {user.username}
                </span>
                {unreadNotifications > 0 && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-racing-red text-[9px] font-mono font-bold">
                    <Bell size={9} />
                    {unreadNotifications}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={handleQuickLogout}
                title="Log Out"
                aria-label="Log Out"
                className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 text-white/70 hover:text-red-300 transition-colors cursor-pointer"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-black hover:bg-racing-red hover:text-white font-orbitron text-[11px] font-black uppercase tracking-wider whitespace-nowrap transition-colors shadow-md"
            >
              <LogIn size={14} />
              <span>Log In</span>
            </Link>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white cursor-pointer"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0a0a10] border-t border-white/10 px-4 py-4 space-y-3 shadow-2xl max-h-[80vh] overflow-y-auto">
          {!user ? (
            <Link
              href="/auth"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-3 px-4 rounded-xl bg-white text-black font-orbitron text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2"
            >
              <LogIn size={15} />
              <span>Log In / Create Account</span>
            </Link>
          ) : (
            <div className="flex gap-2">
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 py-2.5 px-3.5 rounded-xl bg-zinc-900 border border-white/15 text-white font-orbitron text-xs font-bold uppercase flex items-center justify-center gap-2"
              >
                <User size={14} className="text-racing-red" />
                <span>My Account (@{user.username})</span>
              </Link>
              <button
                type="button"
                onClick={handleQuickLogout}
                className="py-2.5 px-3.5 rounded-xl bg-red-500/20 border border-red-500/40 text-red-200 font-orbitron text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut size={14} />
                <span>Log Out</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {[...PRIMARY_NAV_LINKS, ...SECONDARY_LINKS].map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 px-3.5 py-3 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider ${
                    active ? 'bg-racing-red text-white' : 'bg-white/5 text-white/75 hover:text-white'
                  }`}
                >
                  <item.icon size={14} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {!isStandalone && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                triggerInstall();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-racing-red/15 hover:bg-racing-red border border-racing-red/45 text-white font-orbitron text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Download size={14} />
              <span>Install Coffee x F1 Mobile App</span>
            </button>
          )}

          {isStaff && (
            <div className="pt-2 border-t border-white/10 flex gap-2">
              <Link
                href="/kitchen"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-orbitron text-xs font-bold uppercase text-center"
              >
                Kitchen Dashboard
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-racing-red/20 border border-racing-red/40 text-racing-red font-orbitron text-xs font-bold uppercase text-center"
                >
                  Admin Panel
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
