import React, { useState, useEffect, useRef } from 'react';
import { Check, Plus, Trash2, RotateCcw } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { INDIAN_STATES, formatINR } from '../../utils/commerce';
import { buildAppUrl } from '../../utils/appUrl';
import {
  validateBusinessPhone,
  validateEmail,
  validateGstin,
} from '../../utils/validation';

export function AdminSettings() {
  const storeSettings = useStoreData((s) => s.storeSettings);
  const updateStoreSettings = useStoreData((s) => s.updateStoreSettings);
  const coupons = useStoreData((s) => s.coupons);
  const addCoupon = useStoreData((s) => s.addCoupon);
  const toggleCouponActive = useStoreData((s) => s.toggleCouponActive);
  const deleteCoupon = useStoreData((s) => s.deleteCoupon);
  const resetDemoData = useStoreData((s) => s.resetDemoData);

  const [form, setForm] = useState(storeSettings);
  const [savedToast, setSavedToast] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const isDirtyRef = useRef(false);

  useEffect(() => {
    if (!isDirtyRef.current) {
      setForm(storeSettings);
    }
  }, [storeSettings]);

  const updateForm = (patchOrUpdater) => {
    isDirtyRef.current = true;
    setForm(patchOrUpdater);
  };

  const [couponForm, setCouponForm] = useState({
    code: '',
    type: 'percentage',
    value: 15,
    min_order_amount: 2500,
    max_discount: 1500,
  });

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setSettingsError('');
    const gstRes = validateGstin(form.gstin, { required: true });
    if (!gstRes.valid) {
      setSettingsError(gstRes.error);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const emailRes = validateEmail(form.support_email, { required: false });
    if (!emailRes.valid) {
      setSettingsError(emailRes.error);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const phoneRes = validateBusinessPhone(form.support_phone, { required: false });
    if (!phoneRes.valid) {
      setSettingsError(phoneRes.error);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const parsePrefixList = (val) =>
      Array.isArray(val)
        ? val
        : String(val || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

    updateStoreSettings({
      ...form,
      default_gst_rate: Number(form.default_gst_rate),
      next_invoice_seq: Number(form.next_invoice_seq || 1003),
      tax_inclusive: form.tax_inclusive !== false,
      charge_gst_on_shipping: Boolean(form.charge_gst_on_shipping),
      shipping_gst_rate: Number(form.shipping_gst_rate ?? 18),
      free_shipping_threshold: Number(form.free_shipping_threshold),
      standard_shipping_rate: Number(form.standard_shipping_rate),
      express_shipping_rate: Number(form.express_shipping_rate),
      zone_rates: {
        Metro: Number(form.zone_rates?.Metro ?? 149),
        'Rest of India': Number(form.zone_rates?.['Rest of India'] ?? 199),
        'North East & Islands': Number(form.zone_rates?.['North East & Islands'] ?? 299),
      },
      pincode_rules: {
        enabled: Boolean(form.pincode_rules?.enabled),
        blocked_prefixes: parsePrefixList(form.pincode_rules?.blocked_prefixes),
        serviceable_prefixes: parsePrefixList(form.pincode_rules?.serviceable_prefixes),
      },
    });
    isDirtyRef.current = false;
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2400);
  };

  const handleAddCoupon = (e) => {
    e.preventDefault();
    if (!couponForm.code.trim()) return;
    addCoupon(couponForm);
    setCouponForm({
      code: '',
      type: 'percentage',
      value: 15,
      min_order_amount: 2500,
      max_discount: 1500,
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Commerce Configuration
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">
            Store, GST, Shipping &amp; Payments
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            resetDemoData();
            setForm(useStoreData.getState().storeSettings);
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#E5E5E0] bg-white text-xs hover:border-[#111111] cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
        </button>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6 text-xs">
        {settingsError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 font-mono text-[11px]">
            {settingsError}
          </div>
        )}
        {/* Identity & GSTIN */}
        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <h2 className="text-base font-semibold">Business &amp; GST Configuration</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Store Name
              </label>
              <input
                value={form.store_name}
                onChange={(e) => updateForm({ ...form, store_name: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Legal Entity Name
              </label>
              <input
                value={form.legal_name}
                onChange={(e) => updateForm({ ...form, legal_name: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                GSTIN
              </label>
              <input
                maxLength={15}
                value={form.gstin}
                onChange={(e) =>
                  updateForm({
                    ...form,
                    gstin: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15),
                  })
                }
                placeholder="29AABCK4829L1Z5"
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Origin State (CGST/SGST Base)
              </label>
              <select
                value={form.store_state}
                onChange={(e) => updateForm({ ...form, store_state: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E5E0] bg-white focus:outline-none focus:border-[#111111]"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                GST Tax Mode
              </label>
              <select
                value={form.tax_mode}
                onChange={(e) => updateForm({ ...form, tax_mode: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E5E0] bg-white font-mono focus:outline-none focus:border-[#111111]"
              >
                <option value="auto">Auto (CGST+SGST intra-state / IGST inter-state)</option>
                <option value="cgst_sgst">Force CGST + SGST</option>
                <option value="igst">Force IGST</option>
              </select>
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Default GST Rate (%)
              </label>
              <select
                value={Number(form.default_gst_rate ?? 18)}
                onChange={(e) => updateForm({ ...form, default_gst_rate: Number(e.target.value) })}
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0] bg-white focus:outline-none focus:border-[#111111]"
              >
                <option value={0}>0% (Exempt)</option>
                <option value={5}>5%</option>
                <option value={12}>12%</option>
                <option value={18}>18%</option>
                <option value={28}>28%</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E5E5E0]">
            <div className="sm:col-span-2">
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Registered Business Address
              </label>
              <input
                value={form.business_address || ''}
                onChange={(e) => updateForm({ ...form, business_address: e.target.value })}
                placeholder="42 Indiranagar 100 Feet Road, Bengaluru 560038"
                className="w-full px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Currency &amp; Symbol
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={form.currency_code || 'INR'}
                  onChange={(e) => updateForm({ ...form, currency_code: e.target.value.toUpperCase() })}
                  placeholder="INR"
                  className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
                <input
                  value={form.currency_symbol || '₹'}
                  onChange={(e) => updateForm({ ...form, currency_symbol: e.target.value })}
                  placeholder="₹"
                  className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Support Email
              </label>
              <input
                type="email"
                value={form.support_email || ''}
                onChange={(e) => updateForm({ ...form, support_email: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Support Phone
              </label>
              <input
                type="tel"
                maxLength={16}
                value={form.support_phone || ''}
                onChange={(e) => updateForm({ ...form, support_phone: e.target.value })}
                placeholder="+91 80 4120 8890"
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Invoice Prefix
              </label>
              <input
                value={form.invoice_prefix || 'INV/KV/26-27/'}
                onChange={(e) => updateForm({ ...form, invoice_prefix: e.target.value })}
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Next Invoice Sequence
              </label>
              <input
                type="number"
                value={form.next_invoice_seq ?? 1003}
                onChange={(e) => updateForm({ ...form, next_invoice_seq: e.target.value })}
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.tax_inclusive !== false}
                onChange={(e) => updateForm({ ...form, tax_inclusive: e.target.checked })}
              />
              <span>Product prices are GST-inclusive (MRP mode)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.charge_gst_on_shipping)}
                onChange={(e) => updateForm({ ...form, charge_gst_on_shipping: e.target.checked })}
              />
              <span>Apply GST ({form.shipping_gst_rate ?? 18}%) on shipping charges</span>
            </label>
          </div>

          <div className="p-3 bg-[#F9F8F6] border border-[#E5E5E0] font-mono text-[11px] text-[#6B6B6B] flex flex-wrap items-center justify-between gap-2">
            <span>Supported GST Slabs: 0% Exempt · 5% · 12% · 18% · 28%</span>
            <span>Endpoint: {buildAppUrl('/api/razorpay/create-order')}</span>
          </div>
        </section>

        {/* Shipping Thresholds & Zones */}
        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <h2 className="text-base font-semibold">Shipping Rules &amp; Zone Rates</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Free Shipping Threshold (INR)
              </label>
              <input
                type="number"
                value={form.free_shipping_threshold}
                onChange={(e) =>
                  updateForm({ ...form, free_shipping_threshold: e.target.value })
                }
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Standard Fallback Rate (INR)
              </label>
              <input
                type="number"
                value={form.standard_shipping_rate}
                onChange={(e) =>
                  updateForm({ ...form, standard_shipping_rate: e.target.value })
                }
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Express Air Rate (INR)
              </label>
              <input
                type="number"
                value={form.express_shipping_rate}
                onChange={(e) =>
                  updateForm({ ...form, express_shipping_rate: e.target.value })
                }
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {['Metro', 'Rest of India', 'North East & Islands'].map((zone) => (
              <div key={zone}>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  Zone: {zone} (INR)
                </label>
                <input
                  type="number"
                  value={form.zone_rates?.[zone] ?? 199}
                  onChange={(e) =>
                    updateForm({
                      ...form,
                      zone_rates: {
                        ...(form.zone_rates || {}),
                        [zone]: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E5E5E0] space-y-3">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.pincode_rules?.enabled)}
                onChange={(e) =>
                  updateForm({
                    ...form,
                    pincode_rules: {
                      ...(form.pincode_rules || {}),
                      enabled: e.target.checked,
                    },
                  })
                }
              />
              <span className="font-medium">Enable Pincode Prefix Delivery Rules</span>
            </label>
            {form.pincode_rules?.enabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                    Allowed Pincode Prefixes (comma separated, blank = all)
                  </label>
                  <input
                    value={
                      Array.isArray(form.pincode_rules?.serviceable_prefixes)
                        ? form.pincode_rules.serviceable_prefixes.join(', ')
                        : form.pincode_rules?.serviceable_prefixes || ''
                    }
                    onChange={(e) =>
                      updateForm({
                        ...form,
                        pincode_rules: {
                          ...(form.pincode_rules || {}),
                          serviceable_prefixes: e.target.value,
                        },
                      })
                    }
                    placeholder="e.g. 56, 40, 11"
                    className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                    Blocked Pincode Prefixes (comma separated)
                  </label>
                  <input
                    value={
                      Array.isArray(form.pincode_rules?.blocked_prefixes)
                        ? form.pincode_rules.blocked_prefixes.join(', ')
                        : form.pincode_rules?.blocked_prefixes || ''
                    }
                    onChange={(e) =>
                      updateForm({
                        ...form,
                        pincode_rules: {
                          ...(form.pincode_rules || {}),
                          blocked_prefixes: e.target.value,
                        },
                      })
                    }
                    placeholder="e.g. 799, 194"
                    className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Notifications & Webhook */}
        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <h2 className="text-base font-semibold">Email Notifications &amp; Webhook Endpoints</h2>
          <div className="flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.send_order_confirmation_email !== false}
                onChange={(e) =>
                  updateForm({ ...form, send_order_confirmation_email: e.target.checked })
                }
              />
              <span>Send order confirmation email automatically</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.send_payment_receipt_email !== false}
                onChange={(e) =>
                  updateForm({ ...form, send_payment_receipt_email: e.target.checked })
                }
              />
              <span>Send Razorpay payment receipt email on webhook capture</span>
            </label>
          </div>
          <div className="p-3.5 bg-[#F9F8F6] border border-[#E5E5E0] font-mono text-[11px] space-y-1">
            <p className="text-[#6B6B6B]">Production App URL &amp; Razorpay Webhook URL:</p>
            <p className="text-[#111111] break-all">
              Webhook: {buildAppUrl('/api/razorpay/webhook')}
            </p>
          </div>
        </section>

        {/* Payment Gateway Toggles */}
        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Payment Gateways</h2>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] px-2.5 py-1 border border-[#2D4A3E]/30 bg-[#2D4A3E]/5 text-[#2D4A3E]">
              Test Mode Ready
            </span>
          </div>
          <p className="text-[#6B6B6B]">
            Toggle checkout payment methods. Gateway credentials are configured securely in the
            deployment environment, while secret keys stay strictly server-side in{' '}
            <code className="font-mono text-[#111111]">/api/*</code>.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-[#F9F8F6] border border-[#E5E5E0] font-mono text-[11px]">
            <div>
              <span className="text-[#6B6B6B] block">Stripe Gateway:</span>
              <span className="text-[#111111]">
                {import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ? 'Configured (Test Mode)' : 'Not configured'}
              </span>
            </div>
            <div>
              <span className="text-[#6B6B6B] block">Razorpay Gateway:</span>
              <span className="text-[#111111]">
                {import.meta.env.VITE_RAZORPAY_KEY_ID ? 'Configured (Test Mode)' : 'Not configured'}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.enable_razorpay)}
                onChange={(e) => updateForm({ ...form, enable_razorpay: e.target.checked })}
              />
              <span className="font-medium">Razorpay (UPI / Cards / Netbanking)</span>
            </label>
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.enable_stripe)}
                onChange={(e) => updateForm({ ...form, enable_stripe: e.target.checked })}
              />
              <span className="font-medium">Stripe Checkout (Test Dashboard Sync)</span>
            </label>
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.enable_cod)}
                onChange={(e) => updateForm({ ...form, enable_cod: e.target.checked })}
              />
              <span className="font-medium">Cash on Delivery (COD)</span>
            </label>
          </div>
        </section>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="px-6 py-3 bg-[#111111] text-white font-mono uppercase tracking-[0.14em] hover:bg-[#2A2A2A] cursor-pointer"
          >
            Save Store Settings
          </button>
          {savedToast && (
            <span className="inline-flex items-center gap-1.5 text-[#2D4A3E] font-mono">
              <Check className="w-4 h-4" /> Settings saved
            </span>
          )}
        </div>
      </form>

      {/* Coupon Management */}
      <section className="bg-white border border-[#E5E5E0] p-6 space-y-5 text-xs">
        <h2 className="text-base font-semibold">Promotional Coupon Codes</h2>
        <form onSubmit={handleAddCoupon} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input
            required
            placeholder="CODE (e.g. KOVA15)"
            value={couponForm.code}
            onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
            className="px-3 py-2 font-mono uppercase border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
          />
          <select
            value={couponForm.type}
            onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value })}
            className="px-3 py-2 border border-[#E5E5E0] bg-white focus:outline-none focus:border-[#111111]"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="flat">Flat (INR)</option>
          </select>
          <input
            type="number"
            required
            placeholder="Value"
            value={couponForm.value}
            onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })}
            className="px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
          />
          <input
            type="number"
            placeholder="Min Order (INR)"
            value={couponForm.min_order_amount}
            onChange={(e) =>
              setCouponForm({ ...couponForm, min_order_amount: e.target.value })
            }
            className="px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#111111] text-white uppercase tracking-[0.12em] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Coupon
          </button>
        </form>

        <div className="divide-y divide-[#E5E5E0] border-t border-[#E5E5E0]">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="py-3 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <span className="font-mono font-semibold text-sm mr-3">{c.code}</span>
                <span className="text-[#6B6B6B]">
                  {c.type === 'percentage' ? `${c.value}% OFF` : `${formatINR(c.value)} OFF`} ·
                  Min order {formatINR(c.min_order_amount)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleCouponActive(c.id)}
                  className={`px-2.5 py-1 border font-mono text-[11px] cursor-pointer ${
                    c.is_active
                      ? 'border-[#2D4A3E] text-[#2D4A3E] bg-[#2D4A3E]/5'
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
      </section>
    </div>
  );
}

export default AdminSettings;
