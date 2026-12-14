import { NextRequest, NextResponse } from 'next/server';

// Legacy endpoint redirecting/delegating to local /api/v1/orders Order Ahead flow.
// No external online payment gateway (Stripe/PayPal) is used; payments are Pay at Location, Cash at Collection, or Staff Manual.
export async function POST(req: NextRequest) {
  const payload = await req.json().catch(() => ({}));
  return NextResponse.json(
    {
      error: 'USE_LOCAL_ORDER_AHEAD',
      message: 'Online payment gateways are disabled. Submit orders via /api/v1/orders with Pay at Location or Cash at Collection.',
      received: Boolean(payload),
    },
    { status: 400 }
  );
}
