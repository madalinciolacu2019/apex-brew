'use client';

import React, { useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { QRCodeCanvas } from 'qrcode.react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { usePwa } from '@/context/PwaContext';
import { getCanonicalSiteUrl, getRuntimeOrigin, isLocalOrTemporaryHost } from '@/lib/siteConfig';

function subscribeNoop() {
  return () => {};
}

function getClientOriginSnapshot(): string {
  return getRuntimeOrigin();
}

export default function InstallAppPage() {
  const { isStandalone, triggerInstall } = usePwa();
  const originUrl = useSyncExternalStore(
    subscribeNoop,
    getClientOriginSnapshot,
    () => getCanonicalSiteUrl()
  );

  const [copied, setCopied] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement | null>(null);

  const isHttps = originUrl.startsWith('https://');
  const isTemporaryHost = isLocalOrTemporaryHost(originUrl);
  const isPermanentHttps = isHttps && !isTemporaryHost;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(originUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleDownloadQrPng = () => {
    const sourceCanvas = qrContainerRef.current?.querySelector('canvas');
    if (!sourceCanvas) return;

    // Export high-contrast 1024x1200 print-ready poster PNG straight from canvas
    const outCanvas = document.createElement('canvas');
    outCanvas.width = 1024;
    outCanvas.height = 1220;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#06070c';
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

    // Subtle electric-teal accent top bar
    ctx.fillStyle = '#00d2be';
    ctx.fillRect(0, 0, outCanvas.width, 10);

    // Header text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COFFEE × F1', 512, 105);

    ctx.fillStyle = '#00d2be';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('SCAN TO INSTALL OFFICIAL MOBILE APP', 512, 152);

    // Crisp white QR frame
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(142, 200, 740, 740, 32);
    ctx.fill();

    ctx.drawImage(sourceCanvas, 182, 240, 660, 660);

    // Footer URL & instructions
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Android Chrome • iPhone Safari', 512, 1015);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '22px monospace';
    ctx.fillText(originUrl, 512, 1068);

    ctx.fillStyle = '#6b7280';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Permanent Direct App URL • Automatic Updates Included', 512, 1130);

    const dataUrl = outCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'coffee-x-f1-permanent-qr.png';
    a.click();
  };

  return (
    <main className="min-h-screen bg-[#07070b] text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="space-y-2 border-b border-white/10 pb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-racing-red/15 border border-racing-red/40 font-mono text-[10px] uppercase tracking-widest text-racing-red">
            <QrCode size={12} />
            <span>Permanent Smartphone App Installer &amp; Table QR</span>
          </div>
          <h1 className="font-orbitron text-3xl sm:text-4xl font-black uppercase tracking-wider text-white">
            Install Coffee × F1 on Your Phone
          </h1>
          <p className="text-sm text-white/70 max-w-2xl leading-relaxed">
            Scan this QR code with any Android or iPhone camera to open and install the standalone Coffee × F1 mobile app. Print or download the QR poster once you host this site on your permanent 24/7 VPS domain so it never expires.
          </p>
        </header>

        {/* Origin Permanence Status Banner */}
        {isPermanentHttps ? (
          <div
            role="status"
            className="rounded-2xl bg-emerald-500/10 border border-emerald-500/35 p-4 flex items-start gap-3 text-xs text-emerald-100"
          >
            <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-orbitron font-bold uppercase text-emerald-300">
                Permanent HTTPS Origin Active ({originUrl})
              </div>
              <p className="mt-1 text-emerald-100/80 leading-relaxed">
                This QR code points directly to your permanent HTTPS domain and will remain valid forever as long as this domain points to your VPS.
              </p>
            </div>
          </div>
        ) : (
          <div
            role="status"
            className="rounded-2xl bg-amber-500/10 border border-amber-500/35 p-4 flex items-start gap-3 text-xs text-amber-100"
          >
            <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-orbitron font-bold uppercase text-amber-300">
                Viewing on Temporary / Local Address ({originUrl})
              </div>
              <p className="text-amber-100/80 leading-relaxed">
                QR codes generated on <code className="text-white">localhost</code> or temporary quick tunnels only work while your local session is open. Deploy to your 24/7 VPS domain (see{' '}
                <code className="text-white">VPS_DEPLOY_GUIDE.md</code>) or run{' '}
                <code className="text-white">npm.cmd run qr:generate -- https://app.yourdomain.com</code> to generate a forever-lasting print QR code.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Crisp Print-Ready QR Card */}
          <div className="lg:col-span-5 rounded-3xl bg-zinc-900/90 border border-white/10 p-6 sm:p-8 flex flex-col items-center text-center space-y-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <Image
                src="/icons/icon-192x192.png"
                alt="Coffee x F1 icon"
                width={44}
                height={44}
                className="w-11 h-11 rounded-2xl border border-white/15"
              />
              <div className="text-left">
                <div className="font-orbitron text-sm font-black uppercase text-white">
                  Coffee × F1
                </div>
                <div className="font-mono text-[10px] text-[#00d2be] uppercase tracking-wider">
                  Concept 1 Standalone PWA
                </div>
              </div>
            </div>

            <div
              ref={qrContainerRef}
              className="p-4 rounded-3xl bg-white shadow-[0_0_40px_rgba(0,210,190,0.16)]"
            >
              <QRCodeCanvas
                value={originUrl}
                size={240}
                level="H"
                includeMargin={false}
                bgColor="#ffffff"
                fgColor="#06070c"
              />
            </div>

            <div className="w-full space-y-2">
              <div className="px-3 py-2 rounded-xl bg-black/60 border border-white/10 font-mono text-[11px] text-white/80 break-all">
                {originUrl}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadQrPng}
                  className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#00d2be] hover:bg-[#00b8a6] text-black font-orbitron text-[10px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Download size={14} />
                  <span>Save QR PNG</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="min-h-[44px] px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-orbitron text-[10px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: 1-Tap Install & Forever Setup Steps */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
              <h2 className="font-orbitron text-lg font-black uppercase tracking-wider text-white flex items-center gap-2">
                <Smartphone size={18} className="text-racing-red" />
                <span>Install on This Device</span>
              </h2>
              <p className="text-xs text-white/70 leading-relaxed">
                {isStandalone
                  ? 'You are already running Coffee x F1 in standalone mobile app mode!'
                  : 'Install Coffee x F1 directly on your smartphone Home Screen for full-screen ordering, table reservations, Paddock Pass loyalty, and automatic background updates.'}
              </p>
              {!isStandalone && (
                <button
                  type="button"
                  onClick={triggerInstall}
                  className="min-h-[48px] px-6 py-3 rounded-2xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-black uppercase tracking-widest inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_24px_rgba(225,6,0,0.3)]"
                >
                  <Download size={16} />
                  <span>Install Coffee × F1 App</span>
                </button>
              )}
            </div>

            <div className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 space-y-4">
              <h2 className="font-orbitron text-base font-black uppercase tracking-wider text-white flex items-center gap-2">
                <ShieldCheck size={18} className="text-emerald-400" />
                <span>How Your QR Code Stays Valid 24/7 Forever</span>
              </h2>
              <ol className="text-xs text-white/75 space-y-2.5 list-decimal pl-5 leading-relaxed">
                <li>
                  Point a domain or subdomain (e.g. <code className="text-white">app.yourdomain.com</code>) DNS <strong>A</strong> record to your Cloud VPS IP address.
                </li>
                <li>
                  Run <code className="text-white">./scripts/vps-setup.sh</code> once on your VPS. Docker + Caddy automatically provision free Let&apos;s Encrypt HTTPS and persistent SQLite storage.
                </li>
                <li>
                  Open <code className="text-white">https://app.yourdomain.com/install-app</code> (or run <code className="text-white">npm.cmd run qr:generate -- https://app.yourdomain.com</code>) and print/save the QR code — it never expires and every future update syncs automatically to phones.
                </li>
              </ol>

              <div className="pt-2 flex flex-wrap gap-3 text-xs">
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-1 text-racing-red hover:underline font-orbitron text-[11px] font-bold uppercase"
                >
                  <span>Browse Menu</span>
                  <ExternalLink size={12} />
                </Link>
                <Link
                  href="/brand-concepts"
                  className="inline-flex items-center gap-1 text-white/75 hover:text-white font-orbitron text-[11px] font-bold uppercase"
                >
                  <span>View Brand Concepts</span>
                  <ExternalLink size={12} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
