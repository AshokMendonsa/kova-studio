import React from 'react';
import { Link } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ArrowRight, Truck, ShoppingBag, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCartStore } from '../stores/cartStore';
import { useStoreData } from '../stores/storeData';
import { formatINR } from '../utils/commerce';
import { SafeImage } from './SafeImage';
import { prefetchRoute } from '../utils/prefetch';

export function CartDrawer() {
  const isOpen = useCartStore((s) => s.isOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const storeSettings = useStoreData((s) => s.storeSettings);

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price_inr) * Number(item.quantity),
    0
  );
  const threshold = Number(storeSettings?.free_shipping_threshold ?? 4999);
  const remaining = Math.max(0, threshold - subtotal);
  const progress = Math.min(100, (subtotal / threshold) * 100);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 bg-[#111111]/40 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 w-full max-w-md bg-[#F9F8F6] border-l border-[#E5E5E0] h-full flex flex-col"
          >
            {/* Header */}
            <div className="px-6 h-16 bg-white border-b border-[#E5E5E0] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#111111]" />
                <h2 className="text-sm font-semibold tracking-tight text-[#111111]">
                  Shopping Bag
                </h2>
                <span className="font-mono text-xs px-2 py-0.5 bg-[#F9F8F6] border border-[#E5E5E0] rounded-full text-[#111111]">
                  {items.reduce((s, i) => s + i.quantity, 0)}
                </span>
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close bag"
                className="p-2 border border-[#E5E5E0] bg-white hover:border-[#111111] transition-colors cursor-pointer rounded-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Free Shipping Progress Bar */}
            <div className="px-6 py-3.5 bg-white border-b border-[#E5E5E0]">
              <div className="flex items-center gap-2 text-xs mb-2">
                <Truck className="w-3.5 h-3.5 text-[#2D4A3E] shrink-0" />
                {remaining === 0 && subtotal > 0 ? (
                  <span className="text-[#2D4A3E] font-medium">
                    Complimentary Insured Shipping Unlocked
                  </span>
                ) : (
                  <span className="text-[#6B6B6B]">
                    Add{' '}
                    <span className="font-mono text-[#111111] font-medium">
                      {formatINR(remaining)}
                    </span>{' '}
                    more for Free Shipping
                  </span>
                )}
              </div>
              <div className="w-full h-1 bg-[#E5E5E0] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.35 }}
                  className="h-full bg-[#2D4A3E]"
                />
              </div>
            </div>

            {/* Items List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {items.length === 0 ? (
                <div className="py-14 text-center space-y-5">
                  <div className="w-12 h-12 rounded-full bg-white border border-[#E5E5E0] mx-auto flex items-center justify-center text-[#6B6B6B]">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-sm font-medium text-[#111111]">Your shopping bag is empty</p>
                    <p className="text-xs text-[#6B6B6B] max-w-xs mx-auto">
                      Add studio hardware or workspace pieces to see GST breakdown and shipping.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                    <Link
                      to="/shop"
                      onClick={closeCart}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-xs font-medium hover:bg-[#2D4A3E] transition-colors rounded-sm"
                    >
                      Browse Shop <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to="/track-order"
                      onClick={closeCart}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#E5E5E0] text-[#111111] text-xs font-medium hover:border-[#111111] transition-colors rounded-sm"
                    >
                      Track Existing Order
                    </Link>
                  </div>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.key}
                    className="bg-white border border-[#E5E5E0] p-3.5 flex gap-3.5 rounded-sm"
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-24 object-cover border border-[#E5E5E0] shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            to={`/product/${item.slug}`}
                            onClick={closeCart}
                            className="text-sm font-medium text-[#111111] hover:underline truncate block"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-[#6B6B6B] mt-0.5 truncate">
                            {item.variantName} · {formatINR(item.price_inr)} each
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          aria-label={`Remove ${item.name}`}
                          title="Remove item"
                          className="text-[#6B6B6B] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer p-1.5 rounded-sm"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center border border-[#D5D5CE] rounded-sm bg-[#F9F8F6]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, -1)}
                            className="px-2.5 py-1.5 hover:bg-white text-[#111111] transition-colors cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-3 font-mono text-xs font-medium bg-white border-x border-[#D5D5CE] py-1">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, 1)}
                            className="px-2.5 py-1.5 hover:bg-white text-[#111111] transition-colors cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <p className="font-mono text-sm font-semibold text-[#111111]">
                          {formatINR(item.price_inr * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="p-6 bg-white border-t border-[#E5E5E0] space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#6B6B6B]">Estimated Subtotal</span>
                  <span className="font-mono font-semibold text-base text-[#111111]">
                    {formatINR(subtotal)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#2D4A3E]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>GST Tax Invoice &amp; verified Razorpay / UPI checkout included.</span>
                </div>
                <Link
                  to="/checkout"
                  onMouseEnter={() => prefetchRoute('/checkout')}
                  onTouchStart={() => prefetchRoute('/checkout')}
                  onClick={closeCart}
                  className="w-full py-3.5 bg-[#111111] text-white text-xs font-medium tracking-[0.08em] uppercase hover:bg-[#2D4A3E] transition-colors flex items-center justify-center gap-2 rounded-sm"
                >
                  Checkout Now — {formatINR(subtotal)} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export default CartDrawer;
