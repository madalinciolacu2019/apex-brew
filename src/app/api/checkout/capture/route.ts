import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    { error: 'Online capture disabled; staff mark orders paid via /api/v1/orders.' },
    { status: 400 }
  );
}
