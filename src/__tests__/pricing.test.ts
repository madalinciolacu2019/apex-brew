/**
 * Unit tests for Cart Pricing, Pitbox Bento Combo Discounts, and VAT calculations
 */

export function calculateOrderTotals(subtotal: number, couponCode?: string, bundleCount: number = 0) {
  let discount = 0;

  if (couponCode === 'PITSTOP15') {
    discount += subtotal * 0.15;
  }

  if (bundleCount >= 3) {
    discount += subtotal * 0.12; // 12% Paddock Bento discount
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const vat = +(discountedSubtotal * 0.09).toFixed(2); // 9% Food/Coffee VAT
  const total = +(discountedSubtotal + vat).toFixed(2);

  return {
    subtotal,
    discount: +discount.toFixed(2),
    vat,
    total
  };
}

export function runPricingTests() {
  const t1 = calculateOrderTotals(100, 'PITSTOP15', 0);
  const t2 = calculateOrderTotals(100, undefined, 3);

  const tests = [
    {
      name: 'Applies 15% coupon discount correctly',
      pass: t1.discount === 15.00 && t1.total === 92.65,
    },
    {
      name: 'Applies 12% 3-course bento discount correctly',
      pass: t2.discount === 12.00 && t2.total === 95.92,
    },
    {
      name: 'Zero subtotal returns zero totals',
      pass: calculateOrderTotals(0).total === 0,
    }
  ];

  return tests;
}
