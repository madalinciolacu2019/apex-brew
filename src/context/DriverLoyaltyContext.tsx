'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { triggerHaptic } from '@/lib/haptics';

export type DriverTier = 'Rookie' | 'Test Driver' | 'Grand Prix Winner' | 'World Champion';

export interface Trophy {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: string;
}

interface DriverLoyaltyContextType {
  driverName: string;
  driverNumber: number;
  xp: number;
  tier: DriverTier;
  nextTierXp: number;
  discountPercentage: number;
  trophies: Trophy[];
  isPassportOpen: boolean;
  isWalletModalOpen: boolean;
  activePassData: any;
  setDriverName: (name: string) => void;
  setDriverNumber: (num: number) => void;
  addXp: (amount: number, reason?: string) => void;
  unlockTrophy: (trophyId: string) => void;
  openPassport: () => void;
  closePassport: () => void;
  openWalletModal: (passData?: any) => void;
  closeWalletModal: () => void;
}

const DEFAULT_TROPHIES: Trophy[] = [
  { id: 'first_lap', title: 'First Formation Lap', description: 'Place your first order or table booking', icon: '🏁', unlocked: true, unlockedAt: '2026-09-10' },
  { id: 'bento_engineer', title: 'Pitstop Bento Master', description: 'Configure a custom 3-Course Paddock Bento Box', icon: '🍱', unlocked: false },
  { id: 'custom_roast', title: 'Telemetry Chemist', description: 'Engineer a custom coffee blend in the 3D Lab', icon: '🧪', unlocked: false },
  { id: 'fastest_lap', title: 'Purple Sector Master', description: 'Win a Pit Stop Tire Challenge', icon: '⚡', unlocked: false },
  { id: 'champion', title: 'Apex World Champion', description: 'Achieve 1,500 XP and unlock the Secret Off-Menu', icon: '👑', unlocked: false },
];

const DriverLoyaltyContext = createContext<DriverLoyaltyContextType | undefined>(undefined);

export function DriverLoyaltyProvider({ children }: { children: React.ReactNode }) {
  const [driverName, setDriverNameState] = useState('CHASSIS DRIVER');
  const [driverNumber, setDriverNumberState] = useState(16);
  const [xp, setXpState] = useState(380); // Start with some initial experience
  const [trophies, setTrophies] = useState<Trophy[]>(DEFAULT_TROPHIES);
  const [isPassportOpen, setIsPassportOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [activePassData, setActivePassData] = useState<any>(null);

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('apex_driver_loyalty_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.xp !== undefined) setXpState(parsed.xp);
        if (parsed.driverName) setDriverNameState(parsed.driverName);
        if (parsed.driverNumber) setDriverNumberState(parsed.driverNumber);
        if (parsed.trophies) setTrophies(parsed.trophies);
      }
    } catch (e) {}
  }, []);

  const saveToStorage = (newXp: number, newName: string, newNum: number, newTrophies: Trophy[]) => {
    try {
      localStorage.setItem('apex_driver_loyalty_v1', JSON.stringify({
        xp: newXp,
        driverName: newName,
        driverNumber: newNum,
        trophies: newTrophies
      }));
    } catch (e) {}
  };

  // Determine Tier
  let tier: DriverTier = 'Rookie';
  let nextTierXp = 250;
  let discountPercentage = 0;

  if (xp >= 1500) {
    tier = 'World Champion';
    nextTierXp = 3000;
    discountPercentage = 15;
  } else if (xp >= 750) {
    tier = 'Grand Prix Winner';
    nextTierXp = 1500;
    discountPercentage = 10;
  } else if (xp >= 250) {
    tier = 'Test Driver';
    nextTierXp = 750;
    discountPercentage = 5;
  }

  const setDriverName = (name: string) => {
    setDriverNameState(name);
    saveToStorage(xp, name, driverNumber, trophies);
  };

  const setDriverNumber = (num: number) => {
    setDriverNumberState(num);
    saveToStorage(xp, driverName, num, trophies);
  };

  const addXp = (amount: number, reason?: string) => {
    const newXp = xp + amount;
    setXpState(newXp);
    triggerHaptic('success');
    
    // Check champion trophy
    let updatedTrophies = [...trophies];
    if (newXp >= 1500) {
      updatedTrophies = updatedTrophies.map(t => t.id === 'champion' ? { ...t, unlocked: true, unlockedAt: new Date().toISOString().split('T')[0] } : t);
    }
    setTrophies(updatedTrophies);
    saveToStorage(newXp, driverName, driverNumber, updatedTrophies);
  };

  const unlockTrophy = (trophyId: string) => {
    const updated = trophies.map(t => {
      if (t.id === trophyId && !t.unlocked) {
        triggerHaptic('heavy');
        return { ...t, unlocked: true, unlockedAt: new Date().toISOString().split('T')[0] };
      }
      return t;
    });
    setTrophies(updated);
    saveToStorage(xp, driverName, driverNumber, updated);
  };

  const openPassport = () => {
    triggerHaptic('medium');
    setIsPassportOpen(true);
  };

  const closePassport = () => {
    triggerHaptic('light');
    setIsPassportOpen(false);
  };

  const openWalletModal = (passData?: any) => {
    triggerHaptic('medium');
    if (passData) setActivePassData(passData);
    setIsWalletModalOpen(true);
  };

  const closeWalletModal = () => {
    triggerHaptic('light');
    setIsWalletModalOpen(false);
  };

  return (
    <DriverLoyaltyContext.Provider value={{
      driverName,
      driverNumber,
      xp,
      tier,
      nextTierXp,
      discountPercentage,
      trophies,
      isPassportOpen,
      isWalletModalOpen,
      activePassData,
      setDriverName,
      setDriverNumber,
      addXp,
      unlockTrophy,
      openPassport,
      closePassport,
      openWalletModal,
      closeWalletModal
    }}>
      {children}
    </DriverLoyaltyContext.Provider>
  );
}

export function useDriverLoyalty() {
  const context = useContext(DriverLoyaltyContext);
  if (!context) {
    throw new Error('useDriverLoyalty must be used within a DriverLoyaltyProvider');
  }
  return context;
}
