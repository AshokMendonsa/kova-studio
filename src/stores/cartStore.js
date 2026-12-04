import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      appliedCouponCode: '',

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),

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

        if (existing) {
          set({
            items: get().items.map((i) =>
              i.key === key
                ? { ...i, quantity: Math.min(product.stock || 99, i.quantity + quantity) }
                : i
            ),
          });
        } else {
          set({
            items: [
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
            ],
          });
        }
      },

      updateQuantity: (key, delta) => {
        set({
          items: get()
            .items.map((i) =>
              i.key === key
                ? { ...i, quantity: Math.min(i.stock || 99, i.quantity + delta) }
                : i
            )
            .filter((i) => i.quantity > 0),
        });
      },

      removeItem: (key) => {
        set({ items: get().items.filter((i) => i.key !== key) });
      },

      setCouponCode: (code) => set({ appliedCouponCode: code.trim().toUpperCase() }),
      clearCoupon: () => set({ appliedCouponCode: '' }),

      clearCart: () => set({ items: [], appliedCouponCode: '' }),
    }),
    {
      name: 'kova-cart-storage',
      partialize: (state) => ({
        items: state.items,
        appliedCouponCode: state.appliedCouponCode,
      }),
    }
  )
);
