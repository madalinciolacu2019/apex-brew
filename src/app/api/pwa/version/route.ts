import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const PROCESS_BOOT_STAMP = new Date().toISOString();

function resolveBuildId(): string {
  try {
    const buildIdPath = path.join(process.cwd(), '.next', 'BUILD_ID');
    if (fs.existsSync(buildIdPath)) {
      const content = fs.readFileSync(buildIdPath, 'utf8').trim();
      if (content) return content;
    }
  } catch {
    // fallback below
  }

  return (
    process.env.NEXT_PUBLIC_APP_VERSION ||
    process.env.npm_package_version ||
    PROCESS_BOOT_STAMP
  );
}

export async function GET() {
  const pkgVersion = process.env.npm_package_version || '0.1.0';
  const buildId = resolveBuildId();
  const shortBuild = buildId.slice(0, 6);
  const swVersion = 'coffee-x-f1-pwa-v4';
  const version = `${pkgVersion}-${shortBuild}`;
  const displayVersion = `v${pkgVersion} (${shortBuild})`;

  return NextResponse.json(
    {
      name: 'Coffee x F1',
      version,
      displayVersion,
      pkgVersion,
      buildId,
      swVersion,
      updatedAt: PROCESS_BOOT_STAMP,
      highlights: [
        'Improved performance',
        'Bug fixes',
        'New features',
        'Better mobile experience',
      ],
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        Pragma: 'no-cache',
        Expires: '0',
      },
    }
  );
}
