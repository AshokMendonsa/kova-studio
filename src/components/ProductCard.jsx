import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Plus, Heart, Scale, Eye } from 'lucide-react';
import { SafeImage } from './SafeImage';
import { useCartStore } from '../stores/cartStore';
import { useUserPrefsStore, formatConfiguredPrice } from '../stores/userPrefsStore';
import { formatINR } from '../utils/commerce';
import {
  findMatchingVariantIndex,
  getVariantPreviewStyle,
  resolveVariantImage,
} from '../utils/colorPreview';

export function ProductCard({ product, activeColorFilter = 'all', onQuickView }) {
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);
  const prefs = useUserPrefsStore((s) => s.prefs);
  const savedIds = useUserPrefsStore((s) => s.savedIds);
  const compareIds = useUserPrefsStore((s) => s.compareIds);
  const toggleSaved = useUserPrefsStore((s) => s.toggleSaved);
  const toggleCompare = useUserPrefsStore((s) => s.toggleCompare);

  const effectiveColor =
    activeColorFilter !== 'all' ? activeColorFilter : prefs.preferredFinish || 'all';

  const [hovered, setHovered] = useState(false);
  const [added, setAdded] = useState(false);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(() => {
    const matched = findMatchingVariantIndex(product, effectiveColor);
    return matched >= 0 ? matched : 0;
  });

  useEffect(() => {
    if (effectiveColor === 'all') return;
    const matched = findMatchingVariantIndex(product, effectiveColor);
    if (matched >= 0) {
      setSelectedVariantIdx(matched);
    }
  }, [effectiveColor, product]);

  const images = product.images?.length ? product.images : [''];
  const variants = product.variants?.length
    ? product.variants
    : [{ name: 'Standard', hex: '#111111', sku_suffix: 'STD' }];
  const activeVariant = variants[selectedVariantIdx] || variants[0];
  const variantImg = resolveVariantImage(product, selectedVariantIdx);
  const altImg = images.find((img) => img && img !== variantImg) || variantImg;
  const hoverImg = variants.length > 1 ? variantImg : altImg;
  const preview = getVariantPreviewStyle(activeVariant, selectedVariantIdx);
  const outOfStock = Number(product.stock) <= 0;
  const isSaved = savedIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const displayPrice = formatConfiguredPrice(
    product.price_inr,
    product.gst_rate,
    prefs.taxDisplay
  );

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    addItem(product, activeVariant, 1, variantImg);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      openCart();
    }, 550);
  };

  return (
    <article
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group bg-white border border-[#E5E5E0] flex flex-col"
    >
      <Link
        to={`/product/${product.slug}?variant=${selectedVariantIdx}`}
        className="relative aspect-[4/5] overflow-hidden block border-b border-[#E5E5E0] transition-colors duration-300"
        style={{ backgroundColor: preview.backdropColor }}
      >
        <SafeImage
          src={hovered ? hoverImg : variantImg}
          alt={`${product.name} — ${activeVariant.name}`}
          style={preview.imageStyle}
          className="w-full h-full object-cover transition-all duration-500 ease-out group-hover:scale-[1.04]"
        />
        {preview.tintStyle && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-colors duration-300"
            style={preview.tintStyle}
          />
        )}

        {/* Status badge */}
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex items-center gap-1.5">
          {outOfStock ? (
            <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.1em] px-1.5 sm:px-2 py-0.5 sm:py-1 bg-white/95 border border-[#E5E5E0] text-[#6B6B6B]">
              Sold Out
            </span>
          ) : product.is_bestseller ? (
            <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.1em] px-1.5 sm:px-2 py-0.5 sm:py-1 bg-white/95 border border-[#E5E5E0] text-[#2D4A3E]">
              In Stock
            </span>
          ) : null}
        </div>

        {/* Top-right compact utility actions */}
        <div className="absolute top-2 right-2 sm:top-3 sm:right-3 flex flex-col gap-1 sm:gap-1.5 z-10">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleSaved(product.id);
            }}
            aria-label={isSaved ? 'Remove from saved' : 'Save object'}
            title={isSaved ? 'Saved' : 'Save to Wishlist'}
            className={`p-1.5 sm:p-2 rounded-sm border backdrop-blur-sm transition-all cursor-pointer ${
              isSaved
                ? 'bg-[#111111] border-[#111111] text-white shadow-xs'
                : 'bg-white/95 border-[#D5D5CE] text-[#111111] sm:opacity-75 sm:group-hover:opacity-100 hover:border-[#111111]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleCompare(product.id);
            }}
            aria-label={isCompared ? 'Remove from comparison' : 'Add to comparison'}
            title={isCompared ? 'In Compare Tray' : 'Compare Specs'}
            className={`hidden sm:inline-flex p-2 rounded-sm border backdrop-blur-sm transition-all cursor-pointer ${
              isCompared
                ? 'bg-[#2D4A3E] border-[#2D4A3E] text-white shadow-xs'
                : 'bg-white/95 border-[#D5D5CE] text-[#111111] sm:opacity-75 sm:group-hover:opacity-100 hover:border-[#111111]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
          </button>

          {onQuickView && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onQuickView(product, selectedVariantIdx);
              }}
              aria-label={`Quick view ${product.name}`}
              title="Quick View"
              className="p-1.5 sm:p-2 rounded-sm bg-white/95 border border-[#D5D5CE] text-[#111111] backdrop-blur-sm sm:opacity-75 sm:group-hover:opacity-100 hover:border-[#111111] transition-all cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Finish indicator pill */}
        <div className="hidden sm:inline-flex absolute bottom-2.5 left-2.5 items-center gap-1.5 px-2.5 py-1 bg-white/95 backdrop-blur-sm border border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.08em] text-[#111111]">
          <span
            className="w-2.5 h-2.5 rounded-full border border-[#111111]/25 shrink-0"
            style={{ backgroundColor: activeVariant.hex || '#111111' }}
          />
          <span className="truncate max-w-[110px]">{activeVariant.name}</span>
        </div>
      </Link>

      <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2 sm:gap-3">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-2">
            <Link to={`/product/${product.slug}?variant=${selectedVariantIdx}`} className="block min-w-0">
              <h3 className="text-xs sm:text-sm font-medium text-[#111111] leading-snug group-hover:underline line-clamp-2">
                {product.name}
              </h3>
            </Link>
            <div className="sm:text-right shrink-0">
              <span className="font-mono text-xs sm:text-sm font-semibold text-[#111111] block">
                {formatINR(displayPrice)}
              </span>
              {prefs.taxDisplay === 'excl' && (
                <span className="font-mono text-[9px] uppercase text-[#6B6B6B] block">
                  +{product.gst_rate}% GST
                </span>
              )}
            </div>
          </div>
          <p className="text-[11px] sm:text-xs text-[#6B6B6B] mt-0.5 sm:mt-1 line-clamp-1">{product.subtitle}</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#E5E5E0]">
          {/* Interactive Swatches */}
          {variants.length > 1 ? (
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0" role="radiogroup" aria-label={`Select ${product.name} finish`}>
              {variants.slice(0, 4).map((v, idx) => {
                const isSelected = selectedVariantIdx === idx;
                return (
                  <button
                    key={`${v.name}-${idx}`}
                    type="button"
                    title={v.name}
                    aria-label={v.name}
                    aria-checked={isSelected}
                    role="radio"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedVariantIdx(idx);
                    }}
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border cursor-pointer transition-all shrink-0 ${
                      isSelected
                        ? 'border-[#111111] ring-2 ring-[#111111] ring-offset-1 scale-105'
                        : 'border-[#111111]/30 hover:border-[#111111]'
                    }`}
                    style={{ backgroundColor: v.hex || '#111111' }}
                  />
                );
              })}
              <span className="hidden sm:inline font-mono text-[11px] text-[#6B6B6B] ml-1 truncate max-w-[85px]">
                {activeVariant.name}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-[#111111]/25 shrink-0"
                style={{ backgroundColor: activeVariant.hex || '#111111' }}
              />
              <span className="font-mono text-[10px] sm:text-[11px] text-[#6B6B6B] truncate max-w-[115px]">
                {activeVariant.name}
              </span>
            </div>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={outOfStock}
            onClick={handleQuickAdd}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-sm text-[11px] sm:text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              outOfStock
                ? 'border-[#E5E5E0] bg-[#F9F8F6] text-[#6B6B6B] cursor-not-allowed'
                : added
                ? 'bg-[#2D4A3E] border-[#2D4A3E] text-white'
                : 'bg-[#111111] border-[#111111] text-white hover:bg-[#2D4A3E] hover:border-[#2D4A3E]'
            }`}
          >
            {added ? (
              <>
                <Check className="w-3.5 h-3.5" /> Added
              </>
            ) : outOfStock ? (
              'Out of Stock'
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" /> Add to Bag
              </>
            )}
          </motion.button>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
