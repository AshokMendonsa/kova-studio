export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const DISPATCH_STATUSES = [
  { id: 'unfulfilled', label: 'Unfulfilled' },
  { id: 'packed', label: 'Packed' },
  { id: 'in_transit', label: 'In Transit' },
  { id: 'out_for_delivery', label: 'Out for Delivery' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'returned', label: 'Returned' },
];

export const STAFF_PERMISSION_DEFS = [
  { key: 'can_manage_orders', label: 'Orders', desc: 'Confirm, pack & update orders' },
  { key: 'can_manage_shipments', label: 'Shipments', desc: 'Assign courier AWB & dispatch tracking' },
  { key: 'can_manage_inventory', label: 'Inventory', desc: 'Update stock levels & SKUs' },
  { key: 'can_view_customers', label: 'Customers', desc: 'View customer directory & spend' },
  { key: 'can_handle_support', label: 'Support', desc: 'Manage & resolve support tickets' },
  { key: 'can_manage_coupons', label: 'Coupons', desc: 'Create & pause promo codes' },
  { key: 'can_view_reports', label: 'Reports', desc: 'View metrics & export CSV logs' },
];

export const DEFAULT_STAFF_PERMISSIONS = {
  can_manage_orders: false,
  can_manage_shipments: false,
  can_manage_inventory: false,
  can_view_customers: false,
  can_handle_support: false,
  can_manage_coupons: false,
  can_view_reports: false,
};

export function formatINR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

/**
 * Validates and calculates coupon discount against subtotal.
 */
export function evaluateCoupon(coupon, subtotal) {
  if (!coupon) {
    return { valid: false, discount: 0, message: 'Invalid coupon code.' };
  }
  if (!coupon.is_active) {
    return { valid: false, discount: 0, message: 'This coupon is currently inactive.' };
  }
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    return { valid: false, discount: 0, message: 'This coupon has expired.' };
  }
  if (subtotal < Number(coupon.min_order_amount || 0)) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of ${formatINR(coupon.min_order_amount)} required.`,
    };
  }

  let discount = 0;
  if (coupon.type === 'percentage') {
    discount = (subtotal * Number(coupon.value)) / 100;
    if (coupon.max_discount) {
      discount = Math.min(discount, Number(coupon.max_discount));
    }
  } else {
    discount = Number(coupon.value);
  }
  discount = Math.min(discount, subtotal);
  return {
    valid: true,
    discount: Math.round(discount * 100) / 100,
    message: `Applied ${coupon.code} (-${formatINR(discount)})`,
  };
}

/**
 * Calculates shipping fee using free-shipping threshold, zone rates, and speed option.
 */
export function calculateShipping({
  discountedSubtotal,
  zone = 'Metro',
  shippingSpeed = 'standard',
  storeSettings,
}) {
  const threshold = Number(storeSettings?.free_shipping_threshold ?? 4999);
  const zoneRates = storeSettings?.zone_rates || {
    Metro: 149,
    'Rest of India': 199,
    'North East & Islands': 299,
  };
  const baseZoneRate =
    zoneRates[zone] ?? Number(storeSettings?.standard_shipping_rate ?? 199);

  if (shippingSpeed === 'express') {
    return Number(storeSettings?.express_shipping_rate ?? 399);
  }
  if (discountedSubtotal >= threshold || discountedSubtotal === 0) {
    return 0;
  }
  return Number(baseZoneRate);
}

/**
 * Calculates Indian GST breakdown (tax-exclusive or tax-inclusive configurable).
 * KOVA prices are GST-inclusive on storefront display, and broken down cleanly on invoice
 * OR added cleanly at checkout—here we treat item unit prices as GST-inclusive MRP
 * and extract exact CGST/SGST or IGST components per HSN rate for transparent GST invoicing.
 */
export function calculateOrderTotals({
  items,
  coupon,
  customerState = 'Karnataka',
  zone = 'Metro',
  shippingSpeed = 'standard',
  storeSettings,
}) {
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price_inr) * Number(item.quantity),
    0
  );

  const couponEval = coupon
    ? evaluateCoupon(coupon, subtotal)
    : { valid: false, discount: 0, message: '' };
  const discountAmount = couponEval.valid ? couponEval.discount : 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);

  // Determine GST regime: CGST+SGST (intra-state) vs IGST (inter-state)
  const taxMode = storeSettings?.tax_mode || 'auto';
  const storeState = (storeSettings?.store_state || 'Karnataka').trim().toLowerCase();
  const destState = (customerState || '').trim().toLowerCase();

  let taxType = 'CGST_SGST';
  if (taxMode === 'igst') {
    taxType = 'IGST';
  } else if (taxMode === 'cgst_sgst') {
    taxType = 'CGST_SGST';
  } else {
    taxType = destState && destState !== storeState ? 'IGST' : 'CGST_SGST';
  }

  // Proportional discount factor across items for GST calculation
  const discountRatio = subtotal > 0 ? discountedSubtotal / subtotal : 1;

  let totalTax = 0;
  const enrichedItems = items.map((item) => {
    const lineGross = Number(item.price_inr) * Number(item.quantity);
    const taxableGross = lineGross * discountRatio;
    const gstRate = Number(item.gst_rate ?? storeSettings?.default_gst_rate ?? 18);
    // Extract inclusive GST: tax = gross - gross / (1 + rate/100)
    const taxAmount = taxableGross - taxableGross / (1 + gstRate / 100);
    totalTax += taxAmount;
    return {
      product_id: item.id,
      product_name: item.name,
      sku: item.variantSku || item.sku,
      variant_name: item.variantName || 'Standard',
      hsn_code: item.hsn_code || '8504',
      gst_rate: gstRate,
      quantity: item.quantity,
      unit_price: Number(item.price_inr),
      tax_amount: Math.round(taxAmount * 100) / 100,
      line_total: Math.round(lineGross * 100) / 100,
    };
  });

  totalTax = Math.round(totalTax * 100) / 100;
  const cgstAmount =
    taxType === 'CGST_SGST' ? Math.round((totalTax / 2) * 100) / 100 : 0;
  const sgstAmount =
    taxType === 'CGST_SGST' ? Math.round((totalTax - cgstAmount) * 100) / 100 : 0;
  const igstAmount = taxType === 'IGST' ? totalTax : 0;

  const shippingFee = calculateShipping({
    discountedSubtotal,
    zone,
    shippingSpeed,
    storeSettings,
  });

  const taxableValue = Math.round((discountedSubtotal - totalTax) * 100) / 100;
  const totalAmount = Math.round((discountedSubtotal + shippingFee) * 100) / 100;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discountAmount,
    discountedSubtotal: Math.round(discountedSubtotal * 100) / 100,
    taxableValue,
    taxType,
    cgstAmount,
    sgstAmount,
    igstAmount,
    totalTax,
    shippingFee,
    totalAmount,
    couponEval,
    enrichedItems,
  };
}

export function generateOrderIdentifiers(existingCount = 0) {
  const seq = 1003 + existingCount;
  const rand = Math.floor(10 + Math.random() * 89);
  return {
    orderNumber: `KOVA-2026-${seq}`,
    invoiceNumber: `INV/KV/26-27/${String(existingCount + 3).padStart(3, '0')}-${rand}`,
  };
}
