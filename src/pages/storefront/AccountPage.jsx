import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  LogOut,
  Plus,
  Trash2,
  FileText,
  Shield,
  Info,
  MapPin,
  Package,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';
import { isSupabaseConfigured } from '../../lib/supabase';
import { formatINR, INDIAN_STATES } from '../../utils/commerce';
import { GstInvoiceModal } from '../../components/GstInvoiceModal';

export function AccountPage() {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const authError = useAuthStore((s) => s.authError);
  const authMessage = useAuthStore((s) => s.authMessage);
  const pendingConfirmationEmail = useAuthStore((s) => s.pendingConfirmationEmail);
  const resendCooldownUntil = useAuthStore((s) => s.resendCooldownUntil);
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const resendConfirmation = useAuthStore((s) => s.resendConfirmation);
  const clearPendingConfirmation = useAuthStore((s) => s.clearPendingConfirmation);
  const signUpLocalDemo = useAuthStore((s) => s.signUpLocalDemo);
  const clearError = useAuthStore((s) => s.clearError);
  const signOut = useAuthStore((s) => s.signOut);
  const switchDemoAccount = useAuthStore((s) => s.switchDemoAccount);
  const addAddress = useAuthStore((s) => s.addAddress);
  const removeAddress = useAuthStore((s) => s.removeAddress);

  const [cooldownLeft, setCooldownLeft] = useState(0);

  useEffect(() => {
    const update = () => {
      const diff = Math.max(0, Math.ceil((resendCooldownUntil - Date.now()) / 1000));
      setCooldownLeft(diff);
    };
    update();
    if (resendCooldownUntil <= Date.now()) return;
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [resendCooldownUntil]);

  const orders = useStoreData((s) => s.orders);
  const usersDirectory = useStoreData((s) => s.users);

  const [mode, setMode] = useState('signin');
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    line1: '',
    city: '',
    state: 'Karnataka',
    pincode: '',
    zone: 'Metro',
  });

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'signin') {
      await signIn({ email: form.email, password: form.password });
    } else {
      await signUp({
        email: form.email,
        password: form.password,
        fullName: form.fullName,
      });
    }
  };

  const handleAddAddress = (e) => {
    e.preventDefault();
    addAddress(addrForm);
    setShowAddrForm(false);
    setAddrForm({
      label: 'Home',
      line1: '',
      city: '',
      state: 'Karnataka',
      pincode: '',
      zone: 'Metro',
    });
  };

  const myOrders = user
    ? orders.filter(
        (o) =>
          o.user_id === user.id ||
          o.customer_email?.toLowerCase() === user.email?.toLowerCase()
      )
    : [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <div className="border-b border-[#E5E5E0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Client Portal
          </p>
          <h1 className="text-3xl font-semibold">Account &amp; Orders</h1>
        </div>
        {user && (
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#E5E5E0] bg-white text-xs font-mono uppercase tracking-[0.12em] hover:border-[#111111] cursor-pointer self-start sm:self-auto"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        )}
      </div>

      {/* Supabase Configuration Notice */}
      {!isSupabaseConfigured && (
        <div className="bg-white border border-[#E5E5E0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 text-xs">
            <Info className="w-4 h-4 text-[#6B6B6B] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-[#111111]">
                Running in Local Demo Mode
              </p>
              <p className="text-[#6B6B6B] mt-0.5">
                Database authentication is running locally. Use the quick RBAC switcher below to
                test Customer, Staff, and Admin journeys.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {usersDirectory.slice(0, 3).map((demoUser) => (
              <button
                key={demoUser.id}
                type="button"
                onClick={() => switchDemoAccount(demoUser)}
                className={`px-3 py-1.5 font-mono text-[11px] uppercase border cursor-pointer transition-colors ${
                  user?.id === demoUser.id
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-[#F9F8F6] border-[#E5E5E0] hover:border-[#111111]'
                }`}
              >
                {demoUser.role}
              </button>
            ))}
          </div>
        </div>
      )}

      {!user ? (
        <div className="max-w-md mx-auto bg-white border border-[#E5E5E0] p-8 space-y-6">
          <div className="flex border-b border-[#E5E5E0]">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                clearError();
              }}
              className={`flex-1 pb-3 text-xs font-mono uppercase tracking-[0.14em] border-b-2 cursor-pointer ${
                mode === 'signin'
                  ? 'border-[#111111] text-[#111111]'
                  : 'border-transparent text-[#6B6B6B]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                clearError();
              }}
              className={`flex-1 pb-3 text-xs font-mono uppercase tracking-[0.14em] border-b-2 cursor-pointer ${
                mode === 'signup'
                  ? 'border-[#111111] text-[#111111]'
                  : 'border-transparent text-[#6B6B6B]'
              }`}
            >
              Create Account
            </button>
          </div>

          {authMessage && (
            <div className="p-3 bg-[#2D4A3E]/8 border border-[#2D4A3E]/30 text-xs text-[#2D4A3E] flex items-start gap-2">
              <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authMessage}</span>
            </div>
          )}

          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700 space-y-2.5">
              <p>{authError}</p>
              <div className="flex flex-wrap gap-2">
                {pendingConfirmationEmail && (
                  <button
                    type="button"
                    disabled={loading || cooldownLeft > 0}
                    onClick={() => resendConfirmation(pendingConfirmationEmail)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2D4A3E] text-white font-mono text-[10px] uppercase tracking-[0.12em] disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    {cooldownLeft > 0
                      ? `Resend in ${cooldownLeft}s`
                      : 'Resend Confirmation Email'}
                  </button>
                )}
                {form.email?.trim() && (
                  <button
                    type="button"
                    onClick={() =>
                      signUpLocalDemo({ email: form.email, fullName: form.fullName })
                    }
                    className="px-3 py-1.5 bg-[#111111] text-white font-mono text-[10px] uppercase tracking-[0.12em] hover:bg-[#2A2A2A] cursor-pointer"
                  >
                    Continue in Local Test Mode ({form.email.trim()})
                  </button>
                )}
              </div>
            </div>
          )}

          {pendingConfirmationEmail && !authError && (
            <div className="p-4 bg-[#F9F8F6] border border-[#E5E5E0] space-y-3 text-xs">
              <div className="flex items-center gap-2 text-[#111111] font-medium">
                <MailCheck className="w-4 h-4 text-[#2D4A3E]" />
                <span>Verify your email to continue</span>
              </div>
              <p className="text-[#6B6B6B] leading-relaxed">
                We sent a confirmation link to{' '}
                <span className="font-mono text-[#111111] font-medium">
                  {pendingConfirmationEmail}
                </span>
                . Once confirmed, you&apos;ll be signed in automatically.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={loading || cooldownLeft > 0}
                  onClick={() => resendConfirmation(pendingConfirmationEmail)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#111111] text-white font-mono text-[10px] uppercase tracking-[0.12em] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  {cooldownLeft > 0 ? `Resend in ${cooldownLeft}s` : 'Resend Email'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearPendingConfirmation();
                    setMode('signin');
                  }}
                  className="px-3 py-2 border border-[#E5E5E0] bg-white font-mono text-[10px] uppercase tracking-[0.12em] hover:border-[#111111] cursor-pointer"
                >
                  Back to Sign In
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4 text-xs">
            {mode === 'signup' && (
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
              </div>
            )}
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Email Address
              </label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@domain.com"
                className="w-full px-3.5 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Password
              </label>
              <input
                required
                type="password"
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#111111] text-white font-mono uppercase tracking-[0.14em] hover:bg-[#2A2A2A] cursor-pointer"
            >
              {loading
                ? 'Authenticating...'
                : mode === 'signin'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>

          <div className="pt-3 border-t border-[#E5E5E0] flex items-center justify-between gap-2 text-[11px] font-mono text-[#6B6B6B]">
            <span>Testing without email limits?</span>
            <button
              type="button"
              onClick={() =>
                signUpLocalDemo({
                  email: form.email || 'guest@kova.studio',
                  fullName: form.fullName || 'KOVA Test Member',
                })
              }
              className="underline text-[#111111] hover:opacity-80 cursor-pointer"
            >
              Quick Local Sign-In
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile & Addresses */}
          <div className="space-y-6">
            <div className="bg-white border border-[#E5E5E0] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 border border-[#E5E5E0] bg-[#F9F8F6]">
                  Role: {user.role}
                </span>
                <Shield className="w-4 h-4 text-[#2D4A3E]" />
              </div>
              <h2 className="text-lg font-semibold">{user.full_name}</h2>
              <p className="text-xs text-[#6B6B6B]">{user.email}</p>

              {(user.role === 'admin' || user.role === 'staff') && (
                <div className="pt-3 border-t border-[#E5E5E0] flex flex-wrap gap-2">
                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      className="px-3 py-1.5 bg-[#111111] text-white font-mono text-[11px] uppercase tracking-[0.1em]"
                    >
                      Open Admin Panel
                    </Link>
                  )}
                  <Link
                    to="/staff"
                    className="px-3 py-1.5 border border-[#111111] font-mono text-[11px] uppercase tracking-[0.1em]"
                  >
                    Open Staff Panel
                  </Link>
                </div>
              )}
            </div>

            {/* Saved Addresses */}
            <div className="bg-white border border-[#E5E5E0] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Saved Addresses
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddrForm((v) => !v)}
                  className="inline-flex items-center gap-1 font-mono text-[11px] uppercase hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>

              {showAddrForm && (
                <form onSubmit={handleAddAddress} className="space-y-2.5 text-xs pt-2">
                  <input
                    required
                    placeholder="Label (Home / Studio)"
                    value={addrForm.label}
                    onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E5E5E0]"
                  />
                  <input
                    required
                    placeholder="Street Address"
                    value={addrForm.line1}
                    onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E5E5E0]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      placeholder="City"
                      value={addrForm.city}
                      onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E5E5E0]"
                    />
                    <input
                      required
                      placeholder="Pincode"
                      value={addrForm.pincode}
                      onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                      className="w-full px-3 py-2 font-mono border border-[#E5E5E0]"
                    />
                  </div>
                  <select
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E5E5E0] bg-white"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="w-full py-2 bg-[#111111] text-white font-mono uppercase tracking-[0.12em] cursor-pointer"
                  >
                    Save Address
                  </button>
                </form>
              )}

              <div className="space-y-3">
                {(user.addresses || []).map((addr) => (
                  <div
                    key={addr.id}
                    className="p-3.5 bg-[#F9F8F6] border border-[#E5E5E0] text-xs flex justify-between gap-3"
                  >
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                        {addr.label}
                      </p>
                      <p className="font-medium mt-0.5">{addr.line1}</p>
                      <p className="text-[#6B6B6B]">
                        {addr.city}, {addr.state} — {addr.pincode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAddress(addr.id)}
                      className="text-[#6B6B6B] hover:text-red-600 self-start cursor-pointer"
                      aria-label="Remove address"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {(!user.addresses || user.addresses.length === 0) && (
                  <p className="text-xs text-[#6B6B6B]">No saved addresses yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* Order History */}
          <div className="lg:col-span-2 bg-white border border-[#E5E5E0]">
            <div className="px-6 py-4 border-b border-[#E5E5E0] flex items-center gap-2">
              <Package className="w-4 h-4" />
              <h2 className="text-base font-semibold">Order History</h2>
            </div>

            {myOrders.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-[#6B6B6B]">You have not placed any orders yet.</p>
                <Link
                  to="/shop"
                  className="inline-block px-5 py-2.5 bg-[#111111] text-white text-xs font-mono uppercase tracking-[0.14em]"
                >
                  Browse Catalog
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#E5E5E0]">
                {myOrders.map((order) => (
                  <div key={order.id} className="p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-sm font-semibold">{order.order_number}</p>
                        <p className="font-mono text-[11px] text-[#6B6B6B]">
                          {new Date(order.created_at).toLocaleDateString('en-IN')} ·{' '}
                          {order.payment_method.toUpperCase()}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[11px] uppercase px-2.5 py-1 border border-[#E5E5E0] bg-[#F9F8F6]">
                          {order.status}
                        </span>
                        <span className="font-mono text-sm font-semibold">
                          {formatINR(order.total_amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[11px] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" /> Invoice
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-[#6B6B6B]">
                      {(order.items || []).map((item, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            {item.quantity}× {item.product_name} ({item.variant_name})
                          </span>
                          <span className="font-mono text-[#111111]">
                            {formatINR(item.line_total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {invoiceOrder && (
        <GstInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}
    </div>
  );
}

export default AccountPage;
