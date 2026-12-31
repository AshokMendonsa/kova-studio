import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Truck, Layers } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { ProductCard } from '../../components/ProductCard';
import { SafeImage } from '../../components/SafeImage';

const BENTO_CATEGORIES = [
  {
    title: 'Workspace',
    slug: 'workspace',
    subtitle: 'Architectural desk systems & acoustic wool',
    image:
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80',
    span: 'col-span-2 md:col-span-2 md:row-span-2',
  },
  {
    title: 'Tech & Power',
    slug: 'tech',
    subtitle: 'GaN chargers & Thunderbolt docks',
    image:
      'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80',
    span: 'md:col-span-1',
  },
  {
    title: 'Everyday Carry',
    slug: 'carry',
    subtitle: 'Ballistic nylon & weatherproof utility',
    image:
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80',
    span: 'md:col-span-1',
  },
  {
    title: 'Audio',
    slug: 'audio',
    subtitle: 'Neutral reference acoustics',
    image:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
    span: 'md:col-span-1',
  },
  {
    title: 'Lighting',
    slug: 'lighting',
    subtitle: 'CRI 97+ optical task lamps',
    image:
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80',
    span: 'md:col-span-1',
  },
];

export function HomePage() {
  const products = useStoreData((s) => s.products);
  const storeSettings = useStoreData((s) => s.storeSettings);
  const banners = useStoreData((s) => s.banners) || [];
  const hero = banners.find((b) => b.slot === 'hero') || {};
  const announcement = banners.find((b) => b.slot === 'announcement');

  const bestSellers = products.filter((p) => p.is_bestseller).slice(0, 4);
  const displayGrid = bestSellers.length >= 4 ? bestSellers : products.slice(0, 4);

  return (
    <div>
      {announcement?.is_active && announcement?.title && (
        <div className="bg-[#111111] text-white text-[11px] font-mono tracking-[0.06em] py-2 px-3 sm:px-4 text-center leading-snug">
          <Link to={announcement.cta_link || '/shop'} className="hover:underline inline-block">
            {announcement.title.split('·').map((part, idx, arr) => (
              <span key={idx} className="inline-block">
                {part.trim()}
                {idx < arr.length - 1 ? <span className="hidden sm:inline mx-2 opacity-60">·</span> : null}
                {idx < arr.length - 1 ? <span className="sm:hidden mx-1.5 opacity-60">|</span> : null}
              </span>
            ))}
          </Link>
        </div>
      )}

      {/* Single High-Impact Hero (No auto-playing carousels) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-10 sm:pt-10 sm:pb-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#E5E5E0] bg-white">
          <div className="lg:col-span-6 p-5 sm:p-10 lg:p-14 flex flex-col justify-between">
            <div>
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-3 sm:mb-5">
                {hero.eyebrow || 'Collection 04 · Objects for Deep Focus'}
              </p>
              <h1 className="text-[28px] sm:text-5xl lg:text-[54px] font-semibold leading-[1.05] tracking-[-0.03em] text-[#111111]">
                {hero.title || 'Precision tools for the modern ritual.'}
              </h1>
              <p className="mt-4 sm:mt-6 text-sm sm:text-base text-[#6B6B6B] leading-relaxed max-w-md">
                {hero.subtitle ||
                  'Machined aluminum power, acoustic Merino wool, and weatherproof everyday carry—built without ornament or excess.'}
              </p>
            </div>

            <div className="mt-6 sm:mt-10 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
              <motion.div whileTap={{ scale: 0.98 }}>
                <Link
                  to={hero.cta_link || '/shop'}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-[#111111] text-white text-xs uppercase tracking-[0.16em] hover:bg-[#2A2A2A] transition-colors"
                >
                  {hero.cta_label || 'Explore Catalog'} <ArrowRight className="w-4 h-4" />
                </Link>
              </motion.div>
              <Link
                to={hero.secondary_link || '/shop?category=workspace'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 border border-[#E5E5E0] text-xs uppercase tracking-[0.14em] hover:border-[#111111] transition-colors"
              >
                {hero.secondary_label || 'Workspace System'}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[220px] sm:min-h-[340px] lg:min-h-[520px] border-t lg:border-t-0 lg:border-l border-[#E5E5E0] overflow-hidden bg-[#EFECE6]">
            <SafeImage
              src={
                hero.image_url ||
                'https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1200&q=75'
              }
              alt="KOVA Minimalist Workspace"
              loading="eager"
              decoding="sync"
              fetchPriority="high"
              maxWidth={1100}
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-4 left-4 bg-white/95 border border-[#E5E5E0] px-3.5 py-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                {hero.caption_title || 'Featured System'}
              </p>
              <p className="text-xs font-medium">
                {hero.caption_text || 'Atelier Merino Felt & Axis Shelf'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Bento Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-20">
        <div className="flex items-end justify-between mb-6 sm:mb-8">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
              Curated Environments
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold">Shop by Discipline</h2>
          </div>
          <Link
            to="/shop"
            className="font-mono text-xs uppercase tracking-[0.12em] text-[#6B6B6B] hover:text-[#111111]"
          >
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 auto-rows-[160px] sm:auto-rows-[220px] md:auto-rows-[240px]">
          {BENTO_CATEGORIES.map((tile) => {
            const count = products.filter((p) => p.category_slug === tile.slug).length;
            return (
              <Link
                key={tile.slug}
                to={`/shop?category=${tile.slug}`}
                className={`group relative overflow-hidden border border-[#E5E5E0] bg-white ${tile.span}`}
              >
                <SafeImage
                  src={tile.image}
                  alt={tile.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/70 via-[#111111]/15 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/80">
                    {count} Objects
                  </p>
                  <h3 className="text-xl font-semibold mt-0.5">{tile.title}</h3>
                  <p className="text-xs text-white/80 mt-1">{tile.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Best Sellers 4-Column Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-20">
        <div className="flex items-end justify-between mb-6 sm:mb-8">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
              Studio Essentials
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold">Best Sellers</h2>
          </div>
          <Link
            to="/shop"
            className="font-mono text-xs uppercase tracking-[0.12em] text-[#6B6B6B] hover:text-[#111111]"
          >
            Shop All Objects →
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {displayGrid.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Editorial 3-Column Brand Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 border border-[#E5E5E0] bg-white divide-y md:divide-y-0 md:divide-x divide-[#E5E5E0]">
          <div className="p-6 sm:p-8 space-y-3">
            <Layers className="w-5 h-5 text-[#111111]" />
            <h3 className="text-base font-semibold">Honest Materials</h3>
            <p className="text-xs text-[#6B6B6B] leading-relaxed">
              CNC-machined 6061-T6 aluminum, Grade-5 titanium, and FSC solid European oak chosen for
              decades of tactile patina.
            </p>
          </div>
          <div className="p-6 sm:p-8 space-y-3">
            <Truck className="w-5 h-5 text-[#111111]" />
            <h3 className="text-base font-semibold">
              Complimentary Shipping &gt; ₹{storeSettings.free_shipping_threshold}
            </h3>
            <p className="text-xs text-[#6B6B6B] leading-relaxed">
              Dispatched within 24 hours from our Bengaluru studio with GST-compliant tax invoicing
              for business &amp; personal buyers.
            </p>
          </div>
          <div className="p-6 sm:p-8 space-y-3">
            <ShieldCheck className="w-5 h-5 text-[#111111]" />
            <h3 className="text-base font-semibold">2-Year Studio Warranty</h3>
            <p className="text-xs text-[#6B6B6B] leading-relaxed">
              Every power module, acoustic driver, and mechanical closure is backed by direct
              replacement coverage.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
