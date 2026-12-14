import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, requireUser } from '@/lib/auth';

export async function GET() {
  try {
    const user = await requireUser();
    const favorites = await prisma.favoriteProduct.findMany({
      where: { userId: user.id },
      include: {
        product: {
          include: {
            category: true,
            options: { where: { isAvailable: true }, orderBy: { sortOrder: 'asc' } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      favoriteIds: favorites.map((f) => f.productId),
      favorites: favorites.map((f) => ({
        id: f.id,
        productId: f.productId,
        createdAt: f.createdAt,
        product: {
          id: f.product.id,
          slug: f.product.slug,
          name: f.product.name,
          shortDescription: f.product.shortDescription,
          priceRon: f.product.priceRon,
          imageUrl: f.product.imageUrl,
          categoryName: f.product.category.name,
          categorySlug: f.product.category.slug,
          prepTimeMin: f.product.prepTimeMin,
          isAvailable: f.product.isAvailable,
          options: f.product.options,
        },
      })),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ favoriteIds: [], favorites: [] });
    }
    console.error('[GET /api/v1/favorites]', err);
    return NextResponse.json({ error: 'Failed to load favorite products.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const productId = String(body.productId || '').trim();
    if (!productId) {
      return NextResponse.json({ error: 'productId is required.' }, { status: 400 });
    }

    const prod = await prisma.product.findUnique({ where: { id: productId } });
    if (!prod) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }

    const existing = await prisma.favoriteProduct.findUnique({
      where: { userId_productId: { userId: user.id, productId } },
    });

    if (existing) {
      await prisma.favoriteProduct.delete({ where: { id: existing.id } });
      return NextResponse.json({ favorited: false, productId });
    }

    await prisma.favoriteProduct.create({
      data: { userId: user.id, productId },
    });

    return NextResponse.json({ favorited: true, productId }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[POST /api/v1/favorites]', err);
    return NextResponse.json({ error: 'Failed to toggle favorite product.' }, { status: 500 });
  }
}
