import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, requireAdmin } from '@/lib/auth';
import { categoryInputSchema, productInputSchema } from '@/lib/validators';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const locationId = searchParams.get('locationId') || undefined;
    const categorySlug = searchParams.get('category') || undefined;
    const search = searchParams.get('q')?.trim() || undefined;
    const includeUnavailable = searchParams.get('includeUnavailable') === 'true';

    const categories = await prisma.category.findMany({
      where: includeUnavailable ? {} : { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    const products = await prisma.product.findMany({
      where: {
        ...(includeUnavailable ? {} : { isAvailable: true }),
        ...(categorySlug && categorySlug !== 'all'
          ? { category: { slug: categorySlug } }
          : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { shortDescription: { contains: search } },
                { description: { contains: search } },
                { ingredients: { contains: search } },
              ],
            }
          : {}),
      },
      include: {
        category: true,
        options: {
          where: { isAvailable: true },
          orderBy: { sortOrder: 'asc' },
        },
        locationLinks: locationId ? { where: { locationId } } : true,
      },
      orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
    });

    const mapped = products.map((p) => {
      const locLink = locationId
        ? p.locationLinks.find((l) => l.locationId === locationId)
        : undefined;
      const effectiveAvailable = p.isAvailable && (locLink ? locLink.isAvailable : true);
      const effectivePriceRon = locLink?.priceOverrideRon ?? p.priceRon;

      return {
        id: p.id,
        slug: p.slug,
        sku: p.sku,
        categoryId: p.categoryId,
        categorySlug: p.category.slug,
        categoryName: p.category.name,
        name: p.name,
        shortDescription: p.shortDescription,
        description: p.description,
        priceRon: effectivePriceRon,
        basePriceRon: p.priceRon,
        imageUrl: p.imageUrl,
        ingredients: p.ingredients,
        allergens: p.allergens,
        calories: p.calories,
        proteinG: p.proteinG,
        carbsG: p.carbsG,
        fatG: p.fatG,
        caffeineMg: p.caffeineMg,
        prepTimeMin: p.prepTimeMin,
        prepStationType: p.prepStationType,
        telemetryCode: p.telemetryCode,
        removableIngredients: p.removableIngredients,
        isFeatured: p.isFeatured,
        isSpecial: p.isSpecial,
        isBestseller: p.isBestseller,
        isNew: p.isNew,
        isSeasonal: p.isSeasonal,
        isRecommended: p.isRecommended,
        isAvailable: effectiveAvailable,
        options: p.options,
      };
    });

    return NextResponse.json({ categories, products: mapped });
  } catch (err) {
    console.error('[GET /api/v1/menu]', err);
    return NextResponse.json({ error: 'Failed to load menu.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();

    if (raw.entity === 'category') {
      const parsedCat = categoryInputSchema.safeParse(raw);
      if (!parsedCat.success) {
        return NextResponse.json(
          { error: parsedCat.error.issues[0]?.message || 'Invalid category data.' },
          { status: 400 }
        );
      }
      const cat = await prisma.category.create({ data: parsedCat.data });
      return NextResponse.json({ category: cat }, { status: 201 });
    }

    const parsed = productInputSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid product payload.' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const baseSlug =
      data.slug ||
      data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    const sku = data.sku || `APX-${Math.floor(1000 + Math.random() * 9000)}`;

    const created = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.create({
        data: {
          categoryId: data.categoryId,
          slug,
          sku,
          name: data.name,
          shortDescription: data.shortDescription,
          description: data.description,
          priceRon: data.priceRon,
          imageUrl: data.imageUrl,
          ingredients: data.ingredients,
          allergens: data.allergens,
          calories: data.calories ?? null,
          proteinG: data.proteinG ?? null,
          carbsG: data.carbsG ?? null,
          fatG: data.fatG ?? null,
          caffeineMg: data.caffeineMg ?? null,
          prepTimeMin: data.prepTimeMin,
          prepStationType: data.prepStationType ?? 'COFFEE_BAR',
          telemetryCode: data.telemetryCode ?? null,
          removableIngredients: data.removableIngredients ?? '',
          isFeatured: data.isFeatured,
          isSpecial: data.isSpecial,
          isBestseller: data.isBestseller,
          isNew: data.isNew,
          isSeasonal: data.isSeasonal,
          isRecommended: data.isRecommended,
          isAvailable: data.isAvailable,
          options:
            data.options && data.options.length > 0
              ? {
                  create: data.options.map((opt, idx) => ({
                    groupName: opt.groupName,
                    optionName: opt.optionName,
                    priceDeltaRon: opt.priceDeltaRon,
                    isRequired: opt.isRequired,
                    allowMultiple: opt.allowMultiple ?? false,
                    maxSelections: opt.maxSelections ?? 1,
                    sortOrder: idx + 1,
                  })),
                }
              : undefined,
        },
        include: { category: true, options: true },
      });

      const locations = await tx.location.findMany({ select: { id: true } });
      if (locations.length > 0) {
        await tx.locationProduct.createMany({
          data: locations.map((loc) => ({
            locationId: loc.id,
            productId: prod.id,
            isAvailable: data.isAvailable,
          })),
        });
      }

      return prod;
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[POST /api/v1/menu]', err);
    return NextResponse.json({ error: 'Could not create product.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();
    const { id, locationId, locationAvailable, ...updates } = raw;

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Product id is required.' }, { status: 400 });
    }

    if (locationId && typeof locationAvailable === 'boolean') {
      await prisma.locationProduct.upsert({
        where: { locationId_productId: { locationId, productId: id } },
        update: { isAvailable: locationAvailable },
        create: { locationId, productId: id, isAvailable: locationAvailable },
      });
    }

    const allowedData: Record<string, unknown> = {};
    if (typeof updates.name === 'string') allowedData.name = updates.name.trim();
    if (typeof updates.categoryId === 'string') allowedData.categoryId = updates.categoryId;
    if (typeof updates.shortDescription === 'string') allowedData.shortDescription = updates.shortDescription.trim();
    if (typeof updates.description === 'string') allowedData.description = updates.description.trim();
    if (typeof updates.priceRon === 'number' && updates.priceRon > 0) allowedData.priceRon = updates.priceRon;
    if (typeof updates.imageUrl === 'string') allowedData.imageUrl = updates.imageUrl.trim();
    if (typeof updates.ingredients === 'string') allowedData.ingredients = updates.ingredients.trim();
    if (typeof updates.allergens === 'string') allowedData.allergens = updates.allergens.trim();
    if (typeof updates.isAvailable === 'boolean') allowedData.isAvailable = updates.isAvailable;
    if (typeof updates.isFeatured === 'boolean') allowedData.isFeatured = updates.isFeatured;
    if (typeof updates.isSpecial === 'boolean') allowedData.isSpecial = updates.isSpecial;
    if (typeof updates.isBestseller === 'boolean') allowedData.isBestseller = updates.isBestseller;
    if (typeof updates.isNew === 'boolean') allowedData.isNew = updates.isNew;
    if (typeof updates.isSeasonal === 'boolean') allowedData.isSeasonal = updates.isSeasonal;
    if (typeof updates.isRecommended === 'boolean') allowedData.isRecommended = updates.isRecommended;
    if (typeof updates.removableIngredients === 'string') {
      allowedData.removableIngredients = updates.removableIngredients.trim();
    }
    if (updates.calories !== undefined) {
      allowedData.calories = updates.calories === null || updates.calories === '' ? null : Number(updates.calories);
    }
    if (updates.proteinG !== undefined) {
      allowedData.proteinG = updates.proteinG === null || updates.proteinG === '' ? null : Number(updates.proteinG);
    }
    if (updates.carbsG !== undefined) {
      allowedData.carbsG = updates.carbsG === null || updates.carbsG === '' ? null : Number(updates.carbsG);
    }
    if (updates.fatG !== undefined) {
      allowedData.fatG = updates.fatG === null || updates.fatG === '' ? null : Number(updates.fatG);
    }
    if (updates.caffeineMg !== undefined) {
      allowedData.caffeineMg = updates.caffeineMg === null || updates.caffeineMg === '' ? null : Number(updates.caffeineMg);
    }
    if (typeof updates.telemetryCode === 'string') allowedData.telemetryCode = updates.telemetryCode.trim();
    if (typeof updates.prepTimeMin === 'number' && updates.prepTimeMin >= 1 && updates.prepTimeMin <= 120) {
      allowedData.prepTimeMin = Math.round(updates.prepTimeMin);
    }
    if (
      typeof updates.prepStationType === 'string' &&
      ['COFFEE_BAR', 'KITCHEN', 'PASTRY_BAR'].includes(updates.prepStationType)
    ) {
      allowedData.prepStationType = updates.prepStationType;
    }

    if (Array.isArray(updates.options)) {
      await prisma.productOption.deleteMany({ where: { productId: id } });
      if (updates.options.length > 0) {
        await prisma.productOption.createMany({
          data: updates.options.map((opt: Record<string, unknown>, idx: number) => ({
            productId: id,
            groupName: String(opt.groupName || 'Customization').trim(),
            optionName: String(opt.optionName || 'Option').trim(),
            priceDeltaRon: Number(opt.priceDeltaRon) || 0,
            isRequired: Boolean(opt.isRequired),
            allowMultiple: Boolean(opt.allowMultiple),
            maxSelections: Math.max(1, Number(opt.maxSelections) || 1),
            isAvailable: true,
            sortOrder: idx + 1,
          })),
        });
      }
    }

    const product =
      Object.keys(allowedData).length > 0
        ? await prisma.product.update({
            where: { id },
            data: allowedData,
            include: { category: true, options: true },
          })
        : await prisma.product.findUnique({
            where: { id },
            include: { category: true, options: true },
          });

    return NextResponse.json({ product });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[PATCH /api/v1/menu]', err);
    return NextResponse.json({ error: 'Could not update product.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin();
    const id = request.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Product id is required.' }, { status: 400 });
    }

    // Check if product is referenced in historical order items; if so, archive cleanly or delete if unused
    const orderRefs = await prisma.orderItem.count({ where: { productId: id } });
    if (orderRefs > 0) {
      await prisma.product.update({
        where: { id },
        data: { isAvailable: false },
      });
      return NextResponse.json({
        deleted: false,
        archived: true,
        message: 'Product has historical orders and was marked unavailable.',
      });
    }

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[DELETE /api/v1/menu]', err);
    return NextResponse.json({ error: 'Could not delete product.' }, { status: 500 });
  }
}
