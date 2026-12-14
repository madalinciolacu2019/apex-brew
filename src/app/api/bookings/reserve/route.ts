import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    return NextResponse.json({
      success: true,
      booking: {
        id: `RES-${Math.floor(1000 + Math.random() * 9000)}`,
        ...body,
        status: 'APPROVED',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Invalid booking payload' }, { status: 400 });
  }
}
