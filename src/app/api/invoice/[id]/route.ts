import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getCurrentUser();

  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id }] },
    include: { items: true, location: true, payment: true },
  });

  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  const isStaff = user && ['ADMIN', 'MANAGER', 'KITCHEN', 'STAFF'].includes(user.role);
  if (!isStaff && order.userId && user?.id !== order.userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const vat = Number((order.totalRon - order.totalRon / 1.09).toFixed(2));
  const subtotal = Number((order.totalRon - vat).toFixed(2));

  return NextResponse.json({
    id: order.id,
    ref: order.orderNumber,
    total: order.totalRon,
    currency: 'RON',
    customerEmail: order.customerEmail,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    created: Math.floor(order.createdAt.getTime() / 1000),
    fulfillmentMethod: order.orderMode,
    vat,
    subtotal,
    invoice_number: `INV-${order.orderNumber}`,
    paymentMethod: order.payment?.method || 'PAY_AT_LOCATION',
    paymentStatus: order.payment?.status || 'PENDING',
    items: order.items.map((item) => ({
      product_id: item.productId,
      product_name: item.productName,
      quantity: item.quantity,
      price: item.unitPriceRon,
      size: item.customizationSummary,
    })),
  });
}
