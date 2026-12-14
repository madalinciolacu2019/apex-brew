'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBooking, Booking } from '@/context/BookingContext';
import { useSound } from '@/context/SoundContext';
import { useEmailDispatch } from '@/context/EmailDispatchContext';
import { useDriverLoyalty } from '@/context/DriverLoyaltyContext';
import { triggerHaptic } from '@/lib/haptics';
import { getRuntimeOrigin } from '@/lib/siteConfig';
import { 
  X, 
  Calendar, 
  Clock, 
  CheckCircle, 
  Users, 
  MessageSquare, 
  Send, 
  Sparkles, 
  Crown, 
  Utensils, 
  Phone, 
  Mail, 
  User, 
  Edit3, 
  Search, 
  Wine, 
  Check,
  AlertCircle,
  Plus,
  Minus,
  Download,
  QrCode
} from 'lucide-react';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableId: string | null;
  initialMode?: 'create' | 'modify';
  initialBookingId?: string;
}

export default function BookingModal({ 
  isOpen, 
  onClose, 
  tableId, 
  initialMode = 'create',
  initialBookingId 
}: BookingModalProps) {
  const { playSound } = useSound();
  const { bookings, bookTable, modifyBooking, addDiscussionMessage, cancelBooking, isTableBooked } = useBooking();
  const { sendPersonalizedEmail } = useEmailDispatch();
  const { openWalletModal } = useDriverLoyalty();

  // Mode: 'create' | 'modify'
  const [activeTab, setActiveTab] = useState<'create' | 'modify'>(initialMode);

  // ── New Booking State ──
  const [guestsCount, setGuestsCount] = useState<number>(2);
  const [date, setDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [time, setTime] = useState<string>('19:30');
  const [seatingArea, setSeatingArea] = useState<string>('Trackside Grand Prix View');
  const [occasion, setOccasion] = useState<string>('Casual Dining');
  const [guestName, setGuestName] = useState<string>('');
  const [guestPhone, setGuestPhone] = useState<string>('');
  const [guestEmail, setGuestEmail] = useState<string>('');
  const [specialRequests, setSpecialRequests] = useState<string>('');
  const [initialDiscussion, setInitialDiscussion] = useState<string>('');
  
  // Confirmation state
  const [confirmedBookingId, setConfirmedBookingId] = useState<string | null>(null);

  // ── Modify / Discuss State ──
  const [lookupQuery, setLookupQuery] = useState<string>(initialBookingId || '');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [modGuests, setModGuests] = useState<number>(2);
  const [modDate, setModDate] = useState<string>('');
  const [modTime, setModTime] = useState<string>('');
  const [modSeating, setModSeating] = useState<string>('');
  const [modOccasion, setModOccasion] = useState<string>('');
  const [chatMessage, setChatMessage] = useState<string>('');
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState<boolean>(false);

  useEffect(() => {
    if (initialBookingId) {
      const match = bookings.find(b => b.id.toUpperCase() === initialBookingId.toUpperCase());
      if (match) {
        setSelectedBooking(match);
        setLookupQuery(match.id);
        setModGuests(match.guestsCount);
        setModDate(match.date);
        setModTime(match.timeSlot);
        setModSeating(match.seatingArea);
        setModOccasion(match.occasion || 'Casual Dining');
      }
    } else if (bookings.length > 0 && !selectedBooking) {
      // Default to first booking for quick editing
      const first = bookings[0];
      setSelectedBooking(first);
      setLookupQuery(first.id);
      setModGuests(first.guestsCount);
      setModDate(first.date);
      setModTime(first.timeSlot);
      setModSeating(first.seatingArea);
      setModOccasion(first.occasion || 'Casual Dining');
    }
  }, [initialBookingId, bookings]);

  const seatingOptions = [
    { id: 'Trackside Grand Prix View', label: 'Trackside GP View', desc: 'Direct view of telemetry screens & circuit', icon: Sparkles },
    { id: 'Intimate Pit Wall Booth', label: 'Pit Wall Booth', desc: 'Sound-dampened carbon leather privacy alcove', icon: Crown },
    { id: 'Chef’s Counter Live Kitchen', label: 'Chef’s Counter', desc: 'Front-row view of binchotan grill & raw bar', icon: Utensils },
    { id: 'VIP Skybox Lounge', label: 'VIP Skybox Suite', desc: 'Private lounge with dedicated sommelier', icon: Wine },
  ];

  const occasions = [
    'Casual Dining',
    'Birthday Celebration',
    'Anniversary',
    'Business / Sponsor Dinner',
    'Grand Prix Qualifying Party',
    'Romantic Date'
  ];

  const handleLookupBooking = (query: string) => {
    setLookupQuery(query);
    const q = query.trim().toUpperCase();
    if (!q) return;
    const match = bookings.find(
      b => b.id.toUpperCase() === q || 
           b.guestEmail.toLowerCase().includes(query.toLowerCase()) || 
           b.guestPhone.includes(query)
    );
    if (match) {
      setSelectedBooking(match);
      setModGuests(match.guestsCount);
      setModDate(match.date);
      setModTime(match.timeSlot);
      setModSeating(match.seatingArea);
      setModOccasion(match.occasion || 'Casual Dining');
    }
  };

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      alert('Please provide your name for the reservation.');
      return;
    }

    const assignedTable = tableId || 'PADDOCK-VIP-TABLE';

    if (isTableBooked(assignedTable, date, time)) {
      alert('This specific table is already booked for this time slot. Please select an alternate slot or time.');
      return;
    }

    playSound('pit-stop');
    const newId = bookTable({
      tableId: assignedTable,
      guestName,
      guestPhone,
      guestEmail,
      guestsCount,
      date,
      timeSlot: time,
      seatingArea,
      occasion,
      specialRequests,
      initialDiscussion
    });

    setConfirmedBookingId(newId);

    // Automatically dispatch personalized F1xRestaurant email
    sendPersonalizedEmail({
      brand: 'restaurant',
      recipientName: guestName || 'VIP Driver',
      recipientEmail: guestEmail || 'guest.driver@apex.f1',
      category: 'table_reservation',
      customDetails: {
        reservationId: newId,
        guestsCount,
        date,
        timeSlot: time,
        seatingArea,
        occasion,
        specialRequests: specialRequests || initialDiscussion
      }
    });
  };

  const handleSaveModification = () => {
    if (!selectedBooking) return;
    playSound('gear-shift');
    modifyBooking(selectedBooking.id, {
      guestsCount: modGuests,
      date: modDate,
      timeSlot: modTime,
      seatingArea: modSeating,
      occasion: modOccasion
    });

    // Refresh selected booking from updated array
    const updated = bookings.find(b => b.id === selectedBooking.id);
    if (updated) {
      setSelectedBooking({
        ...updated,
        guestsCount: modGuests,
        date: modDate,
        timeSlot: modTime,
        seatingArea: modSeating,
        occasion: modOccasion,
        status: 'Modified'
      });
    }

    // Automatically dispatch updated email telemetry
    sendPersonalizedEmail({
      brand: 'restaurant',
      recipientName: selectedBooking.guestName || 'VIP Driver',
      recipientEmail: selectedBooking.guestEmail || 'guest.driver@apex.f1',
      subject: `🏎️ VIP Reservation Updated: ${selectedBooking.guestName} [${selectedBooking.id}]`,
      category: 'table_modification',
      customDetails: {
        reservationId: selectedBooking.id,
        guestsCount: modGuests,
        date: modDate,
        timeSlot: modTime,
        seatingArea: modSeating,
        occasion: modOccasion,
        specialRequests: 'Reservation telemetry updated by guest'
      }
    });

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim() || !selectedBooking) return;
    playSound('click');
    addDiscussionMessage(selectedBooking.id, chatMessage.trim());
    setChatMessage('');
  };

  const handleExportIcs = (bookingInfo: { id: string; guestName: string; date: string; timeSlot: string; seatingArea: string; guestsCount: number }) => {
    playSound('click');
    triggerHaptic('success');
    try {
      const [year, month, day] = bookingInfo.date.split('-').map(Number);
      const [hour, minute] = bookingInfo.timeSlot.split(':').map(Number);
      const startDate = new Date(Date.UTC(year, (month || 1) - 1, day || 1, hour || 19, minute || 0));
      const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

      const formatDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

      const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Apex Brews//F1xRestaurant Booking//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        `UID:booking-${bookingInfo.id}@apexbrews.com`,
        `DTSTAMP:${formatDate(new Date())}`,
        `DTSTART:${formatDate(startDate)}`,
        `DTEND:${formatDate(endDate)}`,
        `SUMMARY:🏎️ F1xRestaurant VIP Table: ${bookingInfo.id} (${bookingInfo.guestsCount} Guests)`,
        `DESCRIPTION:VIP Table Reservation at F1xRestaurant Paddock.\\nSeating Area: ${bookingInfo.seatingArea}\\nParty Size: ${bookingInfo.guestsCount} Guests\\nReservation Code: #${bookingInfo.id}\\nManage: ${getRuntimeOrigin()}/restaurant`,
        'LOCATION:APEX Bistro & Sim Lounge, Bd. Tomis nr. 65, Constanța',
        'STATUS:CONFIRMED',
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `F1xRestaurant_Reservation_${bookingInfo.id}.ics`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.warn('ICS generation fallback', e);
    }
  };

  const handleCancelReservation = () => {
    if (!selectedBooking) return;
    playSound('click');
    cancelBooking(selectedBooking.id);
    setShowCancelConfirm(false);
    setSelectedBooking({
      ...selectedBooking,
      status: 'Cancelled'
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 backdrop-blur-md"
            onClick={onClose}
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl glass rounded-3xl border border-amber-500/40 p-6 md:p-8 bg-[#0c0c14] shadow-[0_0_60px_rgba(245,158,11,0.25)] my-8 z-10"
          >
            {/* Top Close Button */}
            <button
              onClick={onClose}
              className="absolute top-5 right-5 text-white/50 hover:text-white p-2 rounded-full bg-black/60 border border-white/10 transition-colors z-20"
            >
              <X size={18} />
            </button>

            {/* ── HEADER TABS ── */}
            <div className="flex items-center gap-2 mb-6 border-b border-white/10 pb-4">
              <button
                onClick={() => { playSound('click'); setActiveTab('create'); setConfirmedBookingId(null); }}
                className={`flex-1 py-2.5 rounded-xl font-orbitron text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'create'
                    ? 'bg-amber-400 text-black shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                    : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
                }`}
              >
                <Calendar size={14} />
                <span>Reserve A Table</span>
              </button>

              <button
                onClick={() => { playSound('click'); setActiveTab('modify'); }}
                className={`flex-1 py-2.5 rounded-xl font-orbitron text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'modify'
                    ? 'bg-amber-400 text-black shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                    : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
                }`}
              >
                <Edit3 size={14} />
                <span>Modify & Discuss Booking</span>
                {bookings.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-black/30 text-[9px] font-mono">
                    {bookings.filter(b => b.status !== 'Cancelled').length}
                  </span>
                )}
              </button>
            </div>

            {/* ══════════════════════════════════════════════════════════════════ */}
            {/* ── TAB 1: CREATE NEW TABLE RESERVATION ── */}
            {/* ══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'create' && (
              <>
                {confirmedBookingId ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center py-8 space-y-5"
                  >
                    <div className="w-20 h-20 rounded-full bg-green-500/20 border border-green-500/40 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(34,197,94,0.3)]">
                      <CheckCircle size={44} className="text-green-400" />
                    </div>

                    <div>
                      <span className="text-xs font-orbitron font-bold text-amber-400 uppercase tracking-widest block mb-1">
                        PADDOCK VIP CONFIRMED
                      </span>
                      <h2 className="font-orbitron text-3xl font-black text-white uppercase italic">
                        Table Reserved!
                      </h2>
                    </div>

                    <div className="bg-black/60 border border-white/10 rounded-2xl p-5 max-w-md mx-auto text-left space-y-2 font-mono text-xs">
                      <div className="flex justify-between border-b border-white/10 pb-2">
                        <span className="text-white/40">Reservation ID:</span>
                        <span className="font-orbitron font-black text-amber-400">{confirmedBookingId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white/40">Party Size:</span>
                        <span className="text-white font-bold">{guestsCount} Guests</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white/40">Date & Slot:</span>
                        <span className="text-white font-bold">{date} • {time}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white/40">Seating Area:</span>
                        <span className="text-cyan-400 font-bold">{seatingArea}</span>
                      </div>
                      {guestName && (
                        <div className="flex justify-between">
                          <span className="text-white/40">Guest Name:</span>
                          <span className="text-white">{guestName}</span>
                        </div>
                      )}
                    </div>

                    <p className="text-white/40 text-xs font-mono max-w-sm mx-auto">
                      A concierge confirmation SMS & email have been dispatched. Need to adjust party size or discuss special requirements? Switch to the "Modify & Discuss" tab anytime.
                    </p>

                    {/* Quick Access Badges: ICS & Pass */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-md mx-auto pt-1">
                      <button
                        type="button"
                        onClick={() => handleExportIcs({
                          id: confirmedBookingId,
                          guestName: guestName || 'VIP Driver',
                          date,
                          timeSlot: time,
                          seatingArea,
                          guestsCount
                        })}
                        className="p-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 font-orbitron text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                      >
                        <Download size={13} />
                        <span>Add to Calendar (.ics)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          openWalletModal({
                            id: confirmedBookingId,
                            title: 'APEX BISTRO VIP TABLE PASS',
                            type: 'Table Dining',
                            bay: seatingArea,
                            time: `${date} @ ${time}`,
                            circuit: 'Circuit de Monaco Paddock',
                            guest: guestName || 'VIP Guest'
                          });
                        }}
                        className="p-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-orbitron text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                      >
                        <QrCode size={13} />
                        <span>Open Digital Pass</span>
                      </button>
                    </div>

                    <div className="flex gap-3 justify-center pt-2">
                      <button
                        onClick={() => {
                          setActiveTab('modify');
                          setLookupQuery(confirmedBookingId);
                        }}
                        className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-orbitron text-xs font-bold uppercase transition-all"
                      >
                        Discuss With Maître D'
                      </button>
                      <button
                        onClick={onClose}
                        className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-black font-orbitron text-xs font-black uppercase transition-all shadow-lg"
                      >
                        Done
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <form onSubmit={handleCreateBooking} className="space-y-6">
                    
                    {/* 1. NUMBER OF PEOPLE / PARTY SIZE */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-orbitron font-black text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                          <Users size={14} /> 1. Number of People ({guestsCount} Guests)
                        </label>
                        <span className="text-[10px] font-mono text-white/50 bg-white/5 px-2.5 py-1 rounded-full border border-white/5">
                          {guestsCount <= 2 ? 'Intimate Table' : guestsCount <= 4 ? 'Race Crew Table' : guestsCount <= 8 ? 'VIP Paddock Lounge' : 'Grand Prix Gala Group'}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Interactive Plus / Minus Stepper */}
                        <div className="flex items-center bg-black/60 border border-white/10 rounded-2xl p-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => { playSound('click'); setGuestsCount(Math.max(1, guestsCount - 1)); }}
                            className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/15 text-white flex items-center justify-center transition-colors active:scale-95"
                          >
                            <Minus size={16} />
                          </button>
                          <span className="w-16 text-center font-orbitron font-black text-lg text-white">
                            {guestsCount}
                          </span>
                          <button
                            type="button"
                            onClick={() => { playSound('click'); setGuestsCount(Math.min(20, guestsCount + 1)); }}
                            className="w-10 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-black flex items-center justify-center font-bold transition-colors active:scale-95"
                          >
                            <Plus size={16} />
                          </button>
                        </div>

                        {/* Quick Presets */}
                        <div className="flex flex-wrap gap-1.5 flex-1">
                          {[1, 2, 4, 6, 8, 12].map((num) => (
                            <button
                              key={num}
                              type="button"
                              onClick={() => { playSound('click'); setGuestsCount(num); }}
                              className={`px-3 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
                                guestsCount === num
                                  ? 'bg-amber-400 text-black font-black shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                                  : 'bg-black/40 text-white/60 hover:text-white border border-white/10'
                              }`}
                            >
                              {num} {num === 1 ? 'Person' : 'Guests'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 2. DATE & GRAND PRIX TIME SLOT */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-orbitron font-bold text-white/70 uppercase tracking-widest block mb-2">
                          Reservation Date
                        </label>
                        <div className="relative">
                          <Calendar size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-400" />
                          <input
                            type="date"
                            value={date}
                            min={new Date().toISOString().split('T')[0]}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full bg-black/60 border border-white/10 rounded-xl py-3 pl-10 pr-3 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                            style={{ colorScheme: 'dark' }}
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-orbitron font-bold text-white/70 uppercase tracking-widest block mb-2">
                          Race Service Slot
                        </label>
                        <div className="relative">
                          <Clock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-400" />
                          <select
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            className="w-full bg-black/60 border border-white/10 rounded-xl py-3 pl-10 pr-3 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                          >
                            <optgroup label="Lunch & Afternoon Fuel">
                              <option value="12:00">12:00 PM — Paddock Lunch</option>
                              <option value="13:30">01:30 PM — Afternoon Service</option>
                              <option value="15:00">03:00 PM — Late Lunch</option>
                            </optgroup>
                            <optgroup label="Sunset Qualifying Dinner">
                              <option value="17:30">05:30 PM — Sunset Aperitivo</option>
                              <option value="19:00">07:00 PM — Prime Evening</option>
                              <option value="19:30">07:30 PM — Pole Position Slot</option>
                              <option value="20:30">08:30 PM — Grand Prix Dinner</option>
                            </optgroup>
                            <optgroup label="Late Night Pit Wall">
                              <option value="22:00">10:00 PM — Late Night Grid</option>
                              <option value="23:30">11:30 PM — Midnight Mixology</option>
                            </optgroup>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* 3. TRACKSIDE SEATING SELECTION */}
                    <div>
                      <label className="text-[10px] font-orbitron font-bold text-white/70 uppercase tracking-widest block mb-2">
                        Preferred Seating Area
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {seatingOptions.map((opt) => {
                          const isSel = seatingArea === opt.id;
                          return (
                            <div
                              key={opt.id}
                              onClick={() => { playSound('click'); setSeatingArea(opt.id); }}
                              className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-start gap-2.5 ${
                                isSel
                                  ? 'border-amber-400 bg-amber-500/10 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                                  : 'border-white/10 bg-black/40 hover:border-white/30'
                              }`}
                            >
                              <div className={`p-1.5 rounded-lg ${isSel ? 'bg-amber-400 text-black' : 'bg-white/5 text-white/40'}`}>
                                <opt.icon size={15} />
                              </div>
                              <div className="space-y-0.5">
                                <span className={`text-xs font-orbitron font-bold block ${isSel ? 'text-amber-300' : 'text-white'}`}>
                                  {opt.label}
                                </span>
                                <span className="text-[10px] font-mono text-white/50 block leading-tight">
                                  {opt.desc}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 4. OCCASION & CUSTOM DISCUSSION CONCIERGE */}
                    <div className="space-y-3">
                      <div>
                        <label className="text-[10px] font-orbitron font-bold text-white/70 uppercase tracking-widest block mb-1.5">
                          Dining Occasion
                        </label>
                        <select
                          value={occasion}
                          onChange={(e) => setOccasion(e.target.value)}
                          className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                        >
                          {occasions.map((occ) => (
                            <option key={occ} value={occ}>{occ}</option>
                          ))}
                        </select>
                      </div>

                      {/* DISCUSS WHAT YOU WANT BOX */}
                      <div className="bg-amber-500/5 border border-amber-500/25 rounded-2xl p-4 space-y-2">
                        <label className="text-xs font-orbitron font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                          <MessageSquare size={14} /> Discuss Custom Arrangements With Maître D'
                        </label>
                        <p className="text-[10px] font-mono text-white/50">
                          Tell us anything you'd like customized: dietary requirements (Halal/Vegan/Allergies), specific table placement, tasting menu upgrades, birthday surprises, or wine pre-pouring.
                        </p>
                        <textarea
                          rows={2}
                          placeholder="e.g. Window booth preferred with telemetry screen view. It's a birthday—please arrange complimentary sparkling dessert and pre-pour Champagne on arrival."
                          value={initialDiscussion}
                          onChange={(e) => setInitialDiscussion(e.target.value)}
                          className="w-full bg-black/80 border border-white/10 rounded-xl p-3 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>

                    {/* 5. GUEST CONTACT DETAILS */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[9px] font-mono text-white/50 uppercase block mb-1">Full Name</label>
                        <div className="relative">
                          <User size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                          <input
                            type="text"
                            placeholder="Alex Hamilton"
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            className="w-full bg-black/60 border border-white/10 rounded-xl py-2 pl-8 pr-3 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[9px] font-mono text-white/50 uppercase block mb-1">Mobile Phone</label>
                        <div className="relative">
                          <Phone size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                          <input
                            type="tel"
                            placeholder="+1 (555) 000-0000"
                            value={guestPhone}
                            onChange={(e) => setGuestPhone(e.target.value)}
                            className="w-full bg-black/60 border border-white/10 rounded-xl py-2 pl-8 pr-3 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[9px] font-mono text-white/50 uppercase block mb-1">Email</label>
                        <div className="relative">
                          <Mail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                          <input
                            type="email"
                            placeholder="driver@apexbrews.com"
                            value={guestEmail}
                            onChange={(e) => setGuestEmail(e.target.value)}
                            className="w-full bg-black/60 border border-white/10 rounded-xl py-2 pl-8 pr-3 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                          />
                        </div>
                      </div>
                    </div>

                    {/* SUBMIT BUTTON */}
                    <button
                      type="submit"
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-orbitron font-black text-xs uppercase tracking-widest shadow-[0_0_30px_rgba(245,158,11,0.4)] transition-all flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                    >
                      <Crown size={16} />
                      <span>CONFIRM VIP TABLE FOR {guestsCount} {guestsCount === 1 ? 'PERSON' : 'PEOPLE'}</span>
                    </button>
                  </form>
                )}
              </>
            )}

            {/* ══════════════════════════════════════════════════════════════════ */}
            {/* ── TAB 2: MODIFY & DISCUSS EXISTING BOOKING ── */}
            {/* ══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'modify' && (
              <div className="space-y-6">
                {/* Search / Lookup Bar */}
                <div className="space-y-2">
                  <label className="text-xs font-orbitron font-bold text-white/70 uppercase tracking-widest flex items-center gap-1.5">
                    <Search size={14} className="text-amber-400" /> Find Your Reservation
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter Booking ID (e.g. APX-7742) or Phone / Email..."
                      value={lookupQuery}
                      onChange={(e) => handleLookupBooking(e.target.value)}
                      className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                    />
                    {bookings.length > 1 && (
                      <select
                        onChange={(e) => handleLookupBooking(e.target.value)}
                        className="bg-black/60 border border-white/10 rounded-xl px-3 py-3 text-xs font-mono text-white/80"
                      >
                        <option value="">Recent Bookings ({bookings.length})</option>
                        {bookings.map(b => (
                          <option key={b.id} value={b.id}>
                            {b.id} — {b.guestName} ({b.guestsCount} Guests)
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {selectedBooking ? (
                  <div className="space-y-6">
                    {/* Status Badge Bar */}
                    <div className="glass bg-black/60 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-orbitron font-black text-sm text-white">
                            Reservation {selectedBooking.id}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-orbitron font-black uppercase ${
                            selectedBooking.status === 'Cancelled'
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : selectedBooking.status === 'Modified'
                              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                              : 'bg-green-500/20 text-green-400 border border-green-500/30'
                          }`}>
                            {selectedBooking.status}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-white/50 block mt-0.5">
                          Guest: {selectedBooking.guestName} • Created {new Date(selectedBooking.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {selectedBooking.status !== 'Cancelled' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleExportIcs({
                                id: selectedBooking.id,
                                guestName: selectedBooking.guestName,
                                date: selectedBooking.date,
                                timeSlot: selectedBooking.timeSlot,
                                seatingArea: selectedBooking.seatingArea,
                                guestsCount: selectedBooking.guestsCount
                              })}
                              className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-orbitron text-[10px] uppercase tracking-wider flex items-center gap-1 transition-colors"
                              title="Export .ics file"
                            >
                              <Download size={12} />
                              <span className="hidden sm:inline">Calendar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                openWalletModal({
                                  id: selectedBooking.id,
                                  title: 'APEX BISTRO VIP TABLE PASS',
                                  type: 'Table Dining',
                                  bay: selectedBooking.seatingArea,
                                  time: `${selectedBooking.date} @ ${selectedBooking.timeSlot}`,
                                  circuit: 'Circuit de Monaco Paddock',
                                  guest: selectedBooking.guestName
                                });
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-orbitron text-[10px] uppercase tracking-wider flex items-center gap-1 transition-colors"
                              title="View digital pass"
                            >
                              <QrCode size={12} />
                              <span className="hidden sm:inline">Pass</span>
                            </button>
                            <button
                              onClick={() => setShowCancelConfirm(true)}
                              className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-orbitron text-[10px] uppercase tracking-wider transition-colors"
                            >
                              Cancel Table
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* MODIFICATION FORM */}
                    {selectedBooking.status !== 'Cancelled' && (
                      <div className="space-y-4 border border-white/10 rounded-2xl p-4 bg-black/40">
                        <div className="flex justify-between items-center border-b border-white/10 pb-2">
                          <span className="text-xs font-orbitron font-black text-amber-300 uppercase">
                            Adjust Table Telemetry
                          </span>
                          {saveSuccess && (
                            <span className="text-[10px] font-mono text-green-400 flex items-center gap-1 animate-pulse">
                              <Check size={12} /> Modifications Saved & Confirmed!
                            </span>
                          )}
                        </div>

                        {/* Guest Count Stepper */}
                        <div className="space-y-2">
                          <label className="text-[10px] font-orbitron font-bold text-white/70 uppercase">
                            Modify Number of People ({modGuests} Guests)
                          </label>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center bg-black/60 border border-white/10 rounded-xl p-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => { playSound('click'); setModGuests(Math.max(1, modGuests - 1)); }}
                                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 text-white flex items-center justify-center"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-12 text-center font-orbitron font-black text-sm text-white">
                                {modGuests}
                              </span>
                              <button
                                type="button"
                                onClick={() => { playSound('click'); setModGuests(Math.min(20, modGuests + 1)); }}
                                className="w-8 h-8 rounded-lg bg-amber-500 text-black flex items-center justify-center font-bold"
                              >
                                <Plus size={14} />
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2 flex-1">
                              <div>
                                <input
                                  type="date"
                                  value={modDate}
                                  onChange={(e) => setModDate(e.target.value)}
                                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                                  style={{ colorScheme: 'dark' }}
                                />
                              </div>
                              <div>
                                <select
                                  value={modTime}
                                  onChange={(e) => setModTime(e.target.value)}
                                  className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                                >
                                  <option value="12:00">12:00 PM</option>
                                  <option value="13:30">01:30 PM</option>
                                  <option value="17:30">05:30 PM</option>
                                  <option value="19:00">07:00 PM</option>
                                  <option value="19:30">07:30 PM</option>
                                  <option value="20:30">08:30 PM</option>
                                  <option value="22:00">10:00 PM</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Seating Area & Occasion */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-[10px] font-mono text-white/50 uppercase block mb-1">Seating Area</label>
                            <select
                              value={modSeating}
                              onChange={(e) => setModSeating(e.target.value)}
                              className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                            >
                              {seatingOptions.map(opt => (
                                <option key={opt.id} value={opt.id}>{opt.label}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-mono text-white/50 uppercase block mb-1">Occasion</label>
                            <select
                              value={modOccasion}
                              onChange={(e) => setModOccasion(e.target.value)}
                              className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                            >
                              {occasions.map(occ => (
                                <option key={occ} value={occ}>{occ}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleSaveModification}
                          className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-orbitron font-black text-xs uppercase tracking-wider transition-all"
                        >
                          Save Updated Party Details
                        </button>
                      </div>
                    )}

                    {/* ── LIVE CONCIERGE & MAÎTRE D' DISCUSSION THREAD ── */}
                    <div className="border border-amber-500/30 rounded-2xl p-4 bg-black/50 space-y-3">
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <span className="text-xs font-orbitron font-black text-amber-300 uppercase flex items-center gap-1.5">
                          <MessageSquare size={13} /> Live Concierge Discussion Thread
                        </span>
                        <span className="text-[9px] font-mono text-white/40">
                          Direct to Paddock Maître D'
                        </span>
                      </div>

                      {/* Messages History */}
                      <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                        {(!selectedBooking.discussionHistory || selectedBooking.discussionHistory.length === 0) ? (
                          <p className="text-[11px] font-mono text-white/30 italic py-2 text-center">
                            No custom requests logged yet. Use the box below to discuss dietary needs, table placement, or special surprises with our team.
                          </p>
                        ) : (
                          selectedBooking.discussionHistory.map((msg) => (
                            <div
                              key={msg.id}
                              className={`p-3 rounded-xl text-xs font-mono leading-relaxed space-y-1 ${
                                msg.sender === 'customer'
                                  ? 'bg-amber-500/15 border border-amber-500/30 text-white ml-6'
                                  : 'bg-white/5 border border-white/10 text-amber-200 mr-6'
                              }`}
                            >
                              <div className="flex justify-between text-[9px] font-orbitron text-white/40 uppercase">
                                <span>{msg.sender === 'customer' ? 'Your Request' : 'Paddock Concierge'}</span>
                                <span>{msg.timestamp}</span>
                              </div>
                              <p>{msg.text}</p>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Send Message Input */}
                      {selectedBooking.status !== 'Cancelled' && (
                        <form onSubmit={handleSendMessage} className="flex gap-2 pt-1">
                          <input
                            type="text"
                            placeholder="Type a message to discuss with the maître d' (e.g. Can we bring a cake?)..."
                            value={chatMessage}
                            onChange={(e) => setChatMessage(e.target.value)}
                            className="flex-1 bg-black/80 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-amber-400"
                          />
                          <button
                            type="submit"
                            disabled={!chatMessage.trim()}
                            className="px-4 py-2.5 rounded-xl bg-amber-400 text-black font-orbitron font-bold text-xs uppercase disabled:opacity-40 transition-all flex items-center gap-1.5"
                          >
                            <Send size={13} />
                            <span>Send</span>
                          </button>
                        </form>
                      )}
                    </div>

                  </div>
                ) : (
                  <div className="text-center py-12 space-y-3 glass bg-black/40 border border-white/10 rounded-2xl">
                    <AlertCircle size={32} className="mx-auto text-amber-400/60" />
                    <h4 className="font-orbitron text-sm font-black text-white uppercase">No Reservation Found</h4>
                    <p className="text-xs font-mono text-white/40 max-w-sm mx-auto">
                      Please enter a valid Booking ID (e.g. APX-7742) or switch to the "Reserve A Table" tab to create your first reservation.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Cancel Confirmation Modal Overlay */}
            {showCancelConfirm && (
              <div className="absolute inset-0 bg-black/90 backdrop-blur-md rounded-3xl p-6 flex flex-col items-center justify-center text-center space-y-4 z-30">
                <AlertCircle size={48} className="text-red-500" />
                <h3 className="font-orbitron text-xl font-black text-white uppercase">Cancel Reservation?</h3>
                <p className="text-xs font-mono text-white/60 max-w-sm">
                  Are you sure you want to cancel booking <strong>{selectedBooking?.id}</strong> for {selectedBooking?.guestsCount} guests on {selectedBooking?.date}?
                </p>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowCancelConfirm(false)}
                    className="px-5 py-2.5 bg-white/10 rounded-xl font-orbitron text-xs uppercase text-white hover:bg-white/20"
                  >
                    Keep Table
                  </button>
                  <button
                    onClick={handleCancelReservation}
                    className="px-5 py-2.5 bg-red-600 rounded-xl font-orbitron text-xs font-black uppercase text-white hover:bg-red-700 shadow-[0_0_20px_rgba(239,68,68,0.4)]"
                  >
                    Confirm Cancellation
                  </button>
                </div>
              </div>
            )}

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

