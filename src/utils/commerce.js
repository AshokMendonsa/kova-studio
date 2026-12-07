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

export function validatePincodeDelivery(pincode, storeSettings = {}) {
  const cleanPin = String(pincode || '').trim();
  if (!/^\d{6}$/.test(cleanPin)) {
    return { valid: false, reason: 'Please enter a valid 6-digit Indian pincode.' };
  }
  const rules = storeSettings?.pincode_rules;
  if (!rules || !rules.enabled) {
    return { valid: true };
  }

  const blocked = Array.isArray(rules.blocked_prefixes) ? rules.blocked_prefixes : [];
  if (blocked.some((p) => p && cleanPin.startsWith(String(p).trim()))) {
    return { valid: false, reason: `Delivery is currently unavailable for pincode ${cleanPin}.` };
  }

  const serviceable = Array.isArray(rules.serviceable_prefixes)
    ? rules.serviceable_prefixes.filter(Boolean)
    : [];
  if (
    serviceable.length > 0 &&
    !serviceable.some((p) => cleanPin.startsWith(String(p).trim()))
  ) {
    return {
      valid: false,
      reason: `Pincode ${cleanPin} is outside configured serviceable delivery prefixes.`,
    };
  }

  return { valid: true };
}

export function buildSellerSnapshot(storeSettings = {}) {
  return {
    store_name: storeSettings.store_name || 'KOVA Studio',
    legal_name: storeSettings.legal_name || 'KOVA Essentials Private Limited',
    gstin: storeSettings.gstin || '29AABCK4829L1Z5',
    store_state: storeSettings.store_state || 'Karnataka',
    business_address:
      storeSettings.business_address || '42 Indiranagar 100 Feet Road, Bengaluru 560038',
    support_email: storeSettings.support_email || 'care@kova.studio',
    support_phone: storeSettings.support_phone || '+91 80 4120 8890',
    currency_code: storeSettings.currency_code || 'INR',
  };
}

/**
 * Calculates Indian GST breakdown (configurable GST-inclusive or GST-exclusive)
 * including optional GST on shipping fees and proportional coupon discounting.
 */
export function calculateOrderTotals({
  items,
  coupon,
  customerState = 'Karnataka',
  zone = 'Metro',
  shippingSpeed = 'standard',
  storeSettings,
}) {
  const taxInclusive = storeSettings?.tax_inclusive !== false;
  const subtotal = Math.round(
    items.reduce((sum, item) => sum + Number(item.price_inr) * Number(item.quantity), 0) * 100
  ) / 100;

  const couponEval = coupon
    ? evaluateCoupon(coupon, subtotal)
    : { valid: false, discount: 0, message: '' };
  const discountAmount = couponEval.valid ? couponEval.discount : 0;
  const discountedSubtotal = Math.round(Math.max(0, subtotal - discountAmount) * 100) / 100;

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

  const discountRatio = subtotal > 0 ? discountedSubtotal / subtotal : 1;

  let itemsTax = 0;
  let itemsTaxable = 0;
  const enrichedItems = items.map((item) => {
    const qty = Number(item.quantity);
    const unitPrice = Number(item.price_inr);
    const lineGross = unitPrice * qty;
    const lineAfterDiscount = lineGross * discountRatio;
    const gstRate = Number(item.gst_rate ?? storeSettings?.default_gst_rate ?? 18);

    let taxAmount = 0;
    let taxableLine = 0;
    let lineTotal = 0;

    if (taxInclusive) {
      taxAmount = gstRate > 0 ? lineAfterDiscount - lineAfterDiscount / (1 + gstRate / 100) : 0;
      taxableLine = lineAfterDiscount - taxAmount;
      lineTotal = lineGross;
    } else {
      taxableLine = lineAfterDiscount;
      taxAmount = (taxableLine * gstRate) / 100;
      lineTotal = lineGross + (lineGross * gstRate) / 100;
    }

    itemsTax += taxAmount;
    itemsTaxable += taxableLine;
    return {
      product_id: item.id,
      product_name: item.name,
      sku: item.variantSku || item.sku,
      variant_name: item.variantName || 'Standard',
      hsn_code: item.hsn_code || '8504',
      gst_rate: gstRate,
      quantity: qty,
      unit_price: unitPrice,
      tax_amount: Math.round(taxAmount * 100) / 100,
      line_total: Math.round(lineTotal * 100) / 100,
    };
  });

  const shippingFee = calculateShipping({
    discountedSubtotal,
    zone,
    shippingSpeed,
    storeSettings,
  });

  const chargeShippingGst = Boolean(storeSettings?.charge_gst_on_shipping);
  const shippingGstRate = Number(storeSettings?.shipping_gst_rate ?? 18);
  let shippingGstAmount = 0;
  if (chargeShippingGst && shippingFee > 0 && shippingGstRate > 0) {
    shippingGstAmount = taxInclusive
      ? Math.round((shippingFee - shippingFee / (1 + shippingGstRate / 100)) * 100) / 100
      : Math.round(((shippingFee * shippingGstRate) / 100) * 100) / 100;
  }

  const totalTax = Math.round((itemsTax + shippingGstAmount) * 100) / 100;
  const cgstAmount =
    taxType === 'CGST_SGST' ? Math.round((totalTax / 2) * 100) / 100 : 0;
  const sgstAmount =
    taxType === 'CGST_SGST' ? Math.round((totalTax - cgstAmount) * 100) / 100 : 0;
  const igstAmount = taxType === 'IGST' ? totalTax : 0;

  const taxableValue = Math.round(itemsTaxable * 100) / 100;
  const totalAmount = taxInclusive
    ? Math.round((discountedSubtotal + shippingFee) * 100) / 100
    : Math.round((discountedSubtotal + itemsTax + shippingFee + shippingGstAmount) * 100) / 100;

  return {
    taxInclusive,
    subtotal,
    discountAmount,
    discountedSubtotal,
    taxableValue,
    taxType,
    cgstAmount,
    sgstAmount,
    igstAmount,
    totalTax,
    shippingFee,
    shippingGstAmount,
    totalAmount,
    couponEval,
    enrichedItems,
  };
}

export function generateOrderIdentifiers(existingCount = 0, storeSettings = {}) {
  const seq = Number(storeSettings?.next_invoice_seq || 1003 + existingCount);
  const prefix = storeSettings?.invoice_prefix || 'INV/KV/26-27/';
  const yr = new Date().getFullYear();
  const stamp = `${Date.now().toString(36).slice(-3)}${Math.random()
    .toString(36)
    .slice(2, 4)}`.toUpperCase();
  return {
    orderNumber: `KOVA-${yr}-${seq}-${stamp}`,
    invoiceNumber: `${prefix}${String(seq).padStart(4, '0')}-${stamp}`,
  };
}
