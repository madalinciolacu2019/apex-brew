'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Language, translations } from '@/lib/translations';

export type Currency = 'RON' | 'EUR';

export const EUR_TO_RON_RATE = 4.98;

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  currency: Currency;
  setCurrency: (curr: Currency) => void;
  formatPrice: (eurAmount: number, showBoth?: boolean) => string;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('ro');
  const [currency, setCurrencyState] = useState<Currency>('RON');

  // Load language and currency preference from localStorage
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem('apex_user_language') as Language;
      if (savedLang && ['en', 'ro', 'it', 'fr'].includes(savedLang)) {
        setLanguageState(savedLang);
      }
      const savedCurr = localStorage.getItem('apex_user_currency') as Currency;
      if (savedCurr && ['RON', 'EUR'].includes(savedCurr)) {
        setCurrencyState(savedCurr);
      }
    } catch {
      // localStorage not accessible
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    // Automatically switch currency to RON when selecting Romanian, or EUR otherwise (can still be toggled manually)
    const nextCurr: Currency = lang === 'ro' ? 'RON' : currency;
    if (lang === 'ro') {
      setCurrencyState('RON');
    }
    try {
      localStorage.setItem('apex_user_language', lang);
      if (lang === 'ro') {
        localStorage.setItem('apex_user_currency', nextCurr);
      }
    } catch {}
  };

  const setCurrency = (curr: Currency) => {
    setCurrencyState(curr);
    try {
      localStorage.setItem('apex_user_currency', curr);
    } catch {}
  };

  const formatPrice = (eurAmount: number, showBoth = false): string => {
    const ronVal = Math.round(eurAmount * EUR_TO_RON_RATE);
    if (currency === 'RON') {
      return showBoth
        ? `${ronVal} RON (€${eurAmount.toFixed(2)})`
        : `${ronVal} RON`;
    }
    return showBoth
      ? `€${eurAmount.toFixed(2)} (${ronVal} RON)`
      : `€${eurAmount.toFixed(2)}`;
  };

  const t = (key: string): string => {
    const entry = translations[key];
    if (!entry) return key;
    return entry[language] || entry.en || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, currency, setCurrency, formatPrice, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
