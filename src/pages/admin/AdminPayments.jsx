import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  RefreshCw,
  Search,
  FileText,
  Download,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  Settings,
  Mail,
} from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { formatINR } from '../../utils/commerce';
import { GstInvoiceModal } from '../../components/GstInvoiceModal';
import { getSupabaseAccessToken, fetchAdminLedgersFromSupabase } from '../../lib/supabaseSync';

const PAYMENT_TABS = [
  { id: 'all', label: 'All Payments' },
  { id: 'razorpay_live', label: 'Razorpay Live Ledger & Refunds' },
  { id: 'stripe_live', label: 'Stripe Live Ledger' },
  { id: 'gateways', label: 'By Payment Method' },
];

const METHOD_FILTERS = [
  { id: 'all', label: 'All Methods' },
  { id: 'stripe', label: 'Stripe' },
  { id: 'upi', label: 'UPI' },
  { id: 'razorpay', label: 'Razorpay' },
  { id: 'card', label: 'Card' },
  { id: 'netbanking', label: 'Netbanking' },
  { id: 'wallet', label: 'Wallet' },
  { id: 'emi', label: 'EMI' },
  { id: 'cod', label: 'COD' },
];

const STATUS_FILTERS = ['all', 'paid', 'pending', 'failed', 'refunded'];

function formatCurrencyMinor(minorAmount, currency = 'inr') {
  const major = Number(minorAmount || 0) / 100;
  try {
    return new Intl.NumberFormat(currency.toLowerCase() === 'inr' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currency.toUpperCase()} ${major.toFixed(2)}`;
  }
}

function formatDateTime(isoOrUnix, isUnix = false) {
  if (!isoOrUnix) return '—';
  const dt = new Date(isUnix ? isoOrUnix * 1000 : isoOrUnix);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function StatusBadge({ status }) {
  const s = String(status || '').toLowerCase();
  const isSuccess = s === 'paid' || s === 'succeeded' || s === 'complete';
  const isPending = s === 'pending' || s === 'open' || s === 'unpaid' || s === 'processing';
  const classes = isSuccess
    ? 'border-[#2D4A3E]/30 bg-[#2D4A3E]/8 text-[#2D4A3E]'
    : isPending
    ? 'border-amber-600/30 bg-amber-50 text-amber-800'
    : 'border-red-300 bg-red-50 text-red-700';

  return (
    <span
      className={`inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 border ${classes}`}
    >
      {isSuccess ? (
        <CheckCircle2 className="w-3 h-3" />
      ) : isPending ? (
        <Clock className="w-3 h-3" />
      ) : (
        <AlertCircle className="w-3 h-3" />
      )}
      {status || 'unknown'}
    </span>
  );
}

export function AdminPayments() {
  const orders = useStoreData((s) => s.orders) || [];
  const storeSettings = useStoreData((s) => s.storeSettings);
  const applyOrderRefundLocally = useStoreData((s) => s.applyOrderRefundLocally);

  const [activeTab, setActiveTab] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  const [stripeData, setStripeData] = useState(null);
  const [stripeLoading, setStripeLoading] = useState(false);
  const [stripeError, setStripeError] = useState('');

  const [rzpData, setRzpData] = useState(null);
  const [rzpLoading, setRzpLoading] = useState(false);
  const [rzpError, setRzpError] = useState('');
  const [dbLedgers, setDbLedgers] = useState(null);
  const [actionNotice, setActionNotice] = useState('');
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('Customer refund requested');
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [refundModalError, setRefundModalError] = useState('');

  const [testEmailTo, setTestEmailTo] = useState('');
  const [emailTestBusy, setEmailTestBusy] = useState('');
  const [emailTestNotice, setEmailTestNotice] = useState('');

  const handleSendTestEmail = async (type = 'all') => {
    const recipient = String(testEmailTo || storeSettings.support_email || '').trim();
    if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipient)) {
      setEmailTestNotice('Enter a valid recipient email address first.');
      return;
    }
    setEmailTestBusy(type);
    setEmailTestNotice('');
    try {
      const token = await getSupabaseAccessToken();
      const resp = await fetch('/api/orders/send-test-suite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ to: recipient, type }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        const failed = Object.entries(data.results || {})
          .filter(([, r]) => !r?.ok)
          .map(([k, r]) => `${k}: ${r?.error || 'failed'}`)
          .join('; ');
        throw new Error(failed || data.error || 'Email delivery failed.');
      }
      setEmailTestNotice(
        `Sent ${data.sent}/${data.total} email${data.total === 1 ? '' : 's'} (${type.toUpperCase()}) to ${recipient}.`
      );
    } catch (err) {
      setEmailTestNotice(`Email error: ${err.message}`);
    } finally {
      setEmailTestBusy('');
    }
  };

  const fetchRazorpayLedger = useCallback(async () => {
    setRzpLoading(true);
    setRzpError('');
    try {
      const token = await getSupabaseAccessToken();
      const resp = await fetch('/api/razorpay/transactions', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Unable to load Razorpay live transactions.');
      }
      setRzpData(data);
    } catch (err) {
      setRzpError(err?.message || 'Razorpay ledger API unavailable.');
    } finally {
      setRzpLoading(false);
    }
  }, []);

  const handleReconcileOrder = async ({ paymentId, razorpayOrderId, orderNumber }) => {
    setActionNotice('');
    try {
      const token = await getSupabaseAccessToken();
      const resp = await fetch('/api/razorpay/reconcile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ paymentId, razorpayOrderId, orderNumber }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Reconciliation failed.');
      setActionNotice(
        data.reconciled
          ? `Reconciled ${orderNumber || paymentId} as PAID.`
          : `Razorpay status checked: ${data.status}.`
      );
      fetchRazorpayLedger();
    } catch (err) {
      setActionNotice(`Reconcile error: ${err.message}`);
    }
  };

  const handleSubmitRefund = async (e) => {
    e.preventDefault();
    if (!refundTarget?.paymentId) return;
    setRefundModalError('');
    const maxAmt = Number(refundTarget.maxInr || 0);
    const parsedAmt = refundAmount.trim() === '' ? undefined : Number(refundAmount);
    if (parsedAmt !== undefined && (!Number.isFinite(parsedAmt) || parsedAmt < 1 || parsedAmt > maxAmt)) {
      setRefundModalError(`Enter an amount between ₹1 and ${formatINR(maxAmt)} (or leave blank for full refund).`);
      return;
    }
    setRefundSubmitting(true);
    setActionNotice('');
    try {
      const token = await getSupabaseAccessToken();
      const resp = await fetch('/api/razorpay/refund', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          paymentId: refundTarget.paymentId,
          amountInr: parsedAmt,
          reason: refundReason.trim() || 'Customer refund requested',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Refund failed.');
      if (refundTarget.orderNumber) {
        applyOrderRefundLocally(
          refundTarget.orderNumber,
          data.totalRefundedInr,
          data.isFullRefund
        );
      }
      const mailNote = data.email_sent
        ? ` · Refund email sent to ${data.customer_email}`
        : data.email_error
        ? ` · Email failed: ${data.email_error}`
        : '';
      setActionNotice(
        `Refund processed (${data.refund?.id || 'Success'}) — INR ${data.refundedAmountInr ?? data.totalRefundedInr}${mailNote}.`
      );
      setRefundTarget(null);
      setRefundAmount('');
      setRefundModalError('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      fetchRazorpayLedger();
    } catch (err) {
      setRefundModalError(err.message || 'Refund failed.');
      setActionNotice(`Refund error: ${err.message}`);
    } finally {
      setRefundSubmitting(false);
    }
  };

  const fetchStripeLedger = useCallback(async () => {
    setStripeLoading(true);
    setStripeError('');
    try {
      const token = await getSupabaseAccessToken();
      const resp = await fetch('/api/stripe/transactions', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Unable to load Stripe transactions.');
      }
      setStripeData(data);
    } catch (err) {
      setStripeError(
        err?.message ||
          'Stripe API route unavailable. Restart npm run dev if you just updated /api.'
      );
    } finally {
      setStripeLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStripeLedger();
    fetchAdminLedgersFromSupabase().then((res) => {
      if (res) setDbLedgers(res);
    });
  }, [fetchStripeLedger]);

  const metrics = useMemo(() => {
    const paidOrders = orders.filter((o) => o.payment_status === 'paid');
    const pendingOrders = orders.filter((o) => o.payment_status === 'pending');
    const totalSettled = paidOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const pendingVolume = pendingOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const stripeOrUpiVolume = paidOrders
      .filter((o) => o.payment_method === 'stripe' || o.payment_method === 'upi')
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);

    return {
      totalCount: orders.length,
      paidCount: paidOrders.length,
      totalSettled,
      pendingCount: pendingOrders.length,
      pendingVolume,
      stripeOrUpiVolume,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (methodFilter !== 'all' && o.payment_method !== methodFilter) return false;
      if (statusFilter !== 'all' && o.payment_status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.order_number?.toLowerCase().includes(q) ||
        o.invoice_number?.toLowerCase().includes(q) ||
        o.customer_name?.toLowerCase().includes(q) ||
        o.customer_email?.toLowerCase().includes(q) ||
        o.payment_reference?.toLowerCase().includes(q) ||
        o.payment_channel?.toLowerCase().includes(q)
      );
    });
  }, [orders, methodFilter, statusFilter, search]);

  const gatewayBreakdown = useMemo(() => {
    const map = {};
    for (const m of METHOD_FILTERS.filter((f) => f.id !== 'all')) {
      map[m.id] = { id: m.id, label: m.label, count: 0, paidCount: 0, volume: 0 };
    }
    for (const o of orders) {
      const key = o.payment_method || 'other';
      if (!map[key]) {
        map[key] = { id: key, label: key.toUpperCase(), count: 0, paidCount: 0, volume: 0 };
      }
      map[key].count += 1;
      if (o.payment_status === 'paid') {
        map[key].paidCount += 1;
        map[key].volume += Number(o.total_amount || 0);
      }
    }
    return Object.values(map).sort((a, b) => b.volume - a.volume || b.count - a.count);
  }, [orders]);

  const exportTransactionsCsv = () => {
    const headers = [
      'Order Number',
      'Invoice Number',
      'Date',
      'Customer',
      'Email',
      'Method',
      'Channel',
      'Payment Status',
      'Payment Reference',
      'Tax Type',
      'Total INR',
    ];
    const rows = filteredOrders.map((o) => [
      o.order_number,
      o.invoice_number,
      o.created_at,
      o.customer_name,
      o.customer_email,
      o.payment_method,
      o.payment_channel || '',
      o.payment_status,
      o.payment_reference || '',
      o.tax_type,
      o.total_amount,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kova-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stripeBalanceSummary = useMemo(() => {
    const avail = stripeData?.balance?.available?.[0];
    const pend = stripeData?.balance?.pending?.[0];
    if (!avail && !pend) return null;
    return {
      available: formatCurrencyMinor(avail?.amount || 0, avail?.currency || 'usd'),
      pending: formatCurrencyMinor(pend?.amount || 0, pend?.currency || 'usd'),
    };
  }, [stripeData]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Payment Ledger &amp; Gateway Sync
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Payments &amp; Transactions</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('razorpay_live');
              fetchRazorpayLedger();
            }}
            disabled={rzpLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E5E5E0] bg-white text-xs font-mono uppercase tracking-[0.12em] hover:border-[#111111] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${rzpLoading ? 'animate-spin' : ''}`} />
            Sync Razorpay
          </button>
          <button
            type="button"
            onClick={fetchStripeLedger}
            disabled={stripeLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E5E5E0] bg-white text-xs font-mono uppercase tracking-[0.12em] hover:border-[#111111] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${stripeLoading ? 'animate-spin' : ''}`} />
            Sync Stripe
          </button>
          <button
            type="button"
            onClick={exportTransactionsCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E5E5E0] bg-white text-xs font-mono uppercase tracking-[0.12em] hover:border-[#111111] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <Link
            to="/admin/settings"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#111111] text-white text-xs font-mono uppercase tracking-[0.12em] hover:bg-[#2A2A2A]"
          >
            <Settings className="w-3.5 h-3.5" /> Gateways
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E5E0] p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
            Settled Store Volume
          </p>
          <p className="text-2xl font-mono font-semibold mt-2">
            {formatINR(metrics.totalSettled)}
          </p>
          <p className="text-[11px] text-[#2D4A3E] font-mono mt-1">
            {metrics.paidCount} of {metrics.totalCount} orders paid
          </p>
        </div>

        <div className="bg-white border border-[#E5E5E0] p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
            Stripe &amp; UPI Volume
          </p>
          <p className="text-2xl font-mono font-semibold mt-2">
            {formatINR(metrics.stripeOrUpiVolume)}
          </p>
          <p className="text-[11px] text-[#6B6B6B] font-mono mt-1">
            Stripe Checkout + UPI settled
          </p>
        </div>

        <div className="bg-white border border-[#E5E5E0] p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
            Pending / COD Collection
          </p>
          <p className="text-2xl font-mono font-semibold mt-2">
            {formatINR(metrics.pendingVolume)}
          </p>
          <p className="text-[11px] text-[#6B6B6B] font-mono mt-1">
            {metrics.pendingCount} pending transactions
          </p>
        </div>

        <div className="bg-white border border-[#E5E5E0] p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
            Stripe Test Balance
          </p>
          <p className="text-2xl font-mono font-semibold mt-2">
            {stripeBalanceSummary ? stripeBalanceSummary.available : '—'}
          </p>
          <p className="text-[11px] text-[#6B6B6B] font-mono mt-1">
            {stripeData
              ? `${stripeData.paymentIntents?.length || 0} intents · Pending ${
                  stripeBalanceSummary?.pending || '$0.00'
                }`
              : stripeLoading
              ? 'Querying Stripe API...'
              : 'Click Sync Stripe to refresh'}
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E0]">
        <div className="flex flex-wrap gap-1">
          {PAYMENT_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === 'razorpay_live' && !rzpData && !rzpLoading) {
                    fetchRazorpayLedger();
                  }
                }}
                className={`px-4 py-2.5 font-mono text-xs uppercase tracking-[0.12em] border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#111111] text-[#111111] font-medium bg-white'
                    : 'border-transparent text-[#6B6B6B] hover:text-[#111111]'
                }`}
              >
                {tab.label}
                {tab.id === 'all' && ` (${orders.length})`}
                {tab.id === 'razorpay_live' &&
                  rzpData &&
                  ` (${rzpData.payments?.length || 0})`}
                {tab.id === 'stripe_live' &&
                  stripeData &&
                  ` (${stripeData.paymentIntents?.length || 0})`}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pb-2 font-mono text-[11px] text-[#6B6B6B]">
          <span>
            Stripe:{' '}
            <strong className={storeSettings.enable_stripe ? 'text-[#2D4A3E]' : 'text-[#6B6B6B]'}>
              {storeSettings.enable_stripe ? 'ON' : 'OFF'}
            </strong>
          </span>
          <span>·</span>
          <span>
            Razorpay:{' '}
            <strong className={storeSettings.enable_razorpay ? 'text-[#2D4A3E]' : 'text-[#6B6B6B]'}>
              {storeSettings.enable_razorpay ? 'ON' : 'OFF'}
            </strong>
          </span>
          <span>·</span>
          <span>
            COD:{' '}
            <strong className={storeSettings.enable_cod ? 'text-[#2D4A3E]' : 'text-[#6B6B6B]'}>
              {storeSettings.enable_cod ? 'ON' : 'OFF'}
            </strong>
          </span>
        </div>
      </div>

      {/* Admin Email Center (Test Confirmation, Payment, Status & Refund Emails) */}
      <div className="bg-white border border-[#E5E5E0] p-4 sm:p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#2D4A3E]" />
            <h2 className="font-semibold text-sm">Transactional Email Center</h2>
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6B6B]">
              · Order · Payment · Dispatch · Refund
            </span>
          </div>
          <span className="font-mono text-[10px] text-[#6B6B6B]">
            Automatic on checkout &amp; refund — test any template below
          </span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            value={testEmailTo}
            onChange={(e) => setTestEmailTo(e.target.value)}
            placeholder="Recipient email (e.g. your Gmail)"
            className="flex-1 px-3 py-2 font-mono text-xs border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
          />
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'refund', label: 'Test Refund' },
              { id: 'payment', label: 'Test Payment' },
              { id: 'status', label: 'Test Status' },
              { id: 'confirmation', label: 'Test Order' },
              { id: 'all', label: 'Send All 4' },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={Boolean(emailTestBusy)}
                onClick={() => handleSendTestEmail(btn.id)}
                className={`px-3 py-2 font-mono text-[10px] uppercase tracking-[0.1em] border cursor-pointer disabled:opacity-50 ${
                  btn.id === 'all'
                    ? 'bg-[#111111] text-white border-[#111111] hover:bg-[#2A2A2A]'
                    : 'bg-[#FAF9F6] text-[#111111] border-[#E5E5E0] hover:border-[#111111]'
                }`}
              >
                {emailTestBusy === btn.id ? 'Sending...' : btn.label}
              </button>
            ))}
          </div>
        </div>
        {emailTestNotice && (
          <p
            className={`font-mono text-[11px] ${
              emailTestNotice.startsWith('Email error') || emailTestNotice.startsWith('Enter a valid')
                ? 'text-red-700'
                : 'text-[#2D4A3E]'
            }`}
          >
            {emailTestNotice}
          </p>
        )}
      </div>

      {/* TAB 1: ALL PAYMENTS & TRANSACTION HISTORY */}
      {activeTab === 'all' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E5E5E0] p-4 space-y-3">
            <div className="flex flex-col md:flex-row gap-3 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search order #, invoice #, customer, payment ref..."
                  className="w-full pl-8 pr-3 py-2 text-xs border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {STATUS_FILTERS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] border cursor-pointer ${
                      statusFilter === st
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-[#F9F8F6] border-[#E5E5E0] text-[#6B6B6B] hover:border-[#111111]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#E5E5E0]">
              {METHOD_FILTERS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethodFilter(m.id)}
                  className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] border cursor-pointer ${
                    methodFilter === m.id
                      ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                      : 'bg-white border-[#E5E5E0] text-[#6B6B6B] hover:border-[#111111]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E5E5E0] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-4">Transaction Ref</th>
                  <th className="py-3.5 px-4">Order / Invoice</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Method</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-5 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E0]">
                {filteredOrders.map((order) => {
                  const isExpanded = expandedOrderId === order.id;
                  return (
                    <React.Fragment key={order.id}>
                      <tr
                        onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                        className="hover:bg-[#F9F8F6]/70 cursor-pointer"
                      >
                        <td className="py-3.5 px-5 font-mono text-[11px] text-[#6B6B6B] whitespace-nowrap">
                          {formatDateTime(order.created_at)}
                        </td>
                        <td className="py-3.5 px-4 font-mono">
                          <p className="text-[#111111] font-medium truncate max-w-[190px]">
                            {order.payment_reference || '—'}
                          </p>
                          {order.payment_channel && (
                            <p className="text-[10px] text-[#6B6B6B]">{order.payment_channel}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono">
                          <p className="font-medium text-[#111111]">{order.order_number}</p>
                          <p className="text-[11px] text-[#6B6B6B]">{order.invoice_number}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium">{order.customer_name}</p>
                          <p className="text-[11px] text-[#6B6B6B]">{order.customer_email}</p>
                        </td>
                        <td className="py-3.5 px-4 font-mono">
                          <span className="px-2 py-0.5 border border-[#E5E5E0] bg-[#F9F8F6] uppercase text-[10px]">
                            {order.payment_method}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={order.payment_status} />
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-medium">
                          {formatINR(order.total_amount)}
                        </td>
                        <td
                          className="py-3.5 px-5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(order)}
                            className="p-1.5 border border-[#E5E5E0] hover:border-[#111111] cursor-pointer"
                            title="Open GST Invoice"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-[#F9F8F6]">
                          <td colSpan={8} className="px-5 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-[11px]">
                              <div>
                                <p className="text-[#6B6B6B] uppercase text-[10px]">
                                  Payment Reference &amp; Gateway Order
                                </p>
                                <p className="mt-0.5 break-all">
                                  {order.payment_reference || 'None recorded'}
                                </p>
                                {order.razorpay_order_id && (
                                  <p className="text-[10px] text-[#6B6B6B] mt-0.5 break-all">
                                    RZP Order: {order.razorpay_order_id}
                                  </p>
                                )}
                                {(() => {
                                  const ordAttempts = (dbLedgers?.attempts || []).filter(
                                    (a) => a.order_number === order.order_number
                                  );
                                  if (!ordAttempts.length) return null;
                                  return (
                                    <p className="text-[10px] text-[#6B6B6B] mt-1">
                                      DB Attempts: {ordAttempts.length} (latest: {ordAttempts[0].status})
                                    </p>
                                  );
                                })()}
                              </div>
                              <div>
                                <p className="text-[#6B6B6B] uppercase text-[10px]">
                                  Tax, Order Status &amp; Refunds
                                </p>
                                <p className="mt-0.5">
                                  {order.tax_type} · Order: {order.status}
                                </p>
                                {Number(order.refunded_amount || 0) > 0 && (
                                  <p className="text-red-700 mt-0.5">
                                    Refunded: {formatINR(order.refunded_amount)}
                                  </p>
                                )}
                              </div>
                              <div className="flex flex-col justify-between gap-2">
                                <div>
                                  <p className="text-[#6B6B6B] uppercase text-[10px]">
                                    Items ({order.items?.length || 0})
                                  </p>
                                  <p className="mt-0.5">
                                    {(order.items || [])
                                      .map((it) => `${it.quantity}× ${it.product_name}`)
                                      .join(', ') || '—'}
                                  </p>
                                </div>
                                {order.payment_method === 'razorpay' &&
                                  order.payment_reference &&
                                  order.payment_status === 'paid' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRefundTarget({
                                          paymentId: order.payment_reference,
                                          orderNumber: order.order_number,
                                          maxInr:
                                            Number(order.total_amount) -
                                            Number(order.refunded_amount || 0),
                                        });
                                        setRefundAmount('');
                                      }}
                                      className="self-start px-3 py-1 border border-red-300 text-red-700 bg-white text-[10px] uppercase tracking-[0.12em] hover:bg-red-50 cursor-pointer"
                                    >
                                      Issue Razorpay Refund
                                    </button>
                                  )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#6B6B6B]">
                      No payment transactions match your current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: RAZORPAY LIVE LEDGER & REFUNDS */}
      {activeTab === 'razorpay_live' && (
        <div className="space-y-6">
          {actionNotice && (
            <div className="p-3 bg-[#F9F8F6] border border-[#111111] font-mono text-xs text-[#111111]">
              {actionNotice}
            </div>
          )}
          {rzpError && (
            <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-4">
              <span>{rzpError}</span>
              <button
                type="button"
                onClick={fetchRazorpayLedger}
                className="px-3 py-1.5 border border-red-300 bg-white font-mono uppercase text-[10px] cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          <div className="bg-white border border-[#E5E5E0]">
            <div className="px-5 py-4 border-b border-[#E5E5E0] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <CreditCard className="w-4 h-4" /> Razorpay Live Payments
                </h2>
                <p className="text-[11px] text-[#6B6B6B] mt-0.5">
                  Captured, failed, and refunded transactions fetched directly from Razorpay API.
                </p>
              </div>
              <a
                href="https://dashboard.razorpay.com/app/payments"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#111111] hover:underline"
              >
                Open Razorpay Dashboard <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-4">Payment ID / RZP Order ID</th>
                    <th className="py-3 px-4">Internal Order</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E0]">
                  {(rzpData?.payments || []).map((p) => (
                    <tr key={p.id} className="hover:bg-[#F9F8F6]/60">
                      <td className="py-3 px-5 font-mono text-[11px] text-[#6B6B6B] whitespace-nowrap">
                        {formatDateTime(p.created_at, true)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <p className="text-[#111111] font-medium">{p.id}</p>
                        <p className="text-[10px] text-[#6B6B6B]">{p.order_id}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <p>{p.order_number || '—'}</p>
                        {p.email && <p className="text-[10px] text-[#6B6B6B]">{p.email}</p>}
                      </td>
                      <td className="py-3 px-4 font-mono uppercase text-[10px]">
                        {p.method || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={p.refund_status ? `${p.status} (${p.refund_status})` : p.status} />
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium">
                        {formatCurrencyMinor(p.amount, p.currency)}
                        {p.amount_refunded > 0 && (
                          <p className="text-[10px] text-red-700">
                            -{formatCurrencyMinor(p.amount_refunded, p.currency)}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-5 text-right font-mono space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            handleReconcileOrder({
                              paymentId: p.id,
                              razorpayOrderId: p.order_id,
                              orderNumber: p.order_number,
                            })
                          }
                          className="px-2 py-1 border border-[#E5E5E0] text-[10px] uppercase hover:border-[#111111] cursor-pointer"
                        >
                          Reconcile
                        </button>
                        {p.status === 'captured' && p.amount - (p.amount_refunded || 0) > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setRefundTarget({
                                paymentId: p.id,
                                orderNumber: p.order_number,
                                maxInr: (p.amount - (p.amount_refunded || 0)) / 100,
                              });
                              setRefundAmount('');
                            }}
                            className="px-2 py-1 border border-red-300 text-red-700 text-[10px] uppercase hover:bg-red-50 cursor-pointer"
                          >
                            Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!rzpLoading && (rzpData?.payments || []).length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#6B6B6B]">
                        No Razorpay transactions found yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Webhook Events Audit Log */}
          <div className="bg-white border border-[#E5E5E0]">
            <div className="px-5 py-4 border-b border-[#E5E5E0]">
              <h2 className="text-sm font-semibold">Recent Razorpay Webhook Events</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                    <th className="py-3 px-5">Received</th>
                    <th className="py-3 px-4">Event Type</th>
                    <th className="py-3 px-4">Order / Payment</th>
                    <th className="py-3 px-4">Signature</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E0]">
                  {(rzpData?.webhookEvents || []).map((w) => (
                    <tr key={w.id}>
                      <td className="py-2.5 px-5 font-mono text-[11px] text-[#6B6B6B]">
                        {formatDateTime(w.created_at)}
                      </td>
                      <td className="py-2.5 px-4 font-mono">{w.event_type}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px]">
                        {w.order_number || w.gateway_order_id || '—'} · {w.gateway_payment_id || ''}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px]">
                        {w.signature_verified ? 'VERIFIED' : 'UNVERIFIED'}
                      </td>
                      <td className="py-2.5 px-5 text-right font-mono uppercase text-[10px]">
                        {w.processing_status}
                      </td>
                    </tr>
                  ))}
                  {!rzpLoading && (rzpData?.webhookEvents || []).length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-[#6B6B6B]">
                        No webhook logs recorded in database yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STRIPE LIVE LEDGER */}
      {activeTab === 'stripe_live' && (
        <div className="space-y-6">
          {stripeError && (
            <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-4">
              <span>{stripeError}</span>
              <button
                type="button"
                onClick={fetchStripeLedger}
                className="px-3 py-1.5 border border-red-300 bg-white font-mono uppercase text-[10px] cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Stripe PaymentIntents */}
          <div className="bg-white border border-[#E5E5E0]">
            <div className="px-5 py-4 border-b border-[#E5E5E0] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <CreditCard className="w-4 h-4" /> Stripe PaymentIntents (Test Mode)
                </h2>
                <p className="text-[11px] text-[#6B6B6B] mt-0.5">
                  Live completed and attempted charges synced from your connected Stripe sandbox.
                </p>
              </div>
              <a
                href="https://dashboard.stripe.com/test/payments"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#111111] hover:underline"
              >
                Open Stripe Dashboard <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-4">PaymentIntent ID</th>
                    <th className="py-3 px-4">Order / Channel</th>
                    <th className="py-3 px-4">Methods</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E0]">
                  {(stripeData?.paymentIntents || []).map((pi) => (
                    <tr key={pi.id} className="hover:bg-[#F9F8F6]/60">
                      <td className="py-3 px-5 font-mono text-[11px] text-[#6B6B6B] whitespace-nowrap">
                        {formatDateTime(pi.created, true)}
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <a
                          href={`https://dashboard.stripe.com/test/payments/${pi.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#111111] hover:underline inline-flex items-center gap-1"
                        >
                          {pi.id} <ArrowUpRight className="w-3 h-3" />
                        </a>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <p>{pi.order_number || pi.description || '—'}</p>
                        {pi.payment_channel && (
                          <p className="text-[10px] text-[#6B6B6B]">{pi.payment_channel}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono uppercase text-[10px]">
                        {(pi.payment_method_types || []).join(', ') || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={pi.status} />
                      </td>
                      <td className="py-3 px-5 text-right font-mono font-medium">
                        {formatCurrencyMinor(pi.amount, pi.currency)}
                      </td>
                    </tr>
                  ))}
                  {!stripeLoading && (stripeData?.paymentIntents || []).length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#6B6B6B]">
                        No completed Stripe PaymentIntents yet. Complete a test payment via Stripe
                        Checkout or Stripe UPI on <span className="font-mono">/checkout</span> to
                        see it here.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Stripe Checkout Sessions */}
          <div className="bg-white border border-[#E5E5E0]">
            <div className="px-5 py-4 border-b border-[#E5E5E0]">
              <h2 className="text-sm font-semibold">Recent Stripe Checkout Sessions</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-4">Session ID</th>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Methods</th>
                    <th className="py-3 px-4">Payment Status</th>
                    <th className="py-3 px-5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E0]">
                  {(stripeData?.checkoutSessions || []).map((s) => (
                    <tr key={s.id} className="hover:bg-[#F9F8F6]/60">
                      <td className="py-3 px-5 font-mono text-[11px] text-[#6B6B6B] whitespace-nowrap">
                        {formatDateTime(s.created, true)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] truncate max-w-[220px]">
                        {s.id}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <p>{s.order_number || '—'}</p>
                        {s.customer_email && (
                          <p className="text-[10px] text-[#6B6B6B]">{s.customer_email}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono uppercase text-[10px]">
                        {(s.payment_method_types || []).join(', ') || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={s.payment_status} />
                      </td>
                      <td className="py-3 px-5 text-right font-mono font-medium">
                        {formatCurrencyMinor(s.amount_total, s.currency)}
                      </td>
                    </tr>
                  ))}
                  {!stripeLoading && (stripeData?.checkoutSessions || []).length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#6B6B6B]">
                        No Stripe Checkout Sessions found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GATEWAY BREAKDOWN */}
      {activeTab === 'gateways' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {gatewayBreakdown.map((g) => {
            const pct =
              metrics.totalSettled > 0
                ? Math.round((g.volume / metrics.totalSettled) * 100)
                : 0;
            return (
              <div key={g.id} className="bg-white border border-[#E5E5E0] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-[0.14em] font-semibold">
                    {g.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMethodFilter(g.id);
                      setActiveTab('all');
                    }}
                    className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6B6B] hover:text-[#111111] cursor-pointer"
                  >
                    Filter Ledger →
                  </button>
                </div>
                <div>
                  <p className="text-2xl font-mono font-semibold">{formatINR(g.volume)}</p>
                  <p className="font-mono text-[11px] text-[#6B6B6B] mt-1">
                    {g.paidCount} paid / {g.count} total transactions ({pct}% share)
                  </p>
                </div>
                <div className="h-1.5 w-full bg-[#F9F8F6] border border-[#E5E5E0] overflow-hidden">
                  <div
                    className="h-full bg-[#2D4A3E]"
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {invoiceOrder && (
        <GstInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}

      {refundTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#111111]/45 flex items-center justify-center p-4"
          onClick={() => {
            setRefundTarget(null);
            setRefundModalError('');
          }}
        >
          <form
            onSubmit={handleSubmitRefund}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E5E0] w-full max-w-md p-6 space-y-4 text-xs"
          >
            <h3 className="text-base font-semibold">Issue Razorpay Refund</h3>
            <p className="text-[#6B6B6B] font-mono text-[11px]">
              Payment: {refundTarget.paymentId}{' '}
              {refundTarget.orderNumber ? `· ${refundTarget.orderNumber}` : ''}
            </p>
            {refundModalError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 font-mono text-[11px]">
                {refundModalError}
              </div>
            )}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                  Refund Amount INR (max {formatINR(refundTarget.maxInr)})
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setRefundAmount(String(refundTarget.maxInr));
                    setRefundModalError('');
                  }}
                  className="font-mono text-[10px] uppercase underline text-[#2D4A3E] cursor-pointer"
                >
                  Full Refund
                </button>
              </div>
              <input
                type="number"
                step="0.01"
                min="1"
                max={refundTarget.maxInr}
                value={refundAmount}
                onChange={(e) => {
                  setRefundAmount(e.target.value);
                  if (refundModalError) setRefundModalError('');
                }}
                placeholder={`Leave blank for full ${refundTarget.maxInr}`}
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Reason
              </label>
              <input
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                className="w-full px-3 py-2 border border-[#E5E5E0]"
              />
            </div>
            <p className="font-mono text-[10px] text-[#6B6B6B]">
              A refund confirmation email will be sent automatically to the customer once processed.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setRefundTarget(null);
                  setRefundModalError('');
                }}
                className="px-4 py-2 border border-[#E5E5E0] font-mono uppercase cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={refundSubmitting}
                className="px-4 py-2 bg-[#111111] text-white font-mono uppercase cursor-pointer disabled:opacity-50"
              >
                {refundSubmitting ? 'Processing...' : 'Confirm Refund'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default AdminPayments;
