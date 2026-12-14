'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Award, CalendarCheck, Coffee, Flag, ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';

const ITEMS = [
  { href: '/', label: 'Home', icon: Flag },
  { href: '/menu', label: 'Menu', icon: Coffee },
  { href: '/reservations', label: 'Reserve', icon: CalendarCheck },
  { href: '/order-ahead', label: 'Order', icon: ShoppingBag },
  { href: '/paddock-pass', label: 'Loyalty', icon: Award },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { totalItems } = useCart();

  if (pathname.startsWith('/admin') || pathname.startsWith('/kitchen')) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#08080d]/95 backdrop-blur-xl border-t border-white/10 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16">
        {ITEMS.map((item) => {
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] ${
                active ? 'text-racing-red' : 'text-white/55 hover:text-white'
              }`}
            >
              <item.icon size={18} />
              <span className="font-orbitron text-[9px] font-bold uppercase tracking-wider">
                {item.label}
              </span>
              {item.href === '/order-ahead' && totalItems > 0 && (
                <span className="absolute top-1.5 right-3 px-1.5 py-0.2 rounded-full bg-racing-red text-white font-mono text-[9px] font-bold">
                  {totalItems}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
