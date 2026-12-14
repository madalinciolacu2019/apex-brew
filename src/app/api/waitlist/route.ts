import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { sanitizeText } from '@/lib/security-core';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = sanitizeText(body.email || '').toLowerCase();
    const name = sanitizeText(body.name || 'Guest');
    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
    }

    await prisma.contactMessage.create({
      data: {
        name,
        email,
        subject: 'VIP Paddock Waitlist Signup',
        message: `Preferred blend: ${sanitizeText(body.favoriteBlend || 'House Telemetry Blend')}`,
      },
    });

    return NextResponse.json({
      success: true,
      promoCode: 'PADDOCK10',
      message: 'Registered on the Paddock Pass VIP list.',
    });
  } catch {
    return NextResponse.json({ error: 'Could not process waitlist request' }, { status: 500 });
  }
}
