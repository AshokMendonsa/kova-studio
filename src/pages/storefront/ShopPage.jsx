import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  SlidersHorizontal,
  Search,
  ChevronLeft,
  ChevronRight,
  Heart,
  LayoutGrid,
  Grid3x3,
} from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { useUserPrefsStore } from '../../stores/userPrefsStore';
import { ProductCard } from '../../components/ProductCard';
import { QuickViewModal } from '../../components/QuickViewModal';
import { COLOR_CATEGORIES, matchesColorCategory } from '../../utils/colorPreview';

const PAGE_SIZE = 16;

export function ShopPage() {
  const products = useStoreData((s) => s.products);
  const categories = useStoreData((s) => s.categories);
  const prefs = useUserPrefsStore((s) => s.prefs);
  const savedIds = useUserPrefsStore((s) => s.savedIds);
  const updatePrefs = useUserPrefsStore((s) => s.updatePrefs);
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategory = searchParams.get('category') || 'all';
  const activeColor = searchParams.get('color') || prefs.preferredFinish || 'all';
  const initialQuery = searchParams.get('q') || '';
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState('featured');
  const [savedOnly, setSavedOnly] = useState(false);
  const [quickViewState, setQuickViewState] = useState(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
    setPage(1);
  }, [activeCategory, activeColor, searchParams]);

  const handleCategoryChange = (slug) => {
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    setSearchParams(next);
    setPage(1);
  };

  const handleColorChange = (colorId) => {
    const next = new URLSearchParams(searchParams);
    if (colorId === 'all') {
      next.set('color', 'all');
    } else {
      next.set('color', colorId);
    }
    setSearchParams(next);
    setPage(1);
  };

  const categoryCounts = useMemo(() => {
    const counts = { all: products.length };
    products.forEach((p) => {
      counts[p.category_slug] = (counts[p.category_slug] || 0) + 1;
    });
    return counts;
  }, [products]);

  const colorCounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const scoped = products.filter((p) => {
      const catMatch = activeCategory === 'all' || p.category_slug === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.subtitle?.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category_slug.toLowerCase().includes(q)
      );
    });
    const counts = { all: scoped.length };
    COLOR_CATEGORIES.forEach((c) => {
      if (c.id === 'all') return;
      counts[c.id] = scoped.filter((p) => matchesColorCategory(p, c.id)).length;
    });
    return counts;
  }, [products, activeCategory, searchQuery]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = products.filter((p) => {
      if (savedOnly && !savedIds.includes(p.id)) return false;
      const catMatch = activeCategory === 'all' || p.category_slug === activeCategory;
      if (!catMatch) return false;
      if (!matchesColorCategory(p, activeColor)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.subtitle?.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category_slug.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') {
      base.sort((a, b) => Number(a.price_inr) - Number(b.price_inr));
    } else if (sortBy === 'price-desc') {
      base.sort((a, b) => Number(b.price_inr) - Number(a.price_inr));
    } else {
      base.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
    }
    return base;
  }, [products, activeCategory, activeColor, searchQuery, sortBy, savedOnly, savedIds]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const goToPage = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-12">
      <div className="border-b border-[#E5E5E0] pb-4 sm:pb-7 mb-5 sm:mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            KOVA Catalog · {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'Object' : 'Objects'}
          </p>
          <h1 className="text-2xl sm:text-4xl font-semibold">
            {activeCategory === 'all'
              ? 'All Objects'
              : categories.find((c) => c.slug === activeCategory)?.name || 'Collection'}
          </h1>
        </div>
        {(activeCategory !== 'all' || activeColor !== 'all' || searchQuery || savedOnly) && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSavedOnly(false);
              setSearchParams({ color: 'all' });
              setPage(1);
            }}
            className="px-2.5 py-1.5 border border-[#E5E5E0] bg-white hover:border-[#111111] font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6B6B] hover:text-[#111111] cursor-pointer shrink-0"
          >
            Reset
          </button>
        )}
      </div>

      {/* Filter Pills + Search + Sort */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div className="flex flex-nowrap overflow-x-auto no-scrollbar -mx-3.5 px-3.5 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`px-3 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-mono uppercase tracking-[0.1em] sm:tracking-[0.12em] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeCategory === 'all'
                ? 'bg-[#111111] text-white border-[#111111]'
                : 'bg-white border-[#E5E5E0] text-[#6B6B6B] hover:border-[#111111]'
            }`}
          >
            All ({categoryCounts.all || 0})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => handleCategoryChange(cat.slug)}
              className={`px-3 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-mono uppercase tracking-[0.1em] sm:tracking-[0.12em] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeCategory === cat.slug
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white border-[#E5E5E0] text-[#6B6B6B] hover:border-[#111111]'
              }`}
            >
              {cat.name} ({categoryCounts[cat.slug] || 0})
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 min-w-[160px] sm:flex-none">
            <Search className="w-3.5 h-3.5 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter catalog..."
              className="pl-8 pr-3 py-2 bg-white border border-[#E5E5E0] text-xs w-full sm:w-48 focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div className="flex items-center gap-2 flex-nowrap">
            <div className="flex items-center gap-1.5 flex-1 sm:flex-none min-w-0">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#6B6B6B] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort products"
                className="w-full sm:w-auto px-2.5 sm:px-3.5 py-2 bg-white border border-[#E5E5E0] font-mono text-xs focus:outline-none focus:border-[#111111]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low–High</option>
                <option value="price-desc">Price: High–Low</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setSavedOnly((v) => !v);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 border font-mono text-[11px] uppercase tracking-[0.08em] cursor-pointer transition-colors shrink-0 ${
                savedOnly
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white border-[#E5E5E0] text-[#6B6B6B] hover:border-[#111111]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${savedOnly ? 'fill-current' : ''}`} />
              <span>Saved ({savedIds.length})</span>
            </button>

            <button
              type="button"
              onClick={() =>
                updatePrefs({
                  gridDensity: prefs.gridDensity === 'compact' ? 'comfortable' : 'compact',
                })
              }
              title={
                prefs.gridDensity === 'compact' ? 'Switch to standard grid' : 'Switch to compact grid'
              }
              aria-label="Toggle grid density"
              className="p-2 bg-white border border-[#E5E5E0] hover:border-[#111111] text-[#111111] cursor-pointer shrink-0"
            >
              {prefs.gridDensity === 'compact' ? (
                <LayoutGrid className="w-4 h-4" />
              ) : (
                <Grid3x3 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Finish / Color Category Filter */}
      <div className="flex flex-nowrap overflow-x-auto no-scrollbar -mx-3.5 px-3.5 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible items-center gap-1.5 sm:gap-2 mb-5 sm:mb-8 pb-3 sm:pb-5 border-b border-[#E5E5E0]">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B] mr-1 shrink-0">
          Finish:
        </span>
        {COLOR_CATEGORIES.map((colorCat) => {
          const isActive = activeColor === colorCat.id;
          const count = colorCounts[colorCat.id] ?? 0;
          return (
            <button
              key={colorCat.id}
              type="button"
              onClick={() => handleColorChange(colorCat.id)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.1em] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white border-[#E5E5E0] text-[#6B6B6B] hover:border-[#111111] hover:text-[#111111]'
              }`}
            >
              {colorCat.swatch && (
                <span
                  className={`w-2.5 h-2.5 rounded-full border shrink-0 ${
                    isActive ? 'border-white/70' : 'border-[#111111]/25'
                  }`}
                  style={{ backgroundColor: colorCat.swatch }}
                />
              )}
              <span>
                {colorCat.label} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* 4-Column Grid */}
      {paginatedProducts.length === 0 ? (
        <div className="bg-white border border-[#E5E5E0] p-12 text-center text-sm text-[#6B6B6B] space-y-3">
          <p>No products match your filter criteria.</p>
          {(activeCategory !== 'all' || activeColor !== 'all' || searchQuery || savedOnly) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSavedOnly(false);
                setSearchParams({ color: 'all' });
                setPage(1);
              }}
              className="inline-flex items-center px-4 py-2 bg-[#111111] text-white font-mono text-[11px] uppercase tracking-[0.12em] cursor-pointer"
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div
            className={`grid gap-3 sm:gap-5 ${
              prefs.gridDensity === 'compact'
                ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                : 'grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {paginatedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                activeColorFilter={activeColor}
                onQuickView={(prod, vIdx) => setQuickViewState({ product: prod, variantIdx: vIdx })}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-12 pt-6 border-t border-[#E5E5E0] flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="font-mono text-xs text-[#6B6B6B]">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredProducts.length)} of{' '}
                {filteredProducts.length} objects
              </p>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => goToPage(safePage - 1)}
                  className="p-2 border border-[#E5E5E0] bg-white disabled:opacity-40 hover:border-[#111111] cursor-pointer disabled:cursor-not-allowed"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => goToPage(p)}
                    className={`w-9 h-9 font-mono text-xs border cursor-pointer ${
                      p === safePage
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white border-[#E5E5E0] hover:border-[#111111]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => goToPage(safePage + 1)}
                  className="p-2 border border-[#E5E5E0] bg-white disabled:opacity-40 hover:border-[#111111] cursor-pointer disabled:cursor-not-allowed"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <QuickViewModal
        product={quickViewState?.product}
        initialVariantIdx={quickViewState?.variantIdx || 0}
        onClose={() => setQuickViewState(null)}
      />
    </div>
  );
}

export default ShopPage;
