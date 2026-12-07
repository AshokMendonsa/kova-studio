import React, { useState, useEffect } from 'react';
import { Trash2, X, Upload } from 'lucide-react';
import { useStoreData } from '../stores/storeData';

const EMPTY_FORM = {
  name: '',
  slug: '',
  sku: '',
  subtitle: '',
  description: '',
  category_slug: 'tech',
  brand_id: 'brd-kova',
  dealer_id: 'dlr-1',
  price_inr: '',
  compare_at_price_inr: '',
  hsn_code: '8504',
  gst_rate: 18,
  stock: 15,
  is_featured: false,
  is_bestseller: false,
  images: ['', ''],
  variants: [{ name: 'Matte Obsidian', hex: '#111111', sku_suffix: 'OBS' }],
  materials: '',
};

/**
 * Shared Add/Edit Product modal used by both AdminProducts and StaffInventory.
 */
export function ProductFormModal({ isOpen, editingProduct = null, onClose }) {
  const categories = useStoreData((s) => s.categories) || [];
  const brands = useStoreData((s) => s.brands) || [];
  const dealers = useStoreData((s) => s.dealers) || [];
  const addProduct = useStoreData((s) => s.addProduct);
  const updateProduct = useStoreData((s) => s.updateProduct);

  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (!isOpen) return;
    if (editingProduct) {
      setForm({
        name: editingProduct.name || '',
        slug: editingProduct.slug || '',
        sku: editingProduct.sku || '',
        subtitle: editingProduct.subtitle || '',
        description: editingProduct.description || '',
        category_slug: editingProduct.category_slug || categories[0]?.slug || 'tech',
        brand_id: editingProduct.brand_id || brands[0]?.id || '',
        dealer_id: editingProduct.dealer_id || dealers[0]?.id || '',
        price_inr: editingProduct.price_inr ?? '',
        compare_at_price_inr: editingProduct.compare_at_price_inr || '',
        hsn_code: editingProduct.hsn_code || '8504',
        gst_rate: editingProduct.gst_rate ?? 18,
        stock: editingProduct.stock ?? 0,
        is_featured: Boolean(editingProduct.is_featured),
        is_bestseller: Boolean(editingProduct.is_bestseller),
        images: editingProduct.images?.length ? [...editingProduct.images] : ['', ''],
        variants: editingProduct.variants?.length
          ? editingProduct.variants.map((v) => ({ ...v }))
          : [{ name: 'Standard', hex: '#111111', sku_suffix: 'STD' }],
        materials: editingProduct.materials || '',
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        category_slug: categories[0]?.slug || 'tech',
        brand_id: brands[0]?.id || 'brd-kova',
        dealer_id: dealers[0]?.id || 'dlr-1',
      });
    }
  }, [isOpen, editingProduct, categories, brands, dealers]);

  if (!isOpen) return null;

  const handleImageUpload = (idx) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const nextImgs = [...form.images];
        nextImgs[idx] = reader.result;
        setForm((prev) => ({ ...prev, images: nextImgs }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const generatedSlug =
      form.slug.trim() ||
      form.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const cleanImages = form.images.map((i) => i.trim()).filter(Boolean);
    const cleanVariants = form.variants
      .filter((v) => v.name.trim())
      .map((v) => ({
        name: v.name.trim(),
        hex: v.hex || '#111111',
        sku_suffix: (v.sku_suffix || 'STD').trim().toUpperCase(),
      }));

    const payload = {
      name: form.name.trim(),
      slug: generatedSlug,
      sku: form.sku.trim().toUpperCase(),
      subtitle: form.subtitle.trim(),
      description: form.description.trim(),
      category_slug: form.category_slug,
      brand_id: form.brand_id || null,
      dealer_id: form.dealer_id || null,
      price_inr: Number(form.price_inr),
      compare_at_price_inr: form.compare_at_price_inr
        ? Number(form.compare_at_price_inr)
        : null,
      hsn_code: form.hsn_code.trim() || '8504',
      gst_rate: Number(form.gst_rate),
      stock: Number(form.stock),
      is_featured: form.is_featured,
      is_bestseller: form.is_bestseller,
      images: cleanImages.length > 0 ? cleanImages : editingProduct?.images || [],
      variants:
        cleanVariants.length > 0
          ? cleanVariants
          : [{ name: 'Matte Obsidian', hex: '#111111', sku_suffix: 'OBS' }],
      specs: editingProduct?.specs || [
        { label: 'Tax Category', value: `HSN ${form.hsn_code} (${form.gst_rate}% GST)` },
      ],
      materials: form.materials.trim() || 'Precision Anodized Aluminum',
    };

    if (editingProduct?.id) {
      updateProduct(editingProduct.id, payload);
    } else {
      addProduct(payload);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111111]/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E5E5E0] w-full max-w-3xl p-6 my-8 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E5E5E0]">
          <h2 className="text-lg font-semibold">
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 border border-[#E5E5E0] hover:border-[#111111] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Product Name *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                SKU *
              </label>
              <input
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="KV-TCH-120"
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Category
              </label>
              <select
                value={form.category_slug}
                onChange={(e) => setForm({ ...form, category_slug: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E5E0] bg-white"
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Brand
              </label>
              <select
                value={form.brand_id}
                onChange={(e) => setForm({ ...form, brand_id: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E5E0] bg-white"
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Dealer / Supplier
              </label>
              <select
                value={form.dealer_id}
                onChange={(e) => setForm({ ...form, dealer_id: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E5E0] bg-white"
              >
                {dealers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Selling Price *
              </label>
              <input
                type="number"
                required
                min="1"
                value={form.price_inr}
                onChange={(e) => setForm({ ...form, price_inr: e.target.value })}
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                MRP (Compare)
              </label>
              <input
                type="number"
                min="0"
                value={form.compare_at_price_inr}
                onChange={(e) =>
                  setForm({ ...form, compare_at_price_inr: e.target.value })
                }
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Stock *
              </label>
              <input
                type="number"
                required
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                GST %
              </label>
              <select
                value={form.gst_rate}
                onChange={(e) => setForm({ ...form, gst_rate: Number(e.target.value) })}
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0] bg-white"
              >
                <option value={0}>0% (Exempt)</option>
                <option value={5}>5%</option>
                <option value={12}>12%</option>
                <option value={18}>18%</option>
                <option value={28}>28%</option>
              </select>
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                HSN Code
              </label>
              <input
                value={form.hsn_code}
                onChange={(e) => setForm({ ...form, hsn_code: e.target.value })}
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0]"
              />
            </div>
          </div>

          {/* Multiple Product Images */}
          <div className="space-y-2 border-t border-[#E5E5E0] pt-3">
            <div className="flex items-center justify-between">
              <label className="font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                Product Images ({form.images.length})
              </label>
              <button
                type="button"
                onClick={() => setForm({ ...form, images: [...form.images, ''] })}
                className="font-mono text-[11px] uppercase underline cursor-pointer"
              >
                + Add Image
              </button>
            </div>
            <div className="space-y-2">
              {form.images.map((imgUrl, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    value={imgUrl}
                    onChange={(e) => {
                      const next = [...form.images];
                      next[idx] = e.target.value;
                      setForm({ ...form, images: next });
                    }}
                    placeholder={`Image ${idx + 1} URL`}
                    className="flex-1 px-3 py-2 border border-[#E5E5E0]"
                  />
                  <label className="px-3 py-2 border border-[#E5E5E0] hover:border-[#111111] cursor-pointer inline-flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload(idx)}
                      className="hidden"
                    />
                  </label>
                  {form.images.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          images: form.images.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-2 border border-[#E5E5E0] hover:border-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Multiple Color / Edition Variants */}
          <div className="space-y-2 border-t border-[#E5E5E0] pt-3">
            <div className="flex items-center justify-between">
              <label className="font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                Color / Edition Variants ({form.variants.length})
              </label>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    variants: [
                      ...form.variants,
                      { name: 'New Edition', hex: '#2D4A3E', sku_suffix: 'EDN' },
                    ],
                  })
                }
                className="font-mono text-[11px] uppercase underline cursor-pointer"
              >
                + Add Variant
              </button>
            </div>
            <div className="space-y-2">
              {form.variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    value={v.name}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="Variant Name"
                    className="col-span-5 px-3 py-2 border border-[#E5E5E0]"
                  />
                  <div className="col-span-4 flex items-center gap-1.5">
                    <input
                      type="color"
                      value={v.hex}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...next[idx], hex: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="w-8 h-8 border border-[#E5E5E0] p-0.5 cursor-pointer"
                    />
                    <input
                      value={v.hex}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...next[idx], hex: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="flex-1 px-2 py-2 font-mono border border-[#E5E5E0]"
                    />
                  </div>
                  <input
                    value={v.sku_suffix}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...next[idx], sku_suffix: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="SKU"
                    className="col-span-2 px-2 py-2 font-mono uppercase border border-[#E5E5E0]"
                  />
                  {form.variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          variants: form.variants.filter((_, i) => i !== idx),
                        })
                      }
                      className="col-span-1 p-2 border border-[#E5E5E0] hover:border-red-600 cursor-pointer flex justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
              Subtitle &amp; Description
            </label>
            <input
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              placeholder="Short product subtitle"
              className="w-full px-3 py-2 border border-[#E5E5E0] mb-2"
            />
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-[#E5E5E0]"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
              />
              <span>Featured</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_bestseller}
                onChange={(e) => setForm({ ...form, is_bestseller: e.target.checked })}
              />
              <span>Best Seller</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[#E5E5E0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#E5E5E0] hover:border-[#111111] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#111111] text-white uppercase tracking-[0.12em] hover:bg-[#2A2A2A] cursor-pointer"
            >
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProductFormModal;
