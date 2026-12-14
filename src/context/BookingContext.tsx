'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';

export interface BookingDiscussionMessage {
  id: string;
  sender: 'customer' | 'concierge';
  text: string;
  timestamp: string;
}

export interface Booking {
  id: string;
  tableId: string;
  userId: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  guestsCount: number;
  date: string;
  timeSlot: string;
  seatingArea: string;
  occasion?: string;
  specialRequests?: string;
  preOrderItems?: string[];
  discussionHistory: BookingDiscussionMessage[];
  status: 'Confirmed' | 'Modified' | 'Cancelled';
  createdAt: string;
}

interface BookingContextType {
  bookings: Booking[];
  bookTable: (details: {
    tableId: string;
    guestName: string;
    guestPhone: string;
    guestEmail: string;
    guestsCount: number;
    date: string;
    timeSlot: string;
    seatingArea: string;
    occasion?: string;
    specialRequests?: string;
    preOrderItems?: string[];
    initialDiscussion?: string;
  }) => string;
  modifyBooking: (id: string, updates: Partial<Booking>) => boolean;
  addDiscussionMessage: (id: string, text: string) => void;
  cancelBooking: (id: string) => boolean;
  isTableBooked: (tableId: string, date: string, timeSlot: string, excludeId?: string) => boolean;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export function BookingProvider({ children }: { children: ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    const saved = localStorage.getItem('apex_table_bookings_v2');
    if (saved) {
      try {
        setBookings(JSON.parse(saved));
      } catch (e) {
        console.error("Error parsing bookings from localStorage");
      }
    } else {
      // Sample mock reservation if empty so user can test modification immediately
      const initialSample: Booking = {
        id: 'APX-7742',
        tableId: 'PADDOCK-VIP-01',
        userId: 'demo-user',
        guestName: 'Alex Hamilton',
        guestPhone: '+1 (555) 234-5678',
        guestEmail: 'driver@apexbrews.com',
        guestsCount: 4,
        date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
        timeSlot: '19:30',
        seatingArea: 'Trackside Grand Prix View',
        occasion: 'Birthday Celebration',
        specialRequests: 'Window table with telemetry HUD view. Halal and nut allergy for 1 guest.',
        discussionHistory: [
          {
            id: 'msg_1',
            sender: 'customer',
            text: 'Hello, we would love a table with a clear view of the telemetry big screen if possible!',
            timestamp: 'Yesterday at 18:20'
          },
          {
            id: 'msg_2',
            sender: 'concierge',
            text: 'Greetings Alex! Table PADDOCK-VIP-01 has been locked with direct line-of-sight to the timing board and complimentary birthday dessert prepared.',
            timestamp: 'Yesterday at 18:24'
          }
        ],
        status: 'Confirmed',
        createdAt: new Date().toISOString()
      };
      setBookings([initialSample]);
    }
  }, []);

  useEffect(() => {
    if (bookings.length > 0) {
      localStorage.setItem('apex_table_bookings_v2', JSON.stringify(bookings));
    }
  }, [bookings]);

  const bookTable = (details: {
    tableId: string;
    guestName: string;
    guestPhone: string;
    guestEmail: string;
    guestsCount: number;
    date: string;
    timeSlot: string;
    seatingArea: string;
    occasion?: string;
    specialRequests?: string;
    preOrderItems?: string[];
    initialDiscussion?: string;
  }): string => {
    const bookingCode = `APX-${Math.floor(1000 + Math.random() * 9000)}`;
    const initialMsgs: BookingDiscussionMessage[] = [];

    if (details.initialDiscussion && details.initialDiscussion.trim()) {
      initialMsgs.push({
        id: `msg_${Date.now()}`,
        sender: 'customer',
        text: details.initialDiscussion.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });

      initialMsgs.push({
        id: `msg_${Date.now() + 1}`,
        sender: 'concierge',
        text: `Thank you ${details.guestName.split(' ')[0]}! Our Maître D' has received your custom arrangement note and flagged it for table prep.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    }

    const newBooking: Booking = {
      id: bookingCode,
      tableId: details.tableId,
      userId: user?.id || 'guest',
      guestName: details.guestName || 'VIP Guest',
      guestPhone: details.guestPhone || '',
      guestEmail: details.guestEmail || '',
      guestsCount: details.guestsCount || 2,
      date: details.date,
      timeSlot: details.timeSlot,
      seatingArea: details.seatingArea || 'Trackside Grand Prix View',
      occasion: details.occasion || 'Casual Dining',
      specialRequests: details.specialRequests || '',
      preOrderItems: details.preOrderItems || [],
      discussionHistory: initialMsgs,
      status: 'Confirmed',
      createdAt: new Date().toISOString()
    };

    setBookings((prev) => [newBooking, ...prev]);
    return bookingCode;
  };

  const modifyBooking = (id: string, updates: Partial<Booking>): boolean => {
    let found = false;
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id.toUpperCase() === id.toUpperCase()) {
          found = true;
          return {
            ...b,
            ...updates,
            status: 'Modified'
          };
        }
        return b;
      })
    );
    return found;
  };

  const addDiscussionMessage = (id: string, text: string) => {
    if (!text.trim()) return;
    const userMsg: BookingDiscussionMessage = {
      id: `msg_${Date.now()}`,
      sender: 'customer',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setBookings((prev) =>
      prev.map((b) => {
        if (b.id.toUpperCase() === id.toUpperCase()) {
          return {
            ...b,
            discussionHistory: [...(b.discussionHistory || []), userMsg]
          };
        }
        return b;
      })
    );

    // Concierge automatic polite confirmation response
    setTimeout(() => {
      const conciergeReply: BookingDiscussionMessage = {
        id: `msg_c_${Date.now()}`,
        sender: 'concierge',
        text: `Maître D' confirmed: "We have updated your reservation notes with: '${text.slice(0, 80)}${text.length > 80 ? '...' : ''}'. Looking forward to welcoming your party!"`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setBookings((prev) =>
        prev.map((b) => {
          if (b.id.toUpperCase() === id.toUpperCase()) {
            return {
              ...b,
              discussionHistory: [...(b.discussionHistory || []), conciergeReply]
            };
          }
          return b;
        })
      );
    }, 1200);
  };

  const cancelBooking = (id: string): boolean => {
    let found = false;
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id.toUpperCase() === id.toUpperCase()) {
          found = true;
          return { ...b, status: 'Cancelled' };
        }
        return b;
      })
    );
    return found;
  };

  const isTableBooked = (tableId: string, date: string, timeSlot: string, excludeId?: string) => {
    return bookings.some(
      (b) =>
        b.tableId === tableId &&
        b.date === date &&
        b.timeSlot === timeSlot &&
        b.status !== 'Cancelled' &&
        (!excludeId || b.id.toUpperCase() !== excludeId.toUpperCase())
    );
  };

  return (
    <BookingContext.Provider
      value={{
        bookings,
        bookTable,
        modifyBooking,
        addDiscussionMessage,
        cancelBooking,
        isTableBooked
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (context === undefined) {
    throw new Error('useBooking must be used within a BookingProvider');
  }
  return context;
}
