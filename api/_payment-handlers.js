import crypto from 'node:crypto';
import {
  buildOrderEmailHtml,
  buildOrderEmailText,
  buildPaymentReceiptEmail,
  buildRefundEmail,
  sendTransactionalEmail,
} from './_mailer.js';
import { buildServerAppUrl, getServerAppUrl } from './_app-url.js';
import { buildSupabaseServiceHeaders } from './_supabase.js';
import {
  buildSellerSnapshot,
  calculateOrderTotalsServer,
  validatePhoneServer,
  validatePincodeDeliveryServer,
} from './_commerce.js';

function formEncode(params, prefix = '') {
  const entries = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const fullKey = prefix ? `${prefix}[${key}]` : key;
    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        if (typeof item === 'object' && item !== null) {
          entries.push(...formEncode(item, `${fullKey}[${index}]`));
        } else {
          entries.push([`${fullKey}[${index}]`, String(item)]);
        }
      });
    } else if (typeof value === 'object') {
      entries.push(...formEncode(value, fullKey));
    } else {
      entries.push([fullKey, String(value)]);
    }
  }
  return entries;
}

function toUrlSearchParams(params) {
  const searchParams = new URLSearchParams();
  for (const [k, v] of formEncode(params)) {
    searchParams.append(k, v);
  }
  return searchParams;
}

async function computeAuthoritativeStripeOrder(body, env = process.env) {
  const {
    totalAmount: clientTotalAmount,
    customerPhone,
    shippingAddress,
    shippingSpeed = 'standard',
    couponCode,
    items,
    taxType: clientTaxType,
    totalTax: clientTotalTax,
  } = body || {};

  const sb = getSupabaseEnv(env);
  const storeSettings = await fetchStoreSettingsServer(sb);

  if (shippingAddress?.pincode) {
    const pinCheck = validatePincodeDeliveryServer(shippingAddress.pincode, storeSettings);
    if (!pinCheck.valid) {
      return { error: { status: 400, data: { error: pinCheck.reason } } };
    }
  }
  if (customerPhone) {
    const phoneCheck = validatePhoneServer(customerPhone, { required: false });
    if (!phoneCheck.valid) {
      return { error: { status: 400, data: { error: phoneCheck.reason } } };
    }
  }

  let amountInr = Number(clientTotalAmount || 0);
  let taxType = clientTaxType || 'CGST_SGST';
  let totalTax = Number(clientTotalTax ?? 0);
  let verifiedServerSide = false;

  if (sb.url && sb.serviceKey && Array.isArray(items) && items.length > 0) {
    const prodRes = await sbRequest(
      sb,
      'products?select=id,sku,name,price_inr,gst_rate,hsn_code,stock'
    );
    const dbProducts = Array.isArray(prodRes.data) ? prodRes.data : [];
    const prodById = new Map(dbProducts.map((p) => [p.id, p]));
    const prodBySku = new Map(dbProducts.map((p) => [p.sku, p]));

    for (const item of items) {
      const qty = Math.max(1, Number(item.quantity || 1));
      const dbProd =
        prodById.get(item.id) || prodById.get(item.product_id) || prodBySku.get(item.sku);
      if (
        dbProd &&
        dbProd.stock !== undefined &&
        dbProd.stock !== null &&
        Number(dbProd.stock) < qty
      ) {
        return {
          error: {
            status: 409,
            data: {
              error: `Insufficient stock for ${dbProd.name} (requested ${qty}, available ${dbProd.stock}).`,
            },
          },
        };
      }
    }

    const resolvedItems = items.map((item) => {
      const dbProd =
        prodById.get(item.id) || prodById.get(item.product_id) || prodBySku.get(item.sku);
      return {
        product_id: dbProd?.id || item.product_id || item.id || null,
        product_name: dbProd?.name || item.name || item.product_name || 'KOVA Object',
        sku: item.variantSku || item.sku || dbProd?.sku || 'KOVA-SKU',
        variant_name: item.variantName || item.variant_name || 'Standard',
        hsn_code: dbProd?.hsn_code || item.hsn_code || '8504',
        gst_rate: Number(
          dbProd?.gst_rate ?? item.gst_rate ?? storeSettings?.default_gst_rate ?? 18
        ),
        unit_price: Number(dbProd?.price_inr ?? item.price_inr ?? item.unit_price ?? 0),
        quantity: Math.max(1, Number(item.quantity || 1)),
      };
    });

    let couponObj = null;
    if (couponCode) {
      const cRes = await sbRequest(
        sb,
        `coupons?code=eq.${encodeURIComponent(String(couponCode).trim().toUpperCase())}&select=*`
      );
      if (Array.isArray(cRes.data) && cRes.data[0]) couponObj = cRes.data[0];
    }

    const serverTotals = calculateOrderTotalsServer({
      items: resolvedItems,
      coupon: couponObj,
      customerState: shippingAddress?.state || storeSettings?.store_state || 'Karnataka',
      zone: shippingAddress?.zone || 'Metro',
      shippingSpeed,
      storeSettings,
    });

    amountInr = serverTotals.totalAmount;
    taxType = serverTotals.taxType;
    totalTax = serverTotals.totalTax;
    verifiedServerSide = true;
  }

  const amountPaise = Math.round(Number(amountInr) * 100);
  if (!amountPaise || amountPaise < 100) {
    return { error: { status: 400, data: { error: 'Invalid order total amount.' } } };
  }

  return {
    amountPaise,
    amountInr,
    taxType,
    totalTax,
    verifiedServerSide,
  };
}

export async function createStripeCheckoutSession(body, env = process.env) {
  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    return {
      status: 500,
      data: { error: 'STRIPE_SECRET_KEY is not configured in server environment.' },
    };
  }

  const {
    orderNumber,
    invoiceNumber,
    customerName,
    customerEmail,
    itemsSummary,
    couponCode,
    paymentMethodTypes,
    preferredMethod,
  } = body;

  const computed = await computeAuthoritativeStripeOrder(body, env);
  if (computed.error) return computed.error;
  const { amountPaise, taxType, totalTax, verifiedServerSide } = computed;

  const allowedTypes = Array.isArray(paymentMethodTypes)
    ? paymentMethodTypes.filter((m) => m === 'card' || m === 'upi')
    : [];
  const activePaymentMethodTypes = allowedTypes.length > 0 ? allowedTypes : ['card', 'upi'];

  // Lock redirect URLs strictly to canonical server app URL (prevents open redirects)
  const resolvedOrigin = getServerAppUrl(env);
  const payload = toUrlSearchParams({
    mode: 'payment',
    success_url: `${resolvedOrigin}/checkout?stripe_session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${resolvedOrigin}/checkout?stripe_cancelled=1`,
    customer_email: customerEmail || undefined,
    client_reference_id: orderNumber,
    payment_method_types: activePaymentMethodTypes,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'inr',
          unit_amount: amountPaise,
          product_data: {
            name: `KOVA Studio Order ${orderNumber}`,
            description: (itemsSummary || `GST Invoice ${invoiceNumber}`).slice(0, 450),
          },
        },
      },
    ],
    payment_intent_data: {
      description: `KOVA Order ${orderNumber} — ${customerName || 'Customer'}`,
      metadata: {
        order_number: orderNumber,
        invoice_number: invoiceNumber,
        customer_name: customerName || '',
        gst_type: taxType || 'CGST_SGST',
        gst_amount_inr: String(totalTax ?? 0),
        coupon_code: couponCode || 'NONE',
        payment_channel: preferredMethod || activePaymentMethodTypes.join(','),
        server_verified_total: String(verifiedServerSide),
      },
    },
    metadata: {
      order_number: orderNumber,
      invoice_number: invoiceNumber,
      requested_method: preferredMethod || activePaymentMethodTypes.join(','),
      server_verified_total: String(verifiedServerSide),
    },
  });

  const resp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: payload.toString(),
  });

  const json = await resp.json();
  if (!resp.ok) {
    return {
      status: resp.status,
      data: { error: json?.error?.message || 'Stripe Checkout Session creation failed.' },
    };
  }

  return {
    status: 200,
    data: {
      sessionId: json.id,
      url: json.url,
    },
  };
}

export async function verifyStripeCheckoutSession(sessionId, env = process.env) {
  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    return {
      status: 500,
      data: { error: 'STRIPE_SECRET_KEY is not configured in server environment.' },
    };
  }
  if (!sessionId) {
    return { status: 400, data: { error: 'Missing session_id parameter.' } };
  }

  const resp = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
    }
  );

  const json = await resp.json();
  if (!resp.ok) {
    return {
      status: resp.status,
      data: { error: json?.error?.message || 'Failed to verify Stripe session.' },
    };
  }

  return {
    status: 200,
    data: {
      verified: json.payment_status === 'paid',
      payment_status: json.payment_status,
      payment_intent: json.payment_intent,
      payment_method_types: json.payment_method_types || [],
      amount_total: json.amount_total,
      currency: json.currency,
      customer_email: json.customer_details?.email || json.customer_email,
      customer_name: json.customer_details?.name || json.metadata?.customer_name || '',
      order_number: json.client_reference_id || json.metadata?.order_number,
      invoice_number: json.metadata?.invoice_number || '',
      payment_channel: json.metadata?.payment_channel || '',
      metadata: json.metadata || {},
    },
  };
}

export async function createStripePaymentIntent(body, env = process.env) {
  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    return {
      status: 500,
      data: { error: 'STRIPE_SECRET_KEY is not configured in server environment.' },
    };
  }

  const {
    orderNumber,
    invoiceNumber,
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress,
    couponCode,
    paymentMethodTypes,
    preferredMethod,
  } = body;

  const computed = await computeAuthoritativeStripeOrder(body, env);
  if (computed.error) return computed.error;
  const { amountPaise, taxType, totalTax, verifiedServerSide } = computed;

  const allowedTypes = Array.isArray(paymentMethodTypes)
    ? paymentMethodTypes.filter((m) => m === 'card' || m === 'upi')
    : [];
  const activePaymentMethodTypes = allowedTypes.length > 0 ? allowedTypes : ['card', 'upi'];

  const paramsObj = {
    amount: amountPaise,
    currency: 'inr',
    payment_method_types: activePaymentMethodTypes,
    description: `KOVA Order ${orderNumber} — ${customerName || 'Customer'}`,
    receipt_email: customerEmail || undefined,
    metadata: {
      order_number: orderNumber || '',
      invoice_number: invoiceNumber || '',
      customer_name: customerName || '',
      gst_type: taxType || 'CGST_SGST',
      gst_amount_inr: String(totalTax ?? 0),
      coupon_code: couponCode || 'NONE',
      payment_channel: preferredMethod || activePaymentMethodTypes.join(','),
      server_verified_total: String(verifiedServerSide),
    },
  };

  if (shippingAddress?.line1) {
    paramsObj.shipping = {
      name: customerName || 'KOVA Customer',
      phone: customerPhone || undefined,
      address: {
        line1: shippingAddress.line1,
        city: shippingAddress.city || 'Bengaluru',
        state: shippingAddress.state || 'Karnataka',
        postal_code: shippingAddress.pincode || '560038',
        country: 'IN',
      },
    };
  }

  const resp = await fetch('https://api.stripe.com/v1/payment_intents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: toUrlSearchParams(paramsObj).toString(),
  });

  const json = await resp.json();
  if (!resp.ok) {
    return {
      status: resp.status,
      data: { error: json?.error?.message || 'Failed to create Stripe PaymentIntent.' },
    };
  }

  return {
    status: 200,
    data: {
      clientSecret: json.client_secret,
      paymentIntentId: json.id,
      amount: json.amount,
      currency: json.currency,
      paymentMethodTypes: json.payment_method_types || activePaymentMethodTypes,
    },
  };
}

export async function verifyStripePaymentIntent(paymentIntentId, env = process.env) {
  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    return {
      status: 500,
      data: { error: 'STRIPE_SECRET_KEY is not configured in server environment.' },
    };
  }
  if (!paymentIntentId) {
    return { status: 400, data: { error: 'Missing payment_intent parameter.' } };
  }

  const resp = await fetch(
    `https://api.stripe.com/v1/payment_intents/${encodeURIComponent(paymentIntentId)}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${secretKey}` },
    }
  );
  const json = await resp.json();
  if (!resp.ok) {
    return {
      status: resp.status,
      data: { error: json?.error?.message || 'Failed to verify Stripe PaymentIntent.' },
    };
  }

  return {
    status: 200,
    data: {
      verified: json.status === 'succeeded',
      status: json.status,
      payment_intent: json.id,
      amount: json.amount,
      currency: json.currency,
      payment_method_types: json.payment_method_types || [],
      order_number: json.metadata?.order_number || '',
      invoice_number: json.metadata?.invoice_number || '',
      customer_name: json.metadata?.customer_name || json.shipping?.name || '',
      customer_email: json.receipt_email || '',
      payment_channel: json.metadata?.payment_channel || '',
      shipping: json.shipping || null,
      metadata: json.metadata || {},
      error:
        json.status === 'succeeded'
          ? undefined
          : json.last_payment_error?.message ||
            `Payment not completed (status: ${json.status}). You can retry or switch method.`,
    },
  };
}

export async function listStripeTransactions(env = process.env, req = null) {
  const adminCheck = await requireAdminCaller(env, req);
  if (!adminCheck.ok) {
    return { status: adminCheck.status, data: { error: adminCheck.error } };
  }

  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    return {
      status: 500,
      data: { error: 'STRIPE_SECRET_KEY is not configured in server environment.' },
    };
  }

  const headers = { Authorization: `Bearer ${secretKey}` };
  const [balResp, piResp, sessResp] = await Promise.all([
    fetch('https://api.stripe.com/v1/balance', { headers }),
    fetch('https://api.stripe.com/v1/payment_intents?limit=25', { headers }),
    fetch('https://api.stripe.com/v1/checkout/sessions?limit=25', { headers }),
  ]);

  const [balJson, piJson, sessJson] = await Promise.all([
    balResp.json(),
    piResp.json(),
    sessResp.json(),
  ]);

  if (!piResp.ok) {
    return {
      status: piResp.status,
      data: { error: piJson?.error?.message || 'Failed to fetch Stripe transactions.' },
    };
  }

  return {
    status: 200,
    data: {
      livemode: Boolean(balJson?.livemode),
      balance: {
        available: balJson?.available || [],
        pending: balJson?.pending || [],
      },
      paymentIntents: (piJson?.data || []).map((pi) => ({
        id: pi.id,
        amount: pi.amount,
        currency: pi.currency,
        status: pi.status,
        payment_method_types: pi.payment_method_types || [],
        description: pi.description || '',
        receipt_email: pi.receipt_email || '',
        order_number: pi.metadata?.order_number || '',
        invoice_number: pi.metadata?.invoice_number || '',
        payment_channel: pi.metadata?.payment_channel || '',
        created: pi.created,
      })),
      checkoutSessions: (sessJson?.data || []).map((s) => ({
        id: s.id,
        amount_total: s.amount_total,
        currency: s.currency,
        status: s.status,
        payment_status: s.payment_status,
        payment_method_types: s.payment_method_types || [],
        customer_email: s.customer_details?.email || s.customer_email || '',
        order_number: s.client_reference_id || s.metadata?.order_number || '',
        invoice_number: s.metadata?.invoice_number || '',
        requested_method: s.metadata?.requested_method || '',
        payment_intent: s.payment_intent || null,
        created: s.created,
      })),
    },
  };
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getSupabaseEnv(env = process.env) {
  return {
    url: (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, ''),
    serviceKey: (env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
    anonKey: (env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim(),
  };
}

function getRazorpayAuth(env = process.env) {
  const keyId = env.VITE_RAZORPAY_KEY_ID?.trim() || env.RAZORPAY_KEY_ID?.trim();
  const keySecret = env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) return null;
  return {
    keyId,
    keySecret,
    header: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
  };
}

async function sbRequest(sb, path, options = {}) {
  if (!sb.url || !sb.serviceKey) return { ok: false, status: 501, data: null };
  const resp = await fetch(`${sb.url}/rest/v1/${path}`, {
    ...options,
    headers: buildSupabaseServiceHeaders(sb.serviceKey, options.headers || {}),
  });
  const text = await resp.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  return { ok: resp.ok, status: resp.status, data };
}

async function resolveCallerUser(env, req, body = {}) {
  const sb = getSupabaseEnv(env);
  if (!sb.url) return null;
  const authHeader = req?.headers?.authorization || req?.headers?.Authorization || '';
  const bearer = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : String(body?.accessToken || '').trim();
  if (!bearer) return null;
  try {
    const resp = await fetch(`${sb.url}/auth/v1/user`, {
      headers: {
        apikey: sb.anonKey || sb.serviceKey,
        Authorization: `Bearer ${bearer}`,
      },
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  }
}

async function requireAdminCaller(env, req) {
  const sb = getSupabaseEnv(env);
  if (!sb.url || !sb.serviceKey) {
    // Allow local dev inspection when Supabase service role isn't configured, preserving compatibility
    return { ok: true, user: null, localFallback: true };
  }
  const user = await resolveCallerUser(env, req);
  if (!user?.id) {
    return { ok: false, status: 401, error: 'Admin authentication required.' };
  }
  const res = await sbRequest(
    sb,
    `profiles?id=eq.${encodeURIComponent(user.id)}&select=id,email,role,is_active`
  );
  const profile = Array.isArray(res.data) ? res.data[0] : null;
  if (!profile || profile.role !== 'admin' || profile.is_active === false) {
    return { ok: false, status: 403, error: 'Forbidden: Active admin role required.' };
  }
  return { ok: true, user: profile };
}

async function fetchStoreSettingsServer(sb) {
  if (!sb.url || !sb.serviceKey) return {};
  const res = await sbRequest(sb, 'store_settings?id=eq.1&select=*');
  return Array.isArray(res.data) && res.data[0] ? res.data[0] : {};
}

async function fetchOrderByIdentifiers(sb, { internalOrderId, orderNumber, razorpayOrderId }) {
  if (!sb.url || !sb.serviceKey) return null;
  if (internalOrderId && UUID_RE.test(internalOrderId)) {
    const r = await sbRequest(sb, `orders?id=eq.${encodeURIComponent(internalOrderId)}&select=*`);
    if (r.ok && Array.isArray(r.data) && r.data[0]) return r.data[0];
  }
  if (razorpayOrderId) {
    const r = await sbRequest(
      sb,
      `orders?razorpay_order_id=eq.${encodeURIComponent(razorpayOrderId)}&select=*`
    );
    if (r.ok && Array.isArray(r.data) && r.data[0]) return r.data[0];
  }
  if (orderNumber) {
    const r = await sbRequest(
      sb,
      `orders?order_number=eq.${encodeURIComponent(orderNumber)}&select=*`
    );
    if (r.ok && Array.isArray(r.data) && r.data[0]) return r.data[0];
  }
  return null;
}

async function fetchOrderItemsServer(sb, orderId) {
  if (!sb.url || !sb.serviceKey || !orderId) return [];
  const r = await sbRequest(sb, `order_items?order_id=eq.${encodeURIComponent(orderId)}&select=*`);
  return r.ok && Array.isArray(r.data) ? r.data : [];
}

async function insertOrderSchemaSafe(sb, orderRow) {
  const res = await sbRequest(sb, 'orders', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(orderRow),
  });
  if (res.ok) {
    return Array.isArray(res.data) ? res.data[0] : res.data;
  }
  // Fallback if Step 8 SQL columns haven't been added to Supabase yet
  if (res.status === 400) {
    const legacy = { ...orderRow };
    delete legacy.razorpay_order_id;
    delete legacy.currency;
    delete legacy.seller_snapshot;
    delete legacy.tax_inclusive;
    delete legacy.shipping_gst_amount;
    delete legacy.refunded_amount;
    delete legacy.paid_at;
    delete legacy.confirmed_at;
    delete legacy.stock_deducted;
    const retry = await sbRequest(sb, 'orders', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(legacy),
    });
    if (retry.ok) return Array.isArray(retry.data) ? retry.data[0] : retry.data;
  }
  return null;
}

async function patchOrderSchemaSafe(sb, filterQuery, patch) {
  const res = await sbRequest(sb, `orders?${filterQuery}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(patch),
  });
  if (res.ok) {
    return { ok: true, order: Array.isArray(res.data) ? res.data[0] : res.data };
  }
  if (res.status === 400) {
    const legacy = { ...patch };
    delete legacy.razorpay_order_id;
    delete legacy.currency;
    delete legacy.seller_snapshot;
    delete legacy.tax_inclusive;
    delete legacy.shipping_gst_amount;
    delete legacy.refunded_amount;
    delete legacy.paid_at;
    delete legacy.confirmed_at;
    delete legacy.stock_deducted;
    const retry = await sbRequest(sb, `orders?${filterQuery}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(legacy),
    });
    return {
      ok: retry.ok,
      order: Array.isArray(retry.data) ? retry.data[0] : retry.data,
    };
  }
  return { ok: false, order: null };
}

async function recordPaymentSafe(sb, paymentRow) {
  if (!sb.url || !sb.serviceKey) return;
  try {
    if (paymentRow.gateway_payment_id) {
      const existing = await sbRequest(
        sb,
        `payments?gateway=eq.${encodeURIComponent(paymentRow.gateway)}&gateway_payment_id=eq.${encodeURIComponent(paymentRow.gateway_payment_id)}&select=id`
      );
      if (existing.ok && Array.isArray(existing.data) && existing.data[0]?.id) {
        await sbRequest(sb, `payments?id=eq.${encodeURIComponent(existing.data[0].id)}`, {
          method: 'PATCH',
          body: JSON.stringify(paymentRow),
        });
        return existing.data[0].id;
      }
    }
    if (paymentRow.gateway_order_id && !paymentRow.gateway_payment_id) {
      const existingOrder = await sbRequest(
        sb,
        `payments?gateway=eq.${encodeURIComponent(paymentRow.gateway)}&gateway_order_id=eq.${encodeURIComponent(paymentRow.gateway_order_id)}&select=id`
      );
      if (existingOrder.ok && Array.isArray(existingOrder.data) && existingOrder.data[0]?.id) {
        await sbRequest(sb, `payments?id=eq.${encodeURIComponent(existingOrder.data[0].id)}`, {
          method: 'PATCH',
          body: JSON.stringify(paymentRow),
        });
        return existingOrder.data[0].id;
      }
    }
    const ins = await sbRequest(sb, 'payments', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(paymentRow),
    });
    return Array.isArray(ins.data) ? ins.data[0]?.id : ins.data?.id;
  } catch {
    return null;
  }
}

async function recordAttemptSafe(sb, attemptRow) {
  if (!sb.url || !sb.serviceKey) return;
  try {
    await sbRequest(sb, 'payment_attempts', {
      method: 'POST',
      body: JSON.stringify(attemptRow),
    });
  } catch {
    // Non-fatal if migration hasn't run yet
  }
}

async function allocateIdentifiersServer(sb, storeSettings = {}) {
  if (sb.url && sb.serviceKey) {
    try {
      const rpcRes = await sbRequest(sb, 'rpc/next_kova_order_identifiers', {
        method: 'POST',
        body: '{}',
      });
      const row = Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data;
      if (rpcRes.ok && row?.order_number && row?.invoice_number) {
        return {
          orderNumber: row.order_number,
          invoiceNumber: row.invoice_number,
          fromRpc: true,
        };
      }
    } catch {
      // Fallback below if sequence RPC is not installed yet
    }
  }
  const seq = Number(storeSettings?.next_invoice_seq || 1003);
  const prefix = storeSettings?.invoice_prefix || 'INV/KV/26-27/';
  const yr = new Date().getFullYear();
  const stamp = `${Date.now().toString(36).slice(-3)}${Math.random()
    .toString(36)
    .slice(2, 4)}`.toUpperCase();
  return {
    orderNumber: `KOVA-${yr}-${seq}-${stamp}`,
    invoiceNumber: `${prefix}${String(seq).padStart(4, '0')}-${stamp}`,
    fromRpc: false,
  };
}

async function ensureInvoiceSafe(sb, order, items, storeSettings, serverTotals = null) {
  if (!sb.url || !sb.serviceKey || !order?.id || !order?.invoice_number) return;
  try {
    const existing = await sbRequest(
      sb,
      `invoices?order_id=eq.${encodeURIComponent(order.id)}&select=id`
    );
    if (existing.ok && Array.isArray(existing.data) && existing.data[0]) return;
    const totalTax =
      Number(order.cgst_amount || 0) +
      Number(order.sgst_amount || 0) +
      Number(order.igst_amount || 0);
    const shippingGst = Number(order.shipping_gst_amount || 0);
    const itemsTax = Math.max(0, totalTax - shippingGst);
    const subtotalAfterDiscount = Math.max(
      0,
      Number(order.subtotal || 0) - Number(order.discount_amount || 0)
    );
    const taxableValue =
      serverTotals?.taxableValue ??
      Math.max(
        0,
        Math.round(
          (subtotalAfterDiscount - (order.tax_inclusive !== false ? itemsTax : 0)) * 100
        ) / 100
      );
    await sbRequest(sb, 'invoices', {
      method: 'POST',
      body: JSON.stringify({
        invoice_number: order.invoice_number,
        order_id: order.id,
        order_number: order.order_number,
        user_id: order.user_id || null,
        seller_snapshot:
          order.seller_snapshot && Object.keys(order.seller_snapshot).length > 0
            ? order.seller_snapshot
            : buildSellerSnapshot(storeSettings),
        buyer_snapshot: {
          customer_name: order.customer_name,
          customer_email: order.customer_email,
          customer_phone: order.customer_phone || '',
          shipping_address: order.shipping_address || {},
        },
        items_snapshot: items || [],
        tax_summary: {
          tax_type: order.tax_type,
          tax_inclusive: order.tax_inclusive !== false,
          cgst_amount: Number(order.cgst_amount || 0),
          sgst_amount: Number(order.sgst_amount || 0),
          igst_amount: Number(order.igst_amount || 0),
          shipping_gst_amount: Number(order.shipping_gst_amount || 0),
          total_tax: totalTax,
        },
        subtotal: Number(order.subtotal || 0),
        discount_amount: Number(order.discount_amount || 0),
        taxable_value: taxableValue,
        cgst_amount: Number(order.cgst_amount || 0),
        sgst_amount: Number(order.sgst_amount || 0),
        igst_amount: Number(order.igst_amount || 0),
        shipping_fee: Number(order.shipping_fee || 0),
        shipping_gst_amount: Number(order.shipping_gst_amount || 0),
        total_amount: Number(order.total_amount || 0),
        currency: order.currency || 'INR',
        status: 'issued',
      }),
    });
  } catch {
    // Non-fatal if invoices table doesn't exist yet
  }
}

async function confirmPaidOrderIdempotent({
  sb,
  env,
  order,
  rzpPayment,
  razorpayOrderId,
  signatureVerified,
  verifiedServerSide,
  storeSettings,
}) {
  const nowIso = new Date().toISOString();
  const paymentId = rzpPayment.id;
  const method = rzpPayment.method || 'razorpay';
  const amountMajor = Number(rzpPayment.amount || 0) / 100;
  const currency = String(rzpPayment.currency || 'INR').toUpperCase();
  const wasAlreadyPaid = String(order?.payment_status || '').toLowerCase() === 'paid';

  let syncedOrder = order;
  let items = order?.id ? await fetchOrderItemsServer(sb, order.id) : [];

  if (order && !wasAlreadyPaid) {
    const filter = order.id
      ? `id=eq.${encodeURIComponent(order.id)}`
      : `order_number=eq.${encodeURIComponent(order.order_number)}`;
    const patched = await patchOrderSchemaSafe(sb, filter, {
      payment_status: 'paid',
      status: order.status === 'Pending' ? 'Confirmed' : order.status || 'Confirmed',
      payment_method: 'razorpay',
      payment_reference: paymentId,
      payment_channel: method,
      razorpay_order_id: razorpayOrderId || rzpPayment.order_id || '',
      paid_at: nowIso,
      confirmed_at: nowIso,
    });
    if (patched.order) syncedOrder = patched.order;
  }

  if (syncedOrder?.id && !wasAlreadyPaid) {
    try {
      const stockRpc = await sbRequest(sb, 'rpc/deduct_order_stock_once', {
        method: 'POST',
        body: JSON.stringify({ p_order_id: syncedOrder.id }),
      });
      if (stockRpc.ok) {
        syncedOrder = { ...syncedOrder, stock_deducted: true };
      }
    } catch {
      // Graceful skip if stock deduction RPC not yet migrated
    }
  }

  if (syncedOrder?.id) {
    if (!items.length) items = await fetchOrderItemsServer(sb, syncedOrder.id);
    await ensureInvoiceSafe(sb, syncedOrder, items, storeSettings);
  }

  await recordPaymentSafe(sb, {
    order_id: syncedOrder?.id || null,
    order_number:
      syncedOrder?.order_number || rzpPayment?.notes?.order_number || razorpayOrderId || 'UNKNOWN',
    user_id: syncedOrder?.user_id || null,
    gateway: 'razorpay',
    gateway_order_id: razorpayOrderId || rzpPayment.order_id || '',
    gateway_payment_id: paymentId,
    method,
    amount: amountMajor,
    currency,
    status: 'paid',
    verified_server_side: verifiedServerSide,
    signature_verified: signatureVerified,
    raw_response: rzpPayment,
    captured_at: nowIso,
  });

  await recordAttemptSafe(sb, {
    order_id: syncedOrder?.id || null,
    order_number:
      syncedOrder?.order_number || rzpPayment?.notes?.order_number || razorpayOrderId || 'UNKNOWN',
    user_id: syncedOrder?.user_id || null,
    gateway: 'razorpay',
    gateway_order_id: razorpayOrderId || rzpPayment.order_id || '',
    gateway_payment_id: paymentId,
    status: wasAlreadyPaid ? 'reconciled_duplicate_safe' : 'paid',
    metadata: { method, currency, amount: amountMajor },
  });

  // Send order confirmation email once upon transition into PAID
  let emailSent = false;
  const recipient =
    syncedOrder?.customer_email ||
    rzpPayment?.email ||
    rzpPayment?.notes?.customer_email ||
    '';
  const allowEmail = storeSettings?.send_order_confirmation_email !== false;

  if (!wasAlreadyPaid && allowEmail && recipient.includes('@')) {
    try {
      const emailPayload = syncedOrder
        ? { ...syncedOrder, items }
        : {
            order_number: rzpPayment?.notes?.order_number || razorpayOrderId,
            invoice_number: rzpPayment?.notes?.invoice_number || '',
            customer_name: rzpPayment?.notes?.customer_name || 'Customer',
            customer_email: recipient,
            payment_method: 'razorpay',
            payment_status: 'paid',
            total_amount: amountMajor,
            subtotal: amountMajor,
            items: [],
          };
      const mailRes = await sendTransactionalEmail(
        {
          to: recipient,
          subject: `Your KOVA order ${emailPayload.order_number || paymentId}`,
          html: buildOrderEmailHtml(emailPayload, env),
          text: buildOrderEmailText(emailPayload, env),
        },
        env
      );
      emailSent = Boolean(mailRes?.ok);
    } catch {
      emailSent = false;
    }
  }

  return {
    wasAlreadyPaid,
    order: syncedOrder ? { ...syncedOrder, items } : null,
    emailSent,
  };
}

export async function createRazorpayOrder(body, env = process.env, req = null) {
  const rzpAuth = getRazorpayAuth(env);
  if (!rzpAuth) {
    return {
      status: 500,
      data: { error: 'Razorpay key ID or secret is not configured on server.' },
    };
  }

  const sb = getSupabaseEnv(env);
  const callerUser = await resolveCallerUser(env, req, body);
  const storeSettings = await fetchStoreSettingsServer(sb);

  const {
    internalOrderId,
    orderNumber: clientOrderNumber,
    invoiceNumber: clientInvoiceNumber,
    totalAmount: clientTotalAmount,
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress,
    shippingSpeed = 'standard',
    couponCode,
    items,
    taxType: clientTaxType,
    currency: requestedCurrency,
  } = body || {};

  const currency = String(
    requestedCurrency || storeSettings?.currency_code || 'INR'
  ).toUpperCase();

  // Validate pincode serviceability and phone format if provided
  if (shippingAddress?.pincode) {
    const pinCheck = validatePincodeDeliveryServer(shippingAddress.pincode, storeSettings);
    if (!pinCheck.valid) {
      return { status: 400, data: { error: pinCheck.reason } };
    }
  }
  if (customerPhone) {
    const phoneCheck = validatePhoneServer(customerPhone, { required: false });
    if (!phoneCheck.valid) {
      return { status: 400, data: { error: phoneCheck.reason } };
    }
  }

  let serverTotals = null;
  let internalOrder = null;
  const fallbackIds = await allocateIdentifiersServer(sb, storeSettings);
  let finalOrderNumber = String(clientOrderNumber || '').trim() || fallbackIds.orderNumber;
  let finalInvoiceNumber = String(clientInvoiceNumber || '').trim() || fallbackIds.invoiceNumber;
  let payableAmount = Number(clientTotalAmount || 0);

  // Authoritative server computation + DB pending order creation when Supabase Service Role is configured
  if (sb.url && sb.serviceKey && Array.isArray(items) && items.length > 0) {
    const prodRes = await sbRequest(sb, 'products?select=id,sku,name,price_inr,gst_rate,hsn_code,stock,variants');
    const dbProducts = Array.isArray(prodRes.data) ? prodRes.data : [];
    const prodById = new Map(dbProducts.map((p) => [p.id, p]));
    const prodBySku = new Map(dbProducts.map((p) => [p.sku, p]));

    for (const item of items) {
      const qty = Math.max(1, Number(item.quantity || 1));
      const dbProd = prodById.get(item.id) || prodById.get(item.product_id) || prodBySku.get(item.sku);
      if (dbProd && dbProd.stock !== undefined && dbProd.stock !== null && Number(dbProd.stock) < qty) {
        return {
          status: 409,
          data: {
            error: `Insufficient stock for ${dbProd.name} (requested ${qty}, available ${dbProd.stock}).`,
          },
        };
      }
    }

    const resolvedItems = items.map((item) => {
      const dbProd = prodById.get(item.id) || prodById.get(item.product_id) || prodBySku.get(item.sku);
      return {
        product_id: dbProd?.id || (UUID_RE.test(item.product_id || item.id) ? (item.product_id || item.id) : null),
        product_name: dbProd?.name || item.name || item.product_name || 'KOVA Object',
        sku: item.variantSku || item.sku || dbProd?.sku || 'KOVA-SKU',
        variant_name: item.variantName || item.variant_name || 'Standard',
        hsn_code: dbProd?.hsn_code || item.hsn_code || '8504',
        gst_rate: Number(dbProd?.gst_rate ?? item.gst_rate ?? storeSettings?.default_gst_rate ?? 18),
        unit_price: Number(dbProd?.price_inr ?? item.price_inr ?? item.unit_price ?? 0),
        quantity: Math.max(1, Number(item.quantity || 1)),
      };
    });

    let couponObj = null;
    if (couponCode) {
      const cRes = await sbRequest(
        sb,
        `coupons?code=eq.${encodeURIComponent(String(couponCode).trim().toUpperCase())}&select=*`
      );
      if (Array.isArray(cRes.data) && cRes.data[0]) couponObj = cRes.data[0];
    }

    serverTotals = calculateOrderTotalsServer({
      items: resolvedItems,
      coupon: couponObj,
      customerState: shippingAddress?.state || storeSettings?.store_state || 'Karnataka',
      zone: shippingAddress?.zone || 'Metro',
      shippingSpeed,
      storeSettings,
    });

    payableAmount = serverTotals.totalAmount;

    if (internalOrderId) {
      internalOrder = await fetchOrderByIdentifiers(sb, { internalOrderId });
      if (internalOrder && internalOrder.user_id && callerUser?.id && internalOrder.user_id !== callerUser.id) {
        return { status: 403, data: { error: 'Forbidden: Order belongs to another user.' } };
      }
      if (internalOrder?.payment_status === 'paid') {
        return { status: 409, data: { error: 'This order is already paid.' } };
      }
    }

    if (!internalOrder) {
      if (!clientOrderNumber && !fallbackIds.fromRpc && storeSettings?.next_invoice_seq) {
        const seq = Number(storeSettings.next_invoice_seq);
        const prefix = storeSettings.invoice_prefix || 'INV/KV/26-27/';
        const suffix = Math.floor(10 + Math.random() * 89);
        finalInvoiceNumber = `${prefix}${String(seq).padStart(3, '0')}-${suffix}`;
      }

      internalOrder = await insertOrderSchemaSafe(sb, {
        order_number: finalOrderNumber,
        invoice_number: finalInvoiceNumber,
        user_id: callerUser?.id || null,
        customer_name: String(customerName || callerUser?.user_metadata?.full_name || 'Customer').trim(),
        customer_email: String(customerEmail || callerUser?.email || '').trim(),
        customer_phone: String(customerPhone || '').trim(),
        shipping_address: shippingAddress || {},
        status: 'Pending',
        payment_method: 'razorpay',
        payment_status: 'pending',
        payment_reference: '',
        razorpay_order_id: '',
        currency,
        seller_snapshot: buildSellerSnapshot(storeSettings),
        tax_inclusive: serverTotals.taxInclusive,
        shipping_gst_amount: serverTotals.shippingGstAmount,
        coupon_code: serverTotals.couponEval.valid ? couponObj?.code : null,
        discount_amount: serverTotals.discountAmount,
        subtotal: serverTotals.subtotal,
        tax_type: serverTotals.taxType,
        cgst_amount: serverTotals.cgstAmount,
        sgst_amount: serverTotals.sgstAmount,
        igst_amount: serverTotals.igstAmount,
        shipping_fee: serverTotals.shippingFee,
        total_amount: serverTotals.totalAmount,
      });

      if (internalOrder?.id) {
        await sbRequest(sb, 'order_items', {
          method: 'POST',
          body: JSON.stringify(
            serverTotals.enrichedItems.map((it) => ({
              order_id: internalOrder.id,
              product_id: UUID_RE.test(it.product_id) ? it.product_id : null,
              product_name: it.product_name,
              sku: it.sku,
              variant_name: it.variant_name,
              hsn_code: it.hsn_code,
              gst_rate: it.gst_rate,
              quantity: it.quantity,
              unit_price: it.unit_price,
              tax_amount: it.tax_amount,
              line_total: it.line_total,
            }))
          ),
        });
        if (storeSettings?.next_invoice_seq) {
          await sbRequest(sb, 'store_settings?id=eq.1', {
            method: 'PATCH',
            body: JSON.stringify({ next_invoice_seq: Number(storeSettings.next_invoice_seq) + 1 }),
          }).catch(() => {});
        }
      }
    }
  }

  const amountPaise = Math.round(payableAmount * 100);
  if (!amountPaise || amountPaise < 100) {
    return { status: 400, data: { error: 'Invalid Razorpay order amount.' } };
  }

  const resp = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: rzpAuth.header,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency,
      receipt: String(finalOrderNumber).slice(0, 40),
      notes: {
        internal_order_id: internalOrder?.id || '',
        order_number: finalOrderNumber,
        invoice_number: finalInvoiceNumber,
        user_id: callerUser?.id || internalOrder?.user_id || '',
        customer_email: customerEmail || callerUser?.email || '',
        customer_name: customerName || '',
        gst_type: serverTotals?.taxType || clientTaxType || 'CGST_SGST',
      },
    }),
  });

  const json = await resp.json();
  if (!resp.ok) {
    return {
      status: resp.status,
      data: { error: json?.error?.description || 'Failed to create Razorpay order.' },
    };
  }

  if (internalOrder?.id) {
    await patchOrderSchemaSafe(sb, `id=eq.${encodeURIComponent(internalOrder.id)}`, {
      razorpay_order_id: json.id,
    });
  }

  await recordPaymentSafe(sb, {
    order_id: internalOrder?.id || null,
    order_number: finalOrderNumber,
    user_id: callerUser?.id || internalOrder?.user_id || null,
    gateway: 'razorpay',
    gateway_order_id: json.id,
    gateway_payment_id: '',
    method: 'razorpay',
    amount: payableAmount,
    currency,
    status: 'created',
    verified_server_side: false,
    signature_verified: false,
    raw_response: json,
  });

  await recordAttemptSafe(sb, {
    order_id: internalOrder?.id || null,
    order_number: finalOrderNumber,
    user_id: callerUser?.id || internalOrder?.user_id || null,
    gateway: 'razorpay',
    gateway_order_id: json.id,
    status: 'order_created',
    metadata: { amount_paise: amountPaise, currency },
  });

  return {
    status: 200,
    data: {
      orderId: json.id,
      internalOrderId: internalOrder?.id || null,
      orderNumber: finalOrderNumber,
      invoiceNumber: finalInvoiceNumber,
      amount: json.amount,
      currency: json.currency,
      keyId: rzpAuth.keyId,
      serverTotals,
    },
  };
}

export async function verifyRazorpayPayment(body, env = process.env, req = null) {
  const rzpAuth = getRazorpayAuth(env);
  if (!rzpAuth?.keySecret) {
    return {
      status: 500,
      data: { error: 'RAZORPAY_KEY_SECRET is not configured on server.' },
    };
  }

  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    internalOrderId,
    orderNumber,
  } = body || {};

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return { status: 400, data: { verified: false, error: 'Missing Razorpay fields.' } };
  }

  // 1. Constant-time HMAC-SHA256 signature verification
  const expected = crypto
    .createHmac('sha256', rzpAuth.keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(razorpay_signature), 'utf8');
  const signatureVerified =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!signatureVerified) {
    return {
      status: 400,
      data: {
        verified: false,
        payment_reference: razorpay_payment_id,
        error: 'Razorpay signature verification failed.',
      },
    };
  }

  // 2. Fetch authoritative payment details directly from Razorpay REST API
  let rzpPayment;
  try {
    const payResp = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id)}`,
      { headers: { Authorization: rzpAuth.header } }
    );
    rzpPayment = await payResp.json();
    if (!payResp.ok || !rzpPayment?.id) {
      return {
        status: payResp.status || 502,
        data: {
          verified: false,
          error: rzpPayment?.error?.description || 'Could not fetch payment details from Razorpay.',
        },
      };
    }
  } catch (err) {
    return {
      status: 502,
      data: { verified: false, error: err?.message || 'Razorpay API communication failed.' },
    };
  }

  // Ensure payment belongs to this Razorpay order
  if (rzpPayment.order_id && rzpPayment.order_id !== razorpay_order_id) {
    return {
      status: 400,
      data: { verified: false, error: 'Payment does not match Razorpay Order ID.' },
    };
  }

  // If payment was authorized (manual capture merchant settings), capture it cleanly
  if (rzpPayment.status === 'authorized') {
    const capResp = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id)}/capture`,
      {
        method: 'POST',
        headers: {
          Authorization: rzpAuth.header,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: rzpPayment.amount,
          currency: rzpPayment.currency || 'INR',
        }),
      }
    );
    if (capResp.ok) {
      rzpPayment = await capResp.json();
    }
  }

  if (rzpPayment.status !== 'captured') {
    return {
      status: 402,
      data: {
        verified: false,
        status: rzpPayment.status,
        payment_reference: razorpay_payment_id,
        error:
          rzpPayment.error_description ||
          `Payment is in "${rzpPayment.status}" state and has not been captured yet.`,
      },
    };
  }

  const sb = getSupabaseEnv(env);
  const callerUser = await resolveCallerUser(env, req, body);
  const storeSettings = await fetchStoreSettingsServer(sb);
  const resolvedOrderNumber = orderNumber || rzpPayment?.notes?.order_number || '';
  const resolvedInternalId = internalOrderId || rzpPayment?.notes?.internal_order_id || '';

  const order = await fetchOrderByIdentifiers(sb, {
    internalOrderId: resolvedInternalId,
    orderNumber: resolvedOrderNumber,
    razorpayOrderId: razorpay_order_id,
  });

  // 3. Validate customer ownership and exact amount & currency against stored DB order
  if (order) {
    if (order.user_id && callerUser?.id && order.user_id !== callerUser.id) {
      return {
        status: 403,
        data: { verified: false, error: 'Order ownership verification failed.' },
      };
    }

    const expectedPaise = Math.round(Number(order.total_amount) * 100);
    const expectedCurrency = String(order.currency || 'INR').toUpperCase();
    if (
      Math.abs(Number(rzpPayment.amount) - expectedPaise) > 1 ||
      String(rzpPayment.currency || 'INR').toUpperCase() !== expectedCurrency
    ) {
      await recordAttemptSafe(sb, {
        order_id: order.id,
        order_number: order.order_number,
        user_id: order.user_id || null,
        gateway: 'razorpay',
        gateway_order_id: razorpay_order_id,
        gateway_payment_id: razorpay_payment_id,
        status: 'amount_mismatch',
        error_description: `Expected ${expectedCurrency} ${expectedPaise}, got ${rzpPayment.currency} ${rzpPayment.amount}`,
      });
      return {
        status: 400,
        data: {
          verified: false,
          error: 'Captured payment amount or currency does not match original order.',
        },
      };
    }
  }

  // 4. Confirm order idempotently, create invoice, log payment, send email once
  const confirmed = await confirmPaidOrderIdempotent({
    sb,
    env,
    order,
    rzpPayment,
    razorpayOrderId: razorpay_order_id,
    signatureVerified: true,
    verifiedServerSide: true,
    storeSettings,
  });

  return {
    status: 200,
    data: {
      verified: true,
      already_processed: confirmed.wasAlreadyPaid,
      payment_reference: razorpay_payment_id,
      razorpay_order_id,
      payment_method: rzpPayment.method || 'razorpay',
      order: confirmed.order,
      email_sent: confirmed.emailSent,
    },
  };
}

export async function handleRazorpayWebhook(
  rawBody,
  signature,
  env = process.env,
  eventIdHeader = ''
) {
  const webhookSecret = env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    return {
      status: 500,
      data: { error: 'RAZORPAY_WEBHOOK_SECRET is not configured in server environment.' },
    };
  }

  const payloadText = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '');
  if (!payloadText) {
    return { status: 400, data: { error: 'Empty webhook payload.' } };
  }

  if (!signature) {
    return { status: 401, data: { error: 'Missing x-razorpay-signature header.' } };
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(payloadText)
    .digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(signature).trim(), 'utf8');
  const valid =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!valid) {
    return { status: 401, data: { error: 'Invalid Razorpay webhook signature.' } };
  }

  let eventPayload;
  try {
    eventPayload = JSON.parse(payloadText);
  } catch {
    return { status: 400, data: { error: 'Malformed JSON payload.' } };
  }

  const eventName = eventPayload?.event || 'unknown';
  const paymentEntity = eventPayload?.payload?.payment?.entity || null;
  const orderEntity = eventPayload?.payload?.order?.entity || null;
  const refundEntity = eventPayload?.payload?.refund?.entity || null;

  const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id || '';
  const paymentId = paymentEntity?.id || refundEntity?.payment_id || '';
  const orderNumber =
    paymentEntity?.notes?.order_number ||
    orderEntity?.notes?.order_number ||
    '';

  const eventId =
    String(eventIdHeader || '').trim() ||
    crypto.createHash('sha256').update(payloadText).digest('hex').slice(0, 40);

  const sb = getSupabaseEnv(env);
  const storeSettings = await fetchStoreSettingsServer(sb);

  // Deduplicate webhook events safely
  if (sb.url && sb.serviceKey) {
    const existingEvt = await sbRequest(
      sb,
      `webhook_events?provider=eq.razorpay&event_id=eq.${encodeURIComponent(eventId)}&select=id,processing_status`
    );
    if (
      existingEvt.ok &&
      Array.isArray(existingEvt.data) &&
      existingEvt.data[0]?.processing_status === 'processed'
    ) {
      return {
        status: 200,
        data: {
          received: true,
          duplicate: true,
          event: eventName,
          event_id: eventId,
          payment_id: paymentId || null,
          order_number: orderNumber || null,
        },
      };
    }

    await sbRequest(sb, 'webhook_events', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        provider: 'razorpay',
        event_id: eventId,
        event_type: eventName,
        gateway_order_id: razorpayOrderId,
        gateway_payment_id: paymentId,
        order_number: orderNumber,
        signature_verified: true,
        processing_status: 'received',
        payload: eventPayload,
      }),
    }).catch(() => {});
  }

  const order = await fetchOrderByIdentifiers(sb, {
    internalOrderId: paymentEntity?.notes?.internal_order_id || orderEntity?.notes?.internal_order_id,
    orderNumber,
    razorpayOrderId,
  });

  let orderSynced = false;
  let emailSent = false;
  let wasAlreadyPaid = false;

  if ((eventName === 'payment.captured' || eventName === 'order.paid') && paymentEntity) {
    // Verify order amount & currency before confirming when order record exists
    let amountValid = true;
    if (order) {
      const expectedPaise = Math.round(Number(order.total_amount) * 100);
      const expectedCurrency = String(order.currency || 'INR').toUpperCase();
      amountValid =
        Math.abs(Number(paymentEntity.amount || 0) - expectedPaise) <= 1 &&
        String(paymentEntity.currency || 'INR').toUpperCase() === expectedCurrency;
    }

    if (amountValid) {
      const res = await confirmPaidOrderIdempotent({
        sb,
        env,
        order,
        rzpPayment: paymentEntity,
        razorpayOrderId,
        signatureVerified: true,
        verifiedServerSide: true,
        storeSettings,
      });
      orderSynced = Boolean(res.order);
      emailSent = res.emailSent;
      wasAlreadyPaid = Boolean(res.wasAlreadyPaid);
    }
  } else if (eventName === 'payment.failed' && paymentEntity) {
    if (order && String(order.payment_status).toLowerCase() !== 'paid') {
      const p = await patchOrderSchemaSafe(sb, `id=eq.${encodeURIComponent(order.id)}`, {
        payment_status: 'failed',
        payment_reference: paymentId,
        payment_channel: paymentEntity.method || 'razorpay',
      });
      orderSynced = p.ok;
    }
    await recordPaymentSafe(sb, {
      order_id: order?.id || null,
      order_number: order?.order_number || orderNumber || razorpayOrderId || 'UNKNOWN',
      user_id: order?.user_id || null,
      gateway: 'razorpay',
      gateway_order_id: razorpayOrderId,
      gateway_payment_id: paymentId,
      method: paymentEntity.method || 'razorpay',
      amount: Number(paymentEntity.amount || 0) / 100,
      currency: String(paymentEntity.currency || 'INR').toUpperCase(),
      status: 'failed',
      verified_server_side: true,
      signature_verified: true,
      failure_reason: paymentEntity.error_description || 'Payment failed',
      raw_response: paymentEntity,
    });
    await recordAttemptSafe(sb, {
      order_id: order?.id || null,
      order_number: order?.order_number || orderNumber || 'UNKNOWN',
      user_id: order?.user_id || null,
      gateway: 'razorpay',
      gateway_order_id: razorpayOrderId,
      gateway_payment_id: paymentId,
      status: 'failed',
      error_code: paymentEntity.error_code || '',
      error_description: paymentEntity.error_description || '',
    });
  } else if (
    (eventName === 'refund.created' || eventName === 'refund.processed') &&
    refundEntity
  ) {
    const refundAmt = Number(refundEntity.amount || 0) / 100;
    const isFullRefund = order ? refundAmt >= Number(order.total_amount) : true;
    const targetPayStatus = isFullRefund ? 'refunded' : 'paid';
    if (order) {
      const nextRefunded = Math.min(
        Number(order.total_amount),
        Number(order.refunded_amount || 0) + refundAmt
      );
      const p = await patchOrderSchemaSafe(sb, `id=eq.${encodeURIComponent(order.id)}`, {
        payment_status: nextRefunded >= Number(order.total_amount) ? 'refunded' : targetPayStatus,
        refunded_amount: nextRefunded,
        ...(nextRefunded >= Number(order.total_amount) ? { status: 'Cancelled' } : {}),
      });
      orderSynced = p.ok;
    }
    if (sb.url && sb.serviceKey && refundEntity.id) {
      await sbRequest(sb, 'refunds', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          order_id: order?.id || null,
          order_number: order?.order_number || orderNumber || 'UNKNOWN',
          user_id: order?.user_id || null,
          gateway: 'razorpay',
          gateway_refund_id: refundEntity.id,
          gateway_payment_id: refundEntity.payment_id || paymentId,
          amount: refundAmt,
          currency: String(refundEntity.currency || 'INR').toUpperCase(),
          reason: refundEntity.notes?.reason || 'Razorpay refund webhook',
          status: refundEntity.status === 'processed' ? 'processed' : 'pending',
          raw_response: refundEntity,
        }),
      }).catch(() => {});
    }
  }

  // Notify receipt email if webhook receipt enabled and not already sent
  const recipientEmail =
    paymentEntity?.email || paymentEntity?.notes?.customer_email || order?.customer_email || '';
  if (
    !emailSent &&
    !wasAlreadyPaid &&
    recipientEmail &&
    eventName === 'payment.captured' &&
    storeSettings?.send_payment_receipt_email !== false
  ) {
    try {
      const amountMajor = Number(paymentEntity?.amount || orderEntity?.amount || 0) / 100;
      const receipt = buildPaymentReceiptEmail(
        {
          orderNumber,
          paymentId: paymentEntity?.id || 'Captured',
          amountInr: amountMajor,
          customerName:
            order?.customer_name || paymentEntity?.notes?.customer_name || 'Customer',
        },
        env
      );
      const mailResult = await sendTransactionalEmail(
        {
          to: recipientEmail,
          subject: receipt.subject,
          html: receipt.html,
          text: receipt.text,
        },
        env
      );
      emailSent = Boolean(mailResult?.ok);
    } catch {
      emailSent = false;
    }
  }

  if (sb.url && sb.serviceKey) {
    await sbRequest(
      sb,
      `webhook_events?provider=eq.razorpay&event_id=eq.${encodeURIComponent(eventId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          processing_status: 'processed',
          processed_at: new Date().toISOString(),
        }),
      }
    ).catch(() => {});
  }

  return {
    status: 200,
    data: {
      received: true,
      event: eventName,
      event_id: eventId,
      payment_id: paymentId || null,
      order_number: orderNumber || order?.order_number || null,
      order_synced: orderSynced,
      email_sent: emailSent,
      verified_signature: true,
      processed_at: new Date().toISOString(),
    },
  };
}

export async function listRazorpayTransactions(env = process.env, req = null) {
  const adminCheck = await requireAdminCaller(env, req);
  if (!adminCheck.ok) {
    return { status: adminCheck.status, data: { error: adminCheck.error } };
  }

  const rzpAuth = getRazorpayAuth(env);
  if (!rzpAuth) {
    return {
      status: 500,
      data: { error: 'Razorpay key ID or secret is not configured in server environment.' },
    };
  }

  const headers = { Authorization: rzpAuth.header };
  const [payResp, ordResp, refResp] = await Promise.all([
    fetch('https://api.razorpay.com/v1/payments?count=25', { headers }),
    fetch('https://api.razorpay.com/v1/orders?count=25', { headers }),
    fetch('https://api.razorpay.com/v1/refunds?count=25', { headers }),
  ]);

  const [payJson, ordJson, refJson] = await Promise.all([
    payResp.json(),
    ordResp.json(),
    refResp.json(),
  ]);

  if (!payResp.ok) {
    return {
      status: payResp.status,
      data: { error: payJson?.error?.description || 'Failed to fetch Razorpay transactions.' },
    };
  }

  const sb = getSupabaseEnv(env);
  let webhookEvents = [];
  let dbRefunds = [];
  if (sb.url && sb.serviceKey) {
    const [whRes, rfRes] = await Promise.all([
      sbRequest(sb, 'webhook_events?order=created_at.desc&limit=25'),
      sbRequest(sb, 'refunds?order=created_at.desc&limit=25'),
    ]);
    if (whRes.ok && Array.isArray(whRes.data)) webhookEvents = whRes.data;
    if (rfRes.ok && Array.isArray(rfRes.data)) dbRefunds = rfRes.data;
  }

  return {
    status: 200,
    data: {
      payments: (payJson?.items || []).map((p) => ({
        id: p.id,
        order_id: p.order_id,
        amount: p.amount,
        amount_refunded: p.amount_refunded || 0,
        currency: p.currency,
        status: p.status,
        method: p.method || '',
        email: p.email || '',
        contact: p.contact || '',
        order_number: p.notes?.order_number || '',
        invoice_number: p.notes?.invoice_number || '',
        refund_status: p.refund_status || null,
        error_description: p.error_description || '',
        created_at: p.created_at,
      })),
      orders: (ordJson?.items || []).map((o) => ({
        id: o.id,
        receipt: o.receipt,
        amount: o.amount,
        amount_paid: o.amount_paid,
        amount_due: o.amount_due,
        currency: o.currency,
        status: o.status,
        attempts: o.attempts,
        order_number: o.notes?.order_number || o.receipt || '',
        created_at: o.created_at,
      })),
      refunds: refResp.ok ? refJson?.items || [] : [],
      dbRefunds,
      webhookEvents,
    },
  };
}

export async function reconcileRazorpayPayment(body, env = process.env, req = null) {
  const adminCheck = await requireAdminCaller(env, req);
  if (!adminCheck.ok) {
    return { status: adminCheck.status, data: { error: adminCheck.error } };
  }

  const rzpAuth = getRazorpayAuth(env);
  if (!rzpAuth) {
    return { status: 500, data: { error: 'Razorpay credentials are not configured on server.' } };
  }

  const { paymentId, razorpayOrderId, orderNumber } = body || {};
  let rzpPayment = null;

  if (paymentId) {
    const resp = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
      { headers: { Authorization: rzpAuth.header } }
    );
    const json = await resp.json();
    if (!resp.ok) {
      return { status: resp.status, data: { error: json?.error?.description || 'Payment not found.' } };
    }
    rzpPayment = json;
  } else if (razorpayOrderId) {
    const resp = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpayOrderId)}/payments`,
      { headers: { Authorization: rzpAuth.header } }
    );
    const json = await resp.json();
    if (!resp.ok) {
      return { status: resp.status, data: { error: json?.error?.description || 'Razorpay order not found.' } };
    }
    const items = Array.isArray(json?.items) ? json.items : [];
    rzpPayment = items.find((i) => i.status === 'captured') || items[0] || null;
  }

  if (!rzpPayment) {
    return { status: 404, data: { error: 'No Razorpay payment found to reconcile.' } };
  }

  const sb = getSupabaseEnv(env);
  const storeSettings = await fetchStoreSettingsServer(sb);
  const order = await fetchOrderByIdentifiers(sb, {
    orderNumber: orderNumber || rzpPayment?.notes?.order_number,
    razorpayOrderId: rzpPayment.order_id || razorpayOrderId,
  });

  if (rzpPayment.status === 'captured') {
    const res = await confirmPaidOrderIdempotent({
      sb,
      env,
      order,
      rzpPayment,
      razorpayOrderId: rzpPayment.order_id || razorpayOrderId,
      signatureVerified: false,
      verifiedServerSide: true,
      storeSettings,
    });
    return {
      status: 200,
      data: {
        reconciled: true,
        status: 'paid',
        payment: rzpPayment,
        order: res.order,
      },
    };
  }

  return {
    status: 200,
    data: {
      reconciled: false,
      status: rzpPayment.status,
      payment: rzpPayment,
      order,
    },
  };
}

export async function refundRazorpayPayment(body, env = process.env, req = null) {
  const adminCheck = await requireAdminCaller(env, req);
  if (!adminCheck.ok) {
    return { status: adminCheck.status, data: { error: adminCheck.error } };
  }

  const rzpAuth = getRazorpayAuth(env);
  if (!rzpAuth) {
    return { status: 500, data: { error: 'Razorpay credentials are not configured on server.' } };
  }

  const { paymentId, amountInr, reason = 'Customer refund requested via Admin' } = body || {};
  if (!paymentId) {
    return { status: 400, data: { error: 'paymentId is required to issue a refund.' } };
  }

  const payResp = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
    { headers: { Authorization: rzpAuth.header } }
  );
  const rzpPayment = await payResp.json();
  if (!payResp.ok) {
    return {
      status: payResp.status,
      data: { error: rzpPayment?.error?.description || 'Could not load Razorpay payment.' },
    };
  }

  const remainingPaise = Number(rzpPayment.amount || 0) - Number(rzpPayment.amount_refunded || 0);
  if (remainingPaise <= 0) {
    return { status: 400, data: { error: 'This payment has already been fully refunded.' } };
  }

  const requestedPaise =
    amountInr !== undefined && amountInr !== null && Number(amountInr) > 0
      ? Math.round(Number(amountInr) * 100)
      : remainingPaise;

  if (requestedPaise > remainingPaise) {
    return {
      status: 400,
      data: { error: `Refund amount exceeds refundable balance (INR ${(remainingPaise / 100).toFixed(2)}).` },
    };
  }

  const refResp = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`,
    {
      method: 'POST',
      headers: {
        Authorization: rzpAuth.header,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: requestedPaise,
        speed: 'normal',
        notes: {
          reason: String(reason).slice(0, 200),
          order_number: rzpPayment?.notes?.order_number || '',
        },
      }),
    }
  );
  const refJson = await refResp.json();
  if (!refResp.ok) {
    return {
      status: refResp.status,
      data: { error: refJson?.error?.description || 'Razorpay refund request failed.' },
    };
  }

  const sb = getSupabaseEnv(env);
  const order = await fetchOrderByIdentifiers(sb, {
    orderNumber: rzpPayment?.notes?.order_number,
    razorpayOrderId: rzpPayment.order_id,
  });

  const refundedMajor = Number(refJson.amount || requestedPaise) / 100;
  const totalRefundedMajor = (Number(rzpPayment.amount_refunded || 0) + Number(refJson.amount || requestedPaise)) / 100;
  const isFull = totalRefundedMajor >= Number(rzpPayment.amount || 0) / 100;

  if (order) {
    await patchOrderSchemaSafe(sb, `id=eq.${encodeURIComponent(order.id)}`, {
      payment_status: isFull ? 'refunded' : 'paid',
      refunded_amount: totalRefundedMajor,
      ...(isFull ? { status: 'Cancelled' } : {}),
    });
    if (isFull) {
      await sbRequest(sb, `invoices?order_id=eq.${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'refunded' }),
      }).catch(() => {});
    }
  }

  await recordPaymentSafe(sb, {
    order_id: order?.id || null,
    order_number: order?.order_number || rzpPayment?.notes?.order_number || 'UNKNOWN',
    user_id: order?.user_id || null,
    gateway: 'razorpay',
    gateway_order_id: rzpPayment.order_id || '',
    gateway_payment_id: paymentId,
    method: rzpPayment.method || 'razorpay',
    amount: Number(rzpPayment.amount || 0) / 100,
    currency: String(rzpPayment.currency || 'INR').toUpperCase(),
    status: isFull ? 'refunded' : 'partially_refunded',
    verified_server_side: true,
    signature_verified: true,
    raw_response: refJson,
  });

  if (sb.url && sb.serviceKey) {
    await sbRequest(sb, 'refunds', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        order_id: order?.id || null,
        order_number: order?.order_number || rzpPayment?.notes?.order_number || 'UNKNOWN',
        user_id: order?.user_id || null,
        gateway: 'razorpay',
        gateway_refund_id: refJson.id,
        gateway_payment_id: paymentId,
        amount: refundedMajor,
        currency: String(refJson.currency || 'INR').toUpperCase(),
        reason: String(reason),
        status: refJson.status === 'processed' ? 'processed' : 'pending',
        processed_by: adminCheck.user?.id || null,
        raw_response: refJson,
      }),
    }).catch(() => {});
  }

  // Send refund confirmation email automatically to the customer
  const customerEmail =
    order?.customer_email ||
    rzpPayment?.email ||
    rzpPayment?.notes?.customer_email ||
    '';
  let emailSent = false;
  let emailError = null;
  if (customerEmail && customerEmail.includes('@')) {
    try {
      const msg = buildRefundEmail(
        {
          orderNumber: order?.order_number || rzpPayment?.notes?.order_number || '',
          invoiceNumber: order?.invoice_number || rzpPayment?.notes?.invoice_number || '',
          paymentId,
          refundId: refJson.id || '',
          refundAmountInr: refundedMajor,
          totalRefundedInr: totalRefundedMajor,
          orderTotalInr: Number(rzpPayment.amount || 0) / 100,
          isFullRefund: isFull,
          reason: String(reason),
          customerName: order?.customer_name || rzpPayment?.notes?.customer_name || 'Customer',
          seller: order?.seller_snapshot || {},
        },
        env
      );
      const emailRes = await sendTransactionalEmail(
        { to: customerEmail, subject: msg.subject, html: msg.html, text: msg.text },
        env
      );
      emailSent = Boolean(emailRes?.ok);
      emailError = emailRes?.error || null;
    } catch (err) {
      emailError = err?.message || 'Failed to send refund email.';
    }
  }

  return {
    status: 200,
    data: {
      ok: true,
      refund: refJson,
      isFullRefund: isFull,
      refundedAmountInr: refundedMajor,
      totalRefundedInr: totalRefundedMajor,
      customer_email: customerEmail || null,
      email_sent: emailSent,
      email_error: emailError,
    },
  };
}
