export function roundCurrency(num) {
  return Math.round((Number(num || 0) + Number.EPSILON) * 100) / 100;
}

export function evaluateCouponServer(coupon, subtotal) {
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
      message: `Minimum order of INR ${coupon.min_order_amount} required.`,
    };
  }

  let discount = 0;
  if (coupon.type === 'percentage') {
    discount = (subtotal * Number(coupon.value || 0)) / 100;
    if (coupon.max_discount) {
      discount = Math.min(discount, Number(coupon.max_discount));
    }
  } else {
    discount = Number(coupon.value || 0);
  }
  discount = Math.min(discount, subtotal);
  return {
    valid: true,
    discount: roundCurrency(discount),
    message: `Applied ${coupon.code}`,
  };
}

export function validatePhoneServer(rawPhone, { required = false } = {}) {
  const str = String(rawPhone || '').trim();
  if (!str) {
    return required
      ? { valid: false, reason: 'Please enter a 10-digit Indian mobile number.' }
      : { valid: true, normalized: '' };
  }
  const digits = str.replace(/\D/g, '');
  const trimmed =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith('0')
      ? digits.slice(1)
      : digits;
  if (!/^[6-9]\d{9}$/.test(trimmed)) {
    return {
      valid: false,
      reason: 'Please enter a valid 10-digit Indian mobile number starting with 6–9.',
    };
  }
  return { valid: true, normalized: `+91${trimmed}` };
}

export function validatePincodeDeliveryServer(pincode, storeSettings = {}) {
  const cleanPin = String(pincode || '').trim();
  if (!/^[1-9]\d{5}$/.test(cleanPin)) {
    return { valid: false, reason: 'Please enter a valid 6-digit Indian pincode (cannot start with 0).' };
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
      reason: `Pincode ${cleanPin} is outside currently serviceable delivery prefixes.`,
    };
  }

  return { valid: true };
}

export function calculateShippingServer({
  discountedSubtotal,
  zone = 'Metro',
  shippingSpeed = 'standard',
  storeSettings = {},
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
 * Computes GST and order totals uniformly for both GST-inclusive (MRP) and
 * GST-exclusive pricing, optional shipping GST, and CGST+SGST vs IGST.
 */
export function calculateOrderTotalsServer({
  items = [],
  coupon = null,
  customerState = 'Karnataka',
  zone = 'Metro',
  shippingSpeed = 'standard',
  storeSettings = {},
}) {
  const taxInclusive = storeSettings?.tax_inclusive !== false;
  const subtotal = roundCurrency(
    items.reduce((sum, item) => sum + Number(item.unit_price ?? item.price_inr ?? 0) * Number(item.quantity || 1), 0)
  );

  const couponEval = coupon
    ? evaluateCouponServer(coupon, subtotal)
    : { valid: false, discount: 0, message: '' };
  const discountAmount = couponEval.valid ? couponEval.discount : 0;
  const discountedSubtotal = roundCurrency(Math.max(0, subtotal - discountAmount));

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

  let itemsTaxTotal = 0;
  let itemsTaxableValue = 0;
  const enrichedItems = items.map((item) => {
    const qty = Number(item.quantity || 1);
    const unitPrice = Number(item.unit_price ?? item.price_inr ?? 0);
    const lineGross = unitPrice * qty;
    const lineAfterDiscount = lineGross * discountRatio;
    const gstRate = Number(item.gst_rate ?? storeSettings?.default_gst_rate ?? 18);

    let taxAmount = 0;
    let taxableLine = 0;
    let finalLineTotal = 0;

    if (taxInclusive) {
      taxAmount = gstRate > 0 ? lineAfterDiscount - lineAfterDiscount / (1 + gstRate / 100) : 0;
      taxableLine = lineAfterDiscount - taxAmount;
      finalLineTotal = lineGross;
    } else {
      taxableLine = lineAfterDiscount;
      taxAmount = (taxableLine * gstRate) / 100;
      finalLineTotal = roundCurrency(lineGross + (lineGross * gstRate) / 100);
    }

    itemsTaxTotal += taxAmount;
    itemsTaxableValue += taxableLine;

    return {
      product_id: item.product_id || item.id || null,
      product_name: item.product_name || item.name || 'KOVA Object',
      sku: item.sku || item.variantSku || 'KOVA-SKU',
      variant_name: item.variant_name || item.variantName || 'Standard',
      hsn_code: item.hsn_code || '8504',
      gst_rate: gstRate,
      quantity: qty,
      unit_price: roundCurrency(unitPrice),
      tax_amount: roundCurrency(taxAmount),
      line_total: roundCurrency(finalLineTotal),
    };
  });

  const shippingFee = roundCurrency(
    calculateShippingServer({
      discountedSubtotal,
      zone,
      shippingSpeed,
      storeSettings,
    })
  );

  const chargeShippingGst = Boolean(storeSettings?.charge_gst_on_shipping);
  const shippingGstRate = Number(storeSettings?.shipping_gst_rate ?? 18);
  let shippingTaxAmount = 0;
  let shippingTaxableValue = shippingFee;

  if (chargeShippingGst && shippingFee > 0 && shippingGstRate > 0) {
    if (taxInclusive) {
      shippingTaxAmount = roundCurrency(shippingFee - shippingFee / (1 + shippingGstRate / 100));
      shippingTaxableValue = roundCurrency(shippingFee - shippingTaxAmount);
    } else {
      shippingTaxAmount = roundCurrency((shippingFee * shippingGstRate) / 100);
      shippingTaxableValue = shippingFee;
    }
  } else if (shippingFee > 0) {
    shippingTaxableValue = shippingFee;
  }

  const totalTax = roundCurrency(itemsTaxTotal + shippingTaxAmount);
  const cgstAmount =
    taxType === 'CGST_SGST' ? roundCurrency(totalTax / 2) : 0;
  const sgstAmount =
    taxType === 'CGST_SGST' ? roundCurrency(totalTax - cgstAmount) : 0;
  const igstAmount = taxType === 'IGST' ? totalTax : 0;

  const taxableValue = roundCurrency(itemsTaxableValue);
  const totalAmount = taxInclusive
    ? roundCurrency(discountedSubtotal + shippingFee)
    : roundCurrency(discountedSubtotal + itemsTaxTotal + shippingFee + shippingTaxAmount);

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
    shippingGstAmount: shippingTaxAmount,
    shippingTaxableValue,
    totalAmount,
    couponEval,
    enrichedItems,
  };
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
