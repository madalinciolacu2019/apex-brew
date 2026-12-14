import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { checkRateLimit, getClientIp } from '@/lib/security-core';

const ALLOWED_DOCUMENT_MIME: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

function verifyMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 4) return false;
  if (ext === '.pdf') {
    return buf.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (ext === '.png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === '.jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === '.webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF';
  }
  if (ext === '.pptx' || ext === '.docx') {
    // OOXML ZIP archive magic PK\x03\x04
    return buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
  }
  return false;
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`corporate-upload:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many file uploads. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No presentation or document file provided.' }, { status: 400 });
    }

    const ext = ALLOWED_DOCUMENT_MIME[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: 'Unsupported format. Allowed: PDF, PPTX, DOCX, PNG, JPG, WEBP.' },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_DOC_BYTES) {
      return NextResponse.json({ error: 'File must be between 1 byte and 10 MB.' }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (!verifyMagicBytes(bytes, ext)) {
      return NextResponse.json(
        { error: 'File content signature does not match its declared file type.' },
        { status: 400 }
      );
    }

    const relDir = 'uploads/corporate';
    const targetDir = path.join(process.cwd(), 'public', relDir);
    await fs.mkdir(targetDir, { recursive: true });

    const cleanOriginal = file.name
      .replace(/\.[^/.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .slice(0, 36) || 'presentation';

    const rand = crypto.randomBytes(4).toString('hex');
    const fileName = `${cleanOriginal}-${Date.now()}-${rand}${ext}`;
    const fullPath = path.join(targetDir, fileName);

    await fs.writeFile(fullPath, bytes);

    return NextResponse.json(
      {
        attachmentUrl: `/${relDir}/${fileName}`,
        attachmentName: file.name.slice(0, 120),
        sizeBytes: file.size,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[POST /api/v1/corporate-upload]', err);
    return NextResponse.json({ error: 'Failed to upload corporate attachment.' }, { status: 500 });
  }
}
