import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStoreData } from '../stores/storeData';
import { formatINR } from '../utils/commerce';
import { SafeImage } from './SafeImage';

export function SearchModal({ isOpen, onClose }) {
  const products = useStoreData((s) => s.products);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const trimmed = query.trim().toLowerCase();
  const allMatches = trimmed
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.subtitle?.toLowerCase().includes(trimmed) ||
          p.category_slug.toLowerCase().includes(trimmed) ||
          p.sku.toLowerCase().includes(trimmed)
      )
    : products.slice(0, 6);

  const visibleMatches = allMatches.slice(0, 12);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-[#111111]/40 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-2xl bg-[#F9F8F6] border border-[#E5E5E0] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-5 py-4 bg-white border-b border-[#E5E5E0]">
              <Search className="w-4 h-4 text-[#6B6B6B] shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search across ${products.length} KOVA objects, SKUs, categories...`}
                className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-[#6B6B6B]"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="p-1 text-[#6B6B6B] hover:text-[#111111] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 max-h-[65vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6B6B6B]">
                  {trimmed ? `${allMatches.length} Result(s)` : 'Suggested Objects'}
                </p>
                {trimmed && allMatches.length > 0 && (
                  <Link
                    to={`/shop?q=${encodeURIComponent(query.trim())}`}
                    onClick={onClose}
                    className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#111111] hover:underline"
                  >
                    View all in Shop →
                  </Link>
                )}
              </div>

              {visibleMatches.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#6B6B6B]">
                  No objects found matching &ldquo;{query}&rdquo;.
                </div>
              ) : (
                <div className="divide-y divide-[#E5E5E0] bg-white border border-[#E5E5E0]">
                  {visibleMatches.map((product) => (
                    <Link
                      key={product.id}
                      to={`/product/${product.slug}`}
                      onClick={onClose}
                      className="flex items-center gap-4 p-3.5 hover:bg-[#F9F8F6] transition-colors group"
                    >
                      <SafeImage
                        src={product.images?.[0]}
                        alt={product.name}
                        className="w-14 h-14 object-cover border border-[#E5E5E0] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#111111] truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-[#6B6B6B] truncate">
                          {product.subtitle}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-xs font-medium">
                          {formatINR(product.price_inr)}
                        </p>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#6B6B6B] group-hover:text-[#111111]">
                          View <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default SearchModal;
