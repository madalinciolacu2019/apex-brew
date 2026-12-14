import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import fs from 'node:fs/promises';
import { AuthError, requireAdmin } from '@/lib/auth';

const ALLOWED_MIME: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file uploaded.' }, { status: 400 });
    }

    const ext = ALLOWED_MIME[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: 'Unsupported image format. Allowed: PNG, JPG, WEBP, AVIF.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image must be 5 MB or smaller.' }, { status: 400 });
    }

    const relDir = process.env.UPLOAD_PUBLIC_DIR || 'uploads/products';
    const targetDir = path.join(process.cwd(), 'public', relDir);
    await fs.mkdir(targetDir, { recursive: true });

    const safeBase = file.name
      .replace(/\.[^/.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .slice(0, 40) || 'product';
    const fileName = `${safeBase}-${Date.now()}${ext}`;
    const fullPath = path.join(targetDir, fileName);

    const bytes = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(fullPath, bytes);

    const publicUrl = `/${relDir.replace(/\\/g, '/')}/${fileName}`;
    return NextResponse.json({ imageUrl: publicUrl }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[POST /api/v1/upload]', err);
    return NextResponse.json({ error: 'Failed to save uploaded image.' }, { status: 500 });
  }
}
