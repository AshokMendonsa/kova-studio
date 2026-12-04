import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { formatINR } from '../../utils/commerce';
import { SafeImage } from '../../components/SafeImage';
import { ProductFormModal } from '../../components/ProductFormModal';

const ADMIN_PAGE_SIZE = 20;

export function AdminProducts() {
  const products = useStoreData((s) => s.products);
  const categories = useStoreData((s) => s.categories);
  const deleteProduct = useStoreData((s) => s.deleteProduct);

  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const filtered = products.filter((p) => {
    const matchesCat = catFilter === 'all' || p.category_slug === catFilter;
    if (!matchesCat) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category_slug.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ADMIN_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProducts = filtered.slice(
    (safePage - 1) * ADMIN_PAGE_SIZE,
    safePage * ADMIN_PAGE_SIZE
  );

  const openCreate = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Catalog, Variants, MRP &amp; Inventory
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Product Management</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-white text-xs uppercase tracking-[0.12em] hover:bg-[#2A2A2A] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-72 max-w-full">
            <Search className="w-4 h-4 text-[#6B6B6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by product name, SKU, or category..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E5E5E0] text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2.5 bg-white border border-[#E5E5E0] font-mono text-xs focus:outline-none focus:border-[#111111]"
          >
            <option value="all">All Categories ({products.length})</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <span className="font-mono text-xs text-[#6B6B6B]">
          Showing {(safePage - 1) * ADMIN_PAGE_SIZE + 1}–
          {Math.min(safePage * ADMIN_PAGE_SIZE, filtered.length)} of {filtered.length} SKUs
        </span>
      </div>

      {/* Products Table */}
      <div className="bg-white border border-[#E5E5E0] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              <th className="py-3.5 px-5">Product</th>
              <th className="py-3.5 px-4">SKU / HSN</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4 text-right">Price / MRP</th>
              <th className="py-3.5 px-4 text-right">GST</th>
              <th className="py-3.5 px-4 text-right">Stock</th>
              <th className="py-3.5 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E0]">
            {pagedProducts.map((product) => (
              <tr key={product.id} className="hover:bg-[#F9F8F6]/60">
                <td className="py-3.5 px-5">
                  <div className="flex items-center gap-3">
                    <SafeImage
                      src={product.images?.[0]}
                      alt={product.name}
                      className="w-12 h-12 object-cover border border-[#E5E5E0] shrink-0"
                    />
                    <div>
                      <p className="font-medium text-sm text-[#111111]">{product.name}</p>
                      <p className="text-[11px] text-[#6B6B6B] line-clamp-1">
                        {product.variants?.map((v) => v.name).join(' · ')}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 font-mono">
                  <p>{product.sku}</p>
                  <p className="text-[11px] text-[#6B6B6B]">HSN {product.hsn_code}</p>
                </td>
                <td className="py-3.5 px-4 uppercase font-mono text-[11px] text-[#6B6B6B]">
                  {product.category_slug}
                </td>
                <td className="py-3.5 px-4 text-right font-mono">
                  <p className="font-medium">{formatINR(product.price_inr)}</p>
                  {product.compare_at_price_inr && (
                    <p className="text-[11px] text-[#6B6B6B] line-through">
                      {formatINR(product.compare_at_price_inr)}
                    </p>
                  )}
                </td>
                <td className="py-3.5 px-4 text-right font-mono text-[#6B6B6B]">
                  {product.gst_rate}%
                </td>
                <td className="py-3.5 px-4 text-right font-mono">
                  <span
                    className={`px-2 py-0.5 border ${
                      product.stock <= 10
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-[#F9F8F6] border-[#E5E5E0] text-[#2D4A3E]'
                    }`}
                  >
                    {product.stock}
                  </span>
                </td>
                <td className="py-3.5 px-5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(product)}
                      className="p-1.5 border border-[#E5E5E0] hover:border-[#111111] transition-colors cursor-pointer"
                      aria-label={`Edit ${product.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProduct(product.id)}
                      className="p-1.5 border border-[#E5E5E0] hover:border-red-600 hover:text-red-600 transition-colors cursor-pointer"
                      aria-label={`Delete ${product.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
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

export default AdminProducts;
