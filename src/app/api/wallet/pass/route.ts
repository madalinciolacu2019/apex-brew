import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getCanonicalSiteUrl } from '@/lib/siteConfig';

export async function GET() {
  const user = await getCurrentUser();
  const baseUrl = getCanonicalSiteUrl();

  return NextResponse.json({
    formatVersion: 1,
    organizationName: 'APEX Paddock Café & Bistro',
    description: 'Paddock Pass Loyalty Card',
    serialNumber: user?.loyalty?.memberCode || 'PP-GUEST',
    tier: user?.loyalty?.tier || 'ROOKIE',
    points: user?.loyalty?.points || 0,
    webServiceURL: `${baseUrl}/api/v1/loyalty`,
  });
}
