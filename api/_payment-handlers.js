import crypto from 'node:crypto';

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

export async function createStripeCheckoutSession(body, env = process.env) {
  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    return {
      status: 500,
      data: { error: 'STRIPE_SECRET_KEY is not configured in server environment.' },
    };
  }

  const {
    origin,
    orderNumber,
    invoiceNumber,
    customerName,
    customerEmail,
    totalAmount,
    itemsSummary,
    taxType,
    totalTax,
    couponCode,
    paymentMethodTypes,
    preferredMethod,
  } = body;

  const amountPaise = Math.round(Number(totalAmount) * 100);
  if (!amountPaise || amountPaise < 100) {
    return { status: 400, data: { error: 'Invalid order total amount.' } };
  }

  const allowedTypes = Array.isArray(paymentMethodTypes)
    ? paymentMethodTypes.filter((m) => m === 'card' || m === 'upi')
    : [];
  const activePaymentMethodTypes = allowedTypes.length > 0 ? allowedTypes : ['card', 'upi'];

  const payload = toUrlSearchParams({
    mode: 'payment',
    success_url: `${origin}/checkout?stripe_session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/checkout?stripe_cancelled=1`,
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
      },
    },
    metadata: {
      order_number: orderNumber,
      invoice_number: invoiceNumber,
      requested_method: preferredMethod || activePaymentMethodTypes.join(','),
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
      order_number: json.client_reference_id || json.metadata?.order_number,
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
    totalAmount,
    taxType,
    totalTax,
    couponCode,
    paymentMethodTypes,
    preferredMethod,
  } = body;

  const amountPaise = Math.round(Number(totalAmount) * 100);
  if (!amountPaise || amountPaise < 100) {
    return { status: 400, data: { error: 'Invalid order total amount.' } };
  }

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
    },
  };
}

export async function listStripeTransactions(env = process.env) {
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

export async function createRazorpayOrder(body, env = process.env) {
  const keyId = env.VITE_RAZORPAY_KEY_ID?.trim() || env.RAZORPAY_KEY_ID?.trim();
  const keySecret = env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    return {
      status: 500,
      data: { error: 'Razorpay key ID or secret is not configured on server.' },
    };
  }

  const { orderNumber, invoiceNumber, totalAmount, customerEmail, taxType } = body;
  const amountPaise = Math.round(Number(totalAmount) * 100);
  if (!amountPaise || amountPaise < 100) {
    return { status: 400, data: { error: 'Invalid Razorpay order amount.' } };
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const resp = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: String(orderNumber).slice(0, 40),
      notes: {
        order_number: orderNumber,
        invoice_number: invoiceNumber,
        customer_email: customerEmail || '',
        gst_type: taxType || 'CGST_SGST',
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

  return {
    status: 200,
    data: {
      orderId: json.id,
      amount: json.amount,
      currency: json.currency,
      keyId,
    },
  };
}

export async function verifyRazorpayPayment(body, env = process.env) {
  const keySecret = env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret) {
    return {
      status: 500,
      data: { error: 'RAZORPAY_KEY_SECRET is not configured on server.' },
    };
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return { status: 400, data: { verified: false, error: 'Missing Razorpay fields.' } };
  }

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(razorpay_signature), 'utf8');
  const verified =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  return {
    status: verified ? 200 : 400,
    data: {
      verified,
      payment_reference: razorpay_payment_id,
      error: verified ? undefined : 'Razorpay signature verification failed.',
    },
  };
}
