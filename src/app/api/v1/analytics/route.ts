import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, requireAdmin } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const locationId = request.nextUrl.searchParams.get('locationId') || undefined;
    const format = request.nextUrl.searchParams.get('format') || 'json';
    const locWhere = locationId ? { locationId } : {};

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayDateStr = startOfToday.toISOString().split('T')[0];

    const [
      orders,
      reservations,
      inventoryItems,
      contactCount,
      locations,
      loyaltyAccounts,
      totalRegisteredCustomers,
      discounts,
      waitlistCount,
      events,
      partnershipCount,
      sustainabilityCount,
    ] = await Promise.all([
      prisma.order.findMany({
        where: locWhere,
        include: { items: true, payment: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.reservation.findMany({
        where: locWhere,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.inventoryItem.findMany({
        where: locWhere,
      }),
      prisma.contactMessage.count({
        where: { ...(locationId ? { locationId } : {}), status: 'NEW' },
      }),
      prisma.location.findMany({
        where: { isActive: true },
        include: {
          _count: {
            select: {
              tables: true,
              employees: true,
              prepStations: true,
              events: true,
            },
          },
          inventoryItems: {
            select: { stockQuantity: true, minStockLevel: true },
          },
          orders: {
            select: { totalRon: true, status: true, createdAt: true },
          },
          reservations: {
            select: { status: true, date: true },
          },
        },
        orderBy: [{ isPrimary: 'desc' }, { name: 'asc' }],
      }),
      prisma.loyaltyAccount.findMany({
        select: { tier: true, points: true, lifetimePoints: true },
      }),
      prisma.user.count({
        where: { role: { name: 'CUSTOMER' } },
      }),
      prisma.discount.findMany({
        where: locationId ? { OR: [{ locationId: null }, { locationId }] } : {},
      }),
      prisma.waitlistEntry.count({
        where: { ...(locationId ? { locationId } : {}), status: 'WAITING' },
      }),
      prisma.event.findMany({
        where: { ...(locationId ? { locationId } : {}), isActive: true },
        include: {
          reservations: {
            where: { status: 'CONFIRMED' },
            select: { seats: true },
          },
        },
      }),
      prisma.partnershipApplication.count(),
      prisma.sustainabilityInitiative.count({ where: { isPublished: true } }),
    ]);

    const nonCancelledOrders = orders.filter((o) => o.status !== 'CANCELLED');
    const todayOrders = nonCancelledOrders.filter((o) => o.createdAt >= startOfToday);
    const todayRevenueRon = Number(
      todayOrders.reduce((sum, o) => sum + o.totalRon, 0).toFixed(2)
    );
    const totalRevenueRon = Number(
      nonCancelledOrders.reduce((sum, o) => sum + o.totalRon, 0).toFixed(2)
    );
    const pendingOrdersCount = orders.filter((o) =>
      ['NEW', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status)
    ).length;

    const activeReservationsCount = reservations.filter(
      (r) => r.date >= todayDateStr && ['PENDING', 'APPROVED'].includes(r.status)
    ).length;

    const lowStockItemsList = inventoryItems
      .filter((i) => i.stockQuantity <= i.minStockLevel)
      .map((i) => ({
        id: i.id,
        sku: i.sku,
        name: i.name,
        category: i.category,
        unit: i.unit,
        stockQuantity: i.stockQuantity,
        minStockLevel: i.minStockLevel,
      }));
    const lowStockCount = lowStockItemsList.length;

    // Peak Hours / Busy Hours aggregation (07:00 - 23:00) from real SQLite orders & reservations
    const peakHoursMap = new Map<
      number,
      { hour: number; label: string; orders: number; reservations: number; revenueRon: number; totalActivity: number }
    >();
    for (let h = 7; h <= 23; h++) {
      peakHoursMap.set(h, {
        hour: h,
        label: `${String(h).padStart(2, '0')}:00`,
        orders: 0,
        reservations: 0,
        revenueRon: 0,
        totalActivity: 0,
      });
    }
    for (const ord of nonCancelledOrders) {
      const hr = new Date(ord.createdAt).getHours();
      const bucket = peakHoursMap.get(hr);
      if (bucket) {
        bucket.orders += 1;
        bucket.revenueRon = Number((bucket.revenueRon + ord.totalRon).toFixed(2));
        bucket.totalActivity += 1;
      }
    }
    for (const resv of reservations) {
      if (['CANCELLED', 'REJECTED'].includes(resv.status)) continue;
      const parsedHr = parseInt(String(resv.startTime || '').slice(0, 2), 10);
      const bucket = peakHoursMap.get(parsedHr);
      if (bucket) {
        bucket.reservations += 1;
        bucket.totalActivity += 1;
      }
    }
    const peakHoursSeries = Array.from(peakHoursMap.values());
    const busiestHour =
      peakHoursSeries.reduce(
        (best, cur) => (cur.totalActivity > best.totalActivity ? cur : best),
        peakHoursSeries[0]
      ) || null;

    // Customer & Retention Analytics (verified from actual order emails/users)
    const customerOrderCounts = new Map<string, number>();
    for (const order of nonCancelledOrders) {
      const key = (order.userId || order.customerEmail || '').toLowerCase();
      if (!key) continue;
      customerOrderCounts.set(key, (customerOrderCounts.get(key) || 0) + 1);
    }
    const uniqueOrderingCustomers = customerOrderCounts.size;
    const repeatCustomers = Array.from(customerOrderCounts.values()).filter((c) => c >= 2).length;
    const retentionRatePct =
      uniqueOrderingCustomers > 0
        ? Number(((repeatCustomers / uniqueOrderingCustomers) * 100).toFixed(1))
        : 0;

    const tierBreakdown = {
      ROOKIE: loyaltyAccounts.filter((a) => a.tier === 'ROOKIE').length,
      DRIVER: loyaltyAccounts.filter((a) => a.tier === 'DRIVER').length,
      CHAMPION: loyaltyAccounts.filter((a) => a.tier === 'CHAMPION').length,
      LEGEND: loyaltyAccounts.filter((a) => a.tier === 'LEGEND').length,
    };

    const customerStats = {
      totalRegisteredCustomers,
      loyaltyMembersCount: loyaltyAccounts.length,
      uniqueOrderingCustomers,
      repeatCustomers,
      retentionRatePct,
      averageOrderValueRon:
        nonCancelledOrders.length > 0
          ? Number((totalRevenueRon / nonCancelledOrders.length).toFixed(2))
          : 0,
      tierBreakdown,
    };

    // Multi-location overview breakdown
    const locationBreakdown = locations.map((loc) => {
      const validOrders = loc.orders.filter((o) => o.status !== 'CANCELLED');
      const locRevenueRon = Number(
        validOrders.reduce((sum, o) => sum + o.totalRon, 0).toFixed(2)
      );
      const locTodayRevenueRon = Number(
        validOrders
          .filter((o) => o.createdAt >= startOfToday)
          .reduce((sum, o) => sum + o.totalRon, 0)
          .toFixed(2)
      );
      const locActiveRes = loc.reservations.filter(
        (r) => r.date >= todayDateStr && ['PENDING', 'APPROVED'].includes(r.status)
      ).length;
      const locLowStock = loc.inventoryItems.filter(
        (i) => i.stockQuantity <= i.minStockLevel
      ).length;

      return {
        id: loc.id,
        slug: loc.slug,
        name: loc.name,
        shortName: loc.shortName,
        city: loc.city,
        type: loc.type,
        raceWeekendMode: loc.raceWeekendMode,
        totalRevenueRon: locRevenueRon,
        todayRevenueRon: locTodayRevenueRon,
        ordersCount: validOrders.length,
        activeReservationsCount: locActiveRes,
        lowStockCount: locLowStock,
        tablesCount: loc._count.tables,
        staffCount: loc._count.employees,
        prepStationsCount: loc._count.prepStations,
        eventsCount: loc._count.events,
      };
    });

    // Popular products aggregation
    const productStats = new Map<
      string,
      { productId: string; name: string; quantity: number; revenueRon: number }
    >();
    for (const order of nonCancelledOrders) {
      for (const item of order.items) {
        const cur = productStats.get(item.productId) || {
          productId: item.productId,
          name: item.productName,
          quantity: 0,
          revenueRon: 0,
        };
        cur.quantity += item.quantity;
        cur.revenueRon = Number((cur.revenueRon + item.lineTotalRon).toFixed(2));
        productStats.set(item.productId, cur);
      }
    }
    const popularProducts = Array.from(productStats.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 6);

    // Last 7 days daily revenue & order trends
    const dailySeries: Array<{ date: string; label: string; revenueRon: number; orders: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(startOfToday.getTime() - i * 24 * 60 * 60 * 1000);
      const nextD = new Date(d.getTime() + 24 * 60 * 60 * 1000);
      const dayOrders = nonCancelledOrders.filter(
        (o) => o.createdAt >= d && o.createdAt < nextD
      );
      dailySeries.push({
        date: d.toISOString().split('T')[0],
        label: d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit' }),
        revenueRon: Number(dayOrders.reduce((s, o) => s + o.totalRon, 0).toFixed(2)),
        orders: dayOrders.length,
      });
    }

    // Last 6 months monthly revenue
    const monthlySeries: Array<{ month: string; revenueRon: number; orders: number }> = [];
    for (let m = 5; m >= 0; m--) {
      const mStart = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const mEnd = new Date(now.getFullYear(), now.getMonth() - m + 1, 1);
      const mOrders = nonCancelledOrders.filter(
        (o) => o.createdAt >= mStart && o.createdAt < mEnd
      );
      monthlySeries.push({
        month: mStart.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }),
        revenueRon: Number(mOrders.reduce((s, o) => s + o.totalRon, 0).toFixed(2)),
        orders: mOrders.length,
      });
    }

    // Reservation status breakdown
    const reservationStats = {
      total: reservations.length,
      approved: reservations.filter((r) => r.status === 'APPROVED').length,
      pending: reservations.filter((r) => r.status === 'PENDING').length,
      cancelled: reservations.filter((r) => ['CANCELLED', 'REJECTED'].includes(r.status)).length,
      waitlistActive: waitlistCount,
      averageGuests:
        reservations.length > 0
          ? Number(
              (reservations.reduce((s, r) => s + r.guests, 0) / reservations.length).toFixed(1)
            )
          : 0,
    };

    const discountStats = {
      activeCount: discounts.filter((d) => d.isActive).length,
      totalRedemptions: discounts.reduce((s, d) => s + d.usedCount, 0),
    };

    const confirmedEventSeats = events.reduce(
      (sum, ev) => sum + ev.reservations.reduce((s, r) => s + r.seats, 0),
      0
    );

    const corporateImpact = {
      verifiedOrdersCount: nonCancelledOrders.length,
      verifiedReservationsCount: reservations.filter((r) => r.status !== 'CANCELLED').length,
      eventsHostedCount: events.length,
      confirmedEventAttendees: confirmedEventSeats,
      loyaltyMembersCount: loyaltyAccounts.length,
      retentionRatePct,
      partnershipApplicationsCount: partnershipCount,
      publishedSustainabilityCount: sustainabilityCount,
    };

    if (format === 'csv') {
      const csvRows: string[] = [
        'Metric Category,Metric Name,Verified Value',
        `Revenue,Total Non-Cancelled Revenue (RON),${totalRevenueRon}`,
        `Revenue,Today Revenue (RON),${todayRevenueRon}`,
        `Orders,Total Orders,${orders.length}`,
        `Orders,Active Pending Orders,${pendingOrdersCount}`,
        `Customers,Registered Customers,${totalRegisteredCustomers}`,
        `Customers,Loyalty Members,${loyaltyAccounts.length}`,
        `Customers,Unique Ordering Guests,${uniqueOrderingCustomers}`,
        `Customers,Repeat Ordering Guests,${repeatCustomers}`,
        `Customers,Verified Retention Rate (%),${retentionRatePct}`,
        `Reservations,Total Reservations,${reservations.length}`,
        `Reservations,Approved Reservations,${reservationStats.approved}`,
        `Reservations,Active Waitlist Entries,${waitlistCount}`,
        `Events,Active Events Hosted,${events.length}`,
        `Events,Confirmed Event Seats,${confirmedEventSeats}`,
        `Promotions,Active Discounts,${discountStats.activeCount}`,
        `Promotions,Total Discount Redemptions,${discountStats.totalRedemptions}`,
        `Corporate,Partnership Applications,${partnershipCount}`,
        `Sustainability,Published Initiatives,${sustainabilityCount}`,
      ];

      for (const loc of locationBreakdown) {
        csvRows.push(
          `Location (${loc.shortName}),Revenue (RON),${loc.totalRevenueRon}`,
          `Location (${loc.shortName}),Orders,${loc.ordersCount}`,
          `Location (${loc.shortName}),Active Reservations,${loc.activeReservationsCount}`,
          `Location (${loc.shortName}),Staff Count,${loc.staffCount}`
        );
      }

      return new NextResponse(csvRows.join('\n'), {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="apex-verified-analytics-${todayDateStr}.csv"`,
        },
      });
    }

    return NextResponse.json({
      overview: {
        todayRevenueRon,
        totalRevenueRon,
        totalOrders: orders.length,
        todayOrdersCount: todayOrders.length,
        pendingOrdersCount,
        activeReservationsCount,
        lowStockCount,
        unreadInquiries: contactCount,
        waitlistCount,
      },
      customerStats,
      locationBreakdown,
      discountStats,
      corporateImpact,
      popularProducts,
      dailySeries,
      monthlySeries,
      peakHoursSeries,
      busiestHour,
      lowStockItems: lowStockItemsList,
      reservationStats,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[GET /api/v1/analytics]', err);
    return NextResponse.json({ error: 'Failed to load analytics.' }, { status: 500 });
  }
}
