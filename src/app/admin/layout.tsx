'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Award,
  BarChart3,
  Boxes,
  CalendarCheck,
  ChefHat,
  Coffee,
  Handshake,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  ShoppingBag,
  Tag,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminGuard } from '@/components/AdminGuard';
import { useLocation } from '@/context/LocationContext';

const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/admin/reservations', label: 'Reservations & Floor', icon: CalendarCheck },
  { href: '/admin/products', label: 'Menu Management', icon: Coffee },
  { href: '/admin/inventory', label: 'Inventory & Stock', icon: Boxes },
  { href: '/admin/users', label: 'Customers', icon: UserCheck },
  { href: '/admin/employees', label: 'Employees & Roles', icon: Users },
  { href: '/admin/support', label: 'Support Tickets', icon: LifeBuoy },
  { href: '/admin/discounts', label: 'Discounts & Offers', icon: Tag },
  { href: '/admin/partnerships', label: 'Partnerships & Media Kit', icon: Handshake },
  { href: '/admin/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { href: '/admin/settings', label: 'Loyalty & Events', icon: Award },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { locations, activeLocationId, setActiveLocationId } = useLocation();

  return (
    <div className="min-h-screen bg-[#06060a] text-white pt-28 pb-16">
      <AdminGuard>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <aside className="lg:w-64 shrink-0 space-y-4">
            <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-5 space-y-4 sticky top-28">
              <div className="border-b border-white/10 pb-4">
                <div className="font-orbitron text-sm font-black uppercase tracking-widest text-racing-red">
                  Race Control
                </div>
                <p className="text-[11px] text-white/50 font-mono mt-0.5">
                  Multi-Location Administration
                </p>

                {/* Location Scope Switcher */}
                <div className="mt-3">
                  <label htmlFor="admin-loc-select" className="block text-[10px] font-mono uppercase text-white/50 mb-1">
                    Active Venue Scope
                  </label>
                  <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-black/60 border border-white/15">
                    <MapPin size={13} className="text-racing-red shrink-0" />
                    <select
                      id="admin-loc-select"
                      value={activeLocationId}
                      onChange={(e) => setActiveLocationId(e.target.value)}
                      className="w-full bg-transparent text-xs font-medium text-white focus:outline-none"
                    >
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id} className="bg-zinc-900 text-white">
                          {loc.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <nav aria-label="Admin sections" className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                {ADMIN_NAV.map((item) => {
                  const active =
                    item.href === '/admin'
                      ? pathname === '/admin'
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-racing-red text-white shadow-[0_0_16px_rgba(225,6,0,0.3)]'
                          : 'text-white/65 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <item.icon size={15} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-3 border-t border-white/10">
                <Link
                  href="/kitchen"
                  className="w-full py-2.5 px-3.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-orbitron text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <ChefHat size={14} />
                  Open Kitchen Pass
                </Link>
              </div>
            </div>
          </aside>

          {/* Main Admin Panel */}
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </AdminGuard>
    </div>
  );
}
