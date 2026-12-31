import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronDown, Check, ArrowLeft, ShieldCheck, Heart, Scale, Share2, Zap, Truck, RotateCcw, Award } from 'lucide-react';
import { getProductTechnicalDetails } from '../../utils/productSpecs';
import { useStoreData } from '../../stores/storeData';
import { useCartStore } from '../../stores/cartStore';
import { useUserPrefsStore, formatConfiguredPrice } from '../../stores/userPrefsStore';
import { formatINR } from '../../utils/commerce';
import { SafeImage } from '../../components/SafeImage';
import { ProductCard } from '../../components/ProductCard';
import { getVariantPreviewStyle, resolveVariantImage } from '../../utils/colorPreview';

export function ProductDetailPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const products = useStoreData((s) => s.products);
  const storeSettings = useStoreData((s) => s.storeSettings);
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);
  const prefs = useUserPrefsStore((s) => s.prefs);
  const savedIds = useUserPrefsStore((s) => s.savedIds);
  const compareIds = useUserPrefsStore((s) => s.compareIds);
  const recentIds = useUserPrefsStore((s) => s.recentIds);
  const toggleSaved = useUserPrefsStore((s) => s.toggleSaved);
  const toggleCompare = useUserPrefsStore((s) => s.toggleCompare);
  const recordRecentView = useUserPrefsStore((s) => s.recordRecentView);

  const product = products.find((p) => p.slug === slug);
  const initialVariantParam = Number(searchParams.get('variant') || 0);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(
    Number.isFinite(initialVariantParam) && initialVariantParam >= 0 ? initialVariantParam : 0
  );
  const [openAccordion, setOpenAccordion] = useState('specs');
  const [added, setAdded] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    const paramIdx = Number(searchParams.get('variant') || 0);
    const variantCount = product?.variants?.length || 1;
    const safeVariantIdx =
      Number.isFinite(paramIdx) && paramIdx >= 0 && paramIdx < variantCount ? paramIdx : 0;
    setSelectedVariantIdx(safeVariantIdx);
    setSelectedImage(0);
    if (product?.id) {
      recordRecentView(product.id);
    }
    window.scrollTo(0, 0);
  }, [slug, searchParams, product, recordRecentView]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#6B6B6B] mb-2">
          404 · Object Not Found
        </p>
        <h1 className="text-2xl font-semibold mb-4">Product Unavailable</h1>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-xs uppercase tracking-[0.14em]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Catalog
        </Link>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [''];
  const variants = product.variants?.length
    ? product.variants
    : [{ name: 'Standard', hex: '#111111', sku_suffix: 'STD' }];
  const activeVariant = variants[selectedVariantIdx] || variants[0];
  const variantPrimaryImg = resolveVariantImage(product, selectedVariantIdx);
  const galleryImages = Array.from(new Set([variantPrimaryImg, ...images].filter(Boolean)));
  const activeMainImg = galleryImages[selectedImage] || variantPrimaryImg || images[0];
  const preview = getVariantPreviewStyle(activeVariant, selectedVariantIdx);
  const outOfStock = Number(product.stock) <= 0;
  const isSaved = savedIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const shownPrice = formatConfiguredPrice(
    product.price_inr,
    product.gst_rate,
    prefs.taxDisplay
  );
  const recentProducts = recentIds
    .filter((id) => id !== product.id)
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean)
    .slice(0, 4);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSelectVariant = (idx) => {
    setSelectedVariantIdx(idx);
    setSelectedImage(0);
  };

  const handleAdd = () => {
    if (outOfStock) return;
    addItem(product, activeVariant, 1, activeMainImg);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      openCart();
    }, 550);
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    addItem(product, activeVariant, 1, activeMainImg);
    navigate('/checkout');
  };

  const techDetails = getProductTechnicalDetails(product, storeSettings);

  const accordions = [
    {
      id: 'specs',
      title: 'Technical Specifications & Compliance',
      content: (
        <dl className="divide-y divide-[#E5E5E0] text-xs">
          {techDetails.enrichedSpecs.map((spec) => (
            <div key={spec.label} className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#6B6B6B]">{spec.label}</dt>
              <dd className="font-mono text-right text-[#111111]">{spec.value}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      id: 'box',
      title: "What's in the Box",
      content: (
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#6B6B6B]">
          {techDetails.boxContents.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ),
    },
    {
      id: 'warranty',
      title: `Warranty & Coverage (${techDetails.warrantyYears})`,
      content: (
        <div className="space-y-3 text-xs text-[#6B6B6B] leading-relaxed">
          <p className="text-[#111111] font-medium">{techDetails.warrantyTitle}</p>
          <p>{techDetails.warrantySummary}</p>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#111111] mb-1">
              Not Covered
            </p>
            <ul className="list-disc pl-5 space-y-1">
              {techDetails.warrantyExclusions.map((ex) => (
                <li key={ex}>{ex}</li>
              ))}
            </ul>
          </div>
          <p>
            Claim support:{' '}
            <span className="font-mono text-[#111111]">{techDetails.manufacturerInfo.email}</span>{' '}
            ·{' '}
            <Link to="/policies/warranty" className="underline text-[#111111]">
              Full Warranty Policy
            </Link>
          </p>
        </div>
      ),
    },
    {
      id: 'materials',
      title: 'Materials & Care Guide',
      content: (
        <div className="space-y-2.5 text-xs text-[#6B6B6B] leading-relaxed">
          <p>
            <strong className="text-[#111111]">Construction:</strong>{' '}
            {product.materials || 'Precision CNC-machined architectural finishes.'}
          </p>
          <p>
            <strong className="text-[#111111]">Care:</strong> {techDetails.careGuide}
          </p>
        </div>
      ),
    },
    {
      id: 'shipping',
      title: 'Shipping, GST Invoice & Returns',
      content: (
        <div className="space-y-2 text-xs text-[#6B6B6B] leading-relaxed">
          <p>
            <strong className="text-[#111111]">{techDetails.dispatchSla}.</strong> Complimentary
            insured delivery on orders above{' '}
            <span className="font-mono text-[#111111]">
              {formatINR(storeSettings.free_shipping_threshold)}
            </span>
            .
          </p>
          <p>
            {techDetails.returnDays}-day return/replacement window for unused items in original
            packaging. Refunds return to the original payment method within 5–7 business days.
          </p>
          <p className="pt-1 flex flex-wrap gap-3 font-mono text-[10px] uppercase">
            <Link to="/policies/shipping" className="underline text-[#111111]">
              Shipping Policy
            </Link>
            <Link to="/policies/returns" className="underline text-[#111111]">
              Returns &amp; Refunds
            </Link>
          </p>
        </div>
      ),
    },
    {
      id: 'legal',
      title: 'Legal & Manufacturer Disclosures',
      content: (
        <dl className="divide-y divide-[#E5E5E0] text-xs">
          <div className="py-2 flex justify-between gap-4">
            <dt className="text-[#6B6B6B]">Marketed &amp; Sold By</dt>
            <dd className="text-right text-[#111111]">{techDetails.manufacturerInfo.legalName}</dd>
          </div>
          <div className="py-2 flex justify-between gap-4">
            <dt className="text-[#6B6B6B]">GSTIN</dt>
            <dd className="font-mono text-right text-[#111111]">{techDetails.manufacturerInfo.gstin}</dd>
          </div>
          <div className="py-2 flex justify-between gap-4">
            <dt className="text-[#6B6B6B]">Registered Office</dt>
            <dd className="text-right text-[#111111] max-w-[260px]">
              {techDetails.manufacturerInfo.address}
            </dd>
          </div>
          <div className="py-2 flex justify-between gap-4">
            <dt className="text-[#6B6B6B]">Country of Origin</dt>
            <dd className="text-right text-[#111111]">{techDetails.manufacturerInfo.origin}</dd>
          </div>
          <div className="py-2 flex justify-between gap-4">
            <dt className="text-[#6B6B6B]">Grievance Contact</dt>
            <dd className="font-mono text-right text-[#111111]">
              {techDetails.manufacturerInfo.email}
            </dd>
          </div>
        </dl>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-12 pb-28 md:pb-16">
      <div className="mb-4 sm:mb-6">
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#6B6B6B] hover:text-[#111111]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Catalog
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div
            className="relative aspect-[4/5] border border-[#E5E5E0] overflow-hidden transition-colors duration-300"
            style={{ backgroundColor: preview.backdropColor }}
          >
            <SafeImage
              src={activeMainImg}
              alt={`${product.name} — ${activeVariant.name}`}
              style={preview.imageStyle}
              loading="eager"
              decoding="sync"
              fetchPriority="high"
              maxWidth={1000}
              className="w-full h-full object-cover transition-all duration-300"
            />
            {preview.tintStyle && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none transition-colors duration-300"
                style={preview.tintStyle}
              />
            )}
            <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 px-2.5 py-1 bg-white/95 border border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#111111]">
              <span
                className="w-2.5 h-2.5 rounded-full border border-[#111111]/20"
                style={{ backgroundColor: activeVariant.hex }}
              />
              <span>{activeVariant.name}</span>
            </div>
          </div>
          {galleryImages.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`aspect-square border overflow-hidden cursor-pointer transition-colors ${
                    selectedImage === idx
                      ? 'border-[#111111]'
                      : 'border-[#E5E5E0] opacity-70 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Sticky Purchase Column */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 bg-white border border-[#E5E5E0] p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                  {product.category_slug} · {product.sku}-{activeVariant.sku_suffix}
                </span>
                <span
                  className={`font-mono text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 border ${
                    outOfStock
                      ? 'border-[#E5E5E0] text-[#6B6B6B]'
                      : 'border-[#2D4A3E]/30 bg-[#2D4A3E]/5 text-[#2D4A3E]'
                  }`}
                >
                  {outOfStock ? 'Sold Out' : `${product.stock} In Stock`}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-semibold text-[#111111]">
                {product.name}
              </h1>
              <p className="text-sm text-[#6B6B6B] mt-1">{product.subtitle}</p>

              <div className="mt-4 flex items-baseline gap-3">
                <span className="font-mono text-2xl font-semibold">
                  {formatINR(shownPrice)}
                </span>
                {product.compare_at_price_inr && (
                  <span className="font-mono text-sm text-[#6B6B6B] line-through">
                    {formatINR(product.compare_at_price_inr)}
                  </span>
                )}
                <span className="font-mono text-[11px] text-[#6B6B6B]">
                  {prefs.taxDisplay === 'excl'
                    ? `+ ${product.gst_rate}% GST`
                    : `incl. ${product.gst_rate}% GST`}
                </span>
              </div>
            </div>

            <p className="text-sm text-[#6B6B6B] leading-relaxed">{product.description}</p>

            {/* Finish */}
            <div className="space-y-2.5 pt-2 border-t border-[#E5E5E0]">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                  Color / Edition:{' '}
                  <span className="text-[#111111] font-medium">{activeVariant.name}</span>
                </p>
                <span className="font-mono text-[10px] uppercase text-[#6B6B6B]">
                  {variants.length > 1 ? `${variants.length} Options` : 'Standalone Edition'}
                </span>
              </div>
              {variants.length > 1 ? (
                <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Color or edition">
                  {variants.map((v, idx) => {
                    const isSelected = selectedVariantIdx === idx;
                    return (
                      <button
                        key={`${v.name}-${idx}`}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleSelectVariant(idx)}
                        className={`inline-flex items-center gap-2.5 px-3.5 py-2 border text-xs cursor-pointer transition-all ${
                          isSelected
                            ? 'border-[#111111] bg-[#111111] text-white font-medium'
                            : 'border-[#E5E5E0] bg-white text-[#111111] hover:border-[#111111]'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full border shrink-0 ${
                            isSelected
                              ? 'border-white ring-1 ring-white/40'
                              : 'border-[#111111]/25'
                          }`}
                          style={{ backgroundColor: v.hex || '#111111' }}
                        />
                        <span>{v.name}</span>
                        {isSelected && <Check className="w-3 h-3 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="inline-flex items-center gap-2.5 px-3.5 py-2 border border-[#E5E5E0] bg-[#FAF9F6] text-xs text-[#111111]">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[#111111]/25 shrink-0"
                    style={{ backgroundColor: activeVariant.hex || '#111111' }}
                  />
                  <span className="font-medium">{activeVariant.name}</span>
                </div>
              )}
            </div>

            {/* Add to Bag & Direct Buy Now */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                disabled={outOfStock}
                onClick={handleAdd}
                className={`w-full py-4 text-xs font-mono uppercase tracking-[0.14em] transition-colors cursor-pointer flex items-center justify-center gap-2 border ${
                  outOfStock
                    ? 'bg-[#E5E5E0] text-[#6B6B6B] border-[#E5E5E0] cursor-not-allowed'
                    : added
                    ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                    : 'bg-white text-[#111111] border-[#111111] hover:bg-[#FAF9F6]'
                }`}
              >
                {outOfStock ? (
                  'Out of Stock'
                ) : added ? (
                  <>
                    <Check className="w-4 h-4" /> Added ✓
                  </>
                ) : (
                  'Add to Bag'
                )}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                disabled={outOfStock}
                onClick={handleBuyNow}
                className={`w-full py-4 text-xs font-mono uppercase tracking-[0.14em] transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                  outOfStock
                    ? 'bg-[#E5E5E0] text-[#6B6B6B] cursor-not-allowed'
                    : 'bg-[#111111] text-white hover:bg-[#2A2A2A]'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{outOfStock ? 'Unavailable' : `Buy Now — ${formatINR(shownPrice)}`}</span>
              </motion.button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => toggleSaved(product.id)}
                className={`py-2.5 border font-mono text-[10px] uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  isSaved
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : 'border-[#E5E5E0] bg-white text-[#111111] hover:border-[#111111]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(product.id)}
                className={`py-2.5 border font-mono text-[10px] uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  isCompared
                    ? 'border-[#2D4A3E] bg-[#2D4A3E] text-white'
                    : 'border-[#E5E5E0] bg-white text-[#111111] hover:border-[#111111]'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>{isCompared ? 'Comparing' : 'Compare'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyShare}
                className="py-2.5 border border-[#E5E5E0] bg-white hover:border-[#111111] text-[#111111] font-mono text-[10px] uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {linkCopied ? <Check className="w-3.5 h-3.5 text-[#2D4A3E]" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{linkCopied ? 'Copied' : 'Share'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <div className="p-2.5 bg-[#FAF9F6] border border-[#E5E5E0] text-center space-y-1">
                <Award className="w-3.5 h-3.5 mx-auto text-[#2D4A3E]" />
                <p className="font-mono text-[9px] uppercase tracking-[0.06em] text-[#111111]">
                  {techDetails.warrantyYears} Warranty
                </p>
              </div>
              <div className="p-2.5 bg-[#FAF9F6] border border-[#E5E5E0] text-center space-y-1">
                <ShieldCheck className="w-3.5 h-3.5 mx-auto text-[#2D4A3E]" />
                <p className="font-mono text-[9px] uppercase tracking-[0.06em] text-[#111111]">
                  GST Invoice
                </p>
              </div>
              <div className="p-2.5 bg-[#FAF9F6] border border-[#E5E5E0] text-center space-y-1">
                <Truck className="w-3.5 h-3.5 mx-auto text-[#2D4A3E]" />
                <p className="font-mono text-[9px] uppercase tracking-[0.06em] text-[#111111]">
                  24h Dispatch
                </p>
              </div>
              <div className="p-2.5 bg-[#FAF9F6] border border-[#E5E5E0] text-center space-y-1">
                <RotateCcw className="w-3.5 h-3.5 mx-auto text-[#2D4A3E]" />
                <p className="font-mono text-[9px] uppercase tracking-[0.06em] text-[#111111]">
                  {techDetails.returnDays}-Day Return
                </p>
              </div>
            </div>

            {/* Collapsible Accordions */}
            <div className="border-t border-[#E5E5E0] divide-y divide-[#E5E5E0]">
              {accordions.map((acc) => {
                const isOpen = openAccordion === acc.id;
                return (
                  <div key={acc.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(isOpen ? '' : acc.id)}
                      className="w-full py-4 flex items-center justify-between text-left text-xs font-mono uppercase tracking-[0.14em] cursor-pointer"
                    >
                      <span>{acc.title}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && <div className="pb-4">{acc.content}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Recently Viewed Strip */}
      {recentProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E5E5E0]">
          <div className="flex items-end justify-between mb-6">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
                Recently Inspected
              </p>
              <h2 className="text-xl font-semibold text-[#111111]">Recently Viewed Objects</h2>
            </div>
            <Link
              to="/shop"
              className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6B6B6B] hover:text-[#111111]"
            >
              View Catalog →
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {recentProducts.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Purchase Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E5E0] px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-2.5">
        <div className="min-w-0 shrink">
          <p className="text-[11px] font-medium truncate">{product.name}</p>
          <p className="font-mono text-sm font-semibold">{formatINR(shownPrice)}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            disabled={outOfStock}
            onClick={handleAdd}
            className={`px-3 py-2.5 text-[10px] font-mono uppercase tracking-[0.1em] border ${
              outOfStock
                ? 'bg-[#E5E5E0] text-[#6B6B6B] border-[#E5E5E0]'
                : added
                ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                : 'bg-white text-[#111111] border-[#111111]'
            }`}
          >
            {outOfStock ? 'Sold Out' : added ? 'Added ✓' : 'Add'}
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            disabled={outOfStock}
            onClick={handleBuyNow}
            className={`px-3.5 py-2.5 text-[10px] font-mono uppercase tracking-[0.1em] inline-flex items-center gap-1 ${
              outOfStock
                ? 'bg-[#E5E5E0] text-[#6B6B6B]'
                : 'bg-[#111111] text-white'
            }`}
          >
            <Zap className="w-3 h-3" /> Buy Now
          </motion.button>
        </div>
      </div>
    </div>
  );
}

export default ProductDetailPage;
