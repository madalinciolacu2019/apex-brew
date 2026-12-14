'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  FileBadge,
  Handshake,
  Mail,
  MapPin,
  Newspaper,
  Package,
  Paperclip,
  Phone,
  Send,
} from 'lucide-react';
import { useLocation } from '@/context/LocationContext';

const ENQUIRY_CHANNELS = [
  {
    id: 'GENERAL',
    label: 'General Enquiries',
    desc: 'Menu allergens, guest feedback, private table questions',
    defaultSubject: 'General Hospitality Enquiry',
    icon: Mail,
  },
  {
    id: 'CORPORATE_PARTNERSHIP',
    label: 'Corporate Partnerships',
    desc: 'Brand activations, technology showcases, co-marketing',
    defaultSubject: 'Corporate Partnership Enquiry',
    icon: Handshake,
  },
  {
    id: 'LICENSING',
    label: 'Licensing Enquiries',
    desc: 'Formal IP, championship screening rights & FIA-related programs',
    defaultSubject: 'Formal Licensing & Institutional Enquiry',
    icon: FileBadge,
  },
  {
    id: 'EVENT_COLLABORATION',
    label: 'Event Collaborations',
    desc: 'Private watch parties, simulator tournaments & corporate buyouts',
    defaultSubject: 'Event Collaboration & Venue Buyout',
    icon: Calendar,
  },
  {
    id: 'MEDIA',
    label: 'Media Enquiries',
    desc: 'Press accreditations, executive interviews & photography requests',
    defaultSubject: 'Press & Media Desk Request',
    icon: Newspaper,
  },
  {
    id: 'SUPPLIER',
    label: 'Supplier Applications',
    desc: 'Specialty green coffee, artisan dairy, bakery & equipment vendors',
    defaultSubject: 'Commercial Supplier Qualification',
    icon: Package,
  },
] as const;

function ContactCenterContent() {
  const searchParams = useSearchParams();
  const { locations, activeLocation, activeLocationId, setActiveLocationId } = useLocation();

  const initialCat = searchParams.get('category') || 'GENERAL';
  const [enquiryCategory, setEnquiryCategory] = useState<string>(
    ENQUIRY_CHANNELS.some((c) => c.id === initialCat) ? initialCat : 'GENERAL'
  );
  const [companyName, setCompanyName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('General Hospitality Enquiry');
  const [message, setMessage] = useState('');

  const [uploading, setUploading] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const channel = ENQUIRY_CHANNELS.find((c) => c.id === enquiryCategory);
    if (channel) {
      setSubject(channel.defaultSubject);
    }
  }, [enquiryCategory]);

  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadErr(null);

    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/v1/corporate-upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadErr(data.error || 'Upload failed.');
        setAttachmentUrl(null);
        setAttachmentName(null);
      } else {
        setAttachmentUrl(data.url);
        setAttachmentName(data.originalName || file.name);
      }
    } catch {
      setUploadErr('Network error while uploading attachment.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: activeLocation?.id,
          enquiryCategory,
          companyName: companyName.trim() || undefined,
          name,
          email,
          phone: phone.trim() || undefined,
          subject,
          message,
          attachmentUrl: attachmentUrl || undefined,
          attachmentName: attachmentName || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || 'Could not send enquiry.' });
      } else {
        setFeedback({
          ok: true,
          text: `Your ${enquiryCategory.replace(/_/g, ' ').toLowerCase()} submission has been routed to our desk.`,
        });
        setMessage('');
        setAttachmentUrl(null);
        setAttachmentName(null);
      }
    } catch {
      setFeedback({ ok: false, text: 'Network error while sending message.' });
    } finally {
      setSubmitting(false);
    }
  };

  const hours = activeLocation?.openingHoursParsed || {
    monday: '07:30 - 22:00',
    tuesday: '07:30 - 22:00',
    wednesday: '07:30 - 22:00',
    thursday: '07:30 - 22:30',
    friday: '07:30 - 23:30',
    saturday: '08:30 - 23:30',
    sunday: '08:30 - 22:30',
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-8">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-racing-red">
              CORPORATE &amp; HOSPITALITY CONTACT CENTER
            </span>
            <h1 className="font-orbitron text-3xl sm:text-5xl font-black uppercase mt-2">
              Business &amp; Guest Enquiries
            </h1>
            <p className="text-sm text-white/65 max-w-2xl mt-2">
              Select a dedicated desk below for general hospitality, corporate partnerships, formal licensing, event collaborations, press enquiries, or supplier qualification.
            </p>
          </div>

          {locations.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {locations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setActiveLocationId(loc.id)}
                  className={`px-4 py-2.5 rounded-xl font-orbitron text-xs font-bold uppercase tracking-wider cursor-pointer ${
                    loc.id === activeLocationId
                      ? 'bg-racing-red text-white'
                      : 'bg-zinc-900 border border-white/10 text-white/65 hover:text-white'
                  }`}
                >
                  {loc.shortName}
                </button>
              ))}
            </div>
          )}
        </header>

        {/* 6 Dedicated Enquiry Channel Cards */}
        <section aria-label="Enquiry channels" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {ENQUIRY_CHANNELS.map((ch) => {
            const active = enquiryCategory === ch.id;
            const Icon = ch.icon;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setEnquiryCategory(ch.id)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-racing-red/15 border-racing-red text-white shadow-[0_0_20px_rgba(225,6,0,0.25)]'
                    : 'bg-zinc-900/85 border-white/10 text-white/70 hover:text-white hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2 font-orbitron text-xs font-bold uppercase">
                  <Icon size={15} className="text-racing-red shrink-0" />
                  <span>{ch.label}</span>
                </div>
                <p className="text-[11px] text-white/55 mt-1.5 leading-snug">{ch.desc}</p>
              </button>
            );
          })}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Location Details, Corporate Directory & Hours */}
          <div className="lg:col-span-5 space-y-6">
            <section className="rounded-3xl bg-zinc-900/80 border border-white/10 p-6 space-y-4">
              <h2 className="font-orbitron text-base font-bold uppercase text-white">
                {activeLocation?.name || 'APEX Paddock Café — Constanța Flagship'}
              </h2>

              <ul className="space-y-3 text-sm text-white/75">
                <li className="flex items-start gap-3">
                  <MapPin size={17} className="text-racing-red shrink-0 mt-0.5" />
                  <span>
                    {activeLocation?.address || 'Bulevardul Tomis 65'}, {activeLocation?.city || 'Constanța'},{' '}
                    {activeLocation?.country || 'România'}
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <Phone size={17} className="text-racing-red shrink-0" />
                  <span>{activeLocation?.phone || '+40 241 550 190'}</span>
                </li>
                <li className="flex items-center gap-3">
                  <Mail size={17} className="text-racing-red shrink-0" />
                  <span>{activeLocation?.email || 'constanta@apexpaddock.ro'}</span>
                </li>
              </ul>

              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center gap-2 font-orbitron text-xs font-bold uppercase tracking-wider text-racing-red mb-2">
                  <Clock size={14} />
                  <span>Opening Hours</span>
                </div>
                <dl className="space-y-1.5 text-xs">
                  {Object.entries(hours).map(([day, val]) => (
                    <div key={day} className="flex justify-between">
                      <dt className="capitalize text-white/60">{day}</dt>
                      <dd className="font-mono text-white">{String(val)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            <section className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 space-y-3">
              <div className="flex items-center gap-2 font-orbitron text-xs font-bold uppercase text-racing-red">
                <Building2 size={15} />
                <span>Full Partnership &amp; Media Kit Portal</span>
              </div>
              <p className="text-xs text-white/65 leading-relaxed">
                Looking for our downloadable PDF Corporate Media Kit, verified impact statistics, or formal 9-track Partnership Application pipeline?
              </p>
              <Link
                href="/partnerships"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-racing-red text-white font-orbitron text-xs font-bold uppercase transition-colors"
              >
                <Compass size={14} />
                <span>Open Corporate Partnerships</span>
              </Link>
            </section>
          </div>

          {/* Right: Validated Categorized Contact Form with Secure File Upload */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 rounded-3xl bg-zinc-900/85 border border-white/10 p-6 sm:p-8 space-y-5"
          >
            <div>
              <span className="font-mono text-[11px] uppercase text-racing-red">
                ROUTING CHANNEL: {enquiryCategory.replace(/_/g, ' ')}
              </span>
              <h2 className="font-orbitron text-xl font-bold uppercase mt-0.5">
                {ENQUIRY_CHANNELS.find((c) => c.id === enquiryCategory)?.label}
              </h2>
            </div>

            <div aria-live="polite">
              {feedback && (
                <div
                  className={`p-4 rounded-xl text-xs flex items-center gap-2.5 ${
                    feedback.ok
                      ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-200'
                      : 'bg-red-500/15 border border-red-500/40 text-red-200'
                  }`}
                >
                  {feedback.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  <span>{feedback.text}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ct-name" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                  Full Name *
                </label>
                <input
                  id="ct-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                />
              </div>
              <div>
                <label htmlFor="ct-company" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                  Company / Organization {enquiryCategory !== 'GENERAL' ? '*' : '(Optional)'}
                </label>
                <input
                  id="ct-company"
                  type="text"
                  required={enquiryCategory !== 'GENERAL'}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Organization, agency, or publication"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ct-email" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                  Business / Contact Email *
                </label>
                <input
                  id="ct-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                />
              </div>
              <div>
                <label htmlFor="ct-phone" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                  Phone Number
                </label>
                <input
                  id="ct-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+40 744 000 000"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ct-subject" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                Subject *
              </label>
              <input
                id="ct-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
              />
            </div>

            <div>
              <label htmlFor="ct-msg" className="block text-xs font-semibold uppercase tracking-wider text-white/80 mb-1.5">
                Enquiry Details *
              </label>
              <textarea
                id="ct-msg"
                rows={5}
                required
                minLength={10}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Provide full details regarding your enquiry, proposed dates, catalog specs, or accreditation..."
                className="w-full px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-base text-white focus:outline-none focus:border-racing-red"
              />
            </div>

            {/* Secure File Upload */}
            <div className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-2">
              <label
                htmlFor="ct-file"
                className="flex items-center gap-2 text-xs font-semibold uppercase text-white/80 cursor-pointer"
              >
                <Paperclip size={14} className="text-racing-red" />
                <span>Supporting Document / Catalog / Press Brief (PDF, PPTX, DOCX, PNG, JPG — max 10 MB)</span>
              </label>
              <input
                id="ct-file"
                type="file"
                accept=".pdf,.pptx,.docx,.png,.jpg,.jpeg,.webp"
                onChange={handleAttachmentUpload}
                className="block w-full text-xs text-white/70 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-white/10 file:text-white file:font-orbitron file:text-[11px] file:uppercase hover:file:bg-racing-red file:cursor-pointer"
              />
              {uploading && (
                <p className="text-[11px] font-mono text-amber-300">Validating &amp; uploading document...</p>
              )}
              {attachmentName && attachmentUrl && (
                <p className="text-[11px] font-mono text-emerald-400">✓ Attached: {attachmentName}</p>
              )}
              {uploadErr && <p className="text-[11px] font-mono text-red-400">{uploadErr}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className="min-h-[50px] px-7 py-3.5 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-60 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center gap-2 cursor-pointer"
            >
              <Send size={15} />
              <span>{submitting ? 'Submitting...' : 'Submit Enquiry'}</span>
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function ContactPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#07070b] flex items-center justify-center text-white font-orbitron text-xs uppercase tracking-widest">
          Loading Contact Center...
        </main>
      }
    >
      <ContactCenterContent />
    </Suspense>
  );
}
