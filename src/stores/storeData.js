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

const INITIAL_PRODUCT_IMAGES = new Map(
  INITIAL_PRODUCTS.map((p) => [p.id, p.images])
);

function withCuratedProductImages(products = []) {
  return products.map((p, idx) => {
    const firstImg = Array.isArray(p.images) ? p.images[0] : '';
    const isCustomUpload =
      typeof firstImg === 'string' &&
      (firstImg.startsWith('data:') || firstImg.includes('supabase.co/storage'));
    if (isCustomUpload) return p;

    const curated = INITIAL_PRODUCT_IMAGES.get(p.id);
    if (curated?.length) {
      return { ...p, images: curated };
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
  syncStoreSettings,
  syncUserRoleAndPermissions,
  syncSimpleInsert,
  syncSimpleUpdate,
  syncSimpleDelete,
  syncActivityLog,
} from '../lib/supabaseSync';
import { isSupabaseConfigured } from '../lib/supabase';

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

function makeLog({ actor = 'Admin', role = 'admin', action, entity, message }) {
  return {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actor,
    role,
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
      products: INITIAL_PRODUCTS,
      coupons: INITIAL_COUPONS,
      orders: isSupabaseConfigured ? [] : INITIAL_ORDERS,
      users: isSupabaseConfigured ? [] : INITIAL_USERS,
      storeSettings: DEFAULT_STORE_SETTINGS,
      supabaseHydrated: false,

      hydrateFromSupabase: async () => {
        const remote = await fetchAllFromSupabase();
        if (!remote) return;
        set((state) => ({
          categories: remote.categories || state.categories,
          brands: remote.brands || state.brands,
          dealers: remote.dealers || state.dealers,
          products: withCuratedProductImages(remote.products || state.products),
          coupons: remote.coupons || state.coupons,
          banners: remote.banners || state.banners,
          storeSettings: remote.storeSettings || state.storeSettings,
          orders: remote.orders,
          users: remote.users,
          activityLogs: remote.activityLogs,
          supabaseHydrated: true,
        }));
      },

      clearPrivateDataOnLogout: () => {
        set({
          orders: isSupabaseConfigured ? [] : INITIAL_ORDERS,
          users: isSupabaseConfigured ? [] : INITIAL_USERS,
          activityLogs: isSupabaseConfigured ? [] : INITIAL_ACTIVITY_LOGS,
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
      createOrder: (orderPayload) => {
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
        return newOrder;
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
      },

      // --- USERS & RBAC ---
      createUserOrStaff: (userData) => {
        const newUser = {
          id: `usr-${Date.now()}`,
          email: userData.email.trim().toLowerCase(),
          full_name: userData.full_name.trim(),
          phone: userData.phone || '',
          role: userData.role || 'staff',
          permissions: userData.permissions || {
            can_manage_orders: false,
            can_manage_inventory: false,
            can_view_customers: false,
            can_manage_coupons: false,
          },
          addresses: [],
          created_at: new Date().toISOString(),
        };
        set({
          users: [newUser, ...get().users],
          activityLogs: [
            makeLog({
              action: 'USER_PROVISIONED',
              entity: 'profiles',
              message: `Created ${newUser.role} account for ${newUser.full_name}.`,
            }),
            ...(get().activityLogs || []),
          ].slice(0, 100),
        });
        return newUser;
      },

      updateUserRoleAndPermissions: async (userId, role, permissions) => {
        const prevUsers = get().users;
        const target = prevUsers.find((u) => u.id === userId);
        // Optimistic UI update
        set({
          users: prevUsers.map((u) =>
            u.id === userId ? { ...u, role, permissions } : u
          ),
        });

        const res = await syncUserRoleAndPermissions(userId, role, permissions);
        if (!res.ok) {
          // Revert optimistic change if Supabase rejected (e.g. RLS)
          set({ users: prevUsers });
          return { ok: false, error: res.error };
        }

        const logEntry = makeLog({
          action: 'RBAC_UPDATED',
          entity: 'profiles',
          message: `Updated RBAC role (${role}) for ${target?.full_name || target?.email || userId}.`,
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
      version: 5,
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
        };
      },
    }
  )
);
