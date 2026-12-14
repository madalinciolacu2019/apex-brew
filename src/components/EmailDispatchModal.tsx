'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useEmailDispatch, DispatchedEmailRecord } from '@/context/EmailDispatchContext';
import { useSound } from '@/context/SoundContext';
import {
  X,
  Send,
  Mail,
  Inbox,
  Utensils,
  Coffee,
  CheckCircle,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  User,
  RefreshCw,
  Download,
  Key,
  Share2
} from 'lucide-react';

export default function EmailDispatchModal() {
  const {
    isModalOpen,
    closeEmailModal,
    modalInitialBrand,
    modalInitialCategory,
    dispatchedEmails,
    unreadCount,
    activePreviewEmail,
    setActivePreviewEmail,
    sendPersonalizedEmail,
    markAsRead,
    deleteEmail,
    clearAllEmails
  } = useEmailDispatch();

  const { playSound } = useSound();

  const [activeTab, setActiveTab] = useState<'compose' | 'inbox' | 'templates'>('compose');
  const [selectedBrand, setSelectedBrand] = useState<'restaurant' | 'coffee'>(modalInitialBrand || 'restaurant');

  // Form State
  const [recipientName, setRecipientName] = useState<string>('Driver Alex');
  const [recipientEmail, setRecipientEmail] = useState<string>('');
  const [category, setCategory] = useState<string>(modalInitialCategory || 'table_reservation');
  const [subject, setSubject] = useState<string>('');
  const [userMessage, setUserMessage] = useState<string>('');
  const [partySize, setPartySize] = useState<number>(4);
  const [seatingArea, setSeatingArea] = useState<string>('Trackside Grand Prix View');
  const [date, setDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [timeSlot, setTimeSlot] = useState<string>('20:00 Grand Prix Service');
  const [blendName, setBlendName] = useState<string>('Apex Nitro Fuel V10');
  const [roastLevel, setRoastLevel] = useState<string>('French Dark Roast (High Octane)');
  
  // Real Email & Resend API Key State
  const [resendApiKey, setResendApiKey] = useState<string>('');
  const [showApiKeyInput, setShowApiKeyInput] = useState<boolean>(false);
  
  // Forward / Re-send State
  const [forwardEmail, setForwardEmail] = useState<string>('');
  const [isForwarding, setIsForwarding] = useState<boolean>(false);

  // UI Status
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sendSuccessMsg, setSendSuccessMsg] = useState<string | null>(null);
  const [selectedInboxEmail, setSelectedInboxEmail] = useState<DispatchedEmailRecord | null>(null);

  // Auto-fill saved email & API key if in localStorage
  useEffect(() => {
    try {
      const savedEmail = localStorage.getItem('apex_user_personal_email');
      if (savedEmail && !recipientEmail) {
        setRecipientEmail(savedEmail);
      }
      const savedApiKey = localStorage.getItem('apex_resend_api_key');
      if (savedApiKey) {
        setResendApiKey(savedApiKey);
      }
    } catch (e) {}
  }, []);

  // Sync initial brand
  useEffect(() => {
    if (modalInitialBrand) {
      setSelectedBrand(modalInitialBrand);
    }
  }, [modalInitialBrand]);

  useEffect(() => {
    if (activePreviewEmail) {
      setSelectedInboxEmail(activePreviewEmail);
      setActiveTab('inbox');
    } else if (dispatchedEmails.length > 0 && !selectedInboxEmail) {
      setSelectedInboxEmail(dispatchedEmails[0]);
    }
  }, [activePreviewEmail, dispatchedEmails]);

  if (!isModalOpen) return null;

  const handleBrandChange = (brand: 'restaurant' | 'coffee') => {
    playSound('gear-shift');
    setSelectedBrand(brand);
    if (brand === 'restaurant') {
      setCategory('table_reservation');
      setUserMessage('Requesting VIP trackside table with anniversary champagne and 45-day Tomahawk pre-order.');
    } else {
      setCategory('race_engineer_formula');
      setUserMessage('Inquiring about custom high-octane dark roast blend with elevated caffeine yield for 24h sim endurance.');
    }
  };

  const handleQuickPrompt = (promptText: string) => {
    playSound('click');
    setUserMessage(promptText);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail || !recipientName) {
      playSound('error');
      alert('Please enter your personal email address.');
      return;
    }

    try {
      localStorage.setItem('apex_user_personal_email', recipientEmail);
      if (resendApiKey) {
        localStorage.setItem('apex_resend_api_key', resendApiKey);
      }
    } catch (e) {}

    setIsSending(true);
    playSound('engine-rev');

    const payload = {
      brand: selectedBrand,
      recipientName,
      recipientEmail,
      category,
      subject: subject.trim() || undefined,
      userMessage,
      customApiKey: resendApiKey.trim() || undefined,
      customDetails: selectedBrand === 'restaurant' ? {
        guestsCount: partySize,
        date,
        timeSlot,
        seatingArea,
        specialRequests: userMessage,
        occasion: 'VIP Grand Prix Dining'
      } : {
        blendName,
        roastLevel,
        caffeineScore: '210mg / 100ml [Peak Yield]',
        flavorNotes: ['Smoked Dark Chocolate', 'Roasted Pecan', 'Madagascar Vanilla', 'Toasted Hazelnut'],
        specialRequests: userMessage
      }
    };

    const res = await sendPersonalizedEmail(payload);

    setIsSending(false);
    if (res.success && res.record) {
      playSound('pit-stop');
      setSelectedInboxEmail(res.record);
      setSendSuccessMsg(`Personalized email successfully generated & delivered for ${recipientEmail}!`);
      setActiveTab('inbox');
      setTimeout(() => setSendSuccessMsg(null), 5000);
    }
  };

  const handleCopyHtml = (htmlContent: string, id: string) => {
    playSound('click');
    navigator.clipboard.writeText(htmlContent);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleDownloadEml = (email: DispatchedEmailRecord) => {
    playSound('click');
    const emlLines = [
      `From: ${email.senderName} <${email.senderEmail}>`,
      `To: ${email.recipientName} <${email.recipientEmail}>`,
      `Subject: ${email.subject}`,
      `Date: ${new Date(email.timestamp).toUTCString()}`,
      `MIME-Version: 1.0`,
      `Content-Type: text/html; charset=utf-8`,
      `X-APEX-Dispatch-ID: ${email.dispatchId}`,
      ``,
      email.html
    ];
    const emlBlob = new Blob([emlLines.join('\r\n')], { type: 'message/rfc822' });
    const url = URL.createObjectURL(emlBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `APEX_F1_${email.brand.toUpperCase()}_${email.dispatchId}.eml`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleOpenInGmail = (email: DispatchedEmailRecord) => {
    playSound('click');
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email.recipientEmail)}&su=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(email.text)}`;
    window.open(gmailUrl, '_blank');
  };

  const handleForwardToPersonalEmail = async () => {
    if (!forwardEmail || !forwardEmail.includes('@') || !selectedInboxEmail) {
      alert('Please enter a valid personal email address.');
      return;
    }
    setIsForwarding(true);
    playSound('engine-rev');

    const res = await sendPersonalizedEmail({
      brand: selectedInboxEmail.brand,
      recipientName: selectedInboxEmail.recipientName,
      recipientEmail: forwardEmail,
      subject: selectedInboxEmail.subject,
      userMessage: selectedInboxEmail.previewSnippet,
      customApiKey: resendApiKey.trim() || undefined,
      customDetails: selectedInboxEmail.customDetails
    });

    setIsForwarding(false);
    if (res.success) {
      playSound('pit-stop');
      alert(`Personalized email successfully dispatched to ${forwardEmail}!`);
    }
  };

  const handleSelectEmail = (email: DispatchedEmailRecord) => {
    playSound('click');
    setSelectedInboxEmail(email);
    markAsRead(email.id);
  };

  const restaurantPrompts = [
    'Table for 4 with Trackside GP View & Chilled Champagne',
    'Private Chef’s Counter Reservation with A5 Wagyu Ribeye',
    'VIP Skybox Suite inquiry for 12 guests during GP weekend',
    'Custom dietary arrangements: Dairy-free and Gluten-free options'
  ];

  const coffeePrompts = [
    'High-octane custom dark roast with maximum caffeine yield',
    'Single-origin Ethiopian cold brew profile for simulator racing',
    'Low-acid medium roast with hazelnut & dark chocolate notes',
    'Bulk paddock fuel beans supply for race hospitality team'
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 md:p-6 bg-black/85 backdrop-blur-xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="relative w-full max-w-5xl h-[92vh] max-h-[850px] bg-[#080a0f] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-white font-sans"
        >
          {/* Top Brand Stripe */}
          <div className={`h-1 w-full transition-colors duration-500 ${
            selectedBrand === 'restaurant' 
              ? 'bg-gradient-to-r from-racing-red via-amber-400 to-racing-red' 
              : 'bg-gradient-to-r from-cyan-400 via-racing-red to-cyan-400'
          }`} />

          {/* Modal Header HUD */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#0b0e14]">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl transition-colors ${
                selectedBrand === 'restaurant' ? 'bg-racing-red/20 text-racing-red' : 'bg-cyan-500/20 text-cyan-400'
              }`}>
                {selectedBrand === 'restaurant' ? <Utensils size={20} /> : <Coffee size={20} />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-orbitron font-black text-xs tracking-[0.25em] text-white/50 uppercase">
                    PERSONALIZED EMAIL DISPATCH TELEMETRY
                  </span>
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                </div>
                <h2 className="font-orbitron font-black text-lg text-white uppercase tracking-tight flex items-center gap-2">
                  {selectedBrand === 'restaurant' ? 'APEX Bistro Concierge Mail' : 'APEX Coffee Race Engineer Uplink'}
                </h2>
              </div>
            </div>

            {/* Tab Switcher & Close */}
            <div className="flex items-center gap-3">
              <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                <button
                  onClick={() => { playSound('click'); setActiveTab('compose'); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-orbitron font-bold transition-all ${
                    activeTab === 'compose'
                      ? 'bg-white/15 text-white shadow-lg'
                      : 'text-white/40 hover:text-white'
                  }`}
                >
                  <Send size={13} />
                  <span>Send Uplink</span>
                </button>

                <button
                  onClick={() => { playSound('click'); setActiveTab('inbox'); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-orbitron font-bold relative transition-all ${
                    activeTab === 'inbox'
                      ? 'bg-white/15 text-white shadow-lg'
                      : 'text-white/40 hover:text-white'
                  }`}
                >
                  <Inbox size={13} />
                  <span>Received Mail</span>
                  {unreadCount > 0 && (
                    <span className="ml-1 bg-racing-red text-white text-[10px] font-mono px-1.5 py-0.2 rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </div>

              <button
                onClick={() => { playSound('click'); closeEmailModal(); }}
                className="p-2 text-white/40 hover:text-white hover:bg-white/5 rounded-xl transition-colors cursor-pointer"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Success Banner if newly sent */}
          <AnimatePresence>
            {sendSuccessMsg && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-green-500/10 border-b border-green-500/30 px-6 py-2.5 flex items-center justify-between text-green-400 text-xs font-orbitron font-bold tracking-wider"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle size={15} />
                  <span>{sendSuccessMsg}</span>
                </div>
                <span className="text-[10px] text-green-300/60 uppercase font-mono">TELEMETRY READY</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Body */}
          <div className="flex-1 flex overflow-hidden">
            {activeTab === 'compose' ? (
              /* ── TAB 1: COMPOSE & SEND ── */
              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                
                {/* Brand Selector Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div
                    onClick={() => handleBrandChange('restaurant')}
                    className={`cursor-pointer p-4 rounded-xl border transition-all duration-300 relative overflow-hidden ${
                      selectedBrand === 'restaurant'
                        ? 'bg-gradient-to-br from-racing-red/20 to-black/60 border-racing-red shadow-[0_0_25px_rgba(225,6,0,0.25)]'
                        : 'bg-white/2 border-white/5 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-orbitron text-[10px] font-black uppercase tracking-widest text-racing-red flex items-center gap-1.5">
                        <Utensils size={12} /> APEX Bistro
                      </span>
                      {selectedBrand === 'restaurant' && (
                        <span className="w-2 h-2 rounded-full bg-racing-red shadow-[0_0_8px_#E10600]" />
                      )}
                    </div>
                    <h3 className="font-orbitron font-bold text-sm text-white">Maître D' Table & VIP Dining Mail</h3>
                    <p className="text-white/40 text-xs mt-1">
                      Receive personalized table confirmations, sommelier tasting notes, and chef dining allocations to your email.
                    </p>
                  </div>

                  <div
                    onClick={() => handleBrandChange('coffee')}
                    className={`cursor-pointer p-4 rounded-xl border transition-all duration-300 relative overflow-hidden ${
                      selectedBrand === 'coffee'
                        ? 'bg-gradient-to-br from-cyan-500/20 to-black/60 border-cyan-400 shadow-[0_0_25px_rgba(0,240,255,0.25)]'
                        : 'bg-white/2 border-white/5 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-orbitron text-[10px] font-black uppercase tracking-widest text-cyan-400 flex items-center gap-1.5">
                        <Coffee size={12} /> APEX Coffee Roasting Lab
                      </span>
                      {selectedBrand === 'coffee' && (
                        <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#00F0FF]" />
                      )}
                    </div>
                    <h3 className="font-orbitron font-bold text-sm text-white">Race Engineer Fuel & Formula Mail</h3>
                    <p className="text-white/40 text-xs mt-1">
                      Receive custom roast formulation telemetry, caffeine yield calibration, and aerodynamic bean profiles.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 bg-white/2 border border-white/5 rounded-2xl p-6">
                  
                  {/* Recipient Details Row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-2">
                        Driver / Guest Full Name
                      </label>
                      <div className="relative">
                        <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
                        <input
                          type="text"
                          required
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          placeholder="e.g. Lewis Hamilton"
                          className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:border-racing-red outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-2">
                        Your Personal Email Address
                      </label>
                      <div className="relative">
                        <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
                        <input
                          type="email"
                          required
                          value={recipientEmail}
                          onChange={(e) => setRecipientEmail(e.target.value)}
                          placeholder="e.g. yourname@gmail.com"
                          className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:border-racing-red outline-none transition-colors"
                        />
                      </div>
                      <span className="text-[10px] text-white/40 mt-1 block">
                        We will generate and send your custom personalized F1 email directly to this address.
                      </span>
                    </div>
                  </div>

                  {/* Brand Specific Configuration */}
                  {selectedBrand === 'restaurant' ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-white/5">
                      <div>
                        <label className="block text-[10px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-1.5">
                          Party Size
                        </label>
                        <select
                          value={partySize}
                          onChange={(e) => setPartySize(Number(e.target.value))}
                          className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-racing-red outline-none"
                        >
                          <option value={1}>1 Solo VIP</option>
                          <option value={2}>2 Guests (Duo)</option>
                          <option value={4}>4 Guests (Quartet)</option>
                          <option value={6}>6 Guests (Pit Wall Group)</option>
                          <option value={8}>8 Guests (VIP Box)</option>
                          <option value={12}>12+ Guests (Grand Prix Gala)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-1.5">
                          Seating Allocation
                        </label>
                        <select
                          value={seatingArea}
                          onChange={(e) => setSeatingArea(e.target.value)}
                          className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-racing-red outline-none"
                        >
                          <option value="Trackside Grand Prix View">Trackside Grand Prix View</option>
                          <option value="Intimate Pit Wall Booth">Intimate Pit Wall Booth</option>
                          <option value="Chef’s Counter Live Kitchen">Chef’s Counter Live Kitchen</option>
                          <option value="VIP Skybox Lounge">VIP Skybox Lounge</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-1.5">
                          GP Session Time
                        </label>
                        <input
                          type="text"
                          value={timeSlot}
                          onChange={(e) => setTimeSlot(e.target.value)}
                          className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-racing-red outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/5">
                      <div>
                        <label className="block text-[10px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-1.5">
                          Custom Fuel Spec Name
                        </label>
                        <input
                          type="text"
                          value={blendName}
                          onChange={(e) => setBlendName(e.target.value)}
                          className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-cyan-400 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-1.5">
                          Roasting Degree
                        </label>
                        <select
                          value={roastLevel}
                          onChange={(e) => setRoastLevel(e.target.value)}
                          className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-cyan-400 outline-none"
                        >
                          <option value="French Dark Roast (High Octane)">French Dark Roast (High Octane)</option>
                          <option value="Medium-Dark Italian Espresso">Medium-Dark Italian Espresso</option>
                          <option value="City Medium Roast (Balanced Aero)">City Medium Roast (Balanced Aero)</option>
                          <option value="Light Nordic Roast (Citrus & High Acidity)">Light Nordic Roast (Citrus & Acidity)</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Message / Special Requests */}
                  <div>
                    <label className="block text-[11px] font-orbitron font-bold text-white/50 uppercase tracking-wider mb-2">
                      Inquiry Message / Custom Special Requests
                    </label>
                    <textarea
                      rows={3}
                      value={userMessage}
                      onChange={(e) => setUserMessage(e.target.value)}
                      placeholder="Type your message, custom dietary requirements, table positioning preferences, or coffee calibration inquiries..."
                      className="w-full bg-black/50 border border-white/10 rounded-xl p-3.5 text-sm text-white focus:border-racing-red outline-none transition-colors"
                    />

                    {/* Quick Suggestion Chips */}
                    <div className="flex flex-wrap gap-2 mt-2.5">
                      <span className="text-[10px] font-orbitron text-white/30 uppercase tracking-wider self-center">
                        Quick Telemetry Presets:
                      </span>
                      {(selectedBrand === 'restaurant' ? restaurantPrompts : coffeePrompts).map((p, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleQuickPrompt(p)}
                          className="text-[11px] bg-white/5 hover:bg-white/10 border border-white/10 hover:border-racing-red/40 px-2.5 py-1 rounded-lg text-white/70 hover:text-white transition-all text-left"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Optional Resend API Key for Internet SMTP Delivery */}
                  <div className="pt-2 border-t border-white/5">
                    <button
                      type="button"
                      onClick={() => setShowApiKeyInput(!showApiKeyInput)}
                      className="flex items-center gap-2 text-xs text-white/40 hover:text-white transition-colors cursor-pointer"
                    >
                      <Key size={13} className="text-amber-400" />
                      <span>Configure Resend SMTP API Key (Optional for Direct Internet Delivery)</span>
                      <ChevronRight size={13} className={`transform transition-transform ${showApiKeyInput ? 'rotate-90' : ''}`} />
                    </button>

                    {showApiKeyInput && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="mt-3 p-3 bg-black/60 rounded-xl border border-white/10 space-y-2"
                      >
                        <label className="block text-[10px] font-orbitron text-white/60 uppercase">
                          Resend API Key (e.g. re_123456789)
                        </label>
                        <input
                          type="password"
                          value={resendApiKey}
                          onChange={(e) => setResendApiKey(e.target.value)}
                          placeholder="re_..."
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-amber-400 outline-none"
                        />
                        <p className="text-[10px] text-white/40 leading-relaxed">
                          Get a free API key at <a href="https://resend.com" target="_blank" rel="noreferrer" className="text-amber-400 underline">resend.com</a> to deliver directly into your real Gmail / Outlook inbox, or download the <code>.eml</code> email file with 1-click below!
                        </p>
                      </motion.div>
                    )}
                  </div>

                  {/* Transmit Action */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-white/40 text-xs font-orbitron">
                      <ShieldCheck size={14} className="text-green-400" />
                      <span>Encrypted Telemetry Dispatch • 1-Click Mailbox Export</span>
                    </div>

                    <button
                      type="submit"
                      disabled={isSending}
                      className={`w-full sm:w-auto px-8 py-3 rounded-xl font-orbitron font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        selectedBrand === 'restaurant'
                          ? 'bg-racing-red hover:bg-red-600 text-white shadow-[0_0_20px_rgba(225,6,0,0.5)]'
                          : 'bg-cyan-400 hover:bg-cyan-300 text-black shadow-[0_0_20px_rgba(0,240,255,0.5)]'
                      } ${isSending ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {isSending ? (
                        <>
                          <RefreshCw size={14} className="animate-spin" />
                          <span>TRANSMITTING TELEMETRY...</span>
                        </>
                      ) : (
                        <>
                          <Send size={14} />
                          <span>SEND &amp; RECEIVE PERSONALIZED MAIL</span>
                        </>
                      )}
                    </button>
                  </div>

                </form>
              </div>
            ) : (
              /* ── TAB 2: RECEIVED MAIL VIEWER & INBOX ── */
              <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                
                {/* Left Sidebar: Dispatched Mail List */}
                <div className="w-full md:w-80 border-r border-white/5 bg-[#0a0c12] flex flex-col overflow-hidden">
                  <div className="p-3.5 border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Inbox size={14} className="text-white/40" />
                      <span className="font-orbitron font-bold text-xs uppercase tracking-wider text-white/60">
                        Dispatched Mails ({dispatchedEmails.length})
                      </span>
                    </div>
                    {dispatchedEmails.length > 0 && (
                      <button
                        onClick={() => { playSound('click'); clearAllEmails(); }}
                        className="text-[10px] text-white/30 hover:text-racing-red transition-colors cursor-pointer"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  <div className="flex-1 overflow-y-auto divide-y divide-white/5 custom-scrollbar">
                    {dispatchedEmails.length === 0 ? (
                      <div className="p-8 text-center text-white/30 space-y-2">
                        <Mail size={24} className="mx-auto opacity-40" />
                        <p className="text-xs font-orbitron">No dispatched emails yet.</p>
                        <p className="text-[10px]">Send an uplink to view your personalized email here.</p>
                      </div>
                    ) : (
                      dispatchedEmails.map((email) => {
                        const isSelected = selectedInboxEmail?.id === email.id;
                        return (
                          <div
                            key={email.id}
                            onClick={() => handleSelectEmail(email)}
                            className={`p-3.5 cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-white/10 border-l-2 border-racing-red'
                                : 'hover:bg-white/5'
                            } ${!email.isRead ? 'bg-racing-red/5' : ''}`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className={`text-[9px] font-orbitron font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                                email.brand === 'restaurant'
                                  ? 'bg-racing-red/20 text-racing-red'
                                  : 'bg-cyan-500/20 text-cyan-400'
                              }`}>
                                {email.brand === 'restaurant' ? 'APEX Bistro' : 'APEX Coffee'}
                              </span>
                              <span className="text-[10px] font-mono text-white/30">
                                {new Date(email.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>

                            <div className="font-bold text-xs text-white truncate">
                              {email.subject}
                            </div>

                            <div className="text-[11px] text-white/40 truncate mt-0.5">
                              To: {email.recipientName} ({email.recipientEmail})
                            </div>

                            <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/5">
                              <span className="font-mono text-[9px] text-amber-400/70">
                                #{email.dispatchId}
                              </span>
                              <span className="text-[9px] text-green-400 flex items-center gap-1 font-mono">
                                <Check size={10} /> {email.sentViaSmtp ? 'SMTP Delivered' : 'Telemetry Ready'}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Right Area: Email HTML Reader */}
                <div className="flex-1 flex flex-col bg-[#06070a] overflow-hidden">
                  {selectedInboxEmail ? (
                    <>
                      {/* Reader Header Actions */}
                      <div className="px-6 py-3 border-b border-white/5 bg-[#0b0e14] flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${
                            selectedInboxEmail.brand === 'restaurant' ? 'bg-racing-red/20 text-racing-red' : 'bg-cyan-500/20 text-cyan-400'
                          }`}>
                            {selectedInboxEmail.brand === 'restaurant' ? <Utensils size={16} /> : <Coffee size={16} />}
                          </div>
                          <div>
                            <div className="font-orbitron font-bold text-sm text-white flex items-center gap-2">
                              {selectedInboxEmail.subject}
                            </div>
                            <div className="text-[11px] text-white/40">
                              From: <span className="text-white/80">{selectedInboxEmail.senderName}</span> ({selectedInboxEmail.senderEmail})
                            </div>
                          </div>
                        </div>

                        {/* Direct Personal Email Actions */}
                        <div className="flex flex-wrap items-center gap-2">
                          
                          {/* Download .EML (Opens in Outlook / Apple Mail / Windows Mail) */}
                          <button
                            onClick={() => handleDownloadEml(selectedInboxEmail)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500/10 hover:bg-green-500/20 text-green-400 text-xs font-orbitron font-bold border border-green-500/30 transition-all cursor-pointer shadow-[0_0_10px_rgba(34,197,94,0.2)]"
                            title="Download standard .EML file to open directly in Outlook or Mail app"
                          >
                            <Download size={13} />
                            <span>Download .EML</span>
                          </button>

                          {/* Open in Gmail */}
                          <button
                            onClick={() => handleOpenInGmail(selectedInboxEmail)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-orbitron font-bold border border-red-500/30 transition-all cursor-pointer"
                            title="Open Gmail with prefilled message"
                          >
                            <ExternalLink size={13} />
                            <span>Open in Gmail</span>
                          </button>

                          {/* Copy HTML */}
                          <button
                            onClick={() => handleCopyHtml(selectedInboxEmail.html, selectedInboxEmail.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-orbitron transition-colors cursor-pointer"
                          >
                            {copiedId === selectedInboxEmail.id ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
                            <span>{copiedId === selectedInboxEmail.id ? 'Copied!' : 'Copy HTML'}</span>
                          </button>

                          <button
                            onClick={() => {
                              playSound('click');
                              deleteEmail(selectedInboxEmail.id);
                            }}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-white/40 hover:text-red-400 transition-colors cursor-pointer"
                            title="Delete email"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      {/* Quick Personal Forward Bar */}
                      <div className="px-6 py-2 bg-black/40 border-b border-white/5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-white/50">
                          <Share2 size={13} className="text-amber-400" />
                          <span>Dispatch copy to another email:</span>
                        </div>
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                          <input
                            type="email"
                            placeholder="your.personal.email@gmail.com"
                            value={forwardEmail}
                            onChange={(e) => setForwardEmail(e.target.value)}
                            className="bg-white/5 border border-white/10 rounded-lg px-3 py-1 text-xs text-white placeholder:text-white/30 focus:border-amber-400 outline-none w-full sm:w-60"
                          />
                          <button
                            onClick={handleForwardToPersonalEmail}
                            disabled={isForwarding}
                            className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-orbitron font-bold uppercase transition-all whitespace-nowrap cursor-pointer"
                          >
                            {isForwarding ? 'Sending...' : 'Send'}
                          </button>
                        </div>
                      </div>

                      {/* Rendered Email Preview Container */}
                      <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-[#040508] custom-scrollbar flex justify-center">
                        <div className="w-full max-w-2xl bg-[#0b0d13] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
                          <div
                            dangerouslySetInnerHTML={{ __html: selectedInboxEmail.html }}
                            className="email-content-rendered"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-white/30 space-y-3">
                      <Inbox size={36} className="opacity-30" />
                      <p className="font-orbitron text-sm">Select an email from the left sidebar to read.</p>
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
