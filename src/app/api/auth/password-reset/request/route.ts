import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { initiateSecurePasswordReset } from '@/lib/accountSupportService';
import { getClientIp } from '@/lib/security-core';

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const currentUser = await getCurrentUser();
    const body = await request.json().catch(() => ({}));
    const identifier = typeof body.identifier === 'string' ? body.identifier : '';

    const result = await initiateSecurePasswordReset({
      identifier,
      initiatedVia: 'SELF_SERVICE',
      ipAddress: ip,
      actorUserId: currentUser?.id ?? null,
    });

    if (!result.ok) {
      const status = result.reason === 'ACCOUNT_RESTRICTED' ? 403 : 400;
      return NextResponse.json(
        {
          error: result.error || result.message,
          reason: result.reason || 'RESET_REJECTED',
        },
        { status }
      );
    }

    return NextResponse.json({
      initiated: true,
      expiresInMinutes: result.expiresInMinutes,
      message: result.message,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to process password reset request at this time.' },
      { status: 500 }
    );
  }
}
