import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QRCodeSVG } from 'qrcode.react';

const TEMP_TUNNEL_PATTERNS = [
  'trycloudflare.com',
  'lhr.life',
  'localhost.run',
  'ngrok-free.app',
  'ngrok.io',
  'localhost',
  '127.0.0.1',
];

function parseArgs(argv) {
  let targetUrl = '';
  let allowTemp = false;

  for (const arg of argv) {
    if (arg === '--allow-temp') {
      allowTemp = true;
    } else if (!arg.startsWith('-') && !targetUrl) {
      targetUrl = arg.trim();
    }
  }
  return { targetUrl, allowTemp };
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function main() {
  const { targetUrl, allowTemp } = parseArgs(process.argv.slice(2));
  const rawUrl = targetUrl || process.env.NEXT_PUBLIC_SITE_URL || '';

  if (!rawUrl) {
    console.error('Usage: npm run qr:generate -- https://app.yourdomain.com');
    process.exit(1);
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    console.error(`Invalid URL provided: ${rawUrl}`);
    process.exit(1);
  }

  if (parsed.protocol !== 'https:' && !allowTemp) {
    console.error(
      `Permanent smartphone QR codes MUST use https:// (received ${parsed.protocol}). Deploy with Docker + Caddy first or pass your permanent https:// domain.`
    );
    process.exit(1);
  }

  const hostLower = parsed.hostname.toLowerCase();
  const isTemporary = TEMP_TUNNEL_PATTERNS.some(
    (tmp) => hostLower === tmp || hostLower.endsWith(`.${tmp}`)
  );

  if (isTemporary && !allowTemp) {
    console.error(
      `Refusing to bake a temporary/local hostname ("${parsed.hostname}") into a permanent QR code because it will expire!\nPass your permanent custom VPS domain instead, e.g.:\n  npm run qr:generate -- https://app.yourdomain.com`
    );
    process.exit(1);
  }

  const cleanOriginUrl = parsed.origin;
  const qrDir = path.join(process.cwd(), 'public', 'qr');
  fs.mkdirSync(qrDir, { recursive: true });

  const svgMarkup = renderToStaticMarkup(
    React.createElement(QRCodeSVG, {
      value: cleanOriginUrl,
      size: 512,
      level: 'H',
      includeMargin: true,
      bgColor: '#ffffff',
      fgColor: '#06070c',
    })
  );

  const svgPath = path.join(qrDir, 'coffee-x-f1-permanent-qr.svg');
  fs.writeFileSync(svgPath, svgMarkup, 'utf8');

  const safeUrl = escapeHtml(cleanOriginUrl);
  const standHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Coffee x F1 — Official Permanent App QR Stand</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #06070c; color: #fff; display: grid; place-items: center; min-height: 100vh; }
    .card { width: 420px; padding: 36px; border-radius: 28px; background: #0d0e15; border: 2px solid #00d2be; text-align: center; box-shadow: 0 24px 64px rgba(0,0,0,0.65); }
    .tag { color: #00d2be; font-family: monospace; font-size: 12px; letter-spacing: 0.2em; text-transform: uppercase; margin-bottom: 8px; }
    h1 { margin: 0 0 18px; font-size: 32px; letter-spacing: 0.08em; }
    .qr { background: #fff; padding: 16px; border-radius: 20px; display: inline-block; }
    .qr svg { width: 280px; height: 280px; display: block; }
    .url { margin-top: 18px; font-family: monospace; font-size: 13px; color: #d1d5db; word-break: break-all; }
    .steps { margin-top: 14px; font-size: 13px; color: #9ca3af; line-height: 1.5; }
    @media print { body { background: #fff; } .card { box-shadow: none; } }
  </style>
</head>
<body>
  <main class="card">
    <div class="tag">Coffee × F1 • Mobile Experience</div>
    <h1>SCAN TO INSTALL APP</h1>
    <div class="qr">${svgMarkup}</div>
    <div class="url">${safeUrl}</div>
    <p class="steps">Scan with your phone camera → Open in Chrome or Safari → Tap <strong>Install / Add to Home Screen</strong></p>
  </main>
</body>
</html>
`;

  const htmlPath = path.join(qrDir, 'print-qr-stand.html');
  fs.writeFileSync(htmlPath, standHtml, 'utf8');

  console.log(`Generated permanent Coffee x F1 QR code for: ${cleanOriginUrl}`);
  console.log(`  - Vector SVG:      ${svgPath}`);
  console.log(`  - Print Table Card: ${htmlPath}`);
}

main();
