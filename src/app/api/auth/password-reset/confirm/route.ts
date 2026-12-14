import { NextRequest, NextResponse } from 'next/server';
import { completeSecurePasswordReset } from '@/lib/accountSupportService';
import { checkRateLimit, getClientIp } from '@/lib/security-core';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`pwd-confirm:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many reset confirmation attempts. Wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const token = typeof body.token === 'string' ? body.token : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    const result = await completeSecurePasswordReset({
      token,
      newPassword,
      ipAddress: ip,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      success: true,
      message: result.message,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to complete password reset at this time.' },
      { status: 500 }
    );
  }
}
