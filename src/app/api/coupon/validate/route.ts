import { NextRequest, NextResponse } from 'next/server';

const COUPONS: Record<string, number> = {
  PITSTOP15: 0.15,
  PADDOCK10: 0.1,
  ERS20: 0.2,
  CHAMPION30: 0.3,
};

export async function POST(request: NextRequest) {
  try {
    const { code } = await request.json();
    if (!code || typeof code !== 'string') {
      return NextResponse.json({ valid: false, error: 'Invalid request' }, { status: 400 });
    }
    const formatted = code.trim().toUpperCase();
    const rate = COUPONS[formatted];
    if (rate === undefined) {
      return NextResponse.json({ valid: false, error: 'Coupon not found' }, { status: 200 });
    }
    return NextResponse.json({ valid: true, code: formatted, discountRate: rate }, { status: 200 });
  } catch {
    return NextResponse.json({ valid: false, error: 'Server error' }, { status: 500 });
  }
}
