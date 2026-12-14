'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Crown,
  Gamepad2,
  ListPlus,
  QrCode,
  ShoppingBag,
  Sparkles,
  Sun,
  Trophy,
  Users,
} from 'lucide-react';
import { useLocation } from '@/context/LocationContext';
import { useAuth } from '@/context/AuthContext';
import { usePwa } from '@/context/PwaContext';
import { resilientFetch } from '@/lib/networkClient';
import { getRuntimeOrigin } from '@/lib/siteConfig';
import FloorPlanMap, { FloorTableItem, ZONE_LABELS } from '@/components/FloorPlanMap';

const TIME_SLOTS = [
  '09:00',
  '10:30',
  '12:00',
  '13:30',
  '15:00',
  '16:30',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
];

const BOOKING_TYPES = [
  { id: 'STANDARD', label: 'Standard Dining', icon: CalendarCheck },
  { id: 'VIP', label: 'VIP Suite', icon: Crown },
  { id: 'SIMULATOR', label: 'Racing Simulator', icon: Gamepad2 },
  { id: 'GROUP', label: 'Group (6–20p)', icon: Users },
  { id: 'EVENT', label: 'Event Table', icon: Trophy },
] as const;

export default function ReservationsPage() {
  const { locations, activeLocation, activeLocationId, setActiveLocationId } = useLocation();
  const { user, refreshUser } = useAuth();
  const { networkEpoch, beginCriticalFlow, endCriticalFlow } = usePwa();

  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('19:00');
  const [durationMin, setDurationMin] = useState(90);
  const [guests, setGuests] = useState(2);
  const [preferredZone, setPreferredZone] = useState<string>('ALL');
  const [bookingType, setBookingType] = useState<'STANDARD' | 'VIP' | 'SIMULATOR' | 'GROUP' | 'EVENT'>('STANDARD');
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');

  const [tables, setTables] = useState<FloorTableItem[]>([]);
  const [recommendedTableId, setRecommendedTableId] = useState<string | null>(null);
  const [recommendedReason, setRecommendedReason] = useState<string | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [loadingFloor, setLoadingFloor] = useState(true);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedReservation, setConfirmedReservation] = useState<any | null>(null);

  // Waiting list state
  const [showWaitlistForm, setShowWaitlistForm] = useState(false);
  const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);
  const [waitlistConfirmed, setWaitlistConfirmed] = useState<any | null>(null);

  // Protect active table reservation entry/submission from automatic PWA update reloads
  useEffect(() => {
    const isEnteringGuestDetails =
      Boolean(selectedTableId) &&
      !confirmedReservation &&
      (customerName.trim().length > 0 || customerPhone.trim().length > 0);
    if (submitting || waitlistSubmitting || isEnteringGuestDetails) {
      beginCriticalFlow('reservation', submitting ? 'Submitting Reservation' : 'Active Table Booking');
    } else {
      endCriticalFlow('reservation');
    }
    return () => {
      endCriticalFlow('reservation');
    };
  }, [
    submitting,
    waitlistSubmitting,
    selectedTableId,
    confirmedReservation,
    customerName,
    customerPhone,
    beginCriticalFlow,
    endCriticalFlow,
  ]);

  // Restore non-sensitive unsent reservation draft if reloaded / returning online
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('coffeexf1_reservation_draft_v1');
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft.date) setDate(draft.date);
      if (draft.startTime) setStartTime(draft.startTime);
      if (typeof draft.guests === 'number') setGuests(draft.guests);
      if (draft.bookingType) setBookingType(draft.bookingType);
      if (draft.customerName) setCustomerName((p) => p || draft.customerName);
      if (draft.customerEmail) setCustomerEmail((p) => p || draft.customerEmail);
      if (draft.customerPhone) setCustomerPhone((p) => p || draft.customerPhone);
      if (draft.specialRequests) setSpecialRequests(draft.specialRequests);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        'coffeexf1_reservation_draft_v1',
        JSON.stringify({
          date,
          startTime,
          guests,
          bookingType,
          customerName,
          customerEmail,
          customerPhone,
          specialRequests,
        })
      );
    } catch {
      // ignore
    }
  }, [date, startTime, guests, bookingType, customerName, customerEmail, customerPhone, specialRequests]);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName || '');
      setCustomerEmail((prev) => prev || user.email || '');
      setCustomerPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    if (activeLocation?.reservationDurationMin) {
      setDurationMin(activeLocation.reservationDurationMin);
    }
  }, [activeLocation?.id, activeLocation?.reservationDurationMin]);

  // Load upcoming events for EVENT table reservations
  useEffect(() => {
    if (!activeLocationId) return;
    fetch(`/api/v1/events?locationId=${activeLocationId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const list = d?.events || [];
        setEvents(list);
        if (list.length > 0 && !selectedEventId) {
          setSelectedEventId(list[0].id);
        }
      })
      .catch(() => {});
  }, [activeLocationId]);

  // Adjust zone & party defaults when switching bookingType
  const handleSelectBookingType = (nextType: typeof bookingType) => {
    setBookingType(nextType);
    if (nextType === 'VIP') {
      setPreferredZone('VIP_PADDOCK');
    } else if (nextType === 'SIMULATOR') {
      setPreferredZone('SIMULATOR_BAY');
    } else if (nextType === 'GROUP') {
      setPreferredZone('ALL');
      if (guests < 6) setGuests(6);
    } else if (nextType === 'EVENT') {
      setDurationMin(180);
    }
  };

  const fetchAvailability = useCallback(async () => {
    if (!activeLocationId) return;
    setLoadingFloor(true);
    try {
      const q = new URLSearchParams({
        locationId: activeLocationId,
        date,
        time: startTime,
        guests: String(guests),
        durationMin: String(durationMin),
        bookingType,
      });
      if (preferredZone !== 'ALL') {
        q.set('zone', preferredZone);
      }
      const res = await resilientFetch(`/api/v1/reservations?${q.toString()}`, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error('Availability lookup temporarily failed');
      }
      const data = await res.json();
      const loaded: FloorTableItem[] = data.tables || [];
      setTables(loaded);
      setRecommendedTableId(data.recommendedTableId || null);
      setRecommendedReason(data.recommendedReason || null);
      setError((prev) =>
        prev?.includes('weak connection') || prev?.includes('currently offline') ? null : prev
      );

      setSelectedTableId((prev) => {
        const stillValid = loaded.find((t) => t.id === prev && t.isAvailable);
        if (stillValid) return stillValid.id;
        if (data.recommendedTableId) return data.recommendedTableId;
        const firstOpen = loaded.find((t) => t.isAvailable);
        return firstOpen ? firstOpen.id : null;
      });
    } catch {
      setError(
        'Weak connection while loading live table availability. Automatically retrying when Wi-Fi or mobile data stabilizes.'
      );
    } finally {
      setLoadingFloor(false);
    }
  }, [activeLocationId, date, startTime, guests, durationMin, preferredZone, bookingType]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability, networkEpoch]);

  const filteredListTables = useMemo(() => {
    if (preferredZone === 'ALL') return tables;
    return tables.filter((t) => t.zone === preferredZone);
  }, [tables, preferredZone]);

  const availableInFilterCount = useMemo(
    () => filteredListTables.filter((t) => t.isAvailable).length,
    [filteredListTables]
  );

  const selectedTable = tables.find((t) => t.id === selectedTableId) || null;
  const recommendedTable = tables.find((t) => t.id === recommendedTableId) || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError(
        'You are currently offline. An active internet connection is required — your reservation was NOT submitted.'
      );
      return;
    }
    if (!selectedTableId) {
      setError('No available table selected. Please choose an available table or join the Waiting List.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: activeLocationId,
          tableId: selectedTableId,
          date,
          startTime,
          durationMin,
          guests,
          bookingType,
          eventId: bookingType === 'EVENT' && selectedEventId ? selectedEventId : undefined,
          customerName,
          customerEmail,
          customerPhone,
          specialRequests: specialRequests || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not confirm reservation.');
        await fetchAvailability();
      } else {
        setConfirmedReservation(data.reservation);
        try {
          sessionStorage.removeItem('coffeexf1_reservation_draft_v1');
        } catch {
          // ignore
        }
        if (user) await refreshUser();
        await fetchAvailability();
      }
    } catch {
      setError(
        'Connection lost while booking table. Your reservation was NOT submitted — please reconnect and retry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError(
        'You are currently offline. An active internet connection is required — you were NOT added to the waiting list.'
      );
      return;
    }
    if (!customerName || !customerEmail || !customerPhone) {
      setError('Please enter your full name, email, and phone number to join the waiting list.');
      return;
    }

    setWaitlistSubmitting(true);
    try {
      const res = await fetch('/api/v1/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: activeLocationId,
          customerName,
          customerEmail,
          customerPhone,
          guests,
          preferredZone: preferredZone === 'ALL' ? 'ANY' : preferredZone,
          requestedDate: date,
          requestedTime: startTime,
          notes: specialRequests || `${bookingType} booking request`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not join waiting list.');
      } else {
        setWaitlistConfirmed(data.entry);
        setShowWaitlistForm(false);
        if (user) await refreshUser();
      }
    } catch {
      setError(
        'Connection lost while joining waiting list. Your request was NOT submitted — please reconnect and retry.'
      );
    } finally {
      setWaitlistSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-racing-red">
              INTERACTIVE FLOOR PLAN • AUTO RECOMMENDATIONS • VIP • SIMULATORS • WAITING LIST
            </span>
            <h1 className="font-orbitron text-3xl sm:text-5xl font-black uppercase mt-1">
              Premium Table Reservations
            </h1>
            <p className="text-sm text-white/65 max-w-2xl mt-2">
              Select window panorama tables, interior grandstand booths, pit-wall terrace seating, racing simulator pods, VIP suites, group bookings, or live race event tables.
            </p>
          </div>
          {user && (
            <Link
              href="/account"
              className="text-xs font-orbitron uppercase tracking-wider text-racing-red hover:underline"
            >
              View My Reservation &amp; Waitlist History →
            </Link>
          )}
        </header>

        {/* Confirmed Reservation Banner */}
        {confirmedReservation && (
          <section
            role="status"
            className="rounded-3xl bg-emerald-950/40 border border-emerald-500/50 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-emerald-300 font-orbitron text-xs font-bold uppercase tracking-widest">
                <CheckCircle2 size={16} />
                <span>Reservation Confirmed • Conflict-Protected Slot Locked</span>
              </div>
              <h2 className="font-orbitron text-2xl font-black uppercase text-white">
                Code {confirmedReservation.reservationCode} — Table {confirmedReservation.table?.code}
              </h2>
              <p className="text-xs sm:text-sm text-white/75">
                {confirmedReservation.location?.name} • {confirmedReservation.date} ({confirmedReservation.startTime} – {confirmedReservation.endTime}) • {confirmedReservation.guests} guests • Type:{' '}
                <strong className="text-white">{confirmedReservation.bookingType || 'STANDARD'}</strong> • Status:{' '}
                <strong className="text-emerald-300">{confirmedReservation.status}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href={`/order-ahead?mode=DINE_IN&reservationId=${confirmedReservation.id}&tableId=${confirmedReservation.tableId}`}
                className="px-5 py-3.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-wider inline-flex items-center gap-2"
              >
                <ShoppingBag size={15} />
                <span>Pre-Order Food to This Table</span>
              </Link>
              <button
                type="button"
                onClick={() => setConfirmedReservation(null)}
                className="px-4 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-orbitron uppercase cursor-pointer"
              >
                Book Another
              </button>
            </div>
          </section>
        )}

        {/* Confirmed Waitlist Banner */}
        {waitlistConfirmed && (
          <section
            role="status"
            className="rounded-3xl bg-amber-950/40 border border-amber-500/50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <div className="font-orbitron text-xs font-bold uppercase text-amber-300">
                Priority Waiting List Confirmed — {waitlistConfirmed.waitlistCode}
              </div>
              <p className="text-xs text-white/75 mt-1">
                We&apos;ve registered {waitlistConfirmed.customerName} ({waitlistConfirmed.guests} guests) for {waitlistConfirmed.requestedDate} at {waitlistConfirmed.requestedTime}. You&apos;ll receive an instant notification as soon as a matching table opens.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setWaitlistConfirmed(null)}
              className="px-4 py-2 rounded-xl bg-white/10 text-xs font-orbitron uppercase cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </section>
        )}

        {/* Booking Experience Mode Pills */}
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Reservation experience mode">
            {BOOKING_TYPES.map((bt) => {
              const active = bookingType === bt.id;
              return (
                <button
                  key={bt.id}
                  type="button"
                  onClick={() => handleSelectBookingType(bt.id)}
                  className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-all ${
                    active
                      ? 'bg-racing-red text-white shadow-[0_0_20px_rgba(225,6,0,0.3)]'
                      : 'bg-zinc-900 border border-white/10 text-white/70 hover:text-white'
                  }`}
                >
                  <bt.icon size={14} />
                  <span>{bt.label}</span>
                </button>
              );
            })}
          </div>

          {bookingType === 'EVENT' && events.length > 0 && (
            <div className="rounded-2xl bg-zinc-900/90 border border-racing-red/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                <span className="font-orbitron font-bold uppercase text-racing-red">
                  Link Table Reservation to Hosted Racing Event
                </span>
                <p className="text-white/60 mt-0.5">
                  Lock your private floor-plan table during an official watch party or tasting evening.
                </p>
              </div>
              <select
                aria-label="Select racing event"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-black/70 border border-white/15 text-xs text-white"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({new Date(ev.eventDate).toLocaleDateString('ro-RO')})
                  </option>
                ))}
              </select>
            </div>
          )}
        </section>

        {/* Controls Bar: Location, Date, Time, Guests, Duration, Zone */}
        <section className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div>
            <label htmlFor="res-location" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
              1. Location
            </label>
            <select
              id="res-location"
              value={activeLocationId}
              onChange={(e) => setActiveLocationId(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.shortName} ({loc.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="res-date" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
              2. Date
            </label>
            <input
              id="res-date"
              type="date"
              min={new Date().toISOString().split('T')[0]}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="res-time" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
              3. Arrival Time
            </label>
            <select
              id="res-time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="res-guests" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
              4. Party Size
            </label>
            <select
              id="res-guests"
              value={guests}
              onChange={(e) => {
                const count = Number(e.target.value);
                setGuests(count);
                if (count >= 8 && bookingType === 'STANDARD') {
                  setBookingType('GROUP');
                }
              }}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 16, 20].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Guest' : 'Guests'} {n >= 8 ? '(Group)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="res-zone" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
              5. Seating Zone
            </label>
            <select
              id="res-zone"
              value={preferredZone}
              onChange={(e) => setPreferredZone(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            >
              <option value="ALL">All Zones (Best Match)</option>
              <option value="WINDOW_PANORAMA">Window Panorama</option>
              <option value="INTERIOR_LOUNGE">Interior Lounge</option>
              <option value="PITWALL_TERRACE">Pit-Wall Terrace</option>
              <option value="SIMULATOR_BAY">Racing Simulators</option>
              <option value="VIP_PADDOCK">VIP Paddock Suite</option>
            </select>
          </div>

          <div>
            <label htmlFor="res-duration" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
              6. Duration
            </label>
            <select
              id="res-duration"
              value={durationMin}
              onChange={(e) => setDurationMin(Number(e.target.value))}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
            >
              <option value={60}>60 min (Coffee / Sim)</option>
              <option value={90}>90 min (Standard)</option>
              <option value={120}>120 min (Bistro Dining)</option>
              <option value={180}>180 min (Race Event / VIP)</option>
            </select>
          </div>
        </section>

        {/* Main Split: Interactive Floor Plan + Guest Confirmation / Waitlist Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-7 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-orbitron text-base font-bold uppercase">
                7. Interactive Floor Plan — {activeLocation?.shortName}
              </h2>
              <span className="text-xs font-mono text-emerald-400">
                {availableInFilterCount} matching table(s) available
              </span>
            </div>

            {/* Automatic Table Recommendation Card */}
            {recommendedTable && recommendedTable.isAvailable && (
              <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Sparkles size={17} className="text-cyan-300 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-orbitron text-xs font-bold uppercase text-cyan-200">
                      Recommended for You: Table {recommendedTable.code} ({recommendedTable.name})
                    </div>
                    <p className="text-[11px] text-white/70 mt-0.5">
                      {recommendedReason || `Optimal capacity (${recommendedTable.capacity} seats) in ${ZONE_LABELS[recommendedTable.zone] || recommendedTable.zone}.`}
                    </p>
                  </div>
                </div>
                {selectedTableId !== recommendedTable.id && (
                  <button
                    type="button"
                    onClick={() => setSelectedTableId(recommendedTable.id)}
                    className="px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black font-orbitron text-[11px] font-black uppercase shrink-0 cursor-pointer"
                  >
                    Select {recommendedTable.code}
                  </button>
                )}
              </div>
            )}

            {loadingFloor ? (
              <div className="h-[460px] rounded-3xl bg-black/50 animate-pulse" />
            ) : (
              <FloorPlanMap
                tables={tables}
                selectedTableId={selectedTableId}
                onSelectTable={(t) => {
                  setSelectedTableId(t.id);
                  setShowWaitlistForm(false);
                }}
              />
            )}

            {/* Accessible Table List Cards below Floor Plan */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
              {filteredListTables.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  disabled={!t.isAvailable}
                  onClick={() => {
                    setSelectedTableId(t.id);
                    setShowWaitlistForm(false);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    selectedTableId === t.id
                      ? 'bg-racing-red/20 border-racing-red text-white cursor-pointer'
                      : t.isRecommended && t.isAvailable
                      ? 'bg-cyan-500/15 border-cyan-400/50 text-white cursor-pointer'
                      : t.isAvailable
                      ? 'bg-black/40 border-white/10 hover:border-white/30 text-white/80 cursor-pointer'
                      : 'bg-black/20 border-white/5 text-white/35 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between font-orbitron text-xs font-bold">
                    <span className="flex items-center gap-1">
                      {t.isWindow && <Sun size={11} className="text-sky-300" />}
                      {t.hasSimulator && <Gamepad2 size={11} className="text-cyan-300" />}
                      {t.isVip && <Crown size={11} className="text-amber-300" />}
                      {t.code}
                    </span>
                    <span className="font-mono text-[10px]">{t.capacity}p</span>
                  </div>
                  <div className="text-[11px] truncate mt-0.5">{t.name}</div>
                  <div className="text-[10px] text-white/45 truncate">
                    {ZONE_LABELS[t.zone] || t.zone}
                  </div>
                  {t.unavailableReason && (
                    <div className="text-[10px] text-amber-300/80 truncate mt-0.5">
                      {t.unavailableReason}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* Right Column: Guest Details Confirmation OR Waiting List */}
          <div className="lg:col-span-5 rounded-3xl bg-zinc-900/90 border border-white/10 p-6 sm:p-8 space-y-5 sticky top-28">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div>
                <span className="font-mono text-[11px] uppercase text-racing-red">
                  {showWaitlistForm || availableInFilterCount === 0
                    ? 'PRIORITY WAITING LIST'
                    : `${bookingType} RESERVATION`}
                </span>
                <h2 className="font-orbitron text-xl font-bold uppercase mt-0.5">
                  {showWaitlistForm || availableInFilterCount === 0
                    ? 'Join Live Waiting List'
                    : selectedTable
                    ? `Table ${selectedTable.code} — ${selectedTable.name}`
                    : 'Select an Available Table'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowWaitlistForm((prev) => !prev)}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-orbitron uppercase inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <ListPlus size={13} className="text-racing-red" />
                <span>{showWaitlistForm ? 'Back to Booking' : 'Waitlist'}</span>
              </button>
            </div>

            {selectedTable && !showWaitlistForm && availableInFilterCount > 0 && (
              <div className="space-y-3">
                <p className="text-xs text-white/60 font-mono">
                  {date} at {startTime} ({durationMin} min) • {guests} guest(s) •{' '}
                  {ZONE_LABELS[selectedTable.zone] || selectedTable.zone}
                </p>

                {/* Direct Table QR Ordering Card */}
                <div className="p-3.5 rounded-2xl bg-black/55 border border-white/10 flex items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-amber-300">
                      <QrCode size={12} className="text-racing-red" />
                      <span>Table {selectedTable.code} QR Menu Pass</span>
                    </div>
                    <p className="text-[11px] text-white/65 leading-snug">
                      Already seated at Table {selectedTable.code}? Scan or open the table QR menu to order directly to your table.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link
                        href={`/menu?location=${encodeURIComponent(activeLocation?.slug || '')}&table=${encodeURIComponent(selectedTable.code)}`}
                        className="text-[11px] font-orbitron font-bold uppercase text-racing-red hover:underline"
                      >
                        Order from Table {selectedTable.code} →
                      </Link>
                      <Link
                        href={`/order?table=${encodeURIComponent(selectedTable.code)}`}
                        className="text-[11px] font-mono text-white/55 hover:text-white"
                      >
                        Table Order Status
                      </Link>
                    </div>
                  </div>
                  <div className="p-1.5 rounded-xl bg-white shrink-0" title={`Table ${selectedTable.code} QR Code`}>
                    <QRCodeSVG
                      value={`${getRuntimeOrigin()}/menu?location=${encodeURIComponent(activeLocation?.slug || 'constanta-flagship')}&table=${encodeURIComponent(selectedTable.code)}`}
                      size={58}
                      level="M"
                    />
                  </div>
                </div>
              </div>
            )}

            {availableInFilterCount === 0 && !showWaitlistForm && (
              <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2">
                <Clock size={15} className="shrink-0 mt-0.5" />
                <span>
                  All tables matching {guests} guests in this zone/slot are currently booked or too small. Join our Priority Waiting List below or try another time/zone.
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs flex items-start gap-2"
              >
                <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form
              onSubmit={
                showWaitlistForm || availableInFilterCount === 0 ? handleJoinWaitlist : handleSubmit
              }
              className="space-y-4"
            >
              <div>
                <label htmlFor="res-name" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Full Name *
                </label>
                <input
                  id="res-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                />
              </div>

              <div>
                <label htmlFor="res-email" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Email Address *
                </label>
                <input
                  id="res-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                />
              </div>

              <div>
                <label htmlFor="res-phone" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Phone Number *
                </label>
                <input
                  id="res-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+40 744 000 000"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                />
              </div>

              <div>
                <label htmlFor="res-req" className="block text-xs font-semibold uppercase text-white/80 mb-1.5">
                  Special Requests / Notes (Optional)
                </label>
                <textarea
                  id="res-req"
                  rows={3}
                  maxLength={400}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Window sunset view, simulator telemetry setup, group birthday platter, allergies..."
                  className="w-full px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white"
                />
              </div>

              {showWaitlistForm || availableInFilterCount === 0 ? (
                <button
                  type="submit"
                  disabled={waitlistSubmitting}
                  className="w-full min-h-[52px] py-4 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ListPlus size={16} />
                  <span>
                    {waitlistSubmitting ? 'Registering on Waitlist...' : 'Join Priority Waiting List'}
                  </span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || !selectedTableId}
                  className="w-full min-h-[52px] py-4 px-6 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-50 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_24px_rgba(225,6,0,0.35)]"
                >
                  <CalendarCheck size={16} />
                  <span>{submitting ? 'Confirming Reservation...' : 'Confirm Table Reservation'}</span>
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
