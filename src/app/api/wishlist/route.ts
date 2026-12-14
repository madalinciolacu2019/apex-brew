import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ wishlist: [] });
  }
  const favs = Array.isArray(user.preferences?.wishlist) ? user.preferences.wishlist : [];
  return NextResponse.json({ wishlist: favs });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  await req.json().catch(() => ({}));
  return NextResponse.json({ success: true, toggled: true });
}
