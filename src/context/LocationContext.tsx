'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { resilientFetch, subscribeNetworkChanges } from '@/lib/networkClient';

export interface PlatformLocation {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  type: 'CAFE' | 'RESTAURANT' | 'HYBRID' | string;
  address: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  openingHours: string;
  openingHoursParsed: Record<string, string>;
  timezone: string;
  currency: string;
  reservationDurationMin: number;
  deliveryEnabled?: boolean;
  deliveryFeeRon?: number;
  deliveryMinOrderRon?: number;
  deliveryRadiusKm?: number;
  paymentMethodsJson?: string;
  paymentMethodsParsed?: string[];
  isPrimary: boolean;
  isActive: boolean;
  raceWeekendMode: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

interface LocationContextType {
  locations: PlatformLocation[];
  activeLocation: PlatformLocation | null;
  activeLocationId: string;
  setActiveLocationId: (id: string) => void;
  raceWeekendMode: boolean;
  setRaceWeekendOverride: (enabled: boolean | null) => void;
  loadingLocations: boolean;
  refreshLocations: () => Promise<void>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);
const STORAGE_KEY = 'apex-active-location-id';

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [locations, setLocations] = useState<PlatformLocation[]>([]);
  const [activeLocationId, setActiveLocationIdState] = useState<string>('');
  const [raceWeekendOverride, setRaceWeekendOverride] = useState<boolean | null>(null);
  const [loadingLocations, setLoadingLocations] = useState(true);

  const applyLocationsPayload = useCallback((list: PlatformLocation[]) => {
    setLocations(list);
    if (list.length > 0) {
      const stored = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      const found = stored ? list.find((l) => l.id === stored) : undefined;
      const primary = list.find((l) => l.isPrimary) || list[0];
      setActiveLocationIdState((prev) => {
        if (prev && list.some((l) => l.id === prev)) return prev;
        return (found || primary).id;
      });
    }
  }, []);

  const refreshLocations = useCallback(async () => {
    try {
      const res = await resilientFetch('/api/v1/locations', { cache: 'no-store' });
      const data = await res.json();
      applyLocationsPayload(data.locations || []);
    } catch {
      // Weak or offline signal; auto-retried on reconnect below
    } finally {
      setLoadingLocations(false);
    }
  }, [applyLocationsPayload]);

  useEffect(() => {
    let cancelled = false;
    resilientFetch('/api/v1/locations', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) applyLocationsPayload(data.locations || []);
      })
      .catch(() => {
        // Auto-retried when connectivity returns
      })
      .finally(() => {
        if (!cancelled) setLoadingLocations(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applyLocationsPayload]);

  // Automatically retry loading locations if network returns after switching Wi-Fi <-> 4G/5G
  useEffect(() => {
    return subscribeNetworkChanges(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine && locations.length === 0) {
        refreshLocations();
      }
    });
  }, [locations.length, refreshLocations]);

  const setActiveLocationId = (id: string) => {
    setActiveLocationIdState(id);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, id);
    }
  };

  const activeLocation = locations.find((l) => l.id === activeLocationId) || locations[0] || null;
  const raceWeekendMode =
    raceWeekendOverride !== null ? raceWeekendOverride : Boolean(activeLocation?.raceWeekendMode);

  return (
    <LocationContext.Provider
      value={{
        locations,
        activeLocation,
        activeLocationId: activeLocation?.id || activeLocationId,
        setActiveLocationId,
        raceWeekendMode,
        setRaceWeekendOverride,
        loadingLocations,
        refreshLocations,
      }}
    >
      <div data-race-weekend={raceWeekendMode ? 'true' : 'false'}>{children}</div>
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocation must be used within LocationProvider');
  return ctx;
}
