import {
  buildOrderEmailHtml,
  buildOrderEmailText,
  buildOrderStatusEmail,
  sendTransactionalEmail,
} from './_mailer.js';
import { buildSupabaseServiceHeaders } from './_supabase.js';

const recentConfirmationSends = new Map();
const DEDUP_WINDOW_MS = 5 * 60 * 1000;

function wasRecentlySent(key) {
  const ts = recentConfirmationSends.get(key);
  if (!ts) return false;
  if (Date.now() - ts > DEDUP_WINDOW_MS) {
    recentConfirmationSends.delete(key);
    return false;
  }
  return true;
}

function getSb(env = process.env) {
  return {
    url: (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, ''),
    serviceKey: (env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
    anonKey: (env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim(),
  };
}

function normalizePhone(raw) {
  return String(raw || '').replace(/\D/g, '');
}

async function resolveAuthUser(sb, req) {
  const auth = req?.headers?.authorization || req?.headers?.Authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token || !sb.url) return null;
  try {
    const resp = await fetch(`${sb.url}/auth/v1/user`, {
      headers: {
        apikey: sb.anonKey || sb.serviceKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!resp.ok) return null;
    const user = await resp.json();
    if (!user?.id || !sb.serviceKey) return user;

    const profResp = await fetch(
      `${sb.url}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=id,role,is_active`,
      {
        headers: buildSupabaseServiceHeaders(sb.serviceKey),
      }
    );
    const profs = profResp.ok ? await profResp.json() : [];
    const profile = Array.isArray(profs) ? profs[0] : null;
    return { ...user, role: profile?.role || 'customer', is_active: profile?.is_active !== false };
  } catch {
    return null;
  }
}

export async function handleTrackOrder(req, env = process.env) {
  const sb = getSb(env);
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const body =
    req.method === 'POST'
      ? typeof req.body === 'string'
        ? JSON.parse(req.body || '{}')
        : req.body || {}
      : {};

  const orderNumber = String(
    body.orderNumber || urlObj.searchParams.get('order') || ''
  )
    .trim()
    .toUpperCase();
  const contact = String(
    body.contact || urlObj.searchParams.get('contact') || ''
  ).trim();
  const action = String(body.action || 'lookup').trim();

  if (!orderNumber) {
    return { status: 400, data: { error: 'Please enter your order number (e.g. KOVA-2026-1002).' } };
  }

  if (!sb.url || !sb.serviceKey) {
    return {
      status: 503,
      data: {
        fallback_local: true,
        error: 'Live database tracking lookup is unavailable without server service key.',
      },
    };
  }

  const headers = buildSupabaseServiceHeaders(sb.serviceKey);

  const ordResp = await fetch(
    `${sb.url}/rest/v1/orders?order_number=eq.${encodeURIComponent(orderNumber)}&select=*`,
    { headers }
  );
  if (!ordResp.ok) {
    const errJson = await ordResp.json().catch(() => ({}));
    return {
      status: 500,
      data: {
        error: 'Failed to query order tracking record.',
        detail: errJson?.message || `HTTP ${ordResp.status}`,
      },
    };
  }
  const orders = await ordResp.json();
  const order = Array.isArray(orders) ? orders[0] : null;
  if (!order) {
    return { status: 404, data: { error: `No order found matching "${orderNumber}".` } };
  }

  const caller = await resolveAuthUser(sb, req);
  const isPrivileged =
    caller && (caller.role === 'admin' || caller.role === 'staff') && caller.is_active !== false;
  const isOwner = Boolean(caller?.id && order.user_id && caller.id === order.user_id);

  let contactMatches = false;
  if (contact) {
    const cleanEmail = contact.toLowerCase();
    const orderEmail = String(order.customer_email || '').trim().toLowerCase();
    const cleanPhone = normalizePhone(contact);
    const orderPhone = normalizePhone(order.customer_phone);

    if (cleanEmail.includes('@') && orderEmail === cleanEmail) {
      contactMatches = true;
    } else if (cleanPhone.length >= 4 && orderPhone.endsWith(cleanPhone)) {
      contactMatches = true;
    }
  }

  if (!isPrivileged && !isOwner && !contactMatches) {
    return {
      status: 403,
      data: {
        requires_verification: true,
        error: 'Enter the email address or phone number used at checkout to verify this order.',
      },
    };
  }

  if (action === 'support_request') {
    const subject = String(body.subject || '').trim() || `Support inquiry for ${order.order_number}`;
    const message = String(body.message || '').trim();
    if (!message) {
      return { status: 400, data: { error: 'Please describe your issue or request.' } };
    }

    const ticketNumber = `SUP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
    const ticketPayload = {
      ticket_number: ticketNumber,
      order_id: order.id,
      customer_id: order.user_id || null,
      customer_name: order.customer_name,
      customer_email: order.customer_email,
      subject,
      message,
      status: 'open',
      priority: /cancel|refund|damaged|wrong/i.test(`${subject} ${message}`) ? 'high' : 'normal',
    };

    const tResp = await fetch(`${sb.url}/rest/v1/support_tickets`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=representation' },
      body: JSON.stringify(ticketPayload),
    });
    const tJson = tResp.ok ? await tResp.json() : null;
    const createdTicket = Array.isArray(tJson) ? tJson[0] : tJson;
    return {
      status: 200,
      data: {
        ok: true,
        ticket: createdTicket || ticketPayload,
      },
    };
  }

  const [itemsResp, ticketsResp, refundsResp] = await Promise.all([
    fetch(`${sb.url}/rest/v1/order_items?order_id=eq.${encodeURIComponent(order.id)}&select=*`, { headers }),
    fetch(
      `${sb.url}/rest/v1/support_tickets?order_id=eq.${encodeURIComponent(order.id)}&order=created_at.desc&select=id,ticket_number,subject,status,priority,resolution_reply,created_at`,
      { headers }
    ),
    fetch(
      `${sb.url}/rest/v1/refunds?order_id=eq.${encodeURIComponent(order.id)}&order=created_at.desc&select=id,gateway_refund_id,amount,currency,reason,status,created_at`,
      { headers }
    ).catch(() => ({ ok: false })),
  ]);

  const items = itemsResp.ok ? await itemsResp.json() : [];
  const tickets = ticketsResp.ok ? await ticketsResp.json() : [];
  const refunds = refundsResp?.ok ? await refundsResp.json() : [];

  return {
    status: 200,
    data: {
      ok: true,
      order: {
        ...order,
        items: Array.isArray(items) ? items : [],
      },
      tickets: Array.isArray(tickets) ? tickets : [],
      refunds: Array.isArray(refunds) ? refunds : [],
    },
  };
}

export async function handleSendOrderConfirmation(req, env = process.env) {
  const order = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const email = String(order.customer_email || '').trim();
  const orderNumber = String(order.order_number || '').trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: 400, data: { ok: false, error: 'Valid customer_email is required.' } };
  }
  if (!orderNumber) {
    return { status: 400, data: { ok: false, error: 'order_number is required.' } };
  }

  const dedupKey = `${orderNumber.toUpperCase()}:${email.toLowerCase()}`;
  if (wasRecentlySent(dedupKey)) {
    return {
      status: 200,
      data: { ok: true, deduplicated: true, provider: 'dedup-cache', messageId: null, error: null },
    };
  }
  recentConfirmationSends.set(dedupKey, Date.now());

  const result = await sendTransactionalEmail(
    {
      to: email,
      subject: `Your KOVA order ${orderNumber}`,
      html: buildOrderEmailHtml(order, env),
      text: buildOrderEmailText(order, env),
    },
    env
  );

  return {
    status: 200,
    data: {
      ok: result.ok,
      provider: result.provider,
      messageId: result.messageId || null,
      error: result.error || null,
    },
  };
}

export async function handleSendOrderStatus(req, env = process.env) {
  const payload = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const email = String(payload.customer_email || payload.to || '').trim();
  const orderNumber = String(payload.order_number || '').trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: 400, data: { ok: false, error: 'Valid customer_email is required.' } };
  }
  if (!orderNumber) {
    return { status: 400, data: { ok: false, error: 'order_number is required.' } };
  }

  const sb = getSb(env);
  if (sb.url && sb.serviceKey) {
    const caller = await resolveAuthUser(sb, req);
    if (!caller || (caller.role !== 'admin' && caller.role !== 'staff') || caller.is_active === false) {
      return { status: 403, data: { ok: false, error: 'Staff or Admin session required to send status emails.' } };
    }
  }

  const msg = buildOrderStatusEmail(payload, env);
  const result = await sendTransactionalEmail(
    {
      to: email,
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
    },
    env
  );

  return {
    status: 200,
    data: {
      ok: result.ok,
      provider: result.provider,
      messageId: result.messageId || null,
      error: result.error || null,
    },
  };
}
