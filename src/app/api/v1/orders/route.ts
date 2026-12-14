import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, getCurrentUser, requireStaff } from '@/lib/auth';
import { createOrderSchema, updateOrderStatusSchema } from '@/lib/validators';
import { calculateOrderPoints, computeTier, meetsTierRequirement } from '@/lib/loyalty';
import { checkRateLimit, getClientIp } from '@/lib/security-core';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const orderNumber = searchParams.get('orderNumber')?.trim();
    const scope = searchParams.get('scope') || 'mine'; // mine | staff | lookup

    // Public/guest order status lookup by exact order number
    if (orderNumber) {
      const order = await prisma.order.findUnique({
        where: { orderNumber: orderNumber.toUpperCase() },
        include: {
          location: { select: { id: true, name: true, shortName: true, address: true, phone: true } },
          table: { select: { id: true, code: true, name: true, zone: true } },
          reservation: { select: { id: true, reservationCode: true, date: true, startTime: true } },
          items: true,
          payment: true,
        },
      });
      if (!order) {
        return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
      }
      return NextResponse.json({ order });
    }

    // Active table orders status lookup (for guests seated at a QR table today)
    const tableCode = searchParams.get('tableCode')?.trim().toUpperCase();
    const tableLocationId = searchParams.get('locationId')?.trim();
    if (scope === 'table' && tableCode && tableLocationId) {
      const since = new Date(Date.now() - 12 * 60 * 60 * 1000);
      const tableOrders = await prisma.order.findMany({
        where: {
          locationId: tableLocationId,
          table: { code: tableCode },
          createdAt: { gte: since },
          status: { in: ['NEW', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED'] },
        },
        select: {
          orderNumber: true,
          status: true,
          estimatedPrepMin: true,
          totalRon: true,
          createdAt: true,
          table: { select: { code: true, name: true } },
          items: {
            select: {
              id: true,
              productName: true,
              quantity: true,
              stationStatus: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
      return NextResponse.json({ orders: tableOrders });
    }

    if (scope === 'staff') {
      await requireStaff();
      const locationId = searchParams.get('locationId') || undefined;
      const status = searchParams.get('status') || undefined;
      const dateStr = searchParams.get('date') || undefined;

      let dateWhere = {};
      if (dateStr) {
        const start = new Date(`${dateStr}T00:00:00`);
        const end = new Date(`${dateStr}T23:59:59.999`);
        dateWhere = { createdAt: { gte: start, lte: end } };
      }

      const stationFilter = searchParams.get('station') || undefined;

      const [orders, prepStations] = await Promise.all([
        prisma.order.findMany({
          where: {
            ...(locationId ? { locationId } : {}),
            ...(status && status !== 'ALL' ? { status } : {}),
            ...(stationFilter && stationFilter !== 'ALL'
              ? { items: { some: { prepStation: stationFilter } } }
              : {}),
            ...dateWhere,
          },
          include: {
            location: { select: { id: true, name: true, shortName: true } },
            table: { select: { id: true, code: true, name: true, zone: true } },
            reservation: { select: { id: true, reservationCode: true, date: true, startTime: true } },
            items: true,
            payment: {
              include: {
                markedPaidBy: { select: { id: true, fullName: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 150,
        }),
        prisma.preparationStation.findMany({
          where: {
            ...(locationId ? { locationId } : {}),
            isActive: true,
          },
          orderBy: { code: 'asc' },
        }),
      ]);

      return NextResponse.json({ orders, prepStations });
    }

    // Registered customer's own order history
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ orders: [] });
    }

    const orders = await prisma.order.findMany({
      where: {
        OR: [{ userId: user.id }, { customerEmail: user.email }],
      },
      include: {
        location: { select: { id: true, name: true, shortName: true } },
        table: { select: { id: true, code: true, name: true } },
        reservation: { select: { id: true, reservationCode: true, date: true, startTime: true } },
        items: true,
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ orders });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[GET /api/v1/orders]', err);
    return NextResponse.json({ error: 'Failed to load orders.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`order:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many order requests. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();
    const parsed = createOrderSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid order details.' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const currentUser = await getCurrentUser();

    // Only authorized staff may mark MANUAL_STAFF immediately on submission
    if (
      data.paymentMethod === 'MANUAL_STAFF' &&
      (!currentUser || !['ADMIN', 'MANAGER', 'STAFF', 'KITCHEN'].includes(currentUser.role))
    ) {
      return NextResponse.json(
        { error: 'Only authorized staff can submit an order marked paid manually.' },
        { status: 403 }
      );
    }

    // Duplicate order protection via idempotency key
    if (data.idempotencyKey) {
      const existingDup = await prisma.order.findUnique({
        where: { idempotencyKey: data.idempotencyKey },
        include: { items: true, payment: true, location: true, table: true },
      });
      if (existingDup) {
        return NextResponse.json({ order: existingDup, duplicatePrevented: true });
      }
    }

    const createdOrder = await prisma.$transaction(async (tx) => {
      const location = await tx.location.findUnique({ where: { id: data.locationId } });
      if (!location || !location.isActive) {
        throw new Error('Selected café location is unavailable.');
      }

      let linkedTableId: string | null = data.tableId ?? null;
      const linkedReservationId: string | null = data.reservationId ?? null;

      if (data.orderMode === 'DINE_IN') {
        if (linkedReservationId) {
          const res = await tx.reservation.findFirst({
            where: { id: linkedReservationId, locationId: location.id },
          });
          if (!res || res.status === 'CANCELLED' || res.status === 'REJECTED') {
            throw new Error('Selected reservation is not active for Dine-In pre-ordering.');
          }
          linkedTableId = res.tableId;
        } else if (linkedTableId) {
          const tbl = await tx.table.findFirst({
            where: { id: linkedTableId, locationId: location.id, isActive: true },
          });
          if (!tbl) {
            throw new Error('Selected dine-in table is invalid for this location.');
          }
        } else {
          throw new Error('Please select a table or active reservation for Dine-In orders.');
        }
      }

      let scheduledDate: Date | null = null;
      if (data.scheduledFor) {
        const candidate = data.scheduledFor.includes('T')
          ? new Date(data.scheduledFor)
          : new Date(`${new Date().toISOString().split('T')[0]}T${data.scheduledFor}:00`);
        if (!Number.isNaN(candidate.getTime())) {
          scheduledDate = candidate;
        }
      }

      if (data.orderMode === 'SCHEDULED' && !scheduledDate && !data.pickupTimeLabel) {
        throw new Error('Please choose a future pickup time for Scheduled Orders.');
      }

      if (data.orderMode === 'DELIVERY') {
        if (!location.deliveryEnabled) {
          throw new Error(`Delivery is not currently enabled at ${location.shortName}.`);
        }
        if (!data.deliveryAddress || data.deliveryAddress.trim().length < 6) {
          throw new Error('Please enter a complete delivery street address.');
        }
      }

      // Load all requested products & options in one query
      const productIds = Array.from(new Set(data.items.map((i) => i.productId)));
      const dbProducts = await tx.product.findMany({
        where: { id: { in: productIds } },
        include: {
          options: true,
          locationLinks: { where: { locationId: location.id } },
          inventoryUsages: true,
        },
      });

      const prodMap = new Map(dbProducts.map((p) => [p.id, p]));

      let subtotalRon = 0;
      let maxItemPrepMin = 4;
      let totalUnits = 0;
      const preparedItems: Array<{
        productId: string;
        productName: string;
        quantity: number;
        unitPriceRon: number;
        optionsJson: string;
        customizationSummary: string | null;
        notes: string | null;
        prepStation: string;
        stationStatus: string;
        lineTotalRon: number;
      }> = [];

      // Track stock deductions by inventoryItemId
      const stockDeductions = new Map<string, number>();

      for (const reqItem of data.items) {
        const prod = prodMap.get(reqItem.productId);
        if (!prod || !prod.isAvailable) {
          throw new Error(`Product unavailable: ${prod?.name || reqItem.productId}`);
        }
        const locLink = prod.locationLinks[0];
        if (locLink && !locLink.isAvailable) {
          throw new Error(`${prod.name} is currently unavailable at ${location.shortName}.`);
        }

        const basePrice = locLink?.priceOverrideRon ?? prod.priceRon;
        const selectedOpts = prod.options.filter((o) => reqItem.selectedOptionIds.includes(o.id));
        const optionsDelta = selectedOpts.reduce((acc, o) => acc + o.priceDeltaRon, 0);
        const unitPriceRon = Number((basePrice + optionsDelta).toFixed(2));
        const lineTotalRon = Number((unitPriceRon * reqItem.quantity).toFixed(2));
        subtotalRon += lineTotalRon;
        totalUnits += reqItem.quantity;
        maxItemPrepMin = Math.max(maxItemPrepMin, prod.prepTimeMin || 5);

        const summaryParts = selectedOpts.map(
          (o) => `${o.groupName}: ${o.optionName}${o.priceDeltaRon > 0 ? ` (+${o.priceDeltaRon} RON)` : ''}`
        );
        const cleanRemoved = (reqItem.removedIngredients || []).filter(Boolean);
        if (cleanRemoved.length > 0) {
          summaryParts.push(`NO / FĂRĂ: ${cleanRemoved.join(', ')}`);
        } else if (selectedOpts.length === 0 && reqItem.customLabel) {
          summaryParts.push(reqItem.customLabel);
        }

        preparedItems.push({
          productId: prod.id,
          productName: prod.name,
          quantity: reqItem.quantity,
          unitPriceRon,
          optionsJson: JSON.stringify({
            selectedOptions: selectedOpts.map((o) => ({
              id: o.id,
              groupName: o.groupName,
              optionName: o.optionName,
              priceDeltaRon: o.priceDeltaRon,
            })),
            removedIngredients: cleanRemoved,
          }),
          customizationSummary: summaryParts.length > 0 ? summaryParts.join(' • ') : null,
          notes: reqItem.notes ?? null,
          prepStation: prod.prepStationType || 'COFFEE_BAR',
          stationStatus: 'QUEUED',
          lineTotalRon,
        });

        for (const usage of prod.inventoryUsages) {
          const prev = stockDeductions.get(usage.inventoryItemId) || 0;
          stockDeductions.set(usage.inventoryItemId, prev + usage.quantityUsed * reqItem.quantity);
        }
      }

      subtotalRon = Number(subtotalRon.toFixed(2));
      if (data.orderMode === 'DELIVERY' && subtotalRon < location.deliveryMinOrderRon) {
        throw new Error(
          `Minimum subtotal for delivery from ${location.shortName} is ${location.deliveryMinOrderRon} RON.`
        );
      }
      const deliveryFeeRon =
        data.orderMode === 'DELIVERY' ? Number((location.deliveryFeeRon || 0).toFixed(2)) : 0;
      let discountRon = 0;
      let appliedDiscountCode: string | null = null;
      let loyaltyPointsRedeemed = 0;
      let redeemedRewardName: string | null = null;

      // Loyalty reward redemption (for authenticated customer)
      if (data.redeemRewardId && currentUser) {
        const loyaltyAcc = await tx.loyaltyAccount.findUnique({ where: { userId: currentUser.id } });
        const reward = await tx.reward.findUnique({ where: { id: data.redeemRewardId } });
        if (loyaltyAcc && reward && reward.isActive) {
          if (!meetsTierRequirement(loyaltyAcc.tier, reward.minTier)) {
            throw new Error(`Reward "${reward.name}" requires ${reward.minTier} tier.`);
          }
          if (loyaltyAcc.points < reward.pointsCost) {
            throw new Error(`Insufficient Paddock Pass points for "${reward.name}".`);
          }
          discountRon = Math.min(subtotalRon, reward.valueRon);
          loyaltyPointsRedeemed = reward.pointsCost;
          redeemedRewardName = reward.name;

          await tx.loyaltyAccount.update({
            where: { id: loyaltyAcc.id },
            data: { points: { decrement: reward.pointsCost } },
          });

          await tx.loyaltyTransaction.create({
            data: {
              loyaltyAccountId: loyaltyAcc.id,
              rewardId: reward.id,
              type: 'REDEEM',
              points: -reward.pointsCost,
              description: `Redeemed "${reward.name}" (-${discountRon} RON)`,
            },
          });
        }
      }

      // Database-backed Discount / Personalized Offer code redemption
      if (data.discountCode) {
        const codeUpper = data.discountCode.trim().toUpperCase();
        const disc = await tx.discount.findUnique({ where: { code: codeUpper } });
        if (!disc || !disc.isActive) {
          throw new Error(`Discount code "${codeUpper}" is invalid or inactive.`);
        }
        const now = new Date();
        if (disc.expiresAt && disc.expiresAt <= now) {
          throw new Error(`Discount code "${codeUpper}" has expired.`);
        }
        if (disc.usageLimit && disc.usedCount >= disc.usageLimit) {
          throw new Error(`Discount code "${codeUpper}" has reached its usage limit.`);
        }
        if (disc.locationId && disc.locationId !== location.id) {
          throw new Error(`Discount code "${codeUpper}" is not valid at ${location.shortName}.`);
        }
        if (subtotalRon < disc.minOrderRon) {
          throw new Error(`Order subtotal must be at least ${disc.minOrderRon} RON to apply ${codeUpper}.`);
        }
        if (disc.targetTier) {
          const loyaltyAcc = currentUser
            ? await tx.loyaltyAccount.findUnique({ where: { userId: currentUser.id } })
            : null;
          if (!loyaltyAcc || !meetsTierRequirement(loyaltyAcc.tier, disc.targetTier)) {
            throw new Error(`Discount "${codeUpper}" requires Paddock Pass ${disc.targetTier} tier.`);
          }
        }

        const remainingAfterReward = Math.max(0, subtotalRon - discountRon);
        let codeDiscount =
          disc.discountType === 'PERCENTAGE'
            ? Number(((remainingAfterReward * disc.value) / 100).toFixed(2))
            : disc.value;
        if (disc.maxDiscountRon) {
          codeDiscount = Math.min(codeDiscount, disc.maxDiscountRon);
        }
        codeDiscount = Math.min(remainingAfterReward, codeDiscount);
        discountRon = Number((discountRon + codeDiscount).toFixed(2));
        appliedDiscountCode = disc.code;

        await tx.discount.update({
          where: { id: disc.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      // Dynamic Estimated Preparation Time based on active queue + item complexity
      const activeQueueCount = await tx.order.count({
        where: {
          locationId: location.id,
          status: { in: ['NEW', 'ACCEPTED', 'PREPARING'] },
        },
      });
      const estimatedPrepMin = Math.min(
        45,
        Math.max(4, maxItemPrepMin + Math.floor(totalUnits / 3) * 2 + activeQueueCount * 2)
      );

      const totalRon = Number(
        Math.max(0, subtotalRon - discountRon + deliveryFeeRon).toFixed(2)
      );

      const rule = await tx.loyaltyRule.findUnique({ where: { id: 'default' } });
      const loyaltyPointsEarned = currentUser
        ? calculateOrderPoints(totalRon, rule?.pointsPerTenRon ?? 10)
        : 0;

      // Generate unique human-readable order number
      const orderCount = await tx.order.count();
      const orderNumber = `APX-${1001 + orderCount}-${Math.floor(10 + Math.random() * 89)}`;

      const isManualPaid = data.paymentMethod === 'MANUAL_STAFF';

      const order = await tx.order.create({
        data: {
          orderNumber,
          idempotencyKey: data.idempotencyKey ?? null,
          locationId: location.id,
          userId: currentUser?.id ?? null,
          reservationId: linkedReservationId,
          tableId: linkedTableId,
          orderMode: data.orderMode,
          status: 'NEW',
          scheduledFor: scheduledDate,
          pickupTimeLabel:
            data.pickupTimeLabel ||
            (scheduledDate
              ? scheduledDate.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' })
              : data.orderMode === 'DINE_IN'
              ? 'Dine-In Table Service'
              : data.orderMode === 'DELIVERY'
              ? 'Courier Delivery (~30-45 min)'
              : 'ASAP (10-15 min)'),
          deliveryAddress: data.orderMode === 'DELIVERY' ? data.deliveryAddress ?? null : null,
          deliveryFeeRon,
          customerName: data.customerName,
          customerEmail: data.customerEmail,
          customerPhone: data.customerPhone,
          specialInstructions: data.specialInstructions ?? null,
          subtotalRon,
          discountRon,
          discountCode: appliedDiscountCode,
          totalRon,
          estimatedPrepMin,
          loyaltyPointsEarned,
          loyaltyPointsRedeemed,
          stockDeducted: true,
          items: {
            create: preparedItems,
          },
          payment: {
            create: {
              method: data.paymentMethod,
              status: isManualPaid ? 'PAID' : 'PENDING',
              amountRon: totalRon,
              markedPaidById: isManualPaid && currentUser ? currentUser.id : null,
              markedPaidAt: isManualPaid ? new Date() : null,
              referenceNote: redeemedRewardName
                ? `Reward applied: ${redeemedRewardName}`
                : null,
            },
          },
        },
        include: {
          location: { select: { id: true, name: true, shortName: true, address: true } },
          table: { select: { id: true, code: true, name: true } },
          reservation: { select: { id: true, reservationCode: true, date: true, startTime: true } },
          items: true,
          payment: true,
        },
      });

      // Automatically deduct location inventory stock & create low-stock alert if triggered
      for (const [inventoryItemId, deductQty] of stockDeductions.entries()) {
        const inv = await tx.inventoryItem.findUnique({ where: { id: inventoryItemId } });
        if (inv && inv.locationId === location.id) {
          const nextStock = Math.max(0, Number((inv.stockQuantity - deductQty).toFixed(2)));
          await tx.inventoryItem.update({
            where: { id: inv.id },
            data: { stockQuantity: nextStock },
          });

          if (nextStock <= inv.minStockLevel && inv.stockQuantity > inv.minStockLevel) {
            await tx.notification.create({
              data: {
                locationId: location.id,
                type: 'INVENTORY',
                title: `Low Stock Warning: ${inv.name}`,
                message: `${inv.name} dropped to ${nextStock} ${inv.unit} (minimum ${inv.minStockLevel} ${inv.unit}) at ${location.shortName}.`,
                linkUrl: '/admin/inventory',
              },
            });
          }
        }
      }

      // Award Paddock Pass points to registered customer
      if (currentUser && loyaltyPointsEarned > 0) {
        const loyaltyAcc = await tx.loyaltyAccount.findUnique({ where: { userId: currentUser.id } });
        if (loyaltyAcc) {
          const nextLifetime = loyaltyAcc.lifetimePoints + loyaltyPointsEarned;
          const nextTier = rule
            ? computeTier(nextLifetime, rule)
            : loyaltyAcc.tier;

          await tx.loyaltyAccount.update({
            where: { id: loyaltyAcc.id },
            data: {
              points: { increment: loyaltyPointsEarned },
              lifetimePoints: nextLifetime,
              tier: nextTier,
            },
          });

          await tx.loyaltyTransaction.create({
            data: {
              loyaltyAccountId: loyaltyAcc.id,
              orderId: order.id,
              type: 'EARN',
              points: loyaltyPointsEarned,
              description: `Earned from Order ${order.orderNumber} (${totalRon} RON)`,
            },
          });
        }
      }

      await tx.notification.create({
        data: {
          userId: currentUser?.id ?? null,
          recipientEmail: data.customerEmail,
          locationId: location.id,
          type: 'ORDER',
          title: `Order Received (${order.orderNumber})`,
          message: `${data.orderMode.replace('_', ' ')} order for ${totalRon} RON transmitted to ${location.shortName} kitchen.`,
          linkUrl: `/orders/${order.orderNumber}`,
        },
      });

      return order;
    });

    return NextResponse.json({ order: createdOrder }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to submit order.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const raw = await request.json();
    const id = String(raw.id || '');
    const orderNumberLookup = raw.orderNumber ? String(raw.orderNumber).trim().toUpperCase() : null;

    // Customer / Guest Self-Service Cancellation Flow with Explicit Rules
    if (raw.action === 'customer-cancel') {
      const currentUser = await getCurrentUser();
      const cancelReason = raw.cancellationReason
        ? String(raw.cancellationReason).slice(0, 200)
        : 'Cancelled by customer prior to preparation';

      const targetOrder = id
        ? await prisma.order.findUnique({ where: { id }, include: { items: { include: { product: { include: { inventoryUsages: true } } } }, payment: true } })
        : orderNumberLookup
        ? await prisma.order.findUnique({ where: { orderNumber: orderNumberLookup }, include: { items: { include: { product: { include: { inventoryUsages: true } } } }, payment: true } })
        : null;

      if (!targetOrder) {
        return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
      }

      // Verify ownership: logged-in owner OR matching guest email verification
      const providedEmail = raw.customerEmail ? String(raw.customerEmail).trim().toLowerCase() : '';
      const isUserOwner =
        currentUser &&
        (targetOrder.userId === currentUser.id || targetOrder.customerEmail === currentUser.email);
      const isGuestEmailMatch = providedEmail && providedEmail === targetOrder.customerEmail.toLowerCase();

      if (!isUserOwner && !isGuestEmailMatch) {
        return NextResponse.json(
          { error: 'Verify your order email address or sign in to cancel this order.' },
          { status: 403 }
        );
      }

      // Order Cancellation Rules:
      // 1. Only NEW or ACCEPTED orders (before barista/chef starts extraction/cooking) can be cancelled by customers.
      // 2. Scheduled orders must be cancelled at least 15 minutes before scheduled pickup.
      if (!['NEW', 'ACCEPTED'].includes(targetOrder.status)) {
        return NextResponse.json(
          {
            error: `Orders in "${targetOrder.status}" stage can no longer be self-cancelled because preparation has already begun. Please contact our floor host.`,
          },
          { status: 409 }
        );
      }

      if (
        targetOrder.orderMode === 'SCHEDULED' &&
        targetOrder.scheduledFor &&
        targetOrder.scheduledFor.getTime() - Date.now() < 15 * 60 * 1000
      ) {
        return NextResponse.json(
          { error: 'Scheduled orders cannot be cancelled less than 15 minutes before pickup time.' },
          { status: 409 }
        );
      }

      const cancelledOrder = await prisma.$transaction(async (tx) => {
        // Restore deducted inventory stock
        if (targetOrder.stockDeducted) {
          for (const item of targetOrder.items) {
            for (const usage of item.product.inventoryUsages) {
              const inv = await tx.inventoryItem.findUnique({ where: { id: usage.inventoryItemId } });
              if (inv && inv.locationId === targetOrder.locationId) {
                await tx.inventoryItem.update({
                  where: { id: inv.id },
                  data: { stockQuantity: { increment: Number((usage.quantityUsed * item.quantity).toFixed(2)) } },
                });
              }
            }
          }
        }

        // Reverse earned/redeemed loyalty points if registered member
        if (targetOrder.userId) {
          const acc = await tx.loyaltyAccount.findUnique({ where: { userId: targetOrder.userId } });
          if (acc) {
            const netDelta = targetOrder.loyaltyPointsRedeemed - targetOrder.loyaltyPointsEarned;
            if (netDelta !== 0) {
              await tx.loyaltyAccount.update({
                where: { id: acc.id },
                data: {
                  points: Math.max(0, acc.points + netDelta),
                  lifetimePoints: Math.max(0, acc.lifetimePoints - targetOrder.loyaltyPointsEarned),
                },
              });
              await tx.loyaltyTransaction.create({
                data: {
                  loyaltyAccountId: acc.id,
                  orderId: targetOrder.id,
                  type: 'ADJUSTMENT',
                  points: netDelta,
                  description: `Order ${targetOrder.orderNumber} cancelled (${cancelReason})`,
                },
              });
            }
          }
        }

        if (targetOrder.payment) {
          await tx.payment.update({
            where: { id: targetOrder.payment.id },
            data: { status: targetOrder.payment.status === 'PAID' ? 'REFUNDED' : 'CANCELLED' },
          });
        }

        const ord = await tx.order.update({
          where: { id: targetOrder.id },
          data: {
            status: 'CANCELLED',
            cancelledAt: new Date(),
            cancellationReason: cancelReason,
            stockDeducted: false,
          },
          include: {
            location: { select: { id: true, name: true, shortName: true, address: true, phone: true } },
            table: { select: { id: true, code: true, name: true, zone: true } },
            reservation: { select: { id: true, reservationCode: true, date: true, startTime: true } },
            items: true,
            payment: true,
          },
        });

        await tx.notification.create({
          data: {
            userId: targetOrder.userId,
            locationId: targetOrder.locationId,
            type: 'ORDER',
            title: `Order ${targetOrder.orderNumber} Cancelled`,
            message: cancelReason,
            linkUrl: `/orders/${targetOrder.orderNumber}`,
          },
        });

        return ord;
      });

      return NextResponse.json({ order: cancelledOrder });
    }

    const staff = await requireStaff();
    if (!id) {
      return NextResponse.json({ error: 'Order id is required.' }, { status: 400 });
    }

    const parsed = updateOrderStatusSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid status update.' },
        { status: 400 }
      );
    }

    const { status, paymentStatus, referenceNote, cancellationReason, orderItemId, stationStatus } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id },
        include: { payment: true, location: true, items: true },
      });
      if (!existing) {
        throw new Error('Order not found.');
      }

      // Per-station ticket item progress update (Coffee Bar / Kitchen / Pastry)
      if (orderItemId && stationStatus) {
        await tx.orderItem.update({
          where: { id: orderItemId },
          data: { stationStatus },
        });

        const refreshedItems = await tx.orderItem.findMany({ where: { orderId: id } });
        const allReady = refreshedItems.length > 0 && refreshedItems.every((it) => it.stationStatus === 'READY');
        const anyPrep = refreshedItems.some((it) => it.stationStatus === 'PREPARING' || it.stationStatus === 'READY');

        if (allReady && !['READY', 'COMPLETED', 'CANCELLED'].includes(existing.status)) {
          await tx.order.update({
            where: { id },
            data: { status: 'READY', readyAt: new Date() },
          });
        } else if (anyPrep && ['NEW', 'ACCEPTED'].includes(existing.status)) {
          await tx.order.update({
            where: { id },
            data: { status: 'PREPARING', prepStartedAt: existing.prepStartedAt ?? new Date() },
          });
        }
      }

      if (status) {
        await tx.order.update({
          where: { id },
          data: {
            status,
            ...(status === 'PREPARING' && !existing.prepStartedAt ? { prepStartedAt: new Date() } : {}),
            ...(status === 'READY' ? { readyAt: new Date() } : {}),
            ...(status === 'CANCELLED'
              ? {
                  cancelledAt: new Date(),
                  cancellationReason: cancellationReason || 'Cancelled by staff pass',
                }
              : {}),
          },
        });

        if (status === 'PREPARING') {
          await tx.orderItem.updateMany({
            where: { orderId: id, stationStatus: 'QUEUED' },
            data: { stationStatus: 'PREPARING' },
          });
        } else if (status === 'READY' || status === 'COMPLETED') {
          await tx.orderItem.updateMany({
            where: { orderId: id },
            data: { stationStatus: 'READY' },
          });
        }
      }

      if (paymentStatus && existing.payment) {
        await tx.payment.update({
          where: { id: existing.payment.id },
          data: {
            status: paymentStatus,
            ...(paymentStatus === 'PAID'
              ? { markedPaidById: staff.id, markedPaidAt: new Date() }
              : {}),
            ...(referenceNote ? { referenceNote } : {}),
          },
        });
      }

      if (status && existing.userId) {
        await tx.notification.create({
          data: {
            userId: existing.userId,
            locationId: existing.locationId,
            type: 'ORDER',
            title: `Order ${existing.orderNumber} is ${status}`,
            message:
              status === 'READY'
                ? `Your order ${existing.orderNumber} is ready at ${existing.location.shortName}!`
                : `Order ${existing.orderNumber} status updated to ${status}.`,
            linkUrl: `/orders/${existing.orderNumber}`,
          },
        });
      }

      return tx.order.findUnique({
        where: { id },
        include: {
          location: { select: { id: true, name: true, shortName: true } },
          table: { select: { id: true, code: true, name: true } },
          reservation: { select: { id: true, reservationCode: true } },
          items: true,
          payment: {
            include: { markedPaidBy: { select: { id: true, fullName: true } } },
          },
        },
      });
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : 'Failed to update order.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
