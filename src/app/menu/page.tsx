'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Coffee,
  Flame,
  Heart,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Utensils,
  X,
} from 'lucide-react';
import { useLocation } from '@/context/LocationContext';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { usePwa } from '@/context/PwaContext';
import { resilientFetch } from '@/lib/networkClient';
import ProductCustomizerModal, {
  CustomizerMenuProduct,
} from '@/components/ProductCustomizerModal';

const STATION_BADGES: Record<string, string> = {
  COFFEE_BAR: 'Barista Bar',
  KITCHEN: 'Bistro Kitchen',
  PASTRY_BAR: 'Pâtisserie',
};

const SMART_TAG_FILTERS = [
  { id: 'ALL', label: 'All Items' },
  { id: 'RECOMMENDED', label: '★ Recommended' },
  { id: 'BESTSELLER', label: 'Bestsellers' },
  { id: 'NEW', label: 'New Arrivals' },
  { id: 'SEASONAL', label: 'Seasonal Specials' },
] as const;

function MenuContent() {
  const searchParams = useSearchParams();
  const { locations, activeLocation, setActiveLocationId } = useLocation();
  const { addItem, openCart, selectedTable, setSelectedTable } = useCart();
  const { user } = useAuth();
  const { networkEpoch } = usePwa();

  const [categories, setCategories] = useState<Array<{ id: string; slug: string; name: string }>>([]);
  const [products, setProducts] = useState<CustomizerMenuProduct[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    return searchParams.get('category') || 'all';
  });
  const [smartBadgeFilter, setSmartBadgeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Favorites & Personalized Offers
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [offers, setOffers] = useState<any[]>([]);
  const [favNotice, setFavNotice] = useState<string | null>(null);

  // QR Table Ordering resolution
  const [qrTableInfo, setQrTableInfo] = useState<{ id: string; code: string; name: string; zone: string } | null>(null);

  // Dedicated Coffee & Food Customizer Modal
  const [activeProduct, setActiveProduct] = useState<CustomizerMenuProduct | null>(null);

  // Sync ?category= URL parameter when navigating from Home / Footer links
  useEffect(() => {
    const catParam = searchParams.get('category');
    if (catParam) {
      setSelectedCategory(catParam);
    }
  }, [searchParams]);

  // Auto-open highlight=?slug if navigated from Featured item "Customize" button
  useEffect(() => {
    const highlightSlug = searchParams.get('highlight');
    if (!highlightSlug || products.length === 0) return;
    const target = products.find((p) => p.slug === highlightSlug && p.isAvailable);
    if (target) {
      setActiveProduct(target);
    }
  }, [searchParams, products]);

  // Resolve ?location= slug/id if scanned via QR
  useEffect(() => {
    const locParam = searchParams.get('location');
    if (!locParam || locations.length === 0) return;
    const match = locations.find(
      (l) => l.id === locParam || l.slug.toLowerCase() === locParam.toLowerCase()
    );
    if (match && match.id !== activeLocation?.id) {
      setActiveLocationId(match.id);
    }
  }, [searchParams, locations, activeLocation?.id, setActiveLocationId]);

  // Resolve ?table=CODE or ?tableId=ID for QR-based table ordering
  useEffect(() => {
    const tableParam = searchParams.get('table') || searchParams.get('tableId') || selectedTable;
    if (!tableParam || !activeLocation?.id) {
      if (!tableParam) setQrTableInfo(null);
      return;
    }

    let cancelled = false;
    const resolveTable = async () => {
      try {
        const res = await fetch(`/api/v1/reservations?locationId=${activeLocation.id}`);
        if (!res.ok) return;
        const data = await res.json();
        const tables: any[] = data.tables || [];
        const matched = tables.find(
          (t) =>
            t.id === tableParam ||
            t.code.toLowerCase() === tableParam.trim().toLowerCase()
        );
        if (!cancelled && matched) {
          setQrTableInfo({
            id: matched.id,
            code: matched.code,
            name: matched.name,
            zone: matched.zone,
          });
          setSelectedTable(matched.code);
        }
      } catch {
        // ignore
      }
    };
    resolveTable();
    return () => {
      cancelled = true;
    };
  }, [searchParams, activeLocation?.id, selectedTable, setSelectedTable]);

  useEffect(() => {
    let cancelled = false;
    const loadMenu = async () => {
      setLoading(true);
      setNetworkError(null);
      try {
        const q = new URLSearchParams({ includeUnavailable: 'true' });
        if (activeLocation?.id) q.set('locationId', activeLocation.id);

        const discParams = new URLSearchParams();
        if (activeLocation?.id) discParams.set('locationId', activeLocation.id);

        const [menuRes, discRes] = await Promise.all([
          resilientFetch(`/api/v1/menu?${q.toString()}`, { cache: 'no-store' }),
          resilientFetch(`/api/v1/discounts?${discParams.toString()}`, { cache: 'no-store' }),
        ]);

        if (!menuRes.ok) {
          throw new Error('Menu service temporarily unavailable');
        }

        const [menuData, discData] = await Promise.all([
          menuRes.json(),
          discRes.ok ? discRes.json() : Promise.resolve({ discounts: [] }),
        ]);
        if (!cancelled) {
          setCategories(menuData.categories || []);
          setProducts(menuData.products || []);
          setOffers(discData.discounts || []);
        }
      } catch {
        if (!cancelled) {
          setNetworkError(
            'Unable to reach Coffee x F1 over your current connection. Check mobile data or Wi-Fi and tap Retry — we will also auto-sync once signal returns.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadMenu();
    return () => {
      cancelled = true;
    };
  }, [activeLocation?.id, networkEpoch, reloadNonce]);

  const loadFavorites = useCallback(async () => {
    if (!user) {
      setFavoriteIds(new Set());
      return;
    }
    try {
      const res = await fetch('/api/v1/favorites', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setFavoriteIds(new Set(data.favoriteIds || []));
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const handleToggleFavorite = async (product: CustomizerMenuProduct) => {
    if (!user) {
      setFavNotice('Sign in to your Paddock Pass account to save favorite products.');
      setTimeout(() => setFavNotice(null), 4000);
      return;
    }

    const wasFav = favoriteIds.has(product.id);
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (wasFav) next.delete(product.id);
      else next.add(product.id);
      return next;
    });

    try {
      const res = await fetch('/api/v1/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id }),
      });
      if (!res.ok) {
        await loadFavorites();
      }
    } catch {
      await loadFavorites();
    }
  };

  const recommendedSpotlight = useMemo(
    () => products.filter((p) => p.isAvailable && (p.isRecommended || p.isBestseller)).slice(0, 4),
    [products]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory === 'favorites' && !favoriteIds.has(p.id)) {
        return false;
      }
      const catOk =
        selectedCategory === 'all' ||
        selectedCategory === 'favorites' ||
        p.categorySlug === selectedCategory;
      if (!catOk) return false;

      if (smartBadgeFilter === 'RECOMMENDED' && !p.isRecommended) return false;
      if (smartBadgeFilter === 'BESTSELLER' && !p.isBestseller) return false;
      if (smartBadgeFilter === 'NEW' && !p.isNew) return false;
      if (smartBadgeFilter === 'SEASONAL' && !(p.isSeasonal || p.isSpecial)) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.ingredients.toLowerCase().includes(q) ||
        p.allergens.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, smartBadgeFilter, searchQuery, favoriteIds]);

  const handleConfirmCustomizedAdd = ({
    product,
    quantity,
    unitPriceRon,
    selectedOptionIds,
    removedIngredients,
    customizationSummary,
    notes,
  }: {
    product: CustomizerMenuProduct;
    quantity: number;
    unitPriceRon: number;
    selectedOptionIds: string[];
    removedIngredients: string[];
    customizationSummary: string;
    notes: string;
  }) => {
    addItem(
      {
        id: product.id,
        name: product.name,
        category: product.categoryName,
        price: unitPriceRon,
        image: product.imageUrl,
        description: product.shortDescription,
      },
      undefined,
      false,
      undefined,
      undefined,
      {
        quantity,
        selectedOptionIds,
        removedIngredients,
        customizationSummary: customizationSummary || undefined,
        notes: notes || undefined,
      }
    );

    setActiveProduct(null);
    openCart();
  };

  const handleQuickAddStandard = (product: CustomizerMenuProduct) => {
    if (!product.isAvailable) return;
    addItem({
      id: product.id,
      name: product.name,
      category: product.categoryName,
      price: product.priceRon,
      image: product.imageUrl,
      description: product.shortDescription,
    });
    openCart();
  };

  const checkoutHref = qrTableInfo
    ? `/order-ahead?mode=DINE_IN&tableId=${encodeURIComponent(qrTableInfo.id)}&table=${encodeURIComponent(qrTableInfo.code)}`
    : '/order-ahead';

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Weak / Offline Network Retry Notice */}
        {networkError && (
          <div
            role="alert"
            className="rounded-2xl bg-red-950/70 border border-red-500/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-100"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={16} className="text-red-400 shrink-0 mt-0.5" />
              <span>{networkError}</span>
            </div>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer"
            >
              Retry Now
            </button>
          </div>
        )}

        {/* QR Table Ordering Active Banner */}
        {qrTableInfo && (
          <section
            role="status"
            className="rounded-3xl crimson-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_0_25px_rgba(225,6,0,0.2)]"
          >
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-2xl bg-racing-red text-white shrink-0">
                <QrCode size={22} />
              </div>
              <div>
                <div className="font-mono text-[11px] uppercase tracking-widest text-amber-200 font-bold">
                  QR Table Service Active • {activeLocation?.shortName}
                </div>
                <h2 className="font-orbitron text-base sm:text-lg font-black uppercase text-white">
                  Ordering directly to Table {qrTableInfo.code} — {qrTableInfo.name}
                </h2>
                <p className="text-xs text-white/70 mt-0.5">
                  Customize your specialty coffee or bistro dishes below — our barista and kitchen passes will serve straight to your table.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={checkoutHref}
                className="px-4 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
              >
                <Utensils size={13} />
                Table Checkout
              </Link>
              <button
                type="button"
                onClick={() => {
                  setQrTableInfo(null);
                  setSelectedTable(null);
                }}
                aria-label="Exit QR table mode"
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
          </section>
        )}

        {/* Luxury Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-amber-300/90">
              {activeLocation?.shortName || 'CONSTANȚA FLAGSHIP'} • SMART DIGITAL MENU • RON
            </span>
            <h1 className="font-orbitron text-3xl sm:text-5xl font-black uppercase tracking-tight mt-2">
              Specialty Roastery &amp; Bistro Menu
            </h1>
            <p className="text-sm text-white/65 max-w-2xl mt-2">
              Explore our Coffee Menu, Food Menu, Desserts Menu, and Seasonal Specials — complete with live Coffee &amp; Culinary Customizers, allergens, and nutritional profiles.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start">
            <Link
              href={checkoutHref}
              className="px-6 py-3.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center gap-2 shadow-[0_0_24px_rgba(225,6,0,0.35)]"
            >
              <ShoppingBag size={15} />
              <span>{qrTableInfo ? `Order to Table ${qrTableInfo.code}` : 'Online Ordering Checkout'}</span>
            </Link>
          </div>
        </header>

        {/* Personalized & Active Offers Strip */}
        {offers.length > 0 && (
          <section aria-label="Personalized and active offers" className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {offers.slice(0, 3).map((offer) => (
              <div
                key={offer.id}
                className="luxury-card rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-amber-300">
                    {offer.isPersonalized ? <Sparkles size={11} /> : <Tag size={11} />}
                    <span>
                      {offer.targetTier ? `${offer.targetTier} TIER PERK` : 'COUPON CODE'} • MIN {offer.minOrderRon} RON
                    </span>
                  </div>
                  <div className="font-orbitron text-xs font-bold uppercase text-white truncate mt-0.5">
                    {offer.title}
                  </div>
                  <p className="text-[11px] text-white/55 truncate">{offer.description}</p>
                </div>
                <Link
                  href={`${checkoutHref}${checkoutHref.includes('?') ? '&' : '?'}promo=${encodeURIComponent(offer.code)}`}
                  className="px-3 py-2 rounded-xl bg-racing-red/15 hover:bg-racing-red border border-racing-red/40 text-white font-mono text-xs font-bold uppercase shrink-0 transition-colors"
                >
                  {offer.code}
                </Link>
              </div>
            ))}
          </section>
        )}

        {/* Chef & Head Barista Recommended Spotlight */}
        {!loading && selectedCategory === 'all' && !searchQuery.trim() && smartBadgeFilter === 'ALL' && recommendedSpotlight.length > 0 && (
          <section aria-label="Recommended signatures" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-orbitron text-xs font-bold uppercase tracking-widest text-amber-200 flex items-center gap-1.5">
                <Award size={14} className="text-racing-red" />
                Head Barista &amp; Chef Recommendations
              </span>
              <button
                type="button"
                onClick={() => setSmartBadgeFilter('RECOMMENDED')}
                className="text-[11px] font-mono text-white/60 hover:text-white cursor-pointer"
              >
                Filter All Recommended →
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recommendedSpotlight.map((item) => (
                <div
                  key={`rec-${item.id}`}
                  className="luxury-card rounded-2xl p-3.5 flex items-center gap-3.5"
                >
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-black shrink-0">
                    <Image
                      src={item.imageUrl || '/menu_espresso_turbo.png'}
                      alt={item.name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-[9px] uppercase text-amber-300">
                      {item.categoryName}
                    </span>
                    <h3 className="font-orbitron text-xs font-bold uppercase text-white truncate">
                      {item.name}
                    </h3>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="font-orbitron text-xs font-black text-racing-red">
                        {item.priceRon} RON
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveProduct(item)}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-racing-red text-[10px] font-orbitron font-bold uppercase transition-colors cursor-pointer"
                      >
                        Customize
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {favNotice && (
          <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-4">
            <span>{favNotice}</span>
            <Link href="/auth?next=/menu" className="font-orbitron font-bold uppercase text-white underline">
              Sign In →
            </Link>
          </div>
        )}

        {/* Search, Category Tabs & Smart Tag Filters */}
        <search className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <label htmlFor="menu-search" className="sr-only">
                Search menu products, ingredients, or allergens
              </label>
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none"
              />
              <input
                id="menu-search"
                type="search"
                autoCorrect="off"
                spellCheck={false}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search coffee, focaccia, desserts, ingredients, allergens..."
                className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
              />
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Menu categories">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-racing-red text-white'
                    : 'bg-zinc-900 border border-white/10 text-white/70 hover:text-white'
                }`}
              >
                All ({products.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                    selectedCategory === cat.slug
                      ? 'bg-racing-red text-white'
                      : 'bg-zinc-900 border border-white/10 text-white/70 hover:text-white'
                  }`}
                >
                  {cat.slug === 'specials' ? 'Seasonal Specials' : `${cat.name} Menu`}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSelectedCategory('favorites')}
                className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  selectedCategory === 'favorites'
                    ? 'bg-racing-red text-white'
                    : 'bg-zinc-900 border border-white/10 text-white/70 hover:text-white'
                }`}
              >
                <Heart size={13} className={favoriteIds.size > 0 ? 'fill-current text-racing-red' : ''} />
                <span>Favorites ({favoriteIds.size})</span>
              </button>
            </div>
          </div>

          {/* Smart Badge Filter Pills */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Smart product labels">
            <span className="font-mono text-[11px] uppercase text-white/45 mr-1">Smart Filter:</span>
            {SMART_TAG_FILTERS.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setSmartBadgeFilter(tag.id)}
                className={`px-3 py-1.5 rounded-full font-mono text-[11px] uppercase cursor-pointer transition-all ${
                  smartBadgeFilter === tag.id
                    ? 'metallic-badge font-bold'
                    : 'bg-zinc-900/80 border border-white/10 text-white/60 hover:text-white'
                }`}
              >
                {tag.label}
              </button>
            ))}
          </div>
        </search>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-96 rounded-3xl bg-zinc-900/60 border border-white/5 animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-3xl bg-zinc-900/70 border border-white/10 p-12 text-center space-y-3">
            <Coffee className="mx-auto text-white/30" size={36} />
            <h2 className="font-orbitron text-base font-bold uppercase">
              {selectedCategory === 'favorites' ? 'No Saved Favorites Yet' : 'No Matching Menu Items'}
            </h2>
            <p className="text-xs text-white/55">
              {selectedCategory === 'favorites'
                ? 'Tap the heart icon on any espresso, drink, or bistro dish to save it to your Paddock Pass favorites.'
                : 'Try clearing your search or smart tag filter.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const isFav = favoriteIds.has(product.id);
              const isBeverage =
                product.categorySlug === 'coffee' ||
                product.categorySlug === 'drinks' ||
                product.prepStationType === 'COFFEE_BAR';

              return (
                <article
                  key={product.id}
                  className={`luxury-card rounded-3xl overflow-hidden flex flex-col justify-between ${
                    !product.isAvailable ? 'opacity-65' : ''
                  }`}
                >
                  <div>
                    <div className="relative h-56 bg-black overflow-hidden">
                      <Image
                        src={product.imageUrl || '/menu_espresso_turbo.png'}
                        alt={product.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

                      {/* Smart Badges: Category, Bestseller, New, Seasonal */}
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 max-w-[72%]">
                        <span className="px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md border border-white/10 font-mono text-[10px] uppercase text-white">
                          {product.categoryName}
                        </span>
                        {product.isBestseller && (
                          <span className="px-2.5 py-1 rounded-full metallic-badge font-orbitron text-[9px] font-bold uppercase">
                            Bestseller
                          </span>
                        )}
                        {product.isNew && (
                          <span className="px-2.5 py-1 rounded-full bg-sky-950/90 border border-sky-400/40 font-orbitron text-[9px] font-bold uppercase text-sky-200">
                            New
                          </span>
                        )}
                        {(product.isSeasonal || product.isSpecial) && (
                          <span className="px-2.5 py-1 rounded-full bg-red-950/90 border border-red-400/40 font-orbitron text-[9px] font-bold uppercase text-red-100">
                            Seasonal
                          </span>
                        )}
                      </div>

                      {/* Availability & Favorite Toggle */}
                      <div className="absolute top-3 right-3 flex items-center gap-1.5">
                        {product.isAvailable ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 font-mono text-[10px]">
                            <CheckCircle2 size={11} />
                            Available
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-950/90 border border-red-500/40 text-red-300 font-mono text-[10px]">
                            <AlertTriangle size={11} />
                            Sold Out
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleFavorite(product)}
                          aria-label={isFav ? `Remove ${product.name} from favorites` : `Save ${product.name} to favorites`}
                          aria-pressed={isFav}
                          className={`p-2 rounded-full border backdrop-blur-md transition-colors cursor-pointer ${
                            isFav
                              ? 'bg-racing-red border-racing-red text-white'
                              : 'bg-black/75 border-white/15 text-white/70 hover:text-white'
                          }`}
                        >
                          <Heart size={13} className={isFav ? 'fill-current' : ''} />
                        </button>
                      </div>

                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                        {product.telemetryCode ? (
                          <span className="px-2.5 py-1 rounded-md bg-black/80 border border-white/10 font-mono text-[10px] text-amber-200 font-bold">
                            {product.telemetryCode}
                          </span>
                        ) : (
                          <span />
                        )}
                        {product.prepStationType && (
                          <span className="px-2 py-0.5 rounded-md bg-black/80 border border-white/10 font-mono text-[10px] text-white/75">
                            {STATION_BADGES[product.prepStationType] || product.prepStationType}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="font-orbitron text-base font-bold uppercase leading-snug text-white">
                          {product.name}
                        </h2>
                        <div className="text-right shrink-0">
                          <span className="font-orbitron text-lg font-black text-racing-red">
                            {product.priceRon} RON
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-white/70 leading-relaxed">{product.description}</p>

                      <div className="pt-2.5 space-y-1.5 text-[11px] text-white/55 border-t border-white/10">
                        <p>
                          <strong className="text-white/80">Ingredients:</strong> {product.ingredients}
                        </p>
                        <p>
                          <strong className="text-amber-300/90">Allergens:</strong> {product.allergens}
                        </p>

                        {/* Nutritional Profile Bar */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 font-mono text-[10px] text-white/50">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} /> ~{product.prepTimeMin}m
                          </span>
                          {product.calories !== null && (
                            <span className="inline-flex items-center gap-1 text-white/70">
                              <Flame size={10} className="text-racing-red" />
                              {product.calories} kcal
                            </span>
                          )}
                          {product.proteinG !== null && product.proteinG !== undefined && (
                            <span>
                              P:{product.proteinG}g • C:{product.carbsG ?? 0}g • F:{product.fatG ?? 0}g
                            </span>
                          )}
                          {product.caffeineMg ? (
                            <span className="text-amber-200/80">{product.caffeineMg}mg caf</span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons: Customize vs Quick Add */}
                  <div className="px-6 pb-6 pt-2 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!product.isAvailable}
                      onClick={() => setActiveProduct(product)}
                      className="flex-1 min-h-[46px] py-2.5 px-4 rounded-xl bg-racing-red hover:bg-red-700 disabled:bg-zinc-800 disabled:text-white/40 text-white font-orbitron text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <SlidersHorizontal size={14} />
                      <span>
                        {!product.isAvailable
                          ? 'Unavailable'
                          : isBeverage
                          ? 'Customize Drink'
                          : 'Customize Dish'}
                      </span>
                    </button>

                    {product.isAvailable && (
                      <button
                        type="button"
                        onClick={() => handleQuickAddStandard(product)}
                        title="Quick Add Standard Recipe"
                        aria-label={`Quick add standard ${product.name}`}
                        className="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-white/85 hover:text-white inline-flex items-center gap-1 text-xs font-orbitron uppercase cursor-pointer"
                      >
                        <Plus size={14} />
                        <span>Quick</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Dedicated Coffee & Food Customizer Modal */}
      <ProductCustomizerModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onConfirmAdd={handleConfirmCustomizedAdd}
      />
    </main>
  );
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#07070b] flex items-center justify-center text-white font-orbitron text-xs uppercase tracking-widest">
          Loading Smart Roastery &amp; Bistro Menu...
        </main>
      }
    >
      <MenuContent />
    </Suspense>
  );
}
