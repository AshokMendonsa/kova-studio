import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const GUEST_KEY = 'guest';
const EMPTY_BUCKET = () => ({ items: [], appliedCouponCode: '' });

export const useCartStore = create(
  persist(
    (set, get) => {
      const saveActiveBucket = (nextItems, nextCoupon) => {
        const key = get().ownerKey || GUEST_KEY;
        return {
          items: nextItems,
          appliedCouponCode: nextCoupon,
          cartsByOwner: {
            ...get().cartsByOwner,
            [key]: {
              items: nextItems,
              appliedCouponCode: nextCoupon,
            },
          },
        };
      };

      return {
        ownerKey: GUEST_KEY,
        cartsByOwner: { [GUEST_KEY]: EMPTY_BUCKET() },
        items: [],
        isOpen: false,
        appliedCouponCode: '',

        openCart: () => set({ isOpen: true }),
        closeCart: () => set({ isOpen: false }),
        toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),

        /**
         * Isolates cart state strictly per account (`userId` vs `'guest'`).
         * Guest items never leak into an authenticated user's cart on login,
         * and one user's cart never leaks to another user or back to guest.
         */
        switchOwner: (userId) => {
          const nextKey = userId || GUEST_KEY;
          const currentKey = get().ownerKey || GUEST_KEY;
          if (nextKey === currentKey) return;

          const buckets = get().cartsByOwner || {};
          const targetBucket = buckets[nextKey] || EMPTY_BUCKET();
          set({
            ownerKey: nextKey,
            items: Array.isArray(targetBucket.items) ? targetBucket.items : [],
            appliedCouponCode: targetBucket.appliedCouponCode || '',
            isOpen: false,
          });
        },

        resetOnSignOut: () => {
          const buckets = { ...(get().cartsByOwner || {}) };
          buckets[GUEST_KEY] = EMPTY_BUCKET();
          set({
            ownerKey: GUEST_KEY,
            cartsByOwner: buckets,
            items: [],
            appliedCouponCode: '',
            isOpen: false,
          });
        },

        addItem: (product, variant = null, quantity = 1, variantImage = null) => {
          const selectedVariant = variant || product.variants?.[0] || {
            name: 'Standard',
            hex: '#111111',
            sku_suffix: 'STD',
          };
          const key = `${product.id}::${selectedVariant.name}`;
          const variantSku = `${product.sku}-${selectedVariant.sku_suffix || 'STD'}`;
          const resolvedImage =
            variantImage || selectedVariant.image || product.images?.[0] || '';
          const existing = get().items.find((i) => i.key === key);

          const nextItems = existing
            ? get().items.map((i) =>
                i.key === key
                  ? { ...i, quantity: Math.min(product.stock || 99, i.quantity + quantity) }
                  : i
              )
            : [
                ...get().items,
                {
                  key,
                  id: product.id,
                  slug: product.slug,
                  name: product.name,
                  sku: product.sku,
                  variantSku,
                  variantName: selectedVariant.name,
                  variantHex: selectedVariant.hex,
                  price_inr: Number(product.price_inr),
                  hsn_code: product.hsn_code || '8504',
                  gst_rate: Number(product.gst_rate ?? 18),
                  image: resolvedImage,
                  stock: Number(product.stock ?? 99),
                  quantity,
                },
              ];

          set(saveActiveBucket(nextItems, get().appliedCouponCode));
        },

        updateQuantity: (key, delta) => {
          const nextItems = get()
            .items.map((i) =>
              i.key === key
                ? { ...i, quantity: Math.min(i.stock || 99, i.quantity + delta) }
                : i
            )
            .filter((i) => i.quantity > 0);
          set(saveActiveBucket(nextItems, get().appliedCouponCode));
        },

        removeItem: (key) => {
          const nextItems = get().items.filter((i) => i.key !== key);
          set(saveActiveBucket(nextItems, get().appliedCouponCode));
        },

        setCouponCode: (code) => {
          const clean = code.trim().toUpperCase();
          set(saveActiveBucket(get().items, clean));
        },

        clearCoupon: () => {
          set(saveActiveBucket(get().items, ''));
        },

        clearCart: (alsoClearUserId = null) => {
          const currentKey = get().ownerKey || GUEST_KEY;
          const nextBuckets = { ...(get().cartsByOwner || {}) };
          nextBuckets[currentKey] = EMPTY_BUCKET();
          nextBuckets[GUEST_KEY] = EMPTY_BUCKET();
          if (alsoClearUserId) {
            nextBuckets[alsoClearUserId] = EMPTY_BUCKET();
          }
          set({
            items: [],
            appliedCouponCode: '',
            isOpen: false,
            cartsByOwner: nextBuckets,
          });
        },
      };
    },
    {
      name: 'kova-cart-storage',
      version: 2,
      migrate: () => ({
        ownerKey: GUEST_KEY,
        cartsByOwner: { [GUEST_KEY]: EMPTY_BUCKET() },
        items: [],
        appliedCouponCode: '',
      }),
      partialize: (state) => ({
        ownerKey: state.ownerKey,
        cartsByOwner: state.cartsByOwner,
        items: state.items,
        appliedCouponCode: state.appliedCouponCode,
      }),
    }
  )
);
