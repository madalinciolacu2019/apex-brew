import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { safeStringSchema, sanitizeInput } from '@/lib/security';
import { getCurrentUser } from '@/lib/auth';

const inMemoryReviews = [
  {
    id: 'rev-1',
    product_id: '1',
    user_name: 'Radu M.',
    rating: 5,
    comment: 'Exceptional espresso calibration and warm atmosphere on Tomis 65.',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'rev-2',
    product_id: '2',
    user_name: 'Ioana C.',
    rating: 5,
    comment: 'Silky oat milk flat white and effortless Order Ahead pickup.',
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
];

const reviewSchema = z.object({
  productId: z.union([z.string(), z.number()]).transform((val) => String(val)),
  rating: z.coerce.number().int().min(1).max(5),
  comment: safeStringSchema.optional(),
  userName: z.string().min(1).transform(sanitizeInput),
});

export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get('productId');
  const list = productId
    ? inMemoryReviews.filter((r) => r.product_id === productId || inMemoryReviews.length <= 4)
    : inMemoryReviews;
  return NextResponse.json({ reviews: list });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in required to submit a review.' }, { status: 401 });
  }
  const raw = await req.json();
  const parsed = reviewSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid review data' }, { status: 400 });
  }
  const entry = {
    id: `rev-${Date.now()}`,
    product_id: parsed.data.productId,
    user_name: parsed.data.userName || user.fullName,
    rating: parsed.data.rating,
    comment: parsed.data.comment || '',
    created_at: new Date().toISOString(),
  };
  inMemoryReviews.unshift(entry);
  return NextResponse.json({ success: true, review: entry });
}
