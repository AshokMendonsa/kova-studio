import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_COUPONS,
  INITIAL_ORDERS,
  INITIAL_USERS,
  DEFAULT_STORE_SETTINGS,
} from '../data/products';
import { resolveMatchedProductImages } from '../utils/colorPreview';

const INITIAL_PRODUCT_CURATION = new Map();
INITIAL_PRODUCTS.forEach((p) => {
  if (p.id) INITIAL_PRODUCT_CURATION.set(p.id, p);
  if (p.sku) INITIAL_PRODUCT_CURATION.set(p.sku, p);
  if (p.slug) INITIAL_PRODUCT_CURATION.set(p.slug, p);
});

function withCuratedProductImages(products = []) {
  return products.map((p, idx) => {
    const firstImg = Array.isArray(p.images) ? p.images[0] : '';
    const isCustomUpload =
      typeof firstImg === 'string' &&
      (firstImg.startsWith('data:') || firstImg.includes('supabase.co/storage'));
    if (isCustomUpload) return p;

    const curated =
      INITIAL_PRODUCT_CURATION.get(p.id) ||
      INITIAL_PRODUCT_CURATION.get(p.sku) ||
      INITIAL_PRODUCT_CURATION.get(p.slug);
    if (curated) {
      return {
        ...p,
        name: curated.name,
        subtitle: curated.subtitle,
        description: curated.description,
        images: curated.images,
        variants: curated.variants,
      };
    }
    if (!firstImg) {
      return { ...p, images: resolveMatchedProductImages(p, idx) };
    }
    return p;
  });
}
import {
  fetchAllFromSupabase,
  fetchProfilesFromSupabase,
  syncProductCreate,
  syncProductUpdate,
  syncProductDelete,
  syncOrderCreate,
  syncOrderStatus,
  syncOrderDispatch,
  syncStoreSettings,
  syncUserRoleAndPermissions,
  inviteStaffViaApi,
  syncSimpleInsert,
  syncSimpleUpdate,
  syncSimpleDelete,
  syncActivityLog,
  getSupabaseAccessToken,
  isUuid,
} from '../lib/supabaseSync';
import { isSupabaseConfigured } from '../lib/supabase';

const sentOrderEmailKeys = new Set();

async function notifyOrderStatusEmail(orderObj, storeSettings) {
  if (storeSettings?.send_order_confirmation_email === false) return;
  const email = String(orderObj?.customer_email || '').trim();
  const orderNumber = String(orderObj?.order_number || '').trim();
  if (!email.includes('@') || !orderNumber) return;

  try {
    const token = await getSupabaseAccessToken().catch(() => '');
    await fetch('/api/orders/send-status', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        order_number: orderNumber,
        customer_email: email,
        customer_name: orderObj?.customer_name || 'Customer',
        status: orderObj?.status || 'Updated',
        dispatch_status: orderObj?.dispatch_status || '',
        courier_name: orderObj?.courier_name || '',
        tracking_number: orderObj?.tracking_number || '',
        delivery_notes: orderObj?.delivery_notes || '',
      }),
    });
  } catch {
    // Non-blocking status notification
  }
}

let activeStoreActor = null;
export function setStoreActor(user) {
  activeStoreActor = user
    ? { id: user.id || null, name: user.full_name || user.email || 'Staff', role: user.role || 'customer' }
    : null;
}

export const INITIAL_STAFF_TASKS = [
  {
    id: 'tsk-1',
    title: 'Pack & dispatch Axis Monitor Shelf (#KOVA-2026-1002)',
    description: 'Verify oak finish QC seal, attach GST tax invoice copy, and book BlueDart AWB.',
    assigned_to: 'usr-staff-1',
    assigned_by: 'usr-admin-1',
    priority: 'high',
    status: 'in_progress',
    related_entity: 'orders',
    related_ref: 'KOVA-2026-1002',
    due_date: '2026-12-06T12:00:00Z',
    completed_at: null,
    created_at: '2026-12-03T10:15:00Z',
  },
  {
    id: 'tsk-2',
    title: 'Audit Low-Stock Audio & Tech SKUs',
    description: 'Review stock <= 8 items and flag replenishment quantities for supplier PO.',
    assigned_to: 'usr-staff-1',
    assigned_by: 'usr-admin-1',
    priority: 'normal',
    status: 'todo',
    related_entity: 'inventory',
    related_ref: 'KV-TCH-108',
    due_date: '2026-12-07T18:00:00Z',
    completed_at: null,
    created_at: '2026-12-04T09:00:00Z',
  },
];

export const INITIAL_SUPPORT_TICKETS = [
  {
    id: 'tkt-1',
    ticket_number: 'SUP-2026-401',
    order_id: 'ord-1002',
    customer_id: 'usr-cust-2',
    customer_name: 'Ananya Rao',
    customer_email: 'ananya.rao@example.com',
    subject: 'Requesting dispatch tracking & GST copy',
    message: 'Could you share the courier tracking AWB once the monitor shelf ships?',
    status: 'in_progress',
    priority: 'normal',
    assigned_to: 'usr-staff-1',
    staff_notes: 'Packed and scheduled for afternoon pickup.',
    resolution_reply: '',
    created_at: '2026-12-03T16:10:00Z',
  },
];

export const INITIAL_BRANDS = [
  {
    id: 'brd-kova',
    name: 'KOVA Studio',
    slug: 'kova-studio',
    origin: 'Bengaluru, India',
    website: 'https://kova.studio',
    is_active: true,
  },
  {
    id: 'brd-kova-atelier',
    name: 'KOVA Atelier',
    slug: 'kova-atelier',
    origin: 'Kyoto / Bengaluru',
    website: 'https://kova.studio/atelier',
    is_active: true,
  },
  {
    id: 'brd-kova-acoustics',
    name: 'KOVA Acoustics',
    slug: 'kova-acoustics',
    origin: 'Berlin / Bengaluru',
    website: 'https://kova.studio/audio',
    is_active: true,
  },
];

export const INITIAL_DEALERS = [
  {
    id: 'dlr-1',
    name: 'Apex Precision CNC Pvt Ltd',
    contact_person: 'Vikram Deshmukh',
    email: 'supply@apexcnc.in',
    phone: '+91 80 2845 7710',
    gstin: '29AAACA9182K1Z3',
    city: 'Bengaluru',
    state: 'Karnataka',
    category_focus: 'tech',
    is_active: true,
  },
  {
    id: 'dlr-2',
    name: 'Nordic Felt & Timber Craft',
    contact_person: 'Meera Krishnan',
    email: 'orders@nordiccraft.in',
    phone: '+91 44 2491 3302',
    gstin: '33AABCN4412P1Z8',
    city: 'Chennai',
    state: 'Tamil Nadu',
    category_focus: 'workspace',
    is_active: true,
  },
  {
    id: 'dlr-3',
    name: 'Vanguard Technical Textiles',
    contact_person: 'Kabir Malhotra',
    email: 'b2b@vanguardcarry.in',
    phone: '+91 22 4092 1190',
    gstin: '27AAACV7719M1Z2',
    city: 'Mumbai',
    state: 'Maharashtra',
    category_focus: 'carry',
    is_active: true,
  },
];

export const INITIAL_BANNERS = [
  {
    id: 'bnr-hero',
    slot: 'hero',
    eyebrow: 'Collection 04 · Objects for Deep Focus',
    title: 'Precision tools for the modern ritual.',
    subtitle:
      'Machined aluminum power, acoustic Merino wool, and weatherproof everyday carry—built without ornament or excess.',
    cta_label: 'Explore Catalog',
    cta_link: '/shop',
    secondary_label: 'Workspace System',
    secondary_link: '/shop?category=workspace',
    image_url:
      'https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1400&q=85',
    caption_title: 'Featured System',
    caption_text: 'Atelier Merino Felt & Axis Shelf',
    is_active: true,
  },
  {
    id: 'bnr-announcement',
    slot: 'announcement',
    eyebrow: 'Studio Dispatch',
    title: 'Complimentary insured shipping above ₹4,999 · Use code KOVA10 for 10% off',
    subtitle: 'GST tax invoice included with every dispatch.',
    cta_label: 'Shop All',
    cta_link: '/shop',
    image_url: '',
    is_active: true,
  },
];

export const INITIAL_ACTIVITY_LOGS = [
  {
    id: 'log-1',
    actor: 'System',
    role: 'admin',
    action: 'CATALOG_INITIALIZED',
    entity: 'products',
    message: 'Initialized 110 KOVA catalog SKUs across 5 primary categories.',
    unread: true,
    created_at: '2026-12-03T09:00:00Z',
  },
  {
    id: 'log-2',
    actor: 'Ananya Rao',
    role: 'customer',
    action: 'ORDER_PLACED',
    entity: 'orders',
    message: 'Order KOVA-2026-1002 placed (₹8,999 · CGST+SGST).',
    unread: true,
    created_at: '2026-12-01T15:40:00Z',
  },
];

function makeLog({ actor_id, actor, role, action, entity, message }) {
  return {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actor_id: actor_id || activeStoreActor?.id || null,
    actor: actor || activeStoreActor?.name || 'Admin',
    role: role || activeStoreActor?.role || 'admin',
    action,
    entity,
    message,
    unread: true,
    created_at: new Date().toISOString(),
  };
}

const ENHANCED_CATEGORIES = INITIAL_CATEGORIES.map((c) => ({
  ...c,
  parent_slug: c.parent_slug || null,
}));

export const useStoreData = create(
  persist(
    (set, get) => ({
      categories: ENHANCED_CATEGORIES,
      brands: INITIAL_BRANDS,
      dealers: INITIAL_DEALERS,
      banners: INITIAL_BANNERS,
      activityLogs: isSupabaseConfigured ? [] : INITIAL_ACTIVITY_LOGS,
      staffTasks: isSupabaseConfigured ? [] : INITIAL_STAFF_TASKS,
      supportTickets: isSupabaseConfigured ? [] : INITIAL_SUPPORT_TICKETS,
      products: INITIAL_PRODUCTS,
      coupons: INITIAL_COUPONS,
      orders: isSupabaseConfigured ? [] : INITIAL_ORDERS,
      users: isSupabaseConfigured ? [] : INITIAL_USERS,
      storeSettings: DEFAULT_STORE_SETTINGS,
      supabaseHydrated: false,

      hydrateFromSupabase: async () => {
        const remote = await fetchAllFromSupabase();
        if (!remote) return;
        set((state) => {
          const localByOrderNum = new Map(
            (state.orders || []).map((o) => [o.order_number, o])
          );
          const mergedOrders = (remote.orders || []).map((o) => ({
            ...o,
            items: o.items?.length
              ? o.items
              : localByOrderNum.get(o.order_number)?.items || [],
          }));
          return {
            categories: remote.categories || state.categories,
            brands: remote.brands || state.brands,
            dealers: remote.dealers || state.dealers,
            products: withCuratedProductImages(remote.products || state.products),
            coupons: remote.coupons || state.coupons,
            banners: remote.banners || state.banners,
            storeSettings: remote.storeSettings
              ? { ...DEFAULT_STORE_SETTINGS, ...remote.storeSettings }
              : state.storeSettings,
            orders: mergedOrders,
            users: remote.users,
            activityLogs: remote.activityLogs,
            staffTasks: remote.staffTasks ?? state.staffTasks,
            supportTickets: remote.supportTickets ?? state.supportTickets,
            supabaseHydrated: true,
          };
        });
      },

      clearPrivateDataOnLogout: () => {
        set({
          orders: isSupabaseConfigured ? [] : INITIAL_ORDERS,
          users: isSupabaseConfigured ? [] : INITIAL_USERS,
          activityLogs: isSupabaseConfigured ? [] : INITIAL_ACTIVITY_LOGS,
          staffTasks: isSupabaseConfigured ? [] : INITIAL_STAFF_TASKS,
          supportTickets: isSupabaseConfigured ? [] : INITIAL_SUPPORT_TICKETS,
          supabaseHydrated: false,
        });
      },

      refreshUsersFromSupabase: async () => {
        if (!isSupabaseConfigured) {
          return { ok: true, data: get().users };
        }
        const res = await fetchProfilesFromSupabase();
        if (res.ok && res.data) {
          set({ users: res.data });
        }
        return res;
      },

      // --- ACTIVITY LOGS & NOTIFICATIONS ---
      logActivity: (entry) => {
        set({
          activityLogs: [makeLog(entry), ...(get().activityLogs || [])].slice(0, 100),
        });
      },

      markAllLogsRead: () => {
        set({
          activityLogs: (get().activityLogs || []).map((l) => ({ ...l, unread: false })),
        });
      },

      // --- CATEGORIES & SUBCATEGORIES CRUD ---
      addCategory: (catData) => {
        const slug =
          catData.slug?.trim() ||
          catData.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');
        const newCat = {
          id: `cat-${Date.now()}`,
          name: catData.name.trim(),
          slug,
          parent_slug: catData.parent_slug || null,
          description: catData.description || '',
          image_url: catData.image_url || '',
          sort_order: Number(catData.sort_order ?? get().categories.length + 1),
        };
        set({
          categories: [...get().categories, newCat],
          activityLogs: [
            makeLog({
              action: 'CATEGORY_CREATED',
              entity: 'categories',
              message: `Created ${newCat.parent_slug ? 'subcategory' : 'category'} "${newCat.name}".`,
            }),
            ...(get().activityLogs || []),
          ].slice(0, 100),
        });
        syncSimpleInsert('categories', {
          name: newCat.name,
          slug: newCat.slug,
          description: newCat.description,
          image_url: newCat.image_url,
          sort_order: newCat.sort_order,
        });
        return newCat;
      },

      updateCategory: (id, patch) => {
        set({
          categories: get().categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
          activityLogs: [
            makeLog({
              action: 'CATEGORY_UPDATED',
              entity: 'categories',
              message: `Updated category "${patch.name || id}".`,
            }),
            ...(get().activityLogs || []),
          ].slice(0, 100),
        });
      },

      deleteCategory: (id) => {
        const target = get().categories.find((c) => c.id === id);
        set({
          categories: get().categories.filter((c) => c.id !== id),
          activityLogs: [
            makeLog({
              action: 'CATEGORY_DELETED',
              entity: 'categories',
              message: `Deleted category "${target?.name || id}".`,
            }),
            ...(get().activityLogs || []),
          ].slice(0, 100),
        });
      },

      // --- BRANDS CRUD ---
      addBrand: (brandData) => {
        const newBrand = {
          id: `brd-${Date.now()}`,
          name: brandData.name.trim(),
          slug: brandData.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, ''),
          origin: brandData.origin || 'India',
          website: brandData.website || '',
          is_active: brandData.is_active ?? true,
        };
        set({
          brands: [newBrand, ...(get().brands || [])],
          activityLogs: [
            makeLog({
              action: 'BRAND_CREATED',
              entity: 'brands',
              message: `Added brand "${newBrand.name}".`,
            }),
            ...(get().activityLogs || []),
          ].slice(0, 100),
        });
        syncSimpleInsert('brands', {
          name: newBrand.name,
          slug: newBrand.slug,
          origin: newBrand.origin,
          website: newBrand.website,
          is_active: newBrand.is_active,
        });
        return newBrand;
      },

      toggleBrandActive: (id) => {
        set({
          brands: (get().brands || []).map((b) =>
            b.id === id ? { ...b, is_active: !b.is_active } : b
          ),
        });
      },

      deleteBrand: (id) => {
        set({ brands: (get().brands || []).filter((b) => b.id !== id) });
      },

      // --- DEALERS / SUPPLIERS CRUD ---
      addDealer: (dealerData) => {
        const newDealer = {
          id: `dlr-${Date.now()}`,
          ...dealerData,
          gstin: dealerData.gstin?.trim().toUpperCase() || '',
          is_active: dealerData.is_active ?? true,
        };
        set({
          dealers: [newDealer, ...(get().dealers || [])],
          activityLogs: [
            makeLog({
              action: 'DEALER_CREATED',
              entity: 'dealers',
              message: `Added dealer "${newDealer.name}" (${newDealer.city}).`,
            }),
            ...(get().activityLogs || []),
          ].slice(0, 100),
        });
        syncSimpleInsert('dealers', {
          name: newDealer.name,
          contact_person: newDealer.contact_person || '',
          email: newDealer.email || '',
          phone: newDealer.phone || '',
          gstin: newDealer.gstin || '',
          city: newDealer.city || '',
          state: newDealer.state || '',
          category_focus: newDealer.category_focus || '',
          is_active: newDealer.is_active,
        });
        return newDealer;
      },

      updateDealer: (id, patch) => {
        set({
          dealers: (get().dealers || []).map((d) =>
            d.id === id ? { ...d, ...patch } : d
          ),
        });
      },

      deleteDealer: (id) => {
        set({ dealers: (get().dealers || []).filter((d) => d.id !== id) });
      },

      // --- BANNERS & HOMEPAGE CONTENT ---
      updateBanner: (id, patch) => {
        set({
          banners: (get().banners || []).map((b) =>
            b.id === id ? { ...b, ...patch } : b
          ),
          activityLogs: [
            makeLog({
              action: 'BANNER_UPDATED',
              entity: 'banners',
              message: `Updated homepage ${patch.slot || id} banner.`,
            }),
            ...(get().activityLogs || []),
          ].slice(0, 100),
        });
        syncSimpleUpdate('banners', id, patch);
      },

      addBanner: (bannerData) => {
        const newBanner = {
          id: `bnr-${Date.now()}`,
          slot: 'promo',
          is_active: true,
          ...bannerData,
        };
        set({
          banners: [...(get().banners || []), newBanner],
        });
        return newBanner;
      },

      deleteBanner: (id) => {
        set({ banners: (get().banners || []).filter((b) => b.id !== id) });
      },

      // --- PRODUCTS CRUD ---
      addProduct: (productData) => {
        const newProduct = {
          ...productData,
          id: `prod-${Date.now()}`,
          price_inr: Number(productData.price_inr),
          compare_at_price_inr: productData.compare_at_price_inr
            ? Number(productData.compare_at_price_inr)
            : null,
          gst_rate: Number(productData.gst_rate ?? 18),
          stock: Number(productData.stock ?? 0),
        };
        const logEntry = makeLog({
          action: 'PRODUCT_CREATED',
          entity: 'products',
          message: `Added product "${newProduct.name}" (${newProduct.sku}).`,
        });
        set({
          products: [newProduct, ...get().products],
          activityLogs: [logEntry, ...(get().activityLogs || [])].slice(0, 100),
        });
        syncProductCreate(newProduct);
        syncActivityLog(logEntry);
        return newProduct;
      },

      updateProduct: (id, patch) => {
        const existing = get().products.find((p) => p.id === id);
        const logEntry = makeLog({
          action: 'PRODUCT_UPDATED',
          entity: 'products',
          message: `Updated SKU "${patch.sku || patch.name || existing?.sku || id}".`,
        });
        set({
          products: get().products.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...patch,
                  price_inr:
                    patch.price_inr !== undefined ? Number(patch.price_inr) : p.price_inr,
                  compare_at_price_inr:
                    patch.compare_at_price_inr !== undefined
                      ? patch.compare_at_price_inr
                        ? Number(patch.compare_at_price_inr)
                        : null
                      : p.compare_at_price_inr,
                  stock: patch.stock !== undefined ? Number(patch.stock) : p.stock,
                  gst_rate:
                    patch.gst_rate !== undefined ? Number(patch.gst_rate) : p.gst_rate,
                }
              : p
          ),
          activityLogs: [logEntry, ...(get().activityLogs || [])].slice(0, 100),
        });
        syncProductUpdate(id, existing?.sku, patch);
        syncActivityLog(logEntry);
      },

      deleteProduct: (id) => {
        const target = get().products.find((p) => p.id === id);
        const logEntry = makeLog({
          action: 'PRODUCT_DELETED',
          entity: 'products',
          message: `Deleted product "${target?.name || id}".`,
        });
        set({
          products: get().products.filter((p) => p.id !== id),
          activityLogs: [logEntry, ...(get().activityLogs || [])].slice(0, 100),
        });
        syncProductDelete(id, target?.sku);
        syncActivityLog(logEntry);
      },

      // --- ORDERS CRUD ---
      createOrder: (orderPayload, options = {}) => {
        const newOrder = {
          ...orderPayload,
          id: `ord-${Date.now()}`,
          created_at: new Date().toISOString(),
        };
        const updatedProducts = get().products.map((prod) => {
          const orderedQty = (orderPayload.items || [])
            .filter((item) => item.product_id === prod.id)
            .reduce((s, item) => s + Number(item.quantity), 0);
          if (!orderedQty) return prod;
          const nextStock = Math.max(0, Number(prod.stock) - orderedQty);
          syncProductUpdate(prod.id, prod.sku, { stock: nextStock });
          return { ...prod, stock: nextStock };
        });

        const logEntry = makeLog({
          actor: newOrder.customer_name,
          role: 'customer',
          action: 'ORDER_PLACED',
          entity: 'orders',
          message: `New order ${newOrder.order_number} placed via ${newOrder.payment_method.toUpperCase()}.`,
        });
        set({
          orders: [newOrder, ...get().orders],
          products: updatedProducts,
          activityLogs: [logEntry, ...(get().activityLogs || [])].slice(0, 100),
        });
        syncOrderCreate(newOrder);
        syncActivityLog(logEntry);
        if (
          !options.skipConfirmationEmail &&
          get().storeSettings?.send_order_confirmation_email !== false &&
          typeof window !== 'undefined' &&
          newOrder.customer_email?.includes('@')
        ) {
          const emailKey = `${newOrder.order_number}:${newOrder.customer_email.toLowerCase()}`;
          if (!sentOrderEmailKeys.has(emailKey)) {
            sentOrderEmailKeys.add(emailKey);
            fetch('/api/orders/send-confirmation', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newOrder),
            }).catch(() => {});
          }
        }
        return newOrder;
      },

      upsertVerifiedOrder: (serverOrder, fallbackPayload = {}) => {
        const merged = {
          ...fallbackPayload,
          ...(serverOrder || {}),
          items: serverOrder?.items?.length
            ? serverOrder.items
            : fallbackPayload?.items || [],
        };
        const existing = get().orders.find(
          (o) =>
            (merged.id && o.id === merged.id) ||
            (merged.order_number && o.order_number === merged.order_number)
        );

        const nextProducts = existing
          ? get().products
          : get().products.map((prod) => {
              const orderedQty = (merged.items || [])
                .filter((item) => item.product_id === prod.id)
                .reduce((s, item) => s + Number(item.quantity), 0);
              if (!orderedQty) return prod;
              const nextStock = Math.max(0, Number(prod.stock) - orderedQty);
              if (!merged.stock_deducted) {
                syncProductUpdate(prod.id, prod.sku, { stock: nextStock });
              }
              return { ...prod, stock: nextStock };
            });

        const nextOrders = existing
          ? get().orders.map((o) =>
              o.id === existing.id || o.order_number === merged.order_number
                ? { ...o, ...merged }
                : o
            )
          : [merged, ...get().orders];

        const logEntry = makeLog({
          actor: merged.customer_name || 'Customer',
          role: 'customer',
          action: 'PAYMENT_VERIFIED',
          entity: 'orders',
          message: `Verified ${String(merged.payment_method || 'razorpay').toUpperCase()} payment for ${merged.order_number}.`,
        });

        set({
          orders: nextOrders,
          products: nextProducts,
          activityLogs: [logEntry, ...(get().activityLogs || [])].slice(0, 100),
        });
        syncActivityLog(logEntry);
        return merged;
      },

      applyOrderRefundLocally: (orderNumber, totalRefundedInr, isFull) => {
        set({
          orders: get().orders.map((o) =>
            o.order_number === orderNumber
              ? {
                  ...o,
                  refunded_amount: totalRefundedInr,
                  payment_status: isFull ? 'refunded' : o.payment_status,
                  ...(isFull ? { status: 'Cancelled' } : {}),
                }
              : o
          ),
        });
      },

      updateOrderStatus: (orderId, status) => {
        const ord = get().orders.find((o) => o.id === orderId);
        const logEntry = makeLog({
          action: 'ORDER_STATUS_UPDATED',
          entity: 'orders',
          message: `Order ${ord?.order_number || orderId} marked as ${status}.`,
        });
        set({
          orders: get().orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
          activityLogs: [logEntry, ...(get().activityLogs || [])].slice(0, 100),
        });
        syncOrderStatus(orderId, ord?.order_number, status);
        syncActivityLog(logEntry);
        if (ord) notifyOrderStatusEmail({ ...ord, status }, get().storeSettings);
      },

      updateOrderDispatch: async (orderId, dispatchPatch) => {
        const ord = get().orders.find((o) => o.id === orderId);
        const cleanPatch = { ...dispatchPatch };
        if (cleanPatch.dispatch_status === 'in_transit' && !ord?.shipped_at && !cleanPatch.shipped_at) {
          cleanPatch.shipped_at = new Date().toISOString();
          if (!cleanPatch.status) cleanPatch.status = 'Shipped';
        }
        if (cleanPatch.dispatch_status === 'delivered' && !ord?.delivered_at && !cleanPatch.delivered_at) {
          cleanPatch.delivered_at = new Date().toISOString();
          if (!cleanPatch.status) cleanPatch.status = 'Delivered';
        }
        const logEntry = makeLog({
          action: 'SHIPMENT_UPDATED',
          entity: 'orders',
          message: `Updated dispatch (${cleanPatch.dispatch_status || ord?.dispatch_status || 'packed'}${
            cleanPatch.tracking_number ? ` · AWB ${cleanPatch.tracking_number}` : ''
          }) for ${ord?.order_number || orderId}.`,
        });
        set({
          orders: get().orders.map((o) => (o.id === orderId ? { ...o, ...cleanPatch } : o)),
          activityLogs: [logEntry, ...(get().activityLogs || [])].slice(0, 100),
        });
        const res = await syncOrderDispatch(orderId, ord?.order_number, cleanPatch);
        syncActivityLog(logEntry);
        if (ord) notifyOrderStatusEmail({ ...ord, ...cleanPatch }, get().storeSettings);
        return res;
      },

      // --- USERS & RBAC ---
      createUserOrStaff: (userData) => {
        const newUser = {
          id: `usr-${Date.now()}`,
          email: userData.email.trim().toLowerCase(),
          full_name: userData.full_name.trim(),
          phone: userData.phone || '',
          role: userData.role || 'staff',
          staff_title: userData.staff_title || '',
          department: userData.department || '',
          is_active: userData.is_active ?? true,
          permissions: userData.permissions || {
            can_manage_orders: false,
            can_manage_shipments: false,
            can_manage_inventory: false,
            can_view_customers: false,
            can_handle_support: false,
            can_manage_coupons: false,
            can_view_reports: false,
          },
          addresses: [],
          created_at: new Date().toISOString(),
        };
        const logEntry = makeLog({
          action: 'USER_PROVISIONED',
          entity: 'profiles',
          message: `Created ${newUser.role} account for ${newUser.full_name}.`,
        });
        set({
          users: [newUser, ...get().users],
          activityLogs: [logEntry, ...(get().activityLogs || [])].slice(0, 100),
        });
        return newUser;
      },

      inviteStaffMember: async (payload) => {
        if (!isSupabaseConfigured) {
          const created = get().createUserOrStaff(payload);
          return { ok: true, profile: created };
        }
        const res = await inviteStaffViaApi(payload);
        if (!res.ok) return res;
        const logEntry = makeLog({
          action: 'STAFF_INVITED',
          entity: 'profiles',
          message: `Invited staff user ${payload.email} (${payload.role || 'staff'}).`,
        });
        if (res.profile) {
          set((state) => ({
            users: [res.profile, ...state.users.filter((u) => u.id !== res.profile.id)],
            activityLogs: [logEntry, ...(state.activityLogs || [])].slice(0, 100),
          }));
        }
        syncActivityLog(logEntry);
        return res;
      },

      updateUserRoleAndPermissions: async (userId, role, permissions, metaPatch = {}) => {
        const prevUsers = get().users;
        const target = prevUsers.find((u) => u.id === userId);
        // Optimistic UI update
        set({
          users: prevUsers.map((u) =>
            u.id === userId ? { ...u, role, permissions, ...metaPatch } : u
          ),
        });

        const res = await syncUserRoleAndPermissions(userId, role, permissions, metaPatch);
        if (!res.ok) {
          // Revert optimistic change if Supabase rejected (e.g. RLS)
          set({ users: prevUsers });
          return { ok: false, error: res.error };
        }

        const logEntry = makeLog({
          action: 'RBAC_UPDATED',
          entity: 'profiles',
          message: `Updated RBAC role (${role}${
            'is_active' in metaPatch ? (metaPatch.is_active ? ', Active' : ', Suspended') : ''
          }) for ${target?.full_name || target?.email || userId}.`,
        });
        set((state) => ({
          users: res.data
            ? state.users.map((u) => (u.id === userId ? res.data : u))
            : state.users,
          activityLogs: [logEntry, ...(state.activityLogs || [])].slice(0, 100),
        }));
        syncActivityLog(logEntry);
        return { ok: true, data: res.data };
      },

      // --- STAFF TASKS ---
      addStaffTask: async (taskData) => {
        const localTask = {
          id: `tsk-${Date.now()}`,
          title: taskData.title.trim(),
          description: (taskData.description || '').trim(),
          assigned_to: taskData.assigned_to || null,
          assigned_by: activeStoreActor?.id || null,
          priority: taskData.priority || 'normal',
          status: 'todo',
          related_entity: taskData.related_entity || 'general',
          related_ref: taskData.related_ref || '',
          due_date: taskData.due_date || null,
          completed_at: null,
          created_at: new Date().toISOString(),
        };
        const logEntry = makeLog({
          action: 'TASK_ASSIGNED',
          entity: 'staff_tasks',
          message: `Assigned task "${localTask.title}".`,
        });
        set((state) => ({
          staffTasks: [localTask, ...(state.staffTasks || [])],
          activityLogs: [logEntry, ...(state.activityLogs || [])].slice(0, 100),
        }));
        const remote = await syncSimpleInsert('staff_tasks', {
          title: localTask.title,
          description: localTask.description,
          assigned_to: isUuid(localTask.assigned_to) ? localTask.assigned_to : null,
          assigned_by: isUuid(localTask.assigned_by) ? localTask.assigned_by : null,
          priority: localTask.priority,
          status: localTask.status,
          related_entity: localTask.related_entity,
          related_ref: localTask.related_ref,
          due_date: localTask.due_date,
        });
        if (remote) {
          set((state) => ({
            staffTasks: state.staffTasks.map((t) => (t.id === localTask.id ? remote : t)),
          }));
        }
        syncActivityLog(logEntry);
        return remote || localTask;
      },

      updateStaffTask: async (taskId, patch) => {
        const existing = (get().staffTasks || []).find((t) => t.id === taskId);
        const cleanPatch = {
          ...patch,
          ...(patch.status === 'done' && !existing?.completed_at
            ? { completed_at: new Date().toISOString() }
            : {}),
        };
        const logEntry = makeLog({
          action: 'TASK_UPDATED',
          entity: 'staff_tasks',
          message: `Task "${existing?.title || taskId}" marked ${cleanPatch.status || 'updated'}.`,
        });
        set((state) => ({
          staffTasks: (state.staffTasks || []).map((t) =>
            t.id === taskId ? { ...t, ...cleanPatch } : t
          ),
          activityLogs: [logEntry, ...(state.activityLogs || [])].slice(0, 100),
        }));
        await syncSimpleUpdate('staff_tasks', taskId, cleanPatch);
        syncActivityLog(logEntry);
      },

      deleteStaffTask: async (taskId) => {
        set((state) => ({
          staffTasks: (state.staffTasks || []).filter((t) => t.id !== taskId),
        }));
        await syncSimpleDelete('staff_tasks', taskId);
      },

      // --- SUPPORT TICKETS ---
      addSupportTicket: async (ticketData) => {
        const localTicket = {
          id: `tkt-${Date.now()}`,
          ticket_number: `SUP-2026-${Math.floor(100 + Math.random() * 899)}`,
          order_id: isUuid(ticketData.order_id) ? ticketData.order_id : null,
          customer_id: isUuid(ticketData.customer_id) ? ticketData.customer_id : null,
          customer_name: ticketData.customer_name.trim(),
          customer_email: ticketData.customer_email.trim().toLowerCase(),
          subject: ticketData.subject.trim(),
          message: ticketData.message.trim(),
          status: 'open',
          priority: ticketData.priority || 'normal',
          assigned_to: isUuid(ticketData.assigned_to) ? ticketData.assigned_to : null,
          staff_notes: '',
          resolution_reply: '',
          created_at: new Date().toISOString(),
        };
        const logEntry = makeLog({
          action: 'TICKET_OPENED',
          entity: 'support_tickets',
          message: `Created support ticket ${localTicket.ticket_number}: "${localTicket.subject}".`,
        });
        set((state) => ({
          supportTickets: [localTicket, ...(state.supportTickets || [])],
          activityLogs: [logEntry, ...(state.activityLogs || [])].slice(0, 100),
        }));
        const remote = await syncSimpleInsert('support_tickets', {
          ticket_number: localTicket.ticket_number,
          order_id: localTicket.order_id,
          customer_id: localTicket.customer_id,
          customer_name: localTicket.customer_name,
          customer_email: localTicket.customer_email,
          subject: localTicket.subject,
          message: localTicket.message,
          status: localTicket.status,
          priority: localTicket.priority,
          assigned_to: localTicket.assigned_to,
        });
        if (remote) {
          set((state) => ({
            supportTickets: state.supportTickets.map((t) =>
              t.id === localTicket.id ? remote : t
            ),
          }));
        }
        syncActivityLog(logEntry);
        return remote || localTicket;
      },

      updateSupportTicket: async (ticketId, patch) => {
        const existing = (get().supportTickets || []).find((t) => t.id === ticketId);
        const logEntry = makeLog({
          action: 'TICKET_UPDATED',
          entity: 'support_tickets',
          message: `Updated ticket ${existing?.ticket_number || ticketId} (${
            patch.status || existing?.status || 'open'
          }).`,
        });
        set((state) => ({
          supportTickets: (state.supportTickets || []).map((t) =>
            t.id === ticketId ? { ...t, ...patch } : t
          ),
          activityLogs: [logEntry, ...(state.activityLogs || [])].slice(0, 100),
        }));
        await syncSimpleUpdate('support_tickets', ticketId, patch);
        syncActivityLog(logEntry);
      },

      // --- COUPONS CRUD ---
      addCoupon: (couponData) => {
        const newCoupon = {
          ...couponData,
          id: `cpn-${Date.now()}`,
          code: couponData.code.trim().toUpperCase(),
          value: Number(couponData.value),
          min_order_amount: Number(couponData.min_order_amount || 0),
          max_discount: couponData.max_discount ? Number(couponData.max_discount) : null,
          is_active: couponData.is_active ?? true,
        };
        set({
          coupons: [newCoupon, ...get().coupons],
          activityLogs: [
            makeLog({
              action: 'COUPON_CREATED',
              entity: 'coupons',
              message: `Created coupon ${newCoupon.code}.`,
            }),
            ...(get().activityLogs || []),
          ].slice(0, 100),
        });
        syncSimpleInsert('coupons', {
          code: newCoupon.code,
          type: newCoupon.type,
          value: newCoupon.value,
          min_order_amount: newCoupon.min_order_amount,
          max_discount: newCoupon.max_discount,
          is_active: newCoupon.is_active,
        });
        return newCoupon;
      },

      toggleCouponActive: (id) => {
        set({
          coupons: get().coupons.map((c) =>
            c.id === id ? { ...c, is_active: !c.is_active } : c
          ),
        });
      },

      deleteCoupon: (id) => {
        set({ coupons: get().coupons.filter((c) => c.id !== id) });
        syncSimpleDelete('coupons', id);
      },

      // --- STORE SETTINGS ---
      updateStoreSettings: (patch) => {
        const logEntry = makeLog({
          action: 'SETTINGS_UPDATED',
          entity: 'store_settings',
          message: 'Updated store, GST, shipping, or payment configuration.',
        });
        set({
          storeSettings: { ...get().storeSettings, ...patch },
          activityLogs: [logEntry, ...(get().activityLogs || [])].slice(0, 100),
        });
        syncStoreSettings(patch);
        syncActivityLog(logEntry);
      },

      resetDemoData: () => {
        set({
          categories: ENHANCED_CATEGORIES,
          brands: INITIAL_BRANDS,
          dealers: INITIAL_DEALERS,
          banners: INITIAL_BANNERS,
          activityLogs: isSupabaseConfigured ? [] : INITIAL_ACTIVITY_LOGS,
          products: INITIAL_PRODUCTS,
          coupons: INITIAL_COUPONS,
          orders: INITIAL_ORDERS,
          users: INITIAL_USERS,
          storeSettings: DEFAULT_STORE_SETTINGS,
        });
      },
    }),
    {
      name: 'kova-store-data',
      version: 9,
      migrate: (persistedState) => {
        if (!persistedState) return persistedState;
        const existingIds = new Set((persistedState.products || []).map((p) => p.id));
        const missingProducts = INITIAL_PRODUCTS.filter((p) => !existingIds.has(p.id));
        const refreshedProducts = withCuratedProductImages([
          ...(persistedState.products || []),
          ...missingProducts,
        ]);
        return {
          ...persistedState,
          products: refreshedProducts,
          brands: persistedState.brands || INITIAL_BRANDS,
          dealers: persistedState.dealers || INITIAL_DEALERS,
          banners: persistedState.banners || INITIAL_BANNERS,
          activityLogs: persistedState.activityLogs || INITIAL_ACTIVITY_LOGS,
          staffTasks: persistedState.staffTasks || INITIAL_STAFF_TASKS,
          supportTickets: persistedState.supportTickets || INITIAL_SUPPORT_TICKETS,
        };
      },
    }
  )
);
