import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, Check, Heart, Scale, ArrowUpRight, Plus } from 'lucide-react';
import { SafeImage } from './SafeImage';
import { useCartStore } from '../stores/cartStore';
import { useUserPrefsStore, formatConfiguredPrice } from '../stores/userPrefsStore';
import { formatINR } from '../utils/commerce';
import { getVariantPreviewStyle, resolveVariantImage } from '../utils/colorPreview';

export function QuickViewModal({ product, initialVariantIdx = 0, onClose }) {
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);
  const prefs = useUserPrefsStore((s) => s.prefs);
  const savedIds = useUserPrefsStore((s) => s.savedIds);
  const compareIds = useUserPrefsStore((s) => s.compareIds);
  const toggleSaved = useUserPrefsStore((s) => s.toggleSaved);
  const toggleCompare = useUserPrefsStore((s) => s.toggleCompare);

  const [variantIdx, setVariantIdx] = useState(initialVariantIdx);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setVariantIdx(initialVariantIdx);
  }, [product?.id, initialVariantIdx]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const images = product.images?.length ? product.images : [''];
  const variants = product.variants?.length
    ? product.variants
    : [{ name: 'Standard', hex: '#111111', sku_suffix: 'STD' }];
  const activeVariant = variants[variantIdx] || variants[0];
  const activeImg = resolveVariantImage(product, variantIdx);
  const preview = getVariantPreviewStyle(activeVariant, variantIdx);
  const outOfStock = Number(product.stock) <= 0;
  const isSaved = savedIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);

  const shownPrice = formatConfiguredPrice(
    product.price_inr,
    product.gst_rate,
    prefs.taxDisplay
  );

  const handleAdd = () => {
    if (outOfStock) return;
    addItem(product, activeVariant, 1, activeImg);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      onClose();
      openCart();
    }, 450);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111111]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#F9F8F6] border border-[#E5E5E0] grid grid-cols-1 md:grid-cols-12 overflow-y-auto md:overflow-hidden max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="md:col-span-6 relative aspect-[4/3] md:aspect-auto md:min-h-[420px] border-b md:border-b-0 md:border-r border-[#E5E5E0] overflow-hidden transition-colors duration-300 shrink-0"
          style={{ backgroundColor: preview.backdropColor }}
        >
          <SafeImage
            src={activeImg}
            alt={`${product.name} — ${activeVariant.name}`}
            style={preview.imageStyle}
            className="w-full h-full object-cover transition-all duration-300"
          />
          {preview.tintStyle && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none transition-colors duration-300"
              style={preview.tintStyle}
            />
          )}
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/95 border border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em]">
            <span
              className="w-2.5 h-2.5 rounded-full border border-[#111111]/25"
              style={{ backgroundColor: activeVariant.hex || '#111111' }}
            />
            <span>{activeVariant.name}</span>
          </div>
        </div>

        <div className="md:col-span-6 p-6 flex flex-col justify-between bg-white overflow-y-auto">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                  {product.category_slug} · {product.sku}-{activeVariant.sku_suffix}
                </p>
                <h2 className="text-xl font-semibold text-[#111111] mt-1">{product.name}</h2>
                <p className="text-xs text-[#6B6B6B] mt-0.5">{product.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick view"
                className="p-1.5 border border-[#E5E5E0] hover:border-[#111111] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xl font-semibold text-[#111111]">
                {formatINR(shownPrice)}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6B6B]">
                {prefs.taxDisplay === 'excl'
                  ? `+ ${product.gst_rate}% GST`
                  : `incl. ${product.gst_rate}% GST`}
              </span>
            </div>

            <p className="text-xs text-[#6B6B6B] leading-relaxed">{product.description}</p>

            {/* Finish / Variants */}
            <div className="space-y-2 pt-2 border-t border-[#E5E5E0]">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                  Finish: <span className="text-[#111111] font-medium">{activeVariant.name}</span>
                </p>
                {variants.length <= 1 && (
                  <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#6B6B6B]">
                    Sold Separately
                  </span>
                )}
              </div>
              {variants.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {variants.map((v, idx) => {
                    const selected = idx === variantIdx;
                    return (
                      <button
                        key={`${v.name}-${idx}`}
                        type="button"
                        onClick={() => setVariantIdx(idx)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-[11px] font-mono cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-white border-[#E5E5E0] text-[#111111] hover:border-[#111111]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/20"
                          style={{ backgroundColor: v.hex || '#111111' }}
                        />
                        <span>{v.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Materials & Key Specs */}
            {(product.materials || product.specs?.length > 0) && (
              <div className="pt-3 border-t border-[#E5E5E0] space-y-2 text-xs">
                {product.materials && (
                  <p className="text-[#6B6B6B]">
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#111111]">
                      Materials:{' '}
                    </span>
                    {product.materials}
                  </p>
                )}
                {(product.specs || []).slice(0, 3).map((spec) => (
                  <div key={spec.label} className="flex justify-between gap-3">
                    <span className="text-[#6B6B6B]">{spec.label}</span>
                    <span className="font-mono text-[#111111] text-right">{spec.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-5 mt-5 border-t border-[#E5E5E0] space-y-2.5">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAdd}
                className="flex-1 py-3 bg-[#111111] text-white font-mono text-xs uppercase tracking-[0.14em] hover:bg-[#2A2A2A] cursor-pointer disabled:bg-[#E5E5E0] disabled:text-[#6B6B6B] inline-flex items-center justify-center gap-1.5"
              >
                {outOfStock ? (
                  'Sold Out'
                ) : added ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Added to Bag
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" /> Add to Bag
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => toggleSaved(product.id)}
                aria-label={isSaved ? 'Remove from saved' : 'Save object'}
                className={`px-3 py-3 border cursor-pointer transition-colors ${
                  isSaved
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : 'border-[#E5E5E0] hover:border-[#111111] text-[#111111]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => toggleCompare(product.id)}
                aria-label="Compare object"
                className={`px-3 py-3 border cursor-pointer transition-colors ${
                  isCompared
                    ? 'border-[#2D4A3E] bg-[#2D4A3E] text-white'
                    : 'border-[#E5E5E0] hover:border-[#111111] text-[#111111]'
                }`}
              >
                <Scale className="w-4 h-4" />
              </button>
            </div>

            <Link
              to={`/product/${product.slug}?variant=${variantIdx}`}
              onClick={onClose}
              className="w-full py-2 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B] hover:text-[#111111] inline-flex items-center justify-center gap-1"
            >
              Open Full Specification Page <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QuickViewModal;
