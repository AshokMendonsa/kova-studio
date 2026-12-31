import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
  Pencil,
  Check,
  KeyRound,
  Heart,
  Sliders,
  RotateCcw,
  Star,
  Building2,
  Clock,
  Truck,
  ChevronDown,
  Search,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';
import { useCartStore } from '../../stores/cartStore';
import { useUserPrefsStore } from '../../stores/userPrefsStore';
import { isSupabaseConfigured } from '../../lib/supabase';
import { formatINR, INDIAN_STATES } from '../../utils/commerce';
import { buildOrderWhatsAppUrl } from '../../utils/whatsapp';
import { GstInvoiceModal } from '../../components/GstInvoiceModal';
import {
  formatIndianPhoneE164,
  sanitizeDigits,
  sanitizeIndianPhoneInput,
  validateFullName,
  validateGstin,
  validateIndianPhone,
  validatePincode,
} from '../../utils/validation';
import { ProductCard } from '../../components/ProductCard';
import { AccountSettingsTab } from '../../components/AccountSettingsTab';

export function AccountPage() {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const authError = useAuthStore((s) => s.authError);
  const authMessage = useAuthStore((s) => s.authMessage);
  const pendingConfirmationEmail = useAuthStore((s) => s.pendingConfirmationEmail);
  const resendCooldownUntil = useAuthStore((s) => s.resendCooldownUntil);
  const recoveryMode = useAuthStore((s) => s.recoveryMode);

  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const signInWithOAuth = useAuthStore((s) => s.signInWithOAuth);
  const oauthProviders = useAuthStore((s) => s.oauthProviders);
  const loadOAuthProviders = useAuthStore((s) => s.loadOAuthProviders);
  const resendConfirmation = useAuthStore((s) => s.resendConfirmation);
  const clearPendingConfirmation = useAuthStore((s) => s.clearPendingConfirmation);
  const requestPasswordReset = useAuthStore((s) => s.requestPasswordReset);
  const updatePassword = useAuthStore((s) => s.updatePassword);
  const clearError = useAuthStore((s) => s.clearError);
  const signOut = useAuthStore((s) => s.signOut);
  const switchDemoAccount = useAuthStore((s) => s.switchDemoAccount);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const addAddress = useAuthStore((s) => s.addAddress);
  const removeAddress = useAuthStore((s) => s.removeAddress);
  const setDefaultAddress = useAuthStore((s) => s.setDefaultAddress);

  const orders = useStoreData((s) => s.orders);
  const products = useStoreData((s) => s.products);
  const usersDirectory = useStoreData((s) => s.users);
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);

  const prefs = useUserPrefsStore((s) => s.prefs);
  const savedIds = useUserPrefsStore((s) => s.savedIds);
  const recentIds = useUserPrefsStore((s) => s.recentIds);
  const clearSaved = useUserPrefsStore((s) => s.clearSaved);
  const updatePrefs = useUserPrefsStore((s) => s.updatePrefs);

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'orders';

  const setActiveTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    if (tabId === 'orders') {
      next.delete('tab');
    } else {
      next.set('tab', tabId);
    }
    setSearchParams(next);
  };

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup' | 'forgot'
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [newPassword, setNewPassword] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
  });
  const [profileNotice, setProfileNotice] = useState('');

  const [gstForm, setGstForm] = useState({
    companyName: prefs.companyName || '',
    gstin: prefs.gstin || '',
  });
  const [gstNotice, setGstNotice] = useState('');

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [showB2bForm, setShowB2bForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    line1: '',
    city: '',
    state: 'Karnataka',
    pincode: '',
    zone: 'Metro',
  });

  useEffect(() => {
    setProfileForm({
      full_name: user?.full_name || '',
      phone: user?.phone || '',
    });
  }, [user]);

  useEffect(() => {
    setGstForm({
      companyName: prefs.companyName || '',
      gstin: prefs.gstin || '',
    });
  }, [prefs.companyName, prefs.gstin]);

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

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'signin') {
      await signIn({ email: form.email, password: form.password });
    } else if (mode === 'signup') {
      await signUp({
        email: form.email,
        password: form.password,
        fullName: form.fullName,
      });
    } else if (mode === 'forgot') {
      await requestPasswordReset(form.email);
    }
  };

  const handlePasswordRecoverySubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) return;
    await updatePassword(newPassword);
    setNewPassword('');
  };

  const [addrNotice, setAddrNotice] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileNotice('');
    const nameRes = validateFullName(profileForm.full_name);
    if (!nameRes.valid) {
      setProfileNotice(nameRes.error);
      return;
    }
    const phoneRes = validateIndianPhone(profileForm.phone, { required: false });
    if (!phoneRes.valid) {
      setProfileNotice(phoneRes.error);
      return;
    }
    const res = await updateProfile({
      full_name: nameRes.value,
      phone: phoneRes.value ? formatIndianPhoneE164(phoneRes.value) : '',
    });
    if (res.ok) {
      setEditingProfile(false);
      setProfileNotice('Profile updated.');
      setTimeout(() => setProfileNotice(''), 2500);
    } else if (res.error) {
      setProfileNotice(res.error);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setAddrNotice('');
    const pinRes = validatePincode(addrForm.pincode, { required: true });
    if (!pinRes.valid) {
      setAddrNotice(pinRes.error);
      return;
    }
    await addAddress({
      ...addrForm,
      pincode: pinRes.value,
    });
    setShowAddrForm(false);
    setAddrNotice('');
    setAddrForm({
      label: 'Home',
      line1: '',
      city: '',
      state: 'Karnataka',
      pincode: '',
      zone: 'Metro',
    });
  };

  const handleSaveGstProfile = (e) => {
    e.preventDefault();
    const gstRes = validateGstin(gstForm.gstin, { required: false });
    if (!gstRes.valid) {
      setGstNotice(gstRes.error);
      return;
    }
    updatePrefs({
      companyName: gstForm.companyName.trim(),
      gstin: gstRes.value,
    });
    setGstNotice('B2B billing info saved.');
    setTimeout(() => setGstNotice(''), 2500);
  };

  const handleReorder = (order) => {
    let addedCount = 0;
    (order.items || []).forEach((item) => {
      const prod =
        products.find((p) => p.id === item.product_id) ||
        products.find((p) => p.name === item.product_name);
      if (!prod || Number(prod.stock) <= 0) return;
      const variant =
        (prod.variants || []).find((v) => v.name === item.variant_name) ||
        prod.variants?.[0] || {
          name: item.variant_name || 'Standard',
          hex: '#111111',
          sku_suffix: 'STD',
        };
      addItem(prod, variant, Number(item.quantity) || 1, prod.images?.[0]);
      addedCount += 1;
    });
    if (addedCount > 0) {
      openCart();
    }
  };

  const myOrders = user
    ? orders.filter(
        (o) =>
          o.user_id === user.id ||
          o.customer_email?.toLowerCase() === user.email?.toLowerCase()
      )
    : [];

  const savedProducts = savedIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);

  const recentProducts = recentIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);

  const totalSpent = myOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const deliveredCount = myOrders.filter((o) => String(o.status).toLowerCase() === 'delivered').length;
  const activeOrdersCount = myOrders.filter((o) =>
    ['pending', 'confirmed', 'processing', 'shipped'].includes(String(o.status).toLowerCase())
  ).length;
  const filteredMyOrders = myOrders.filter((o) => {
    const st = String(o.status || '').toLowerCase();
    const ps = String(o.payment_status || '').toLowerCase();
    if (orderStatusFilter === 'active' && !['pending', 'confirmed', 'processing', 'shipped'].includes(st)) return false;
    if (orderStatusFilter === 'delivered' && st !== 'delivered') return false;
    if (orderStatusFilter === 'refunded' && ps !== 'refunded' && st !== 'cancelled') return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(o.order_number || '').toLowerCase().includes(q) ||
      String(o.invoice_number || '').toLowerCase().includes(q) ||
      String(o.payment_reference || '').toLowerCase().includes(q) ||
      (o.items || []).some((it) => String(it.product_name || '').toLowerCase().includes(q))
    );
  });

  const getOrderBadgeClasses = (status) => {
    const s = String(status || '').toLowerCase();
    if (s === 'delivered') return 'border-[#2D4A3E]/40 bg-[#2D4A3E] text-white';
    if (s === 'confirmed' || s === 'processing') return 'border-[#2D4A3E]/30 bg-[#2D4A3E]/8 text-[#2D4A3E]';
    if (s === 'shipped') return 'border-amber-600/30 bg-amber-50 text-amber-800';
    if (s === 'cancelled' || s === 'refunded') return 'border-red-300 bg-red-50 text-red-700';
    return 'border-[#E5E5E0] bg-[#FAF9F6] text-[#6B6B6B]';
  };

  useEffect(() => {
    if (isSupabaseConfigured && !user) {
      loadOAuthProviders();
    }
  }, [user, loadOAuthProviders]);

  const msDisabled = Boolean(oauthProviders?.checked && oauthProviders.external?.azure === false);

  return (
    <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-6 sm:space-y-10">
      <div className="border-b border-[#E5E5E0] pb-5 sm:pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Client Portal
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Account, Orders &amp; Settings</h1>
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

      {/* Offline Demo Switcher (only shown when Supabase is NOT configured) */}
      {!isSupabaseConfigured && (
        <div className="bg-white border border-[#E5E5E0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 text-xs">
            <Info className="w-4 h-4 text-[#6B6B6B] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-[#111111]">Offline Demo Mode</p>
              <p className="text-[#6B6B6B] mt-0.5">
                Database authentication is not configured in this environment. Use the RBAC
                switcher to preview Customer, Staff, and Admin views.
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
        <div className="max-w-md mx-auto bg-white border border-[#E5E5E0] p-5 sm:p-8 space-y-6">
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
            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                    Password
                  </label>
                  {mode === 'signin' && isSupabaseConfigured && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        clearError();
                      }}
                      className="font-mono text-[10px] uppercase text-[#6B6B6B] hover:text-[#111111] underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#111111] text-white font-mono uppercase tracking-[0.14em] hover:bg-[#2A2A2A] cursor-pointer disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                ? 'Create Account'
                : 'Send Password Reset Link'}
            </button>
            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  clearError();
                }}
                className="w-full py-2.5 border border-[#E5E5E0] font-mono uppercase tracking-[0.12em] text-[#6B6B6B] hover:border-[#111111] cursor-pointer"
              >
                Back to Sign In
              </button>
            )}
          </form>

          {mode !== 'forgot' && (
            <div className="space-y-3 pt-1">
              <div className="relative flex items-center justify-center">
                <span className="h-[1px] bg-[#E5E5E0] w-full" />
                <span className="px-3 bg-white font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B] whitespace-nowrap">
                  Or Continue With
                </span>
                <span className="h-[1px] bg-[#E5E5E0] w-full" />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => signInWithOAuth('google')}
                  aria-label="Continue with Google"
                  title="Continue with Google"
                  className="inline-flex items-center justify-center h-11 border border-[#E5E5E0] bg-white hover:border-[#111111] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.02 21.18 7.21 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.02 14.03a7.17 7.17 0 0 1 0-4.06V6.83H1.01a11.98 11.98 0 0 0 0 10.34l4.01-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.79 0 3.4.62 4.67 1.82l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.02 2.82 1.01 6.83l4.01 3.14C6 6.94 8.75 4.75 12 4.75Z" />
                  </svg>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => signInWithOAuth('azure')}
                  aria-label="Continue with Outlook / Microsoft"
                  title={
                    msDisabled
                      ? 'Outlook / Microsoft sign-in (Coming Soon)'
                      : 'Continue with Outlook / Microsoft'
                  }
                  className={`inline-flex items-center justify-center h-11 border transition-colors cursor-pointer disabled:opacity-50 ${
                    msDisabled
                      ? 'border-[#E5E5E0] bg-[#F9F8F6] opacity-75 hover:opacity-100 hover:border-[#6B6B6B]'
                      : 'border-[#E5E5E0] bg-white hover:border-[#111111]'
                  }`}
                >
                  <svg className="w-5 h-5" viewBox="0 0 23 23" aria-hidden="true">
                    <path fill="#F35325" d="M1 1h10v10H1z" />
                    <path fill="#81BC06" d="M12 1h10v10H12z" />
                    <path fill="#05A6F0" d="M1 12h10v10H1z" />
                    <path fill="#FFBA08" d="M12 12h10v10H12z" />
                  </svg>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => signInWithOAuth('github')}
                  aria-label="Continue with GitHub"
                  title="Continue with GitHub"
                  className="inline-flex items-center justify-center h-11 border border-[#E5E5E0] bg-white hover:border-[#111111] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {savedProducts.length > 0 && (
            <div className="pt-4 border-t border-[#E5E5E0] flex items-center justify-between text-xs">
              <span className="text-[#6B6B6B]">
                {savedProducts.length} saved item(s) waiting in your browser.
              </span>
              <Link
                to="/shop"
                className="font-mono text-[10px] uppercase tracking-[0.12em] underline text-[#111111]"
              >
                View in Catalog →
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Password Recovery Banner when returning from email reset link */}
          {recoveryMode && (
            <form
              onSubmit={handlePasswordRecoverySubmit}
              className="bg-white border border-[#111111] p-6 space-y-4 text-xs"
            >
              <div className="flex items-center gap-2 font-mono uppercase tracking-[0.14em] text-[#2D4A3E]">
                <KeyRound className="w-4 h-4" /> Set New Password
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  required
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password (min 6 characters)"
                  className="flex-1 px-3.5 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 bg-[#111111] text-white font-mono uppercase tracking-[0.12em] cursor-pointer"
                >
                  Update Password
                </button>
              </div>
            </form>
          )}

          {authMessage && !recoveryMode && (
            <div className="p-3.5 bg-[#2D4A3E]/8 border border-[#2D4A3E]/30 text-xs text-[#2D4A3E] flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{authMessage}</span>
            </div>
          )}

          {/* Account Tab Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E0] pb-4">
            <div className="flex flex-nowrap overflow-x-auto no-scrollbar -mx-3.5 px-3.5 sm:mx-0 sm:px-0 sm:flex-wrap gap-2 w-full sm:w-auto">
              {[
                { id: 'orders', label: `Orders (${myOrders.length})`, icon: Package },
                { id: 'saved', label: `Saved & Recent (${savedProducts.length})`, icon: Heart },
                { id: 'addresses', label: 'Profile, Addresses & GST', icon: MapPin },
                { id: 'settings', label: 'Settings & Security', icon: Sliders },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.12em] border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white border-[#E5E5E0] text-[#6B6B6B] hover:border-[#111111] hover:text-[#111111]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {myOrders.length > 0 && (
              <p className="font-mono text-[11px] text-[#6B6B6B]">
                Lifetime Spend:{' '}
                <span className="text-[#111111] font-semibold">{formatINR(totalSpent)}</span>
              </p>
            )}
          </div>

          {activeTab === 'orders' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Compact Profile Summary */}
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
                  {user.phone && (
                    <p className="font-mono text-[11px] text-[#6B6B6B]">{user.phone}</p>
                  )}
                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('addresses')}
                      className="px-3 py-1.5 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[10px] uppercase tracking-[0.1em] cursor-pointer"
                    >
                      Edit Profile &amp; Addresses
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="px-3 py-1.5 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[10px] uppercase tracking-[0.1em] cursor-pointer"
                    >
                      Preferences
                    </button>
                  </div>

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
              </div>

              {/* Order History + Quick Reorder (Redesigned) */}
              <div className="lg:col-span-2 space-y-4">
                {/* Summary KPI Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white border border-[#E5E5E0] p-3.5">
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                      Total Orders
                    </p>
                    <p className="font-mono text-xl font-semibold mt-1">{myOrders.length}</p>
                  </div>
                  <div className="bg-white border border-[#E5E5E0] p-3.5">
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                      In Progress
                    </p>
                    <p className="font-mono text-xl font-semibold mt-1">{activeOrdersCount}</p>
                  </div>
                  <div className="bg-white border border-[#E5E5E0] p-3.5">
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                      Delivered
                    </p>
                    <p className="font-mono text-xl font-semibold text-[#2D4A3E] mt-1">
                      {deliveredCount}
                    </p>
                  </div>
                  <div className="bg-white border border-[#E5E5E0] p-3.5">
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                      Total Spent
                    </p>
                    <p className="font-mono text-lg sm:text-xl font-semibold mt-1">
                      {formatINR(totalSpent)}
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-[#E5E5E0]">
                  {/* Header + Search + Status Filter */}
                  <div className="p-4 sm:p-5 border-b border-[#E5E5E0] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-[#2D4A3E]" />
                        <h2 className="text-base font-semibold">Order History</h2>
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                        Showing {filteredMyOrders.length} of {myOrders.length}
                      </span>
                    </div>

                    {myOrders.length > 0 && (
                      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
                        <div className="relative flex-1 max-w-sm">
                          <Search className="w-3.5 h-3.5 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={orderSearch}
                            onChange={(e) => setOrderSearch(e.target.value)}
                            placeholder="Search order #, item, or payment ID..."
                            className="w-full pl-8 pr-3 py-2 text-xs border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { id: 'all', label: 'All' },
                            { id: 'active', label: 'Active' },
                            { id: 'delivered', label: 'Delivered' },
                            { id: 'refunded', label: 'Refund / Cancel' },
                          ].map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setOrderStatusFilter(f.id)}
                              className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] border cursor-pointer transition-colors ${
                                orderStatusFilter === f.id
                                  ? 'bg-[#111111] text-white border-[#111111]'
                                  : 'bg-[#FAF9F6] text-[#6B6B6B] border-[#E5E5E0] hover:border-[#111111]'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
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
                  ) : filteredMyOrders.length === 0 ? (
                    <div className="p-10 text-center space-y-2">
                      <p className="text-sm text-[#6B6B6B]">No orders match your filter.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setOrderSearch('');
                          setOrderStatusFilter('all');
                        }}
                        className="font-mono text-[11px] underline text-[#111111] cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E5E5E0]">
                      {filteredMyOrders.map((order) => {
                        const isExpanded = expandedOrderId === order.id;
                        const payStatus = String(order.payment_status || 'paid').toLowerCase();
                        return (
                          <div key={order.id} className="p-4 sm:p-6 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-mono text-sm font-semibold text-[#111111]">
                                    {order.order_number}
                                  </p>
                                  <span
                                    className={`inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] px-2 py-0.5 border ${getOrderBadgeClasses(
                                      order.status
                                    )}`}
                                  >
                                    {String(order.status).toLowerCase() === 'cancelled' ? (
                                      <AlertCircle className="w-3 h-3" />
                                    ) : (
                                      <CheckCircle2 className="w-3 h-3" />
                                    )}
                                    {order.status}
                                  </span>
                                  <span
                                    className={`font-mono text-[9px] uppercase tracking-[0.1em] px-1.5 py-0.5 border ${
                                      payStatus === 'refunded'
                                        ? 'border-red-300 bg-red-50 text-red-700'
                                        : payStatus === 'paid'
                                        ? 'border-[#2D4A3E]/25 bg-[#2D4A3E]/8 text-[#2D4A3E]'
                                        : 'border-amber-600/30 bg-amber-50 text-amber-800'
                                    }`}
                                  >
                                    {payStatus}
                                  </span>
                                </div>
                                <p className="font-mono text-[11px] text-[#6B6B6B]">
                                  {new Date(order.created_at).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })}{' '}
                                  · {String(order.payment_method || '').toUpperCase()}
                                  {order.shipping_address?.city
                                    ? ` · ${order.shipping_address.city}`
                                    : ''}
                                </p>
                              </div>

                              <div className="sm:text-right shrink-0">
                                <p className="font-mono text-base font-semibold text-[#111111]">
                                  {formatINR(order.total_amount)}
                                </p>
                                {order.refunded_amount > 0 && (
                                  <p className="font-mono text-[10px] text-red-700">
                                    Refunded: {formatINR(order.refunded_amount)}
                                  </p>
                                )}
                              </div>
                            </div>

                            {(order.dispatch_status || order.tracking_number) && (
                              <div className="px-3.5 py-2 bg-[#FAF9F6] border border-[#E5E5E0] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                                <span className="text-[#6B6B6B] uppercase">
                                  Dispatch:{' '}
                                  <strong className="text-[#111111]">
                                    {String(order.dispatch_status || 'unfulfilled').replace(/_/g, ' ')}
                                  </strong>
                                </span>
                                {order.tracking_number && (
                                  <span className="text-[#2D4A3E]">
                                    {order.courier_name ? `${order.courier_name} · ` : ''}AWB{' '}
                                    {order.tracking_number}
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="space-y-2.5 text-xs">
                              {(order.items || []).length === 0 ? (
                                <p className="font-mono text-[11px] text-[#6B6B6B]">
                                  Order recorded ({order.invoice_number || order.order_number}).
                                </p>
                              ) : (
                                (order.items || []).map((item, idx) => {
                                  const matchedProd = products.find(
                                    (p) =>
                                      p.id === item.product_id ||
                                      p.sku === item.sku ||
                                      p.name === item.product_name
                                  );
                                  const thumb = matchedProd?.images?.[0] || item.image || '';
                                  return (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between gap-3 p-2.5 border border-[#E5E5E0] bg-[#FAF9F6]/60"
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        {thumb && (
                                          <img
                                            src={thumb}
                                            alt={item.product_name}
                                            loading="lazy"
                                            className="w-12 h-14 object-cover border border-[#E5E5E0] shrink-0 bg-[#F9F8F6]"
                                          />
                                        )}
                                        <div className="min-w-0">
                                          <p className="text-[#111111] font-medium truncate">
                                            {item.quantity}× {item.product_name}
                                          </p>
                                          <p className="font-mono text-[10px] text-[#6B6B6B] mt-0.5">
                                            {item.variant_name || 'Standard'}
                                            {item.hsn_code ? ` · HSN ${item.hsn_code}` : ''}
                                          </p>
                                        </div>
                                      </div>
                                      <span className="font-mono font-medium shrink-0 text-[#111111]">
                                        {formatINR(
                                          item.line_total ?? Number(item.unit_price || 0) * Number(item.quantity || 1)
                                        )}
                                      </span>
                                    </div>
                                  );
                                })
                              )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5E5E0]">
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  to={`/track-order?order=${encodeURIComponent(order.order_number)}`}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#111111] text-white font-mono text-[10px] uppercase tracking-[0.1em] hover:bg-[#2A2A2A] transition-colors"
                                >
                                  <Truck className="w-3.5 h-3.5" /> Track
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setInvoiceOrder(order)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[10px] uppercase tracking-[0.1em] cursor-pointer"
                                >
                                  <FileText className="w-3.5 h-3.5" /> Invoice
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReorder(order)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[10px] uppercase tracking-[0.1em] cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" /> Reorder
                                </button>
                                <a
                                  href={buildOrderWhatsAppUrl(order, { toCustomer: false })}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#2D4A3E]/40 text-[#2D4A3E] hover:bg-[#2D4A3E] hover:text-white font-mono text-[10px] uppercase tracking-[0.1em] transition-colors"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" /> Share
                                </a>
                              </div>

                              <button
                                type="button"
                                onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6B6B] hover:text-[#111111] cursor-pointer"
                              >
                                {isExpanded ? 'Hide Details' : 'Details'}
                                <ChevronDown
                                  className={`w-3.5 h-3.5 transition-transform ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                            </div>

                            {isExpanded && (
                              <div className="p-3.5 bg-[#FAF9F6] border border-[#E5E5E0] grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px]">
                                <div className="space-y-1">
                                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                                    Delivery Address
                                  </p>
                                  <p className="text-[#111111]">
                                    {order.customer_name}
                                    {order.customer_phone ? ` · ${order.customer_phone}` : ''}
                                  </p>
                                  <p className="text-[#6B6B6B]">
                                    {order.shipping_address?.line1}, {order.shipping_address?.city},{' '}
                                    {order.shipping_address?.state} —{' '}
                                    {order.shipping_address?.pincode}
                                  </p>
                                </div>
                                <div className="space-y-1 font-mono">
                                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                                    Billing &amp; Reference
                                  </p>
                                  <p className="text-[#111111]">
                                    Invoice: {order.invoice_number || '—'}
                                  </p>
                                  <p className="text-[#6B6B6B]">
                                    Payment Ref: {order.payment_reference || '—'}
                                  </p>
                                  <p className="text-[#6B6B6B]">
                                    Tax:{' '}
                                    {order.tax_type === 'CGST_SGST'
                                      ? `CGST ${formatINR(order.cgst_amount)} + SGST ${formatINR(
                                          order.sgst_amount
                                        )}`
                                      : `IGST ${formatINR(order.igst_amount)}`}
                                  </p>
                                  {order.discount_amount > 0 && (
                                    <p className="text-[#2D4A3E]">
                                      Discount ({order.coupon_code || 'PROMO'}): -
                                      {formatINR(order.discount_amount)}
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="space-y-8">
              <div className="bg-white border border-[#E5E5E0] p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-4">
                  <div className="flex items-center gap-2">
                    <Heart className="w-4 h-4" />
                    <h2 className="text-base font-semibold">Saved Objects ({savedProducts.length})</h2>
                  </div>
                  {savedProducts.length > 0 && (
                    <button
                      type="button"
                      onClick={clearSaved}
                      className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6B6B6B] hover:text-red-600 cursor-pointer"
                    >
                      Clear Wishlist
                    </button>
                  )}
                </div>

                {savedProducts.length === 0 ? (
                  <div className="py-10 text-center space-y-3">
                    <p className="text-sm text-[#6B6B6B]">
                      Bookmark objects across the catalog to build your shortlist.
                    </p>
                    <Link
                      to="/shop"
                      className="inline-block px-5 py-2.5 bg-[#111111] text-white text-xs font-mono uppercase tracking-[0.14em]"
                    >
                      Explore Catalog
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                    {savedProducts.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                )}
              </div>

              {recentProducts.length > 0 && (
                <div className="bg-white border border-[#E5E5E0] p-4 sm:p-6 space-y-5">
                  <div className="flex items-center gap-2 border-b border-[#E5E5E0] pb-4">
                    <Clock className="w-4 h-4" />
                    <h2 className="text-base font-semibold">Recently Viewed</h2>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                    {recentProducts.slice(0, 4).map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="space-y-6">
                <div className="bg-white border border-[#E5E5E0] p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 border border-[#E5E5E0] bg-[#F9F8F6]">
                      Profile Contact
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingProfile((v) => !v)}
                      className="p-1 border border-[#E5E5E0] hover:border-[#111111] cursor-pointer"
                      title="Edit profile"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {editingProfile ? (
                    <form onSubmit={handleSaveProfile} className="space-y-2.5 text-xs pt-1">
                      <input
                        required
                        value={profileForm.full_name}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, full_name: e.target.value })
                        }
                        placeholder="Full Name"
                        className="w-full px-3 py-2 border border-[#E5E5E0]"
                      />
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={sanitizeIndianPhoneInput(profileForm.phone)}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            phone: sanitizeIndianPhoneInput(e.target.value),
                          })
                        }
                        placeholder="10-digit mobile (9845011223)"
                        className="w-full px-3 py-2 font-mono border border-[#E5E5E0]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="flex-1 py-2 bg-[#111111] text-white font-mono uppercase text-[10px] tracking-[0.12em] cursor-pointer"
                        >
                          Save Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingProfile(false)}
                          className="px-3 py-2 border border-[#E5E5E0] font-mono uppercase text-[10px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <h2 className="text-lg font-semibold">{user.full_name}</h2>
                      <p className="text-xs text-[#6B6B6B]">{user.email}</p>
                      {user.phone && (
                        <p className="font-mono text-[11px] text-[#6B6B6B]">{user.phone}</p>
                      )}
                      {profileNotice && (
                        <p className="font-mono text-[11px] text-[#2D4A3E]">{profileNotice}</p>
                      )}
                    </>
                  )}
                </div>

                {/* Optional B2B / GST Billing Profile (Collapsed by default) */}
                <div className="bg-white border border-[#E5E5E0] text-xs">
                  <button
                    type="button"
                    onClick={() => setShowB2bForm((v) => !v)}
                    aria-expanded={showB2bForm}
                    className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FAF9F6] transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="text-sm font-semibold flex items-center gap-2 text-[#111111]">
                        <Building2 className="w-4 h-4 shrink-0 text-[#6B6B6B]" />
                        <span>Business / GST Invoice</span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.1em] px-1.5 py-0.5 border border-[#E5E5E0] text-[#6B6B6B] font-normal">
                          {prefs.gstin ? prefs.gstin : 'Optional'}
                        </span>
                      </span>
                      <p className="text-[11px] text-[#6B6B6B] mt-1">
                        Only for business buyers claiming GST input tax credit.
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#6B6B6B] shrink-0 transition-transform ${
                        showB2bForm ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showB2bForm && (
                    <form
                      onSubmit={handleSaveGstProfile}
                      className="px-4 sm:px-5 pb-5 pt-3 border-t border-[#E5E5E0] space-y-3"
                    >
                      {gstNotice && (
                        <p
                          className={`font-mono text-[10px] ${
                            /invalid|must be|enter/i.test(gstNotice)
                              ? 'text-red-700'
                              : 'text-[#2D4A3E]'
                          }`}
                        >
                          {gstNotice}
                        </p>
                      )}
                      <input
                        value={gstForm.companyName}
                        onChange={(e) => setGstForm({ ...gstForm, companyName: e.target.value })}
                        placeholder="Company / Studio Legal Name"
                        className="w-full px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                      />
                      <input
                        value={gstForm.gstin}
                        onChange={(e) =>
                          setGstForm({
                            ...gstForm,
                            gstin: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15),
                          })
                        }
                        placeholder="15-Digit GSTIN (e.g. 29ABCDE1234F1Z5)"
                        maxLength={15}
                        className="w-full px-3 py-2 font-mono uppercase border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                      />
                      <button
                        type="submit"
                        className="w-full py-2.5 bg-[#111111] text-white font-mono text-[10px] uppercase tracking-[0.12em] hover:bg-[#2A2A2A] cursor-pointer"
                      >
                        Save Business Info
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Saved Addresses */}
              <div className="lg:col-span-2 bg-white border border-[#E5E5E0] p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-4">
                  <h3 className="text-base font-semibold flex items-center gap-2">
                    <MapPin className="w-4 h-4" /> Saved Shipping Addresses
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddrForm((v) => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[11px] uppercase cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Address
                  </button>
                </div>

                {showAddrForm && (
                  <form onSubmit={handleAddAddress} className="space-y-3 text-xs p-4 bg-[#F9F8F6] border border-[#E5E5E0]">
                    {addrNotice && (
                      <p className="font-mono text-[11px] text-red-700">{addrNotice}</p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        required
                        placeholder="Label (Home / Studio)"
                        value={addrForm.label}
                        onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-[#E5E5E0]"
                      />
                      <input
                        required
                        placeholder="Street Address"
                        value={addrForm.line1}
                        onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-[#E5E5E0]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        required
                        placeholder="City"
                        value={addrForm.city}
                        onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-[#E5E5E0]"
                      />
                      <input
                        required
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="6-digit Pincode"
                        value={addrForm.pincode}
                        onChange={(e) => {
                          setAddrForm({
                            ...addrForm,
                            pincode: sanitizeDigits(e.target.value, 6),
                          });
                          if (addrNotice) setAddrNotice('');
                        }}
                        className="w-full px-3 py-2 font-mono bg-white border border-[#E5E5E0]"
                      />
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
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-[#111111] text-white font-mono uppercase tracking-[0.12em] cursor-pointer"
                    >
                      Save Address
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(user.addresses || []).map((addr, idx) => (
                    <div
                      key={addr.id}
                      className="p-4 bg-[#F9F8F6] border border-[#E5E5E0] text-xs flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                            {addr.label}
                          </span>
                          {idx === 0 && (
                            <span className="font-mono text-[9px] uppercase tracking-[0.12em] px-1.5 py-0.5 bg-[#2D4A3E] text-white">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="font-medium mt-1.5">{addr.line1}</p>
                        <p className="text-[#6B6B6B] mt-0.5">
                          {addr.city}, {addr.state} — {addr.pincode}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#E5E5E0]">
                        {idx > 0 ? (
                          <button
                            type="button"
                            onClick={() => setDefaultAddress(addr.id)}
                            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#111111] hover:underline cursor-pointer"
                          >
                            <Star className="w-3 h-3" /> Set Default
                          </button>
                        ) : (
                          <span className="font-mono text-[10px] text-[#6B6B6B]">Primary checkout address</span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeAddress(addr.id)}
                          className="text-[#6B6B6B] hover:text-red-600 cursor-pointer"
                          aria-label="Remove address"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {(!user.addresses || user.addresses.length === 0) && (
                    <p className="text-xs text-[#6B6B6B]">No saved addresses yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <AccountSettingsTab
              user={user}
              myOrders={myOrders}
              loading={loading}
              updatePassword={updatePassword}
              signOut={signOut}
            />
          )}
        </div>
      )}

      {invoiceOrder && (
        <GstInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}
    </div>
  );
}

export default AccountPage;
