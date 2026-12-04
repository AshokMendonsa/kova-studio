import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { formatINR } from '../../utils/commerce';

export function StaffCoupons() {
  const coupons = useStoreData((s) => s.coupons);
  const addCoupon = useStoreData((s) => s.addCoupon);
  const toggleCouponActive = useStoreData((s) => s.toggleCouponActive);
  const deleteCoupon = useStoreData((s) => s.deleteCoupon);

  const [form, setForm] = useState({
    code: '',
    type: 'percentage',
    value: 10,
    min_order_amount: 2000,
    max_discount: 1000,
  });

  const handleCreate = (e) => {
    e.preventDefault();
    if (!form.code.trim()) return;
    addCoupon(form);
    setForm({
      code: '',
      type: 'percentage',
      value: 10,
      min_order_amount: 2000,
      max_discount: 1000,
    });
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E5E0] pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
          Staff Operations · Promotions
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold">Coupons &amp; Discounts</h1>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-white border border-[#E5E5E0] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs"
      >
        <input
          required
          placeholder="CODE"
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value })}
          className="px-3 py-2 font-mono uppercase border border-[#E5E5E0]"
        />
        <select
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
          className="px-3 py-2 border border-[#E5E5E0] bg-white"
        >
          <option value="percentage">Percentage (%)</option>
          <option value="flat">Flat (INR)</option>
        </select>
        <input
          type="number"
          required
          value={form.value}
          onChange={(e) => setForm({ ...form, value: e.target.value })}
          className="px-3 py-2 font-mono border border-[#E5E5E0]"
        />
        <input
          type="number"
          placeholder="Min Order"
          value={form.min_order_amount}
          onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
          className="px-3 py-2 font-mono border border-[#E5E5E0]"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#111111] text-white uppercase tracking-[0.12em] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Create
        </button>
      </form>

      <div className="bg-white border border-[#E5E5E0] divide-y divide-[#E5E5E0]">
        {coupons.map((c) => (
          <div key={c.id} className="p-4 flex items-center justify-between gap-4 text-xs">
            <div>
              <span className="font-mono font-semibold text-sm mr-3">{c.code}</span>
              <span className="text-[#6B6B6B]">
                {c.type === 'percentage' ? `${c.value}% OFF` : `${formatINR(c.value)} OFF`} ·
                Min {formatINR(c.min_order_amount)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleCouponActive(c.id)}
                className={`px-2.5 py-1 border font-mono text-[11px] cursor-pointer ${
                  c.is_active
                    ? 'border-[#2D4A3E] text-[#2D4A3E]'
                    : 'border-[#E5E5E0] text-[#6B6B6B]'
                }`}
              >
                {c.is_active ? 'ACTIVE' : 'PAUSED'}
              </button>
              <button
                type="button"
                onClick={() => deleteCoupon(c.id)}
                className="p-1.5 border border-[#E5E5E0] hover:border-red-600 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default StaffCoupons;
