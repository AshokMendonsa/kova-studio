import React from 'react';
import { Link } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ArrowRight, Truck } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCartStore } from '../stores/cartStore';
import { useStoreData } from '../stores/storeData';
import { formatINR } from '../utils/commerce';
import { SafeImage } from './SafeImage';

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
                <h2 className="text-sm font-semibold uppercase tracking-[0.14em]">
                  Your Bag
                </h2>
                <span className="font-mono text-xs text-[#6B6B6B]">
                  ({items.reduce((s, i) => s + i.quantity, 0)})
                </span>
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close bag"
                className="p-1.5 border border-[#E5E5E0] hover:border-[#111111] cursor-pointer"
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
                <div className="py-16 text-center space-y-4">
                  <p className="text-sm text-[#6B6B6B]">Your bag is currently empty.</p>
                  <Link
                    to="/shop"
                    onClick={closeCart}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-xs uppercase tracking-[0.14em]"
                  >
                    Explore Objects <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.key}
                    className="bg-white border border-[#E5E5E0] p-3.5 flex gap-3.5"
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
                            className="text-sm font-medium hover:underline truncate block"
                          >
                            {item.name}
                          </Link>
                          <p className="font-mono text-[11px] text-[#6B6B6B] mt-0.5">
                            {item.variantName} · {item.variantSku}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          aria-label={`Remove ${item.name}`}
                          className="text-[#6B6B6B] hover:text-[#111111] cursor-pointer p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center border border-[#E5E5E0]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, -1)}
                            className="p-1.5 hover:bg-[#F9F8F6] cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-3 font-mono text-xs">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, 1)}
                            className="p-1.5 hover:bg-[#F9F8F6] cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <p className="font-mono text-xs font-medium">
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
                  <span className="text-[#6B6B6B]">Subtotal (incl. GST)</span>
                  <span className="font-mono font-semibold text-base">
                    {formatINR(subtotal)}
                  </span>
                </div>
                <p className="text-[11px] text-[#6B6B6B]">
                  GST breakdown &amp; shipping zone calculated at checkout.
                </p>
                <Link
                  to="/checkout"
                  onClick={closeCart}
                  className="w-full py-3.5 bg-[#111111] text-white text-xs uppercase tracking-[0.16em] hover:bg-[#2A2A2A] transition-colors flex items-center justify-center gap-2"
                >
                  Proceed to Checkout <ArrowRight className="w-4 h-4" />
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
