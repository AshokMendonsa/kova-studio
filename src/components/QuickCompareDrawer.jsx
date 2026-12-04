import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Scale, X, Plus, Trash2 } from 'lucide-react';
import { useUserPrefsStore, formatConfiguredPrice } from '../stores/userPrefsStore';
import { useStoreData } from '../stores/storeData';
import { useCartStore } from '../stores/cartStore';
import { formatINR } from '../utils/commerce';
import { SafeImage } from './SafeImage';

export function QuickCompareDrawer() {
  const compareIds = useUserPrefsStore((s) => s.compareIds);
  const removeCompare = useUserPrefsStore((s) => s.removeCompare);
  const clearCompare = useUserPrefsStore((s) => s.clearCompare);
  const prefs = useUserPrefsStore((s) => s.prefs);

  const products = useStoreData((s) => s.products);
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);

  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const isProductPage = pathname.startsWith('/product/');

  const compareProducts = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);

  if (compareProducts.length === 0) return null;

  const allSpecLabels = Array.from(
    new Set(compareProducts.flatMap((p) => (p.specs || []).map((s) => s.label)))
  );

  return (
    <>
      {/* Compact Sticky Comparison Dock */}
      <div
        className={`fixed left-1/2 -translate-x-1/2 z-40 max-w-2xl w-[calc(100%-1.5rem)] bg-[#111111] text-white border border-[#111111] px-3 sm:px-4 py-2.5 shadow-lg flex items-center justify-between gap-2 sm:gap-3 ${
          isProductPage ? 'bottom-20 md:bottom-4' : 'bottom-4'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Scale className="w-4 h-4 shrink-0 text-[#C8C5BE]" />
          <div className="flex items-center gap-2 overflow-x-auto">
            {compareProducts.map((p) => (
              <div
                key={p.id}
                className="inline-flex items-center gap-1.5 bg-white/10 px-2 py-1 text-[11px] font-mono shrink-0"
              >
                <span className="truncate max-w-[110px]">{p.name}</span>
                <button
                  type="button"
                  onClick={() => removeCompare(p.id)}
                  aria-label={`Remove ${p.name} from compare`}
                  className="text-white/70 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="px-3 py-1.5 bg-white text-[#111111] font-mono text-[10px] uppercase tracking-[0.12em] hover:bg-[#EFECE6] cursor-pointer"
          >
            Compare ({compareProducts.length})
          </button>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Clear comparison"
            className="p-1.5 text-white/70 hover:text-white cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Comparison Matrix Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-[#111111]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-4xl bg-white border border-[#E5E5E0] max-h-[92dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E5E5E0] flex items-center justify-between bg-[#F9F8F6]">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                  Side-by-Side Matrix · Up to 3 Objects
                </p>
                <h2 className="text-base font-semibold text-[#111111]">
                  Specification Comparison
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 border border-[#E5E5E0] bg-white hover:border-[#111111] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-auto p-6">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5E5E0]">
                    <th className="py-3 pr-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B] w-36 align-top">
                      Object
                    </th>
                    {compareProducts.map((p) => (
                      <th key={p.id} className="pb-4 px-3 align-top min-w-[180px]">
                        <div className="space-y-2">
                          <Link
                            to={`/product/${p.slug}`}
                            onClick={() => setOpen(false)}
                            className="block aspect-[4/3] bg-[#EFECE6] border border-[#E5E5E0] overflow-hidden"
                          >
                            <SafeImage
                              src={p.images?.[0]}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          </Link>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/product/${p.slug}`}
                              onClick={() => setOpen(false)}
                              className="font-semibold text-[#111111] hover:underline"
                            >
                              {p.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeCompare(p.id)}
                              className="text-[#6B6B6B] hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="font-mono text-[10px] text-[#6B6B6B] font-normal">
                            {p.sku}
                          </p>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E0]">
                  <tr>
                    <td className="py-3 pr-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                      Price
                    </td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-3 font-mono font-semibold text-[#111111]">
                        {formatINR(
                          formatConfiguredPrice(p.price_inr, p.gst_rate, prefs.taxDisplay)
                        )}
                        <span className="block text-[10px] font-normal text-[#6B6B6B]">
                          {prefs.taxDisplay === 'excl'
                            ? `+ ${p.gst_rate}% GST`
                            : `incl. ${p.gst_rate}% GST`}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                      Availability
                    </td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-3 font-mono">
                        {Number(p.stock) > 0 ? `${p.stock} in stock` : 'Sold out'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                      Finishes
                    </td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(p.variants || []).map((v, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-[#E5E5E0] font-mono text-[10px]"
                            >
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: v.hex || '#111111' }}
                              />
                              {v.name}
                            </span>
                          ))}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                      Materials
                    </td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-3 px-3 text-[#6B6B6B]">
                        {p.materials || 'CNC Architectural Alloy'}
                      </td>
                    ))}
                  </tr>
                  {allSpecLabels.map((label) => (
                    <tr key={label}>
                      <td className="py-3 pr-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                        {label}
                      </td>
                      {compareProducts.map((p) => {
                        const val = (p.specs || []).find((s) => s.label === label)?.value;
                        return (
                          <td key={p.id} className="py-3 px-3 font-mono text-[#111111]">
                            {val || '—'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr>
                    <td className="py-4 pr-4" />
                    {compareProducts.map((p) => {
                      const variant = p.variants?.[0] || {
                        name: 'Standard',
                        hex: '#111111',
                        sku_suffix: 'STD',
                      };
                      return (
                        <td key={p.id} className="py-4 px-3">
                          <button
                            type="button"
                            disabled={Number(p.stock) <= 0}
                            onClick={() => {
                              addItem(p, variant, 1, p.images?.[0]);
                              setOpen(false);
                              openCart();
                            }}
                            className="w-full py-2.5 bg-[#111111] text-white font-mono text-[10px] uppercase tracking-[0.12em] hover:bg-[#2A2A2A] cursor-pointer disabled:bg-[#E5E5E0] disabled:text-[#6B6B6B] inline-flex items-center justify-center gap-1.5"
                          >
                            <Plus className="w-3 h-3" /> Add to Bag
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default QuickCompareDrawer;
