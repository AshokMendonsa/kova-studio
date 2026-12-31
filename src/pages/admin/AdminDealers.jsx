import React, { useState } from 'react';
import { Plus, Trash2, Building2 } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { INDIAN_STATES } from '../../utils/commerce';
import {
  validateBusinessPhone,
  validateEmail,
  validateGstin,
} from '../../utils/validation';

export function AdminDealers() {
  const dealers = useStoreData((s) => s.dealers) || [];
  const categories = useStoreData((s) => s.categories);
  const addDealer = useStoreData((s) => s.addDealer);
  const updateDealer = useStoreData((s) => s.updateDealer);
  const deleteDealer = useStoreData((s) => s.deleteDealer);

  const [showAdd, setShowAdd] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    name: '',
    contact_person: '',
    email: '',
    phone: '',
    gstin: '',
    city: '',
    state: 'Karnataka',
    category_focus: 'tech',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    const gstRes = validateGstin(form.gstin, { required: true });
    if (!gstRes.valid) {
      setFormError(gstRes.error);
      return;
    }
    const emailRes = validateEmail(form.email, { required: true });
    if (!emailRes.valid) {
      setFormError(emailRes.error);
      return;
    }
    const phoneRes = validateBusinessPhone(form.phone, { required: false });
    if (!phoneRes.valid) {
      setFormError(phoneRes.error);
      return;
    }
    addDealer({ ...form, gstin: gstRes.value, email: emailRes.value });
    setShowAdd(false);
    setForm({
      name: '',
      contact_person: '',
      email: '',
      phone: '',
      gstin: '',
      city: '',
      state: 'Karnataka',
      category_focus: 'tech',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Supply Chain &amp; Procurement
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Dealers &amp; Suppliers</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-white text-xs uppercase tracking-[0.12em] cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Supplier
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#E5E5E0] p-6 space-y-4 text-xs"
        >
          {formError && (
            <p className="p-2.5 bg-red-50 border border-red-200 text-red-700 font-mono text-[11px]">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              placeholder="Supplier / Legal Company Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0]"
            />
            <input
              required
              placeholder="Contact Person *"
              value={form.contact_person}
              onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0]"
            />
            <input
              required
              maxLength={15}
              placeholder="15-Digit GSTIN (e.g. 29AAACA9182K1Z3)"
              value={form.gstin}
              onChange={(e) =>
                setForm({
                  ...form,
                  gstin: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15),
                })
              }
              className="px-3 py-2 font-mono uppercase border border-[#E5E5E0]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <input
              required
              type="email"
              placeholder="Email *"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0]"
            />
            <input
              type="tel"
              maxLength={15}
              placeholder="Phone (10 digits)"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="px-3 py-2 font-mono border border-[#E5E5E0]"
            />
            <input
              required
              placeholder="City *"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0]"
            />
            <select
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0] bg-white"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between pt-2">
            <select
              value={form.category_focus}
              onChange={(e) => setForm({ ...form, category_focus: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0] bg-white font-mono"
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  Category Focus: {c.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-5 py-2 bg-[#111111] text-white uppercase tracking-[0.12em] cursor-pointer"
            >
              Save Supplier
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E5E5E0] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              <th className="py-3.5 px-5">Dealer / Supplier</th>
              <th className="py-3.5 px-4">GSTIN</th>
              <th className="py-3.5 px-4">Contact</th>
              <th className="py-3.5 px-4">Focus</th>
              <th className="py-3.5 px-5 text-right">Status &amp; Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E0]">
            {dealers.map((d) => (
              <tr key={d.id} className="hover:bg-[#F9F8F6]/60">
                <td className="py-4 px-5">
                  <div className="flex items-center gap-2.5">
                    <Building2 className="w-4 h-4 text-[#6B6B6B] shrink-0" />
                    <div>
                      <p className="font-medium text-sm">{d.name}</p>
                      <p className="text-[#6B6B6B]">
                        {d.city}, {d.state}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-4 font-mono">{d.gstin || '—'}</td>
                <td className="py-4 px-4">
                  <p className="font-medium">{d.contact_person}</p>
                  <p className="text-[#6B6B6B]">{d.email}</p>
                </td>
                <td className="py-4 px-4 font-mono uppercase text-[11px]">
                  {d.category_focus}
                </td>
                <td className="py-4 px-5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateDealer(d.id, { is_active: !d.is_active })}
                      className={`px-2.5 py-1 border font-mono text-[11px] cursor-pointer ${
                        d.is_active
                          ? 'border-[#2D4A3E] text-[#2D4A3E]'
                          : 'border-[#E5E5E0] text-[#6B6B6B]'
                      }`}
                    >
                      {d.is_active ? 'ACTIVE' : 'PAUSED'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteDealer(d.id)}
                      className="p-1.5 border border-[#E5E5E0] hover:border-red-600 hover:text-red-600 cursor-pointer"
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
    </div>
  );
}

export default AdminDealers;
