'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  Bell,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Coffee,
  Gift,
  Heart,
  LogOut,
  Plus,
  Save,
  Settings,
  ShoppingBag,
  Sparkles,
  Trash2,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { usePwa } from '@/context/PwaContext';
import { resilientFetch } from '@/lib/networkClient';
import { useRouter } from 'next/navigation';

export default function CustomerAccountPage() {
  const { user, signOut, refreshUser } = useAuth();
  const { addItem, openCart } = useCart();
  const { networkEpoch } = usePwa();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<
    'overview' | 'favorites' | 'orders' | 'reservations' | 'notifications' | 'settings'
  >('overview');
  const [orders, setOrders] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [waitlist, setWaitlist] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loyaltyData, setLoyaltyData] = useState<any>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [accountNetworkError, setAccountNetworkError] = useState<string | null>(null);

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthday, setBirthday] = useState('');
  const [milkPreference, setMilkPreference] = useState('Whole Organic Milk');
  const [seatingZone, setSeatingZone] = useState('PITWALL_TERRACE');
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [birthdayMsg, setBirthdayMsg] = useState<string | null>(null);

  const loadAccountData = useCallback(async () => {
    setLoadingData(true);
    setAccountNetworkError(null);
    try {
      const [ordRes, resRes, wlRes, favRes, discRes, notifRes, loyRes] = await Promise.all([
        resilientFetch('/api/v1/orders?scope=mine', { cache: 'no-store' }),
        resilientFetch('/api/v1/reservations?mode=mine', { cache: 'no-store' }),
        resilientFetch('/api/v1/waitlist', { cache: 'no-store' }),
        resilientFetch('/api/v1/favorites', { cache: 'no-store' }),
        resilientFetch('/api/v1/discounts', { cache: 'no-store' }),
        resilientFetch('/api/v1/notifications', { cache: 'no-store' }),
        resilientFetch('/api/v1/loyalty', { cache: 'no-store' }),
      ]);
      const [ordJson, resJson, wlJson, favJson, discJson, notifJson, loyJson] = await Promise.all([
        ordRes.json(),
        resRes.json(),
        wlRes.json(),
        favRes.json(),
        discRes.json(),
        notifRes.json(),
        loyRes.json(),
      ]);

      setOrders(ordJson.orders || []);
      setReservations(resJson.reservations || []);
      setWaitlist(wlJson.entries || []);
      setFavorites(favJson.favorites || []);
      setOffers(discJson.discounts || []);
      setNotifications(notifJson.notifications || []);
      setLoyaltyData(loyJson);
    } catch {
      setAccountNetworkError('Unable to refresh account history over current connection. Check Wi-Fi or mobile data and tap Retry.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhone(user.phone || '');
      setBirthday(user.birthday || '');
      const prefs = (user.preferences || {}) as Record<string, string>;
      if (prefs.milkPreference) setMilkPreference(prefs.milkPreference);
      if (prefs.seatingZone) setSeatingZone(prefs.seatingZone);
      if (prefs.dietaryNotes) setDietaryNotes(prefs.dietaryNotes);
      loadAccountData();
    }
  }, [user, loadAccountData, networkEpoch]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSaveMessage('You are currently offline. Connect via Wi-Fi or mobile data to save changes.');
      return;
    }
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          birthday,
          preferences: {
            milkPreference,
            seatingZone,
            dietaryNotes,
          },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSaveMessage('Profile & café preferences saved.');
        await refreshUser();
      } else {
        setSaveMessage(data.error || 'Could not update profile.');
      }
    } catch {
      setSaveMessage('Network error while saving preferences. Please try again.');
    }
  };

  const handleCancelReservation = async (id: string) => {
    const res = await fetch('/api/v1/reservations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'CANCELLED' }),
    });
    if (res.ok) {
      loadAccountData();
    }
  };

  const handleCancelWaitlist = async (id: string) => {
    const res = await fetch('/api/v1/waitlist', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'CANCELLED' }),
    });
    if (res.ok) {
      loadAccountData();
    }
  };

  const handleRemoveFavorite = async (productId: string) => {
    const res = await fetch('/api/v1/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
    if (res.ok) {
      setFavorites((prev) => prev.filter((f) => f.productId !== productId));
    }
  };

  const handleClaimBirthday = async () => {
    setBirthdayMsg(null);
    const res = await fetch('/api/v1/loyalty', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'claim-birthday' }),
    });
    const data = await res.json();
    if (res.ok) {
      setBirthdayMsg('Annual Birthday Podium bonus credited to your Paddock Pass!');
      await refreshUser();
      await loadAccountData();
    } else {
      setBirthdayMsg(data.error || 'Unable to claim birthday bonus.');
    }
  };

  const handleMarkNotificationsRead = async () => {
    await fetch('/api/v1/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAllRead: true }),
    });
    await refreshUser();
    await loadAccountData();
  };

  if (!user) return null;

  const account = loyaltyData?.account || user.loyalty;
  const qrPayload = JSON.stringify({
    pass: 'APEX_PADDOCK_PASS',
    memberCode: account?.memberCode || 'PP-MEMBER',
    tier: account?.tier || 'ROOKIE',
    user: user.username,
  });

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {accountNetworkError && (
          <div
            role="alert"
            className="rounded-2xl bg-red-950/70 border border-red-500/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-100"
          >
            <span>{accountNetworkError}</span>
            <button
              type="button"
              onClick={loadAccountData}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[10px] font-black uppercase cursor-pointer shrink-0"
            >
              Retry Sync
            </button>
          </div>
        )}
        {/* Header Card */}
        <section className="rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900/95 to-black border border-white/10 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-racing-red/20 border border-racing-red/40 flex items-center justify-center font-orbitron text-xl font-black text-racing-red shrink-0">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="font-orbitron text-xl sm:text-2xl font-black uppercase tracking-tight">
                  {user.fullName}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-racing-red/20 border border-racing-red/40 text-racing-red font-orbitron text-[10px] font-bold uppercase tracking-widest">
                  {account?.tier || 'ROOKIE'} TIER
                </span>
                {user.role !== 'CUSTOMER' && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-orbitron text-[10px] font-bold uppercase tracking-widest">
                    {user.role}
                  </span>
                )}
              </div>
              <p className="text-xs text-white/60 font-mono">
                @{user.username} • {user.email} • Pass ID: {account?.memberCode || 'PP-MEMBER'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-black/60 border border-white/10 text-right">
              <div className="text-[10px] font-orbitron uppercase tracking-widest text-white/50">Paddock Points</div>
              <div className="font-orbitron text-xl font-black text-white">{account?.points ?? 0} PTS</div>
            </div>
            {(user.role === 'ADMIN' || user.role === 'MANAGER') && (
              <Link
                href="/admin"
                className="px-4 py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase tracking-wider"
              >
                Admin Panel
              </Link>
            )}
            {(user.role === 'KITCHEN' || user.role === 'STAFF' || user.role === 'ADMIN' || user.role === 'MANAGER') && (
              <Link
                href="/kitchen"
                className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-orbitron text-xs font-bold uppercase tracking-wider"
              >
                Kitchen Pass
              </Link>
            )}
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.push('/');
              }}
              className="px-4 py-3 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 text-white/75 hover:text-red-300 font-orbitron text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
            >
              <LogOut size={14} />
              Sign Out
            </button>
          </div>
        </section>

        {/* Tabs */}
        <nav aria-label="Account sections" className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
          {[
            { id: 'overview', label: 'Paddock Pass & Offers', icon: Award },
            { id: 'favorites', label: `Favorites (${favorites.length})`, icon: Heart },
            { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
            { id: 'reservations', label: `Reservations (${reservations.length})`, icon: CalendarCheck },
            { id: 'notifications', label: `Notifications (${notifications.filter((n) => !n.isRead).length})`, icon: Bell },
            { id: 'settings', label: 'Profile & Preferences', icon: Settings },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-racing-red text-white shadow-[0_0_20px_rgba(225,6,0,0.3)]'
                  : 'bg-zinc-900/80 text-white/60 hover:text-white border border-white/10'
              }`}
            >
              <tab.icon size={14} />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {loadingData ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-zinc-900/60 border border-white/5 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  <div className="rounded-2xl bg-zinc-900/80 border border-white/10 p-6 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="font-orbitron text-lg font-bold uppercase tracking-wider">
                          Paddock Pass Loyalty Status
                        </h2>
                        <p className="text-xs text-white/60">
                          Lifetime XP: {account?.lifetimePoints ?? 0} pts • Redeem rewards directly during Order Ahead checkout.
                        </p>
                      </div>
                      <Link
                        href="/paddock-pass"
                        className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron font-bold uppercase tracking-wider"
                      >
                        View Full Rewards Catalog →
                      </Link>
                    </div>

                    {/* Tier Ladder */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { name: 'ROOKIE', min: 0 },
                        { name: 'DRIVER', min: loyaltyData?.rule?.driverThreshold ?? 250 },
                        { name: 'CHAMPION', min: loyaltyData?.rule?.championThreshold ?? 750 },
                        { name: 'LEGEND', min: loyaltyData?.rule?.legendThreshold ?? 1500 },
                      ].map((t) => {
                        const isCurrent = account?.tier === t.name;
                        return (
                          <div
                            key={t.name}
                            className={`p-3.5 rounded-xl border ${
                              isCurrent
                                ? 'bg-racing-red/15 border-racing-red text-white'
                                : 'bg-black/40 border-white/10 text-white/50'
                            }`}
                          >
                            <div className="font-orbitron text-xs font-black">{t.name}</div>
                            <div className="font-mono text-[11px] mt-1">{t.min}+ pts</div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Birthday Reward Box */}
                    <div className="p-4 rounded-2xl bg-black/50 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <Gift className="text-racing-red shrink-0 mt-0.5" size={20} />
                        <div>
                          <h3 className="font-orbitron text-xs font-bold uppercase tracking-wider">
                            Annual Birthday Podium Bonus (+{loyaltyData?.rule?.birthdayBonusPoints ?? 150} PTS)
                          </h3>
                          <p className="text-xs text-white/60 mt-0.5">
                            {user.birthday
                              ? `Registered birthday: ${user.birthday}`
                              : 'Save your birthday in Profile & Preferences to unlock your annual bonus.'}
                          </p>
                          {birthdayMsg && <p className="text-xs text-emerald-400 mt-1">{birthdayMsg}</p>}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleClaimBirthday}
                        className="px-4 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[11px] font-bold uppercase tracking-wider shrink-0 cursor-pointer"
                      >
                        Claim Bonus
                      </button>
                    </div>

                    {/* Personalized Offers */}
                    {offers.length > 0 && (
                      <div>
                        <h3 className="font-orbitron text-xs font-bold uppercase tracking-widest text-white/60 mb-3 flex items-center gap-1.5">
                          <Sparkles size={13} className="text-racing-red" />
                          Personalized Offers for Your Tier
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {offers.map((off) => (
                            <div
                              key={off.id}
                              className="p-3.5 rounded-2xl bg-black/50 border border-white/10 flex flex-col justify-between gap-2"
                            >
                              <div>
                                <div className="font-mono text-[10px] text-racing-red uppercase">
                                  {off.targetTier ? `${off.targetTier} TIER` : 'ALL MEMBERS'} • MIN {off.minOrderRon} RON
                                </div>
                                <div className="font-orbitron text-xs font-bold uppercase text-white mt-0.5">
                                  {off.title}
                                </div>
                                <p className="text-[11px] text-white/55 mt-0.5">{off.description}</p>
                              </div>
                              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                                <span className="font-mono text-xs font-bold text-emerald-400">
                                  {off.code}
                                </span>
                                <Link
                                  href={`/order-ahead?promo=${encodeURIComponent(off.code)}`}
                                  className="text-[11px] font-orbitron font-bold uppercase text-racing-red hover:underline"
                                >
                                  Use Offer →
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Recent Loyalty Activity */}
                    <div>
                      <h3 className="font-orbitron text-xs font-bold uppercase tracking-widest text-white/60 mb-3">
                        Recent Point Transactions
                      </h3>
                      {loyaltyData?.account?.transactions?.length ? (
                        <div className="space-y-2">
                          {loyaltyData.account.transactions.slice(0, 6).map((tx: any) => (
                            <div
                              key={tx.id}
                              className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-black/40 border border-white/5 text-xs"
                            >
                              <div>
                                <p className="font-medium text-white">{tx.description}</p>
                                <p className="text-[11px] text-white/45">
                                  {new Date(tx.createdAt).toLocaleDateString('ro-RO')}
                                </p>
                              </div>
                              <span
                                className={`font-mono font-bold ${
                                  tx.points >= 0 ? 'text-emerald-400' : 'text-amber-400'
                                }`}
                              >
                                {tx.points >= 0 ? `+${tx.points}` : tx.points} PTS
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-white/50">No point transactions yet.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Scannable Digital Paddock Pass Card + Quick Actions */}
                <div className="space-y-6">
                  <div className="rounded-3xl bg-[#0b0b12] border border-white/15 p-5 space-y-4 relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-racing-red" />
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-mono text-[10px] text-racing-red uppercase">
                          DIGITAL PADDOCK PASS
                        </div>
                        <div className="font-orbitron text-sm font-black uppercase mt-0.5">
                          {user.fullName}
                        </div>
                        <div className="font-mono text-[11px] text-white/50 mt-0.5">
                          {account?.memberCode || 'PP-MEMBER'}
                        </div>
                      </div>
                      <div className="p-1.5 rounded-xl bg-white shrink-0">
                        <QRCodeSVG value={qrPayload} size={62} level="M" />
                      </div>
                    </div>
                    <p className="text-[11px] text-white/55">
                      Scan at the barista counter or simulator lounge to link walk-in orders to your Paddock Pass.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-zinc-900/80 border border-white/10 p-6 space-y-4">
                    <h2 className="font-orbitron text-sm font-bold uppercase tracking-wider">Quick Actions</h2>
                    <Link
                      href="/order-ahead"
                      className="block p-4 rounded-xl bg-racing-red/15 hover:bg-racing-red/25 border border-racing-red/40 transition-colors"
                    >
                      <div className="flex items-center gap-2 font-orbitron text-xs font-bold text-white uppercase">
                        <Coffee size={15} className="text-racing-red" />
                        Order Ahead / QR Dine-In
                      </div>
                      <p className="text-xs text-white/65 mt-1">Skip the counter queue or pre-order to your reserved table.</p>
                    </Link>
                    <Link
                      href="/reservations"
                      className="block p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                    >
                      <div className="flex items-center gap-2 font-orbitron text-xs font-bold text-white uppercase">
                        <CalendarCheck size={15} className="text-racing-red" />
                        Book a Floor-Plan Table
                      </div>
                      <p className="text-xs text-white/65 mt-1">Smart table recommendations, VIP &amp; Simulator zones.</p>
                    </Link>
                    <Link
                      href="/racing-experience"
                      className="block p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                    >
                      <div className="flex items-center gap-2 font-orbitron text-xs font-bold text-white uppercase">
                        <Clock size={15} className="text-racing-red" />
                        Upcoming Race Watch Events
                      </div>
                      <p className="text-xs text-white/65 mt-1">Reserve grandstand lounge seats for Grand Prix screenings.</p>
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'favorites' && (
              <div className="rounded-2xl bg-zinc-900/80 border border-white/10 p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="font-orbitron text-lg font-bold uppercase tracking-wider">
                      Saved Favorite Products
                    </h2>
                    <p className="text-xs text-white/55">
                      One-click reorder your favorite specialty espresso, botanical drinks, and bistro plates.
                    </p>
                  </div>
                  <Link
                    href="/menu"
                    className="px-4 py-2 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase tracking-wider"
                  >
                    Explore Menu
                  </Link>
                </div>

                {favorites.length === 0 ? (
                  <div className="text-center py-12 text-white/50 text-sm space-y-2">
                    <Heart className="mx-auto text-white/25" size={32} />
                    <p>You haven&apos;t saved any favorite products yet.</p>
                    <p className="text-xs">Tap the heart icon on any item in the Café &amp; Bistro Menu.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {favorites.map((fav) => {
                      const p = fav.product;
                      if (!p) return null;
                      return (
                        <div
                          key={fav.id}
                          className="rounded-2xl bg-black/50 border border-white/10 p-4 flex flex-col justify-between gap-4"
                        >
                          <div className="flex gap-3.5">
                            <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-black shrink-0">
                              <Image
                                src={p.imageUrl || '/menu_espresso_turbo.png'}
                                alt={p.name}
                                fill
                                sizes="64px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <span className="font-mono text-[10px] uppercase text-racing-red">
                                {p.category?.name || 'Menu'}
                              </span>
                              <h3 className="font-orbitron text-xs font-bold uppercase text-white truncate">
                                {p.name}
                              </h3>
                              <div className="font-orbitron text-sm font-black text-white mt-1">
                                {p.priceRon} RON
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={!p.isAvailable}
                              onClick={() => {
                                addItem({
                                  id: p.id,
                                  name: p.name,
                                  category: p.category?.name || 'Menu',
                                  price: p.priceRon,
                                  image: p.imageUrl,
                                  description: p.shortDescription,
                                });
                                openCart();
                              }}
                              className="flex-1 py-2 px-3 rounded-xl bg-racing-red hover:bg-red-700 disabled:bg-zinc-800 text-white font-orbitron text-[11px] font-bold uppercase inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Plus size={13} />
                              <span>{p.isAvailable ? 'Add to Cart' : 'Unavailable'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveFavorite(p.id)}
                              aria-label={`Remove ${p.name} from favorites`}
                              className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-white/60 hover:text-red-300 cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="rounded-2xl bg-zinc-900/80 border border-white/10 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-orbitron text-lg font-bold uppercase tracking-wider">Order History</h2>
                  <Link
                    href="/order-ahead"
                    className="px-4 py-2 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase tracking-wider"
                  >
                    + New Order
                  </Link>
                </div>

                {orders.length === 0 ? (
                  <div className="text-center py-12 text-white/50 text-sm">
                    You have no orders yet. Browse the RON menu to place your first Order Ahead!
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <div
                        key={order.id}
                        className="p-5 rounded-2xl bg-black/50 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-orbitron text-sm font-black text-white">{order.orderNumber}</span>
                            <span className="px-2.5 py-0.5 rounded-full bg-racing-red/20 text-racing-red font-orbitron text-[10px] font-bold uppercase">
                              {order.status}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white/80 font-mono text-[10px] uppercase">
                              {order.orderMode.replace('_', ' ')}
                            </span>
                            {order.table && (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-mono text-[10px]">
                                Table {order.table.code}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-white/60">
                            {order.location?.shortName} • {new Date(order.createdAt).toLocaleString('ro-RO')} • Pickup: {order.pickupTimeLabel || 'ASAP'}
                          </p>
                          <ul className="text-xs text-white/80 space-y-0.5 pt-1">
                            {order.items.map((it: any) => (
                              <li key={it.id}>
                                {it.quantity}× {it.productName}
                                {it.customizationSummary ? ` (${it.customizationSummary})` : ''} — {it.lineTotalRon} RON
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="flex flex-col md:items-end gap-2 shrink-0">
                          <div className="font-orbitron text-lg font-black text-white">
                            {order.totalRon.toFixed(2)} RON
                          </div>
                          <div className="text-[11px] text-white/50 font-mono">
                            Payment: {order.payment?.method?.replace(/_/g, ' ')} ({order.payment?.status})
                          </div>
                          <Link
                            href={`/orders/${order.orderNumber}`}
                            className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-orbitron font-bold uppercase tracking-wider text-center"
                          >
                            Live Order Tracker →
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'reservations' && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-zinc-900/80 border border-white/10 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="font-orbitron text-lg font-bold uppercase tracking-wider">Table Reservations</h2>
                    <Link
                      href="/reservations"
                      className="px-4 py-2 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase tracking-wider"
                    >
                      + Reserve a Table
                    </Link>
                  </div>

                  {reservations.length === 0 ? (
                    <div className="text-center py-12 text-white/50 text-sm">
                      No table reservations found yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {reservations.map((res) => (
                        <div
                          key={res.id}
                          className="p-5 rounded-2xl bg-black/50 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-orbitron text-sm font-black">{res.reservationCode}</span>
                              {res.bookingType && res.bookingType !== 'STANDARD' && (
                                <span className="px-2 py-0.5 rounded-full bg-white/10 text-white font-mono text-[10px] uppercase">
                                  {res.bookingType}
                                </span>
                              )}
                              <span
                                className={`px-2.5 py-0.5 rounded-full font-orbitron text-[10px] font-bold uppercase ${
                                  res.status === 'APPROVED'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : res.status === 'CANCELLED' || res.status === 'REJECTED'
                                    ? 'bg-red-500/20 text-red-300'
                                    : 'bg-amber-500/20 text-amber-300'
                                }`}
                              >
                                {res.status}
                              </span>
                            </div>
                            <p className="text-sm text-white/90 font-medium">
                              {res.location?.shortName} — Table {res.table?.code} ({res.table?.name}) • {res.guests} guests
                            </p>
                            <p className="text-xs text-white/60 font-mono">
                              {res.date} • {res.startTime} – {res.endTime}
                            </p>
                            {res.specialRequests && (
                              <p className="text-xs text-white/55 italic">“{res.specialRequests}”</p>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {res.status === 'APPROVED' && (
                              <Link
                                href={`/order-ahead?mode=DINE_IN&reservationId=${res.id}&tableId=${res.tableId}`}
                                className="px-3.5 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[11px] font-bold uppercase tracking-wider"
                              >
                                Pre-Order Food
                              </Link>
                            )}
                            {(res.status === 'PENDING' || res.status === 'APPROVED') && (
                              <button
                                type="button"
                                onClick={() => handleCancelReservation(res.id)}
                                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 text-white/75 hover:text-red-300 font-orbitron text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                              >
                                <XCircle size={13} />
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Waitlist Entries */}
                {waitlist.length > 0 && (
                  <div className="rounded-2xl bg-zinc-900/80 border border-white/10 p-6 space-y-4">
                    <h3 className="font-orbitron text-base font-bold uppercase tracking-wider">
                      Your Waiting List Requests
                    </h3>
                    <div className="space-y-3">
                      {waitlist.map((wl) => (
                        <div
                          key={wl.id}
                          className="p-4 rounded-2xl bg-black/50 border border-white/10 flex flex-wrap items-center justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-orbitron text-xs font-bold">{wl.waitlistCode}</span>
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[10px]">
                                {wl.status}
                              </span>
                            </div>
                            <p className="text-xs text-white/70 mt-1">
                              {wl.location?.shortName} • {wl.requestedDate} at {wl.requestedTime} • {wl.guests} guests • Zone: {wl.preferredZone}
                            </p>
                          </div>
                          {wl.status === 'WAITING' && (
                            <button
                              type="button"
                              onClick={() => handleCancelWaitlist(wl.id)}
                              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-red-500/20 text-xs font-orbitron uppercase text-white/70 hover:text-red-300 cursor-pointer"
                            >
                              Leave Waitlist
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="rounded-2xl bg-zinc-900/80 border border-white/10 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-orbitron text-lg font-bold uppercase tracking-wider">In-App Notifications</h2>
                  <button
                    type="button"
                    onClick={handleMarkNotificationsRead}
                    className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Mark All Read
                  </button>
                </div>

                {notifications.length === 0 ? (
                  <p className="text-sm text-white/50 py-8 text-center">No notifications yet.</p>
                ) : (
                  <div className="space-y-3">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-4 rounded-2xl border flex items-start justify-between gap-4 ${
                          n.isRead
                            ? 'bg-black/30 border-white/5 text-white/65'
                            : 'bg-racing-red/10 border-racing-red/30 text-white'
                        }`}
                      >
                        <div>
                          <div className="font-orbitron text-xs font-bold uppercase">{n.title}</div>
                          <p className="text-xs mt-1 leading-relaxed">{n.message}</p>
                          <span className="text-[10px] text-white/40 font-mono">
                            {new Date(n.createdAt).toLocaleString('ro-RO')}
                          </span>
                        </div>
                        {n.linkUrl && (
                          <Link
                            href={n.linkUrl}
                            className="text-xs text-racing-red hover:underline shrink-0 font-semibold"
                          >
                            View →
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'settings' && (
              <form
                onSubmit={handleSaveProfile}
                className="rounded-2xl bg-zinc-900/80 border border-white/10 p-6 max-w-2xl space-y-5"
              >
                <div className="flex items-center gap-2">
                  <UserIcon size={18} className="text-racing-red" />
                  <h2 className="font-orbitron text-lg font-bold uppercase tracking-wider">
                    Personal Profile &amp; Café Preferences
                  </h2>
                </div>

                {saveMessage && (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs flex items-center gap-2">
                    <CheckCircle2 size={15} />
                    <span>{saveMessage}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="acc-name" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      id="acc-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="acc-phone" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      id="acc-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="acc-bday" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                      Birthday
                    </label>
                    <input
                      id="acc-bday"
                      type="date"
                      value={birthday}
                      onChange={(e) => setBirthday(e.target.value)}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="acc-milk" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                      Saved Milk Preference
                    </label>
                    <select
                      id="acc-milk"
                      value={milkPreference}
                      onChange={(e) => setMilkPreference(e.target.value)}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                    >
                      <option value="Whole Organic Milk">Whole Organic Milk</option>
                      <option value="Barista Oat Milk">Barista Oat Milk</option>
                      <option value="Pea / Almond Milk">Pea / Almond Milk</option>
                      <option value="Black / No Milk">Black / No Milk</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="acc-zone" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                    Preferred Seating Zone
                  </label>
                  <select
                    id="acc-zone"
                    value={seatingZone}
                    onChange={(e) => setSeatingZone(e.target.value)}
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                  >
                    <option value="WINDOW_PANORAMA">Window Panorama Seating</option>
                    <option value="INTERIOR_LOUNGE">Interior Grandstand Lounge</option>
                    <option value="PITWALL_TERRACE">Pit-Wall Covered Terrace</option>
                    <option value="SIMULATOR_BAY">Aero Racing Simulator Bay</option>
                    <option value="VIP_PADDOCK">Paddock VIP Suite</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="acc-diet" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                    Allergen &amp; Dietary Notes
                  </label>
                  <textarea
                    id="acc-diet"
                    rows={3}
                    value={dietaryNotes}
                    onChange={(e) => setDietaryNotes(e.target.value)}
                    placeholder="e.g., Lactose intolerant, nut-free preparation..."
                    className="w-full px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase tracking-widest flex items-center gap-2 cursor-pointer"
                >
                  <Save size={15} />
                  Save Preferences
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </main>
  );
}
