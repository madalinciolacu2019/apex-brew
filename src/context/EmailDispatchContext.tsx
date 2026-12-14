'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { PersonalizedEmailPayload, generatePersonalizedEmail } from '@/lib/personalizedEmails';

export interface DispatchedEmailRecord {
  id: string;
  dispatchId: string;
  brand: 'restaurant' | 'coffee';
  recipientName: string;
  recipientEmail: string;
  subject: string;
  html: string;
  text: string;
  previewSnippet: string;
  senderName: string;
  senderEmail: string;
  sentViaSmtp: boolean;
  timestamp: string;
  isRead: boolean;
  category?: string;
  customDetails?: any;
}

interface EmailDispatchContextType {
  dispatchedEmails: DispatchedEmailRecord[];
  unreadCount: number;
  isModalOpen: boolean;
  modalInitialBrand: 'restaurant' | 'coffee';
  modalInitialCategory: string;
  activePreviewEmail: DispatchedEmailRecord | null;
  openEmailModal: (brand?: 'restaurant' | 'coffee', category?: string, initialData?: any) => void;
  closeEmailModal: () => void;
  setActivePreviewEmail: (email: DispatchedEmailRecord | null) => void;
  sendPersonalizedEmail: (payload: PersonalizedEmailPayload) => Promise<{ success: boolean; record?: DispatchedEmailRecord; error?: string }>;
  markAsRead: (id: string) => void;
  deleteEmail: (id: string) => void;
  clearAllEmails: () => void;
}

const EmailDispatchContext = createContext<EmailDispatchContextType | undefined>(undefined);

const STORAGE_KEY = 'apex_dispatched_emails_v2';

const INITIAL_MOCK_EMAILS: DispatchedEmailRecord[] = [
  {
    id: 'dispatch-demo-01',
    dispatchId: 'APX-7742',
    brand: 'restaurant',
    recipientName: 'VIP Driver Lewis',
    recipientEmail: 'driver.lewis@apex.f1',
    subject: '🏁 VIP Table Confirmed: Welcome VIP Driver Lewis [APX-7742]',
    html: generatePersonalizedEmail({
      brand: 'restaurant',
      recipientName: 'VIP Driver Lewis',
      recipientEmail: 'driver.lewis@apex.f1',
      category: 'table_reservation',
      customDetails: {
        reservationId: 'APX-7742',
        guestsCount: 4,
        date: '2026-05-24',
        timeSlot: '20:00 Monaco GP Service',
        seatingArea: 'Trackside Grand Prix View',
        occasion: 'Grand Prix Race Celebration',
        specialRequests: 'Chilled Krug champagne upon arrival & 45-Day Dry-Aged Tomahawk pre-ordered'
      }
    }).html,
    text: generatePersonalizedEmail({
      brand: 'restaurant',
      recipientName: 'VIP Driver Lewis',
      recipientEmail: 'driver.lewis@apex.f1',
      category: 'table_reservation',
      customDetails: {
        reservationId: 'APX-7742',
        guestsCount: 4,
        date: '2026-05-24',
        timeSlot: '20:00 Monaco GP Service',
        seatingArea: 'Trackside Grand Prix View',
        occasion: 'Grand Prix Race Celebration'
      }
    }).text,
    previewSnippet: 'Your VIP Paddock Table for 4 guests on 2026-05-24 at 20:00 is locked in. Maître D notes inside.',
    senderName: "F1xRestaurant Maître D' Alessandro Rossi",
    senderEmail: 'hospitality@apexbrews.com',
    sentViaSmtp: false,
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    isRead: false,
    category: 'table_reservation'
  },
  {
    id: 'dispatch-demo-02',
    dispatchId: 'BREW-9901',
    brand: 'coffee',
    recipientName: 'Driver Max',
    recipientEmail: 'driver.max@apex.f1',
    subject: '⚡ APEX Fueling Telemetry: Custom Formula for Driver Max [BREW-9901]',
    html: generatePersonalizedEmail({
      brand: 'coffee',
      recipientName: 'Driver Max',
      recipientEmail: 'driver.max@apex.f1',
      category: 'race_engineer_formula',
      customDetails: {
        dispatchCode: 'BREW-9901',
        blendName: 'Pole Position High-Octane Nitro Espresso',
        roastLevel: 'French Dark Roast (218°C)',
        caffeineScore: '215mg / 100ml [Maximum Output]',
        flavorNotes: ['Dark Belgian Chocolate', 'Smoked Oak', 'Caramelized Molasses', 'Roasted Hazelnut'],
        specialRequests: 'Tuned for early morning practice simulation runs'
      }
    }).html,
    text: generatePersonalizedEmail({
      brand: 'coffee',
      recipientName: 'Driver Max',
      recipientEmail: 'driver.max@apex.f1',
      category: 'race_engineer_formula',
      customDetails: {
        dispatchCode: 'BREW-9901',
        blendName: 'Pole Position High-Octane Nitro Espresso',
        roastLevel: 'French Dark Roast (218°C)',
        caffeineScore: '215mg / 100ml [Maximum Output]'
      }
    }).text,
    previewSnippet: 'Your custom coffee roast profile [Pole Position High-Octane] has cleared extraction calibration.',
    senderName: 'Chief Race Engineer Marcus Vance',
    senderEmail: 'race-engineer@apexbrews.com',
    sentViaSmtp: false,
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    isRead: true,
    category: 'race_engineer_formula'
  }
];

export const EmailDispatchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dispatchedEmails, setDispatchedEmails] = useState<DispatchedEmailRecord[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalInitialBrand, setModalInitialBrand] = useState<'restaurant' | 'coffee'>('restaurant');
  const [modalInitialCategory, setModalInitialCategory] = useState<string>('table_reservation');
  const [activePreviewEmail, setActivePreviewEmail] = useState<DispatchedEmailRecord | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setDispatchedEmails(parsed);
          return;
        }
      }
      // Default to initial mock emails
      setDispatchedEmails(INITIAL_MOCK_EMAILS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_MOCK_EMAILS));
    } catch (e) {
      console.warn('Failed to parse dispatched emails from storage:', e);
      setDispatchedEmails(INITIAL_MOCK_EMAILS);
    }
  }, []);

  const saveEmails = (emails: DispatchedEmailRecord[]) => {
    setDispatchedEmails(emails);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(emails));
    } catch (e) {
      console.error('Failed to persist dispatched emails:', e);
    }
  };

  const openEmailModal = (
    brand: 'restaurant' | 'coffee' = 'restaurant', 
    category: string = 'general_inquiry',
    initialData?: any
  ) => {
    setModalInitialBrand(brand);
    setModalInitialCategory(category);
    setIsModalOpen(true);
  };

  const closeEmailModal = () => {
    setIsModalOpen(false);
  };

  const sendPersonalizedEmail = async (payload: PersonalizedEmailPayload) => {
    try {
      // 1. Call API
      const res = await fetch('/api/email/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      let resData;
      if (res.ok) {
        resData = await res.json();
      } else {
        // Fallback to client-side generator if offline
        const localGenerated = generatePersonalizedEmail(payload);
        resData = {
          success: true,
          dispatchId: localGenerated.dispatchId,
          brand: payload.brand,
          recipientName: payload.recipientName,
          recipientEmail: payload.recipientEmail,
          subject: localGenerated.subject,
          html: localGenerated.html,
          text: localGenerated.text,
          previewSnippet: localGenerated.previewSnippet,
          senderName: localGenerated.senderName,
          senderEmail: localGenerated.senderEmail,
          sentViaSmtp: false,
          timestamp: new Date().toISOString(),
        };
      }

      const newRecord: DispatchedEmailRecord = {
        id: `dispatch-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        dispatchId: resData.dispatchId || `APX-${Math.floor(1000 + Math.random() * 9000)}`,
        brand: payload.brand,
        recipientName: payload.recipientName,
        recipientEmail: payload.recipientEmail,
        subject: resData.subject,
        html: resData.html,
        text: resData.text,
        previewSnippet: resData.previewSnippet || 'Personalized transmission from APEX Hospitality',
        senderName: resData.senderName,
        senderEmail: resData.senderEmail,
        sentViaSmtp: Boolean(resData.sentViaSmtp),
        timestamp: resData.timestamp || new Date().toISOString(),
        isRead: false,
        category: payload.category,
        customDetails: payload.customDetails,
      };

      const updated = [newRecord, ...dispatchedEmails];
      saveEmails(updated);
      setActivePreviewEmail(newRecord);

      return { success: true, record: newRecord };
    } catch (err: any) {
      console.error('Failed to send personalized email:', err);
      // Client-side fallback so user is never blocked
      const localGenerated = generatePersonalizedEmail(payload);
      const newRecord: DispatchedEmailRecord = {
        id: `dispatch-${Date.now()}`,
        dispatchId: localGenerated.dispatchId,
        brand: payload.brand,
        recipientName: payload.recipientName,
        recipientEmail: payload.recipientEmail,
        subject: localGenerated.subject,
        html: localGenerated.html,
        text: localGenerated.text,
        previewSnippet: localGenerated.previewSnippet,
        senderName: localGenerated.senderName,
        senderEmail: localGenerated.senderEmail,
        sentViaSmtp: false,
        timestamp: new Date().toISOString(),
        isRead: false,
        category: payload.category,
        customDetails: payload.customDetails,
      };

      const updated = [newRecord, ...dispatchedEmails];
      saveEmails(updated);
      setActivePreviewEmail(newRecord);

      return { success: true, record: newRecord };
    }
  };

  const markAsRead = (id: string) => {
    const updated = dispatchedEmails.map(e => e.id === id ? { ...e, isRead: true } : e);
    saveEmails(updated);
  };

  const deleteEmail = (id: string) => {
    const updated = dispatchedEmails.filter(e => e.id !== id);
    saveEmails(updated);
    if (activePreviewEmail?.id === id) {
      setActivePreviewEmail(updated[0] || null);
    }
  };

  const clearAllEmails = () => {
    saveEmails([]);
    setActivePreviewEmail(null);
  };

  const unreadCount = dispatchedEmails.filter(e => !e.isRead).length;

  return (
    <EmailDispatchContext.Provider
      value={{
        dispatchedEmails,
        unreadCount,
        isModalOpen,
        modalInitialBrand,
        modalInitialCategory,
        activePreviewEmail,
        openEmailModal,
        closeEmailModal,
        setActivePreviewEmail,
        sendPersonalizedEmail,
        markAsRead,
        deleteEmail,
        clearAllEmails,
      }}
    >
      {children}
    </EmailDispatchContext.Provider>
  );
};

export const useEmailDispatch = () => {
  const context = useContext(EmailDispatchContext);
  if (!context) {
    throw new Error('useEmailDispatch must be used within an EmailDispatchProvider');
  }
  return context;
};
