import { supabase, isSupabaseConfigured } from './supabase';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isUuid = (val) => typeof val === 'string' && UUID_RE.test(val);

/**
 * Fetches live storefront + admin data from Supabase when configured.
 */
export async function fetchAllFromSupabase() {
  if (!isSupabaseConfigured || !supabase) return null;

  try {
    const [
      { data: categories },
      { data: brands },
      { data: dealers },
      { data: products },
      { data: coupons },
      { data: banners },
      { data: storeSettings },
      { data: orders },
      { data: orderItems },
      { data: profiles },
      { data: activityLogs },
      { data: staffTasks },
      { data: supportTickets },
    ] = await Promise.all([
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      supabase.from('brands').select('*').order('created_at', { ascending: false }),
      supabase.from('dealers').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('*').order('created_at', { ascending: true }),
      supabase.from('coupons').select('*').order('created_at', { ascending: false }),
      supabase.from('banners').select('*').order('created_at', { ascending: true }),
      supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('order_items').select('*'),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('staff_tasks').select('*').order('created_at', { ascending: false }).then((r) => r, () => ({ data: null })),
      supabase.from('support_tickets').select('*').order('created_at', { ascending: false }).then((r) => r, () => ({ data: null })),
    ]);

    const itemsByOrder = {};
    (orderItems || []).forEach((it) => {
      if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
      itemsByOrder[it.order_id].push(it);
    });

    const hydratedOrders = (orders || []).map((o) => ({
      ...o,
      items: itemsByOrder[o.id] || [],
    }));

    return {
      categories: categories?.length ? categories : null,
      brands: brands?.length ? brands : null,
      dealers: dealers?.length ? dealers : null,
      products: products?.length ? products : null,
      coupons: coupons?.length ? coupons : null,
      banners: banners?.length ? banners : null,
      storeSettings: storeSettings || null,
      orders: Array.isArray(orders) ? hydratedOrders : [],
      users: Array.isArray(profiles) ? profiles : [],
      activityLogs: Array.isArray(activityLogs)
        ? activityLogs.map((l) => ({
            ...l,
            actor: l.actor_name,
            role: l.actor_role,
          }))
        : [],
      staffTasks: Array.isArray(staffTasks) ? staffTasks : null,
      supportTickets: Array.isArray(supportTickets) ? supportTickets : null,
    };
  } catch {
    return null;
  }
}

export async function fetchProfilesFromSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, data: null, error: 'Supabase is not configured.' };
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    return { ok: false, data: null, error: error.message };
  }
  return { ok: true, data: data || [] };
}

export async function fetchAdminLedgersFromSupabase() {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const [pRes, aRes, rRes, iRes, gRes] = await Promise.all([
      supabase.from('payments').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('payment_attempts').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('refunds').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('invoices').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('gst_rates').select('*').order('rate', { ascending: true }),
    ]);
    return {
      payments: Array.isArray(pRes?.data) ? pRes.data : [],
      attempts: Array.isArray(aRes?.data) ? aRes.data : [],
      refunds: Array.isArray(rRes?.data) ? rRes.data : [],
      invoices: Array.isArray(iRes?.data) ? iRes.data : [],
      gstRates: Array.isArray(gRes?.data) ? gRes.data : [],
    };
  } catch {
    return null;
  }
}

export async function syncUserRoleAndPermissions(userId, role, permissions, metaPatch = {}) {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: true, localOnly: true };
  }
  if (!isUuid(userId)) {
    return { ok: false, error: 'Cannot update role: user is not a registered Supabase profile.' };
  }
  const updateBody = { role, permissions };
  if ('staff_title' in metaPatch) updateBody.staff_title = metaPatch.staff_title;
  if ('department' in metaPatch) updateBody.department = metaPatch.department;
  if ('is_active' in metaPatch) updateBody.is_active = Boolean(metaPatch.is_active);

  const { data, error } = await supabase
    .from('profiles')
    .update(updateBody)
    .eq('id', userId)
    .select()
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }
  if (!data) {
    return {
      ok: false,
      error: 'Permission denied by Supabase RLS. Ensure your signed-in account has role = admin in public.profiles.',
    };
  }
  return { ok: true, data };
}

export async function syncProfileDetails(userId, patch) {
  if (!isSupabaseConfigured || !supabase || !isUuid(userId)) {
    return { ok: true, localOnly: true };
  }
  const cleanPatch = {};
  if ('full_name' in patch) cleanPatch.full_name = patch.full_name;
  if ('phone' in patch) cleanPatch.phone = patch.phone;
  if ('addresses' in patch) cleanPatch.addresses = patch.addresses;

  const { data, error } = await supabase
    .from('profiles')
    .update(cleanPatch)
    .eq('id', userId)
    .select()
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, data };
}

export async function syncProductCreate(product) {
  if (!isSupabaseConfigured || !supabase) return null;
  const payload = {
    slug: product.slug,
    sku: product.sku,
    name: product.name,
    subtitle: product.subtitle || '',
    description: product.description || '',
    category_slug: product.category_slug,
    brand_id: isUuid(product.brand_id) ? product.brand_id : null,
    dealer_id: isUuid(product.dealer_id) ? product.dealer_id : null,
    price_inr: Number(product.price_inr),
    compare_at_price_inr: product.compare_at_price_inr
      ? Number(product.compare_at_price_inr)
      : null,
    hsn_code: product.hsn_code || '8504',
    gst_rate: Number(product.gst_rate ?? 18),
    stock: Number(product.stock ?? 0),
    is_featured: Boolean(product.is_featured),
    is_bestseller: Boolean(product.is_bestseller),
    images: product.images || [],
    variants: product.variants || [],
    specs: product.specs || [],
    materials: product.materials || '',
  };
  const { data } = await supabase.from('products').insert(payload).select().maybeSingle();
  return data;
}

export async function syncProductUpdate(id, sku, patch) {
  if (!isSupabaseConfigured || !supabase) return;
  const cleanPatch = { ...patch };
  if ('brand_id' in cleanPatch && !isUuid(cleanPatch.brand_id)) delete cleanPatch.brand_id;
  if ('dealer_id' in cleanPatch && !isUuid(cleanPatch.dealer_id)) delete cleanPatch.dealer_id;

  if (isUuid(id)) {
    await supabase.from('products').update(cleanPatch).eq('id', id);
  } else if (sku) {
    await supabase.from('products').update(cleanPatch).eq('sku', sku);
  }
}

export async function syncProductDelete(id, sku) {
  if (!isSupabaseConfigured || !supabase) return;
  if (isUuid(id)) {
    await supabase.from('products').delete().eq('id', id);
  } else if (sku) {
    await supabase.from('products').delete().eq('sku', sku);
  }
}

export async function getSupabaseAccessToken() {
  if (!isSupabaseConfigured || !supabase) return '';
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  } catch {
    return '';
  }
}

export async function allocateOrderIdentifiersFromServer() {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data, error } = await supabase.rpc('next_kova_order_identifiers');
    if (error) return null;
    const row = Array.isArray(data) ? data[0] : data;
    if (row?.order_number && row?.invoice_number) {
      return {
        orderNumber: row.order_number,
        invoiceNumber: row.invoice_number,
        seqNum: row.seq_num,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function syncOrderCreate(order) {
  if (!isSupabaseConfigured || !supabase) return null;
  const baseRow = {
    order_number: order.order_number,
    invoice_number: order.invoice_number,
    user_id: isUuid(order.user_id) ? order.user_id : null,
    customer_name: order.customer_name,
    customer_email: order.customer_email,
    customer_phone: order.customer_phone || '',
    shipping_address: order.shipping_address,
    status: order.status,
    payment_method: order.payment_method,
    payment_status: order.payment_status,
    payment_reference: order.payment_reference || '',
    payment_channel: order.payment_channel || '',
    coupon_code: order.coupon_code || null,
    discount_amount: Number(order.discount_amount || 0),
    subtotal: Number(order.subtotal),
    tax_type: order.tax_type,
    cgst_amount: Number(order.cgst_amount || 0),
    sgst_amount: Number(order.sgst_amount || 0),
    igst_amount: Number(order.igst_amount || 0),
    shipping_fee: Number(order.shipping_fee || 0),
    total_amount: Number(order.total_amount),
  };

  const extendedRow = {
    ...baseRow,
    razorpay_order_id: order.razorpay_order_id || '',
    currency: order.currency || 'INR',
    seller_snapshot: order.seller_snapshot || {},
    tax_inclusive: order.tax_inclusive !== false,
    shipping_gst_amount: Number(order.shipping_gst_amount || 0),
  };

  let { data: insertedOrder, error } = await supabase
    .from('orders')
    .insert(extendedRow)
    .select()
    .maybeSingle();

  if (error) {
    // Graceful fallback if Step 8 SQL columns are not yet applied in Supabase
    const retry = await supabase
      .from('orders')
      .insert(baseRow)
      .select()
      .maybeSingle();
    insertedOrder = retry.data;
    error = retry.error;
  }

  if (error || !insertedOrder) return null;

  if (order.items?.length) {
    await supabase.from('order_items').insert(
      order.items.map((item) => ({
        order_id: insertedOrder.id,
        product_id: isUuid(item.product_id) ? item.product_id : null,
        product_name: item.product_name,
        sku: item.sku,
        variant_name: item.variant_name || '',
        hsn_code: item.hsn_code || '8504',
        gst_rate: Number(item.gst_rate ?? 18),
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        tax_amount: Number(item.tax_amount || 0),
        line_total: Number(item.line_total),
      }))
    );
  }
  return insertedOrder;
}

export async function syncOrderStatus(orderId, orderNumber, status) {
  if (!isSupabaseConfigured || !supabase) return;
  if (isUuid(orderId)) {
    await supabase.from('orders').update({ status }).eq('id', orderId);
  } else if (orderNumber) {
    await supabase.from('orders').update({ status }).eq('order_number', orderNumber);
  }
}

export async function syncOrderDispatch(orderId, orderNumber, patch) {
  if (!isSupabaseConfigured || !supabase) return { ok: true, localOnly: true };
  const query = isUuid(orderId)
    ? supabase.from('orders').update(patch).eq('id', orderId)
    : orderNumber
    ? supabase.from('orders').update(patch).eq('order_number', orderNumber)
    : null;
  if (!query) return { ok: false, error: 'Invalid order identifier.' };
  const { error } = await query;
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function inviteStaffViaApi(payload) {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase Auth is not configured.' };
  }
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) {
    return { ok: false, error: 'Active Admin session required.' };
  }
  const resp = await fetch('/api/admin/invite-staff', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    return { ok: false, error: data.error || 'Failed to invite staff member.' };
  }
  return { ok: true, profile: data.profile };
}

export async function syncStoreSettings(patch) {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.from('store_settings').update(patch).eq('id', 1);
  if (error) {
    // Graceful fallback if Step 8 store_settings columns are not yet applied in Supabase
    const legacyKeys = [
      'store_name',
      'legal_name',
      'gstin',
      'store_state',
      'support_email',
      'support_phone',
      'default_gst_rate',
      'tax_mode',
      'free_shipping_threshold',
      'standard_shipping_rate',
      'express_shipping_rate',
      'zone_rates',
      'enable_razorpay',
      'enable_stripe',
      'enable_cod',
      'razorpay_key_id',
      'stripe_publishable_key',
    ];
    const legacyPatch = {};
    for (const k of legacyKeys) {
      if (k in patch) legacyPatch[k] = patch[k];
    }
    if (Object.keys(legacyPatch).length > 0) {
      await supabase.from('store_settings').update(legacyPatch).eq('id', 1);
    }
  }
}

export async function syncSimpleInsert(table, payload) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.from(table).insert(payload).select().maybeSingle();
  return data;
}

export async function syncSimpleUpdate(table, id, patch) {
  if (!isSupabaseConfigured || !supabase || !isUuid(id)) return;
  await supabase.from(table).update(patch).eq('id', id);
}

export async function syncSimpleDelete(table, id) {
  if (!isSupabaseConfigured || !supabase || !isUuid(id)) return;
  await supabase.from(table).delete().eq('id', id);
}

export async function syncActivityLog(log) {
  if (!isSupabaseConfigured || !supabase) return;
  const payload = {
    actor_name: log.actor || 'System',
    actor_role: log.role || 'admin',
    action: log.action,
    entity: log.entity,
    message: log.message,
    unread: true,
  };
  if (isUuid(log.actor_id)) {
    payload.actor_id = log.actor_id;
  }
  await supabase.from('activity_logs').insert(payload);
}
