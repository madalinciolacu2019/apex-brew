'use client';

import React from 'react';
import Link from 'next/link';
import { Camera, Clock, Download, Globe, Mail, MapPin, Phone, PlayCircle } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';
import { usePwa } from '@/context/PwaContext';

export default function Footer() {
  const { activeLocation, locations } = useLocation();
  const { isStandalone, triggerInstall } = usePwa();

  return (
    <footer className="bg-[#060609] border-t border-white/10 text-white pt-16 pb-24 md:pb-12 relative">
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-racing-red to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          {/* Brand Identity */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="bg-racing-red px-3 py-1.5 rounded-lg">
                <span className="font-orbitron font-black text-lg text-white tracking-tighter">APEX</span>
              </div>
              <div>
                <div className="font-orbitron text-xs font-bold uppercase tracking-[0.2em]">
                  Paddock Café &amp; Bistro
                </div>
                <div className="text-[11px] text-white/50 font-mono">PRECISION SPECIALTY HOSPITALITY</div>
              </div>
            </div>
            <p className="text-xs text-white/60 leading-relaxed">
              An original motorsport-inspired specialty coffee house and contemporary bistro engineered around precision extraction, artisanal cuisine, and race-weekend camaraderie.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="APEX Instagram"
                className="p-2.5 rounded-xl bg-white/5 hover:bg-racing-red/20 border border-white/10 text-white/70 hover:text-white transition-colors"
              >
                <Camera size={16} />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="APEX YouTube"
                className="p-2.5 rounded-xl bg-white/5 hover:bg-racing-red/20 border border-white/10 text-white/70 hover:text-white transition-colors"
              >
                <PlayCircle size={16} />
              </a>
              <Link
                href="/contact"
                aria-label="APEX Contact"
                className="p-2.5 rounded-xl bg-white/5 hover:bg-racing-red/20 border border-white/10 text-white/70 hover:text-white transition-colors"
              >
                <Globe size={16} />
              </Link>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h2 className="font-orbitron text-xs font-bold uppercase tracking-widest text-racing-red mb-4">
              Explore
            </h2>
            <ul className="space-y-2.5 text-xs text-white/70">
              <li><Link href="/menu" className="hover:text-white transition-colors">Menu (Prices in RON)</Link></li>
              <li><Link href="/order-ahead" className="hover:text-white transition-colors">Order Ahead &amp; QR Table Dining</Link></li>
              <li><Link href="/reservations" className="hover:text-white transition-colors">Interactive Floor Plan &amp; Reservations</Link></li>
              <li><Link href="/racing-experience" className="hover:text-white transition-colors">Racing Experience &amp; 3D Telemetry</Link></li>
              <li><Link href="/paddock-pass" className="hover:text-white transition-colors">Digital Paddock Pass Loyalty</Link></li>
              <li><Link href="/partnerships" className="hover:text-white transition-colors">Corporate Partnerships &amp; Media Kit</Link></li>
              <li><Link href="/sustainability" className="hover:text-white transition-colors">Sustainability &amp; Road Safety</Link></li>
              <li><Link href="/support" className="hover:text-white transition-colors">AI Account Support &amp; Recovery</Link></li>
              <li><Link href="/brand-concepts" className="hover:text-white transition-colors">Coffee × F1 Brand Concepts</Link></li>
              <li><Link href="/install-app" className="hover:text-white transition-colors">Install Mobile App &amp; QR</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About Our Concept &amp; Gallery</Link></li>
            </ul>
          </div>

          {/* Locations & Hours */}
          <div>
            <h2 className="font-orbitron text-xs font-bold uppercase tracking-widest text-racing-red mb-4">
              Locations &amp; Hours
            </h2>
            <div className="space-y-4 text-xs text-white/70">
              {(locations.length > 0 ? locations : activeLocation ? [activeLocation] : []).map((loc) => (
                <div key={loc.id} className="space-y-1">
                  <div className="font-semibold text-white flex items-center gap-1.5">
                    <MapPin size={13} className="text-racing-red shrink-0" />
                    <span>{loc.shortName}</span>
                  </div>
                  <p className="text-white/55 pl-5">{loc.address}, {loc.city}</p>
                </div>
              ))}
              <div className="pt-1 flex items-start gap-2 text-white/65">
                <Clock size={14} className="text-racing-red shrink-0 mt-0.5" />
                <div>
                  <div>Mon – Thu: 07:30 – 22:00</div>
                  <div>Fri – Sat: 07:30 – 23:30</div>
                  <div>Sunday: 08:30 – 22:30</div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact & Staff Access */}
          <div>
            <h2 className="font-orbitron text-xs font-bold uppercase tracking-widest text-racing-red mb-4">
              Direct Hospitality Desk
            </h2>
            <ul className="space-y-3 text-xs text-white/70">
              <li className="flex items-center gap-2">
                <Phone size={14} className="text-racing-red shrink-0" />
                <span>{activeLocation?.phone || '+40 241 550 190'}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail size={14} className="text-racing-red shrink-0" />
                <span>{activeLocation?.email || 'constanta@apexpaddock.ro'}</span>
              </li>
            </ul>
            <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap gap-2">
              <Link
                href="/kitchen"
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-orbitron uppercase tracking-wider text-white/70 hover:text-white"
              >
                Staff / Kitchen
              </Link>
              <Link
                href="/admin"
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-orbitron uppercase tracking-wider text-white/70 hover:text-white"
              >
                Admin Control
              </Link>
              {!isStandalone && (
                <button
                  type="button"
                  onClick={triggerInstall}
                  className="px-3 py-1.5 rounded-lg bg-racing-red/20 hover:bg-racing-red border border-racing-red/40 text-[10px] font-orbitron uppercase tracking-wider text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Download size={11} />
                  <span>Install App</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-white/45">
          <p className="max-w-3xl leading-relaxed">
            © {new Date().getFullYear()} APEX Paddock Café &amp; Bistro (APEX Paddock Hospitality S.R.L.). Independently owned and operated hospitality business — NOT officially affiliated with, endorsed by, or licensed by Formula 1, Formula One Licensing B.V., or the FIA unless explicitly established under formal written agreement.
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <Link href="/partnerships" className="hover:text-white">Partnerships</Link>
            <Link href="/sustainability" className="hover:text-white">Sustainability</Link>
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/contact" className="hover:text-white">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
