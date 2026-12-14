/**
 * Pure server-side PDF 1.4 Document Generator (Zero external cloud or native binary dependencies).
 * Generates valid, multi-page A4 corporate PDF documents using standard PDF Type1 Helvetica fonts,
 * racing-red & obsidian header bars, wrapped body text, and structured metric tables.
 */

export interface PdfSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  keyValues?: Array<{ label: string; value: string }>;
}

export interface MediaKitPdfOptions {
  title: string;
  subtitle: string;
  versionLabel: string;
  generatedAtIso: string;
  disclaimer: string;
  sections: PdfSection[];
}

function toAsciiPdfSafe(input: string): string {
  const map: Record<string, string> = {
    'ă': 'a',
    'Ă': 'A',
    'â': 'a',
    'Â': 'A',
    'î': 'i',
    'Î': 'I',
    'ș': 's',
    'Ș': 'S',
    'ş': 's',
    'Ş': 'S',
    'ț': 't',
    'Ț': 'T',
    'ţ': 't',
    'Ţ': 'T',
    'é': 'e',
    'É': 'E',
    'è': 'e',
    'ê': 'e',
    'ë': 'e',
    'á': 'a',
    'à': 'a',
    'ä': 'a',
    'ö': 'o',
    'ü': 'u',
    '’': "'",
    '‘': "'",
    '“': '"',
    '”': '"',
    '—': '-',
    '–': '-',
    '•': '*',
    '×': 'x',
    '°': ' deg',
    '€': 'EUR ',
  };

  let out = '';
  for (const ch of input || '') {
    if (map[ch] !== undefined) {
      out += map[ch];
    } else {
      const code = ch.charCodeAt(0);
      if (code >= 32 && code <= 126) {
        out += ch;
      } else if (ch === '\n' || ch === '\r' || ch === '\t') {
        out += ' ';
      }
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

function escapePdfLiteral(str: string): string {
  return toAsciiPdfSafe(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLines(text: string, maxChars: number): string[] {
  const clean = toAsciiPdfSafe(text);
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function generateCorporateMediaKitPdf(opts: MediaKitPdfOptions): Buffer {
  const PAGE_W = 595.28; // A4 width pt
  const PAGE_H = 841.89; // A4 height pt
  const MARGIN_X = 48;
  const BOTTOM_LIMIT = 64;

  const pages: string[][] = [];
  let currentOps: string[] = [];
  let cursorY = PAGE_H - 56;

  const startNewPage = (isFirstPage: boolean) => {
    if (currentOps.length > 0) {
      pages.push(currentOps);
    }
    currentOps = [];

    if (isFirstPage) {
      // Top Obsidian Header Banner
      currentOps.push('0.05 0.05 0.08 rg');
      currentOps.push(`0 ${PAGE_H - 126} ${PAGE_W} 126 re f`);
      // Racing Red Accent Stripe
      currentOps.push('0.882 0.024 0.0 rg');
      currentOps.push(`0 ${PAGE_H - 130} ${PAGE_W} 4 re f`);

      // Brand Badge
      currentOps.push('0.882 0.024 0.0 rg');
      currentOps.push(`${MARGIN_X} ${PAGE_H - 52} 56 22 re f`);
      currentOps.push('1 1 1 rg');
      currentOps.push(`BT /F2 12 Tf ${MARGIN_X + 10} ${PAGE_H - 45} Td (APEX) Tj ET`);

      // Version tag on right
      currentOps.push('0.82 0.82 0.86 rg');
      currentOps.push(
        `BT /F1 8.5 Tf ${PAGE_W - 210} ${PAGE_H - 44} Td (${escapePdfLiteral(
          `CORPORATE MEDIA KIT v${opts.versionLabel}`
        )}) Tj ET`
      );

      // Main Title & Subtitle
      currentOps.push('1 1 1 rg');
      currentOps.push(`BT /F2 18 Tf ${MARGIN_X} ${PAGE_H - 80} Td (${escapePdfLiteral(opts.title)}) Tj ET`);
      currentOps.push('0.82 0.82 0.86 rg');
      const subLines = wrapLines(opts.subtitle, 88);
      let subY = PAGE_H - 98;
      for (const sl of subLines.slice(0, 2)) {
        currentOps.push(`BT /F1 9.5 Tf ${MARGIN_X} ${subY} Td (${escapePdfLiteral(sl)}) Tj ET`);
        subY -= 12;
      }

      cursorY = PAGE_H - 154;
    } else {
      // Continuation page slim top bar
      currentOps.push('0.06 0.06 0.09 rg');
      currentOps.push(`0 ${PAGE_H - 42} ${PAGE_W} 42 re f`);
      currentOps.push('0.882 0.024 0.0 rg');
      currentOps.push(`0 ${PAGE_H - 44} ${PAGE_W} 2 re f`);
      currentOps.push('1 1 1 rg');
      currentOps.push(
        `BT /F2 9.5 Tf ${MARGIN_X} ${PAGE_H - 27} Td (${escapePdfLiteral(
          `${opts.title} - Corporate Media Kit`
        )}) Tj ET`
      );
      cursorY = PAGE_H - 68;
    }
  };

  const ensureSpace = (neededPt: number) => {
    if (cursorY - neededPt < BOTTOM_LIMIT) {
      startNewPage(false);
    }
  };

  startNewPage(true);

  // Generated timestamp metadata bar
  currentOps.push('0.35 0.35 0.40 rg');
  currentOps.push(
    `BT /F1 8.5 Tf ${MARGIN_X} ${cursorY} Td (${escapePdfLiteral(
      `Generated from verified live platform database on ${opts.generatedAtIso.slice(0, 10)}`
    )}) Tj ET`
  );
  cursorY -= 18;

  for (const section of opts.sections) {
    ensureSpace(44);

    // Section Red Bar + Heading
    currentOps.push('0.882 0.024 0.0 rg');
    currentOps.push(`${MARGIN_X} ${cursorY - 2} 4 13 re f`);
    currentOps.push('0.08 0.08 0.11 rg');
    currentOps.push(
      `BT /F2 11.5 Tf ${MARGIN_X + 10} ${cursorY} Td (${escapePdfLiteral(
        section.heading.toUpperCase()
      )}) Tj ET`
    );
    cursorY -= 8;
    currentOps.push('0.86 0.86 0.89 RG 0.6 w');
    currentOps.push(`${MARGIN_X} ${cursorY} ${PAGE_W - MARGIN_X} ${cursorY} l S`);
    cursorY -= 14;

    if (section.paragraphs) {
      for (const p of section.paragraphs) {
        const lines = wrapLines(p, 92);
        for (const ln of lines) {
          ensureSpace(14);
          currentOps.push('0.16 0.16 0.20 rg');
          currentOps.push(`BT /F1 9.5 Tf ${MARGIN_X} ${cursorY} Td (${escapePdfLiteral(ln)}) Tj ET`);
          cursorY -= 13;
        }
        cursorY -= 4;
      }
    }

    if (section.keyValues && section.keyValues.length > 0) {
      for (const kv of section.keyValues) {
        ensureSpace(18);
        currentOps.push('0.95 0.95 0.97 rg');
        currentOps.push(`${MARGIN_X} ${cursorY - 4} ${PAGE_W - MARGIN_X * 2} 16 re f`);
        currentOps.push('0.12 0.12 0.16 rg');
        currentOps.push(
          `BT /F2 8.8 Tf ${MARGIN_X + 6} ${cursorY} Td (${escapePdfLiteral(kv.label)}) Tj ET`
        );
        currentOps.push('0.882 0.024 0.0 rg');
        currentOps.push(
          `BT /F2 8.8 Tf ${MARGIN_X + 215} ${cursorY} Td (${escapePdfLiteral(kv.value)}) Tj ET`
        );
        cursorY -= 18;
      }
      cursorY -= 4;
    }

    if (section.bullets && section.bullets.length > 0) {
      for (const b of section.bullets) {
        const lines = wrapLines(b, 86);
        lines.forEach((ln, idx) => {
          ensureSpace(14);
          if (idx === 0) {
            currentOps.push('0.882 0.024 0.0 rg');
            currentOps.push(`BT /F2 9.5 Tf ${MARGIN_X + 4} ${cursorY} Td (*) Tj ET`);
          }
          currentOps.push('0.16 0.16 0.20 rg');
          currentOps.push(`BT /F1 9.3 Tf ${MARGIN_X + 16} ${cursorY} Td (${escapePdfLiteral(ln)}) Tj ET`);
          cursorY -= 12.5;
        });
        cursorY -= 2;
      }
    }

    cursorY -= 8;
  }

  // Legal Disclaimer Box at end
  const disclaimerLines = wrapLines(opts.disclaimer, 90);
  ensureSpace(disclaimerLines.length * 11 + 30);
  const boxHeight = disclaimerLines.length * 11 + 18;
  currentOps.push('0.96 0.95 0.95 rg');
  currentOps.push(`${MARGIN_X} ${cursorY - boxHeight + 10} ${PAGE_W - MARGIN_X * 2} ${boxHeight} re f`);
  currentOps.push('0.882 0.024 0.0 RG 0.8 w');
  currentOps.push(`${MARGIN_X} ${cursorY - boxHeight + 10} ${PAGE_W - MARGIN_X * 2} ${boxHeight} re S`);

  let dy = cursorY - 2;
  for (const dl of disclaimerLines) {
    currentOps.push('0.25 0.12 0.12 rg');
    currentOps.push(`BT /F1 8 Tf ${MARGIN_X + 8} ${dy} Td (${escapePdfLiteral(dl)}) Tj ET`);
    dy -= 10.5;
  }

  pages.push(currentOps);

  // Stamp page footers with page numbers
  const totalPages = pages.length;
  pages.forEach((ops, idx) => {
    ops.push('0.85 0.85 0.88 RG 0.5 w');
    ops.push(`${MARGIN_X} 42 ${PAGE_W - MARGIN_X} 42 l S`);
    ops.push('0.45 0.45 0.50 rg');
    ops.push(
      `BT /F1 8 Tf ${MARGIN_X} 28 Td (${escapePdfLiteral(
        'Independent Motorsport-Inspired Hospitality Platform - Verified Corporate Media Kit'
      )}) Tj ET`
    );
    ops.push(
      `BT /F2 8 Tf ${PAGE_W - MARGIN_X - 52} 28 Td (${escapePdfLiteral(
        `Page ${idx + 1} of ${totalPages}`
      )}) Tj ET`
    );
  });

  // Assemble PDF 1.4 objects
  // Object 1: Catalog, Object 2: Pages, Object 3: Helvetica (/F1), Object 4: Helvetica-Bold (/F2)
  // For each page i: PageObj = 5 + i*2, ContentObj = 6 + i*2
  const objects: string[] = [];
  const pageObjectIds: number[] = [];

  for (let i = 0; i < pages.length; i++) {
    pageObjectIds.push(5 + i * 2);
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj');
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${
      pages.length
    } >>\nendobj`
  );
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj');
  objects.push(
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj'
  );

  for (let i = 0; i < pages.length; i++) {
    const pageObjId = 5 + i * 2;
    const contentObjId = 6 + i * 2;
    const streamBody = pages[i].join('\n');
    const streamLen = Buffer.byteLength(streamBody, 'ascii');

    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W.toFixed(
        2
      )} ${PAGE_H.toFixed(
        2
      )}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj`
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamBody}\nendstream\nendobj`
    );
  }

  const header = '%PDF-1.4\n';
  const offsets: number[] = [0];
  let body = '';
  let byteCursor = Buffer.byteLength(header, 'ascii');

  for (const obj of objects) {
    offsets.push(byteCursor);
    const chunk = `${obj}\n`;
    body += chunk;
    byteCursor += Buffer.byteLength(chunk, 'ascii');
  }

  const xrefOffset = byteCursor;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  const trailer = `trailer\n<< /Size ${
    objects.length + 1
  } /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(header + body + xref + trailer, 'ascii');
}
