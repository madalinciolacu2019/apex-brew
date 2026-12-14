import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getProductionReadinessReport } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';

export async function GET() {
  const timestamp = new Date().toISOString();
  const readiness = getProductionReadinessReport();

  let dbOk = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbOk = true;
  } catch (error) {
    console.error('[Health Check] Database ping failed:', error instanceof Error ? error.message : 'unknown error');
  }

  const status = dbOk ? 'ok' : 'degraded';

  return NextResponse.json(
    {
      status,
      service: 'coffee-x-f1',
      timestamp,
      database: {
        ok: dbOk,
        provider: readiness.databaseProvider,
      },
      independence: {
        isPermanentHttpsUrl: readiness.isPermanentHttpsUrl,
        isLocalOrTemporaryOrigin: readiness.isLocalOrTemporaryOrigin,
        sessionSecretReady: readiness.sessionSecretReady,
        aiSupportMode: readiness.aiSupportMode,
        warnings: readiness.warnings,
      },
      pwa: {
        swVersion: 'coffee-x-f1-pwa-v4',
        updatesEndpoint: '/api/pwa/version',
      },
    },
    {
      status: dbOk ? 200 : 503,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        Pragma: 'no-cache',
        Expires: '0',
      },
    }
  );
}
