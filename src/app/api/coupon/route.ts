import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';

const COUPONS = [
  { code: 'PITSTOP15', discount_rate: 0.15, active: true },
  { code: 'PADDOCK10', discount_rate: 0.1, active: true },
  { code: 'ERS20', discount_rate: 0.2, active: true },
  { code: 'CHAMPION30', discount_rate: 0.3, active: true },
];

export async function GET() {
  return NextResponse.json({ coupons: COUPONS });
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const { code, discountRate } = await req.json();
    const formattedCode = String(code || '').trim().toUpperCase();
    const rate = Number(discountRate);
    if (!formattedCode || Number.isNaN(rate) || rate <= 0 || rate > 1) {
      return NextResponse.json({ error: 'Invalid coupon parameters' }, { status: 400 });
    }
    return NextResponse.json({
      success: true,
      coupon: { code: formattedCode, discount_rate: rate, active: true },
    });
  } catch {
    return NextResponse.json({ error: 'Unauthorized or invalid request' }, { status: 403 });
  }
}
