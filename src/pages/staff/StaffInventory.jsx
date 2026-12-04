import React, { useState } from 'react';
import { Plus, Minus, Search, ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { formatINR } from '../../utils/commerce';
import { SafeImage } from '../../components/SafeImage';
import { ProductFormModal } from '../../components/ProductFormModal';

const PAGE_SIZE = 20;

export function StaffInventory() {
  const products = useStoreData((s) => s.products);
  const categories = useStoreData((s) => s.categories);
  const updateProduct = useStoreData((s) => s.updateProduct);

  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all'); // 'all' | 'low' | 'out'
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const filtered = products.filter((p) => {
    const catOk = catFilter === 'all' || p.category_slug === catFilter;
    if (!catOk) return false;
    if (stockFilter === 'low' && Number(p.stock) > 8) return false;
    if (stockFilter === 'out' && Number(p.stock) > 0) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Staff Operations · Stock Control ({products.length} SKUs)
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Inventory Management</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-white text-xs uppercase tracking-[0.12em] hover:bg-[#2A2A2A] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <div className="relative w-64 max-w-full">
            <Search className="w-4 h-4 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or SKU..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#E5E5E0] text-xs focus:outline-none focus:border-[#111111]"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-white border border-[#E5E5E0] font-mono text-xs"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="inline-flex border border-[#E5E5E0] bg-white">
            {[
              { id: 'all', label: 'All Stock' },
              { id: 'low', label: 'Low (≤8)' },
              { id: 'out', label: 'Out (0)' },
            ].map((sf) => (
              <button
                key={sf.id}
                type="button"
                onClick={() => {
                  setStockFilter(sf.id);
                  setPage(1);
                }}
                className={`px-3 py-2 font-mono text-[11px] uppercase cursor-pointer ${
                  stockFilter === sf.id ? 'bg-[#111111] text-white' : 'text-[#6B6B6B]'
                }`}
              >
                {sf.label}
              </button>
            ))}
          </div>
        </div>
        <span className="font-mono text-xs text-[#6B6B6B]">
          {filtered.length} matching SKUs
        </span>
      </div>

      <div className="bg-white border border-[#E5E5E0] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              <th className="py-3.5 px-5">Product</th>
              <th className="py-3.5 px-4">SKU</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4 text-right">Price</th>
              <th className="py-3.5 px-5 text-right">Adjust Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E0]">
            {paged.map((product) => (
              <tr key={product.id} className="hover:bg-[#F9F8F6]/60">
                <td className="py-3.5 px-5">
                  <div className="flex items-center gap-3">
                    <SafeImage
                      src={product.images?.[0]}
                      alt={product.name}
                      className="w-10 h-10 object-cover border border-[#E5E5E0] shrink-0"
                    />
                    <span className="font-medium text-sm">{product.name}</span>
                  </div>
                </td>
                <td className="py-3.5 px-4 font-mono text-[#6B6B6B]">{product.sku}</td>
                <td className="py-3.5 px-4 font-mono uppercase text-[11px] text-[#6B6B6B]">
                  {product.category_slug}
                </td>
                <td className="py-3.5 px-4 text-right font-mono">
                  {formatINR(product.price_inr)}
                </td>
                <td className="py-3.5 px-5 text-right">
                  <div className="inline-flex items-center border border-[#E5E5E0] bg-white">
                    <button
                      type="button"
                      onClick={() =>
                        updateProduct(product.id, {
                          stock: Math.max(0, Number(product.stock) - 1),
                        })
                      }
                      className="p-1.5 hover:bg-[#F9F8F6] cursor-pointer"
                      aria-label="Decrease stock"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-3 font-mono font-medium min-w-10 text-center">
                      {product.stock}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateProduct(product.id, { stock: Number(product.stock) + 1 })
                      }
                      className="p-1.5 hover:bg-[#F9F8F6] cursor-pointer"
                      aria-label="Increase stock"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(product);
                      setModalOpen(true);
                    }}
                    className="ml-2 p-1.5 border border-[#E5E5E0] hover:border-[#111111] transition-colors cursor-pointer align-middle"
                    aria-label={`Edit ${product.name}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-[#6B6B6B]">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              className="p-2 border border-[#E5E5E0] bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
              className="p-2 border border-[#E5E5E0] bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <ProductFormModal
        isOpen={modalOpen}
        editingProduct={editingProduct}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}

export default StaffInventory;
