import React, { useState } from 'react';
import { Plus, Trash2, FolderTree, Award } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';

export function AdminCategories() {
  const categories = useStoreData((s) => s.categories);
  const products = useStoreData((s) => s.products);
  const addCategory = useStoreData((s) => s.addCategory);
  const deleteCategory = useStoreData((s) => s.deleteCategory);

  const brands = useStoreData((s) => s.brands) || [];
  const addBrand = useStoreData((s) => s.addBrand);
  const toggleBrandActive = useStoreData((s) => s.toggleBrandActive);
  const deleteBrand = useStoreData((s) => s.deleteBrand);

  const [catForm, setCatForm] = useState({
    name: '',
    parent_slug: '',
    description: '',
    image_url: '',
  });

  const [brandForm, setBrandForm] = useState({
    name: '',
    origin: 'Bengaluru, India',
    website: '',
  });

  const handleAddCat = (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    addCategory({
      ...catForm,
      parent_slug: catForm.parent_slug || null,
    });
    setCatForm({ name: '', parent_slug: '', description: '', image_url: '' });
  };

  const handleAddBrand = (e) => {
    e.preventDefault();
    if (!brandForm.name.trim()) return;
    addBrand(brandForm);
    setBrandForm({ name: '', origin: 'Bengaluru, India', website: '' });
  };

  const topCategories = categories.filter((c) => !c.parent_slug);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5E5E0] pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
          Taxonomy &amp; Merchandising
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold">
          Categories, Subcategories &amp; Brands
        </h1>
      </div>

      {/* Categories & Subcategories */}
      <section className="bg-white border border-[#E5E5E0] p-6 space-y-5 text-xs">
        <div className="flex items-center gap-2">
          <FolderTree className="w-4 h-4" />
          <h2 className="text-base font-semibold">Categories &amp; Subcategories</h2>
        </div>

        <form onSubmit={handleAddCat} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input
            required
            placeholder="Category / Subcategory Name"
            value={catForm.name}
            onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            className="px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
          />
          <select
            value={catForm.parent_slug}
            onChange={(e) => setCatForm({ ...catForm, parent_slug: e.target.value })}
            className="px-3 py-2 border border-[#E5E5E0] bg-white"
          >
            <option value="">Top-Level Category</option>
            {topCategories.map((c) => (
              <option key={c.slug} value={c.slug}>
                Subcategory of {c.name}
              </option>
            ))}
          </select>
          <input
            placeholder="Description"
            value={catForm.description}
            onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
            className="px-3 py-2 border border-[#E5E5E0] sm:col-span-2"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#111111] text-white uppercase tracking-[0.12em] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>

        <div className="divide-y divide-[#E5E5E0] border-t border-[#E5E5E0]">
          {categories.map((cat) => {
            const count = products.filter((p) => p.category_slug === cat.slug).length;
            return (
              <div
                key={cat.id}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{cat.name}</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 border border-[#E5E5E0] bg-[#F9F8F6] uppercase">
                      {cat.parent_slug ? `Sub of ${cat.parent_slug}` : 'Primary'}
                    </span>
                    <span className="font-mono text-[11px] text-[#6B6B6B]">
                      /{cat.slug} · {count} SKUs
                    </span>
                  </div>
                  {cat.description && (
                    <p className="text-[#6B6B6B] mt-0.5">{cat.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => deleteCategory(cat.id)}
                  className="p-1.5 border border-[#E5E5E0] hover:border-red-600 hover:text-red-600 cursor-pointer"
                  aria-label={`Delete ${cat.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Brand Management */}
      <section className="bg-white border border-[#E5E5E0] p-6 space-y-5 text-xs">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4" />
          <h2 className="text-base font-semibold">Brand Management</h2>
        </div>

        <form onSubmit={handleAddBrand} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            required
            placeholder="Brand Name"
            value={brandForm.name}
            onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
            className="px-3 py-2 border border-[#E5E5E0]"
          />
          <input
            placeholder="Origin (e.g. Bengaluru, India)"
            value={brandForm.origin}
            onChange={(e) => setBrandForm({ ...brandForm, origin: e.target.value })}
            className="px-3 py-2 border border-[#E5E5E0]"
          />
          <input
            placeholder="Website URL"
            value={brandForm.website}
            onChange={(e) => setBrandForm({ ...brandForm, website: e.target.value })}
            className="px-3 py-2 border border-[#E5E5E0]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#111111] text-white uppercase tracking-[0.12em] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Brand
          </button>
        </form>

        <div className="divide-y divide-[#E5E5E0] border-t border-[#E5E5E0]">
          {brands.map((b) => (
            <div key={b.id} className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-sm">{b.name}</p>
                <p className="font-mono text-[11px] text-[#6B6B6B]">
                  {b.origin} {b.website ? `· ${b.website}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleBrandActive(b.id)}
                  className={`px-2.5 py-1 border font-mono text-[11px] cursor-pointer ${
                    b.is_active
                      ? 'border-[#2D4A3E] text-[#2D4A3E]'
                      : 'border-[#E5E5E0] text-[#6B6B6B]'
                  }`}
                >
                  {b.is_active ? 'ACTIVE' : 'HIDDEN'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteBrand(b.id)}
                  className="p-1.5 border border-[#E5E5E0] hover:border-red-600 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default AdminCategories;
