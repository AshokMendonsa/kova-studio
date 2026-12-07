import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams, useParams, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Package,
  CheckCircle2,
  Truck,
  MapPin,
  FileText,
  Copy,
  Check,
  Clock,
  AlertCircle,
  MessageSquare,
  Send,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';
import { getSupabaseAccessToken } from '../../lib/supabaseSync';
import { formatINR } from '../../utils/commerce';
import { GstInvoiceModal } from '../../components/GstInvoiceModal';
import { buildOrderWhatsAppUrl } from '../../utils/whatsapp';

const STAGES = [
  { key: 'placed', label: 'Order Placed', sub: 'Registered in Studio Queue', icon: Package },
  { key: 'confirmed', label: 'Confirmed', sub: 'Payment / COD Verified', icon: ShieldCheck },
  { key: 'packed', label: 'QC & Packed', sub: 'Precision Inspection Complete', icon: CheckCircle2 },
  { key: 'transit', label: 'In Transit', sub: 'Handed to Courier Partner', icon: Truck },
  { key: 'delivered', label: 'Delivered', sub: 'Handed Over at Destination', icon: MapPin },
];

function resolveStageIndex(order) {
  if (!order) return 0;
  const st = String(order.status || '').toLowerCase();
  const dp = String(order.dispatch_status || 'unfulfilled').toLowerCase();
  if (st === 'cancelled' || dp === 'returned') return -1;
  if (st === 'delivered' || dp === 'delivered') return 4;
  if (st === 'shipped' || dp === 'in_transit' || dp === 'out_for_delivery') return 3;
  if (st === 'processing' || dp === 'packed') return 2;
  if (st === 'confirmed' || String(order.payment_status).toLowerCase() === 'paid') return 1;
  return 0;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function TrackingSkeleton() {
  return (
    <div className="bg-white border border-[#E5E5E0] p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-3 w-28 kova-shimmer" />
          <div className="h-6 w-48 kova-shimmer" />
        </div>
        <div className="h-9 w-36 kova-shimmer" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="h-20 kova-shimmer" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-32 kova-shimmer" />
        <div className="h-32 kova-shimmer" />
      </div>
    </div>
  );
}

export function TrackOrderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { orderNumber: routeOrderNum } = useParams();
  const location = useLocation();
  const prefetchedOrder = location.state?.prefetchedOrder || null;

  const user = useAuthStore((s) => s.user);
  const orders = useStoreData((s) => s.orders) || [];
  const supportTickets = useStoreData((s) => s.supportTickets) || [];
  const addSupportTicket = useStoreData((s) => s.addSupportTicket);

  const initialOrderParam = (routeOrderNum || searchParams.get('order') || '').trim().toUpperCase();

  const [orderInput, setOrderInput] = useState(initialOrderParam);
  const [contactInput, setContactInput] = useState(user?.email || '');
  const [trackedOrder, setTrackedOrder] = useState(() =>
    prefetchedOrder &&
    (!initialOrderParam ||
      String(prefetchedOrder.order_number || '').toUpperCase() === initialOrderParam)
      ? prefetchedOrder
      : null
  );
  const [trackedTickets, setTrackedTickets] = useState([]);
  const [trackedRefunds, setTrackedRefunds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedAwb, setCopiedAwb] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);

  const [helpOpen, setHelpOpen] = useState(false);
  const [helpSubject, setHelpSubject] = useState('Delivery / Dispatch Update');
  const [helpMessage, setHelpMessage] = useState('');
  const [helpSubmitting, setHelpSubmitting] = useState(false);
  const [helpNotice, setHelpNotice] = useState('');

  const myOrders = useMemo(() => {
    if (!user) return [];
    const email = (user.email || '').toLowerCase();
    return orders.filter(
      (o) => (o.user_id && o.user_id === user.id) || (email && o.customer_email?.toLowerCase() === email)
    );
  }, [orders, user]);

  useEffect(() => {
    if (user?.email && !contactInput) {
      setContactInput(user.email);
    }
  }, [user?.email, contactInput]);

  const performLookup = useCallback(
    async (targetOrderNum, targetContact = contactInput) => {
      const cleanNum = String(targetOrderNum || '').trim().toUpperCase();
      if (!cleanNum) {
        setErrorMsg('Please enter an order number (for example KOVA-2026-1002).');
        return;
      }

      const cleanContact = String(targetContact || '').trim().toLowerCase();
      const localMatch = orders.find((o) => String(o.order_number || '').toUpperCase() === cleanNum);
      const canReadLocal =
        localMatch &&
        ((user &&
          (user.role === 'admin' ||
            user.role === 'staff' ||
            localMatch.user_id === user.id ||
            (user.email && localMatch.customer_email?.toLowerCase() === user.email.toLowerCase()))) ||
          (cleanContact &&
            ((cleanContact.includes('@') && localMatch.customer_email?.toLowerCase() === cleanContact) ||
              (cleanContact.replace(/\D/g, '').length >= 4 &&
                String(localMatch.customer_phone || '')
                  .replace(/\D/g, '')
                  .endsWith(cleanContact.replace(/\D/g, ''))))));

      const keepVisible = Boolean(
        canReadLocal ||
          (prefetchedOrder && String(prefetchedOrder.order_number || '').toUpperCase() === cleanNum)
      );

      setLoading(!keepVisible);
      setErrorMsg('');
      setHelpNotice('');

      if (canReadLocal) {
        setTrackedOrder(localMatch);
        setTrackedTickets(
          supportTickets.filter((t) => t.order_id === localMatch.id || t.subject?.includes(localMatch.order_number))
        );
      } else if (
        prefetchedOrder &&
        String(prefetchedOrder.order_number || '').toUpperCase() === cleanNum
      ) {
        setTrackedOrder(prefetchedOrder);
      }

      try {
        const token = await getSupabaseAccessToken();
        const resp = await fetch('/api/orders/track', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            orderNumber: cleanNum,
            contact: targetContact,
          }),
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok && data?.order) {
          setTrackedOrder(data.order);
          setTrackedTickets(data.tickets || []);
          setTrackedRefunds(data.refunds || []);
          setSearchParams({ order: cleanNum }, { replace: true });
        } else if (!keepVisible) {
          setTrackedOrder(null);
          setErrorMsg(data?.error || 'Could not locate order. Verify your order number and email/phone.');
        }
      } catch {
        if (!keepVisible) {
          setTrackedOrder(null);
          setErrorMsg('Unable to reach order tracking service right now.');
        }
      } finally {
        setLoading(false);
      }
    },
    [orders, supportTickets, user, contactInput, prefetchedOrder, setSearchParams]
  );

  useEffect(() => {
    if (initialOrderParam) {
      setOrderInput(initialOrderParam);
      performLookup(initialOrderParam, user?.email || prefetchedOrder?.customer_email || contactInput);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOrderParam]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performLookup(orderInput, contactInput);
  };

  const handleCopyAwb = async (awb) => {
    try {
      await navigator.clipboard.writeText(awb);
      setCopiedAwb(true);
      setTimeout(() => setCopiedAwb(false), 1800);
    } catch {
      // ignore clipboard block
    }
  };

  const handleSupportSubmit = async (e) => {
    e.preventDefault();
    if (!trackedOrder || !helpMessage.trim()) return;
    setHelpSubmitting(true);
    setHelpNotice('');

    try {
      const token = await getSupabaseAccessToken();
      const resp = await fetch('/api/orders/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: 'support_request',
          orderNumber: trackedOrder.order_number,
          contact: contactInput || trackedOrder.customer_email,
          subject: `${helpSubject} (${trackedOrder.order_number})`,
          message: helpMessage.trim(),
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data?.ticket) {
        setTrackedTickets((prev) => [data.ticket, ...prev]);
        setHelpMessage('');
        setHelpNotice(`Ticket ${data.ticket.ticket_number} submitted. Our studio support team has been notified.`);
      } else {
        const localCreated = await addSupportTicket({
          order_id: trackedOrder.id,
          customer_id: trackedOrder.user_id || null,
          customer_name: trackedOrder.customer_name,
          customer_email: trackedOrder.customer_email,
          subject: `${helpSubject} (${trackedOrder.order_number})`,
          message: helpMessage.trim(),
          priority: /cancel|refund|damaged/i.test(helpSubject) ? 'high' : 'normal',
        });
        setTrackedTickets((prev) => [localCreated, ...prev]);
        setHelpMessage('');
        setHelpNotice(`Ticket ${localCreated.ticket_number} logged for ${trackedOrder.order_number}.`);
      }
    } catch {
      const localCreated = await addSupportTicket({
        order_id: trackedOrder.id,
        customer_id: trackedOrder.user_id || null,
        customer_name: trackedOrder.customer_name,
        customer_email: trackedOrder.customer_email,
        subject: `${helpSubject} (${trackedOrder.order_number})`,
        message: helpMessage.trim(),
      });
      setTrackedTickets((prev) => [localCreated, ...prev]);
      setHelpMessage('');
      setHelpNotice(`Ticket ${localCreated.ticket_number} saved.`);
    } finally {
      setHelpSubmitting(false);
    }
  };

  const activeStage = resolveStageIndex(trackedOrder);
  const isCancelledOrReturned = activeStage === -1;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6B6B6B] mb-2">
            Real-Time Fulfillment &amp; Dispatch
          </p>
          <h1 className="text-3xl font-semibold">Track Order &amp; Shipment</h1>
        </div>
        <Link
          to="/account"
          className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#6B6B6B] hover:text-[#111111]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Account
        </Link>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E5E5E0] p-6 space-y-4 text-xs"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
              Order Number *
            </label>
            <input
              required
              value={orderInput}
              onChange={(e) => setOrderInput(e.target.value)}
              placeholder="e.g. KOVA-2026-1002"
              className="w-full px-3.5 py-2.5 font-mono uppercase border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
            />
          </div>
          <div className="md:col-span-5">
            <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
              Checkout Email or Phone {!user && '*'}
            </label>
            <input
              value={contactInput}
              onChange={(e) => setContactInput(e.target.value)}
              placeholder="you@domain.com or last 4+ phone digits"
              className="w-full px-3.5 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
            />
          </div>
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#111111] text-white font-mono uppercase tracking-[0.12em] hover:bg-[#2A2A2A] cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Search className="w-3.5 h-3.5" />
              {loading ? 'Checking...' : 'Track'}
            </button>
          </div>
        </div>

        {/* Signed-in customer quick-pick recent orders */}
        {myOrders.length > 0 && (
          <div className="pt-3 border-t border-[#E5E5E0] flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              Your Recent Orders:
            </span>
            {myOrders.slice(0, 5).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  setOrderInput(o.order_number);
                  performLookup(o.order_number, user?.email || o.customer_email);
                }}
                className={`px-2.5 py-1 border font-mono text-[11px] cursor-pointer transition-colors ${
                  trackedOrder?.order_number === o.order_number
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : 'border-[#E5E5E0] bg-[#F9F8F6] hover:border-[#111111]'
                }`}
              >
                {o.order_number} · {o.status}
              </button>
            ))}
          </div>
        )}
      </form>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading && <TrackingSkeleton />}

      <AnimatePresence mode="wait">
        {!loading && trackedOrder && (
          <motion.div
            key={trackedOrder.order_number}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            {/* Top Summary + Timeline */}
            <div className="bg-white border border-[#E5E5E0] p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E5E0] pb-5">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                    Order {trackedOrder.order_number} · Invoice {trackedOrder.invoice_number}
                  </p>
                  <h2 className="text-2xl font-semibold mt-1">
                    {isCancelledOrReturned
                      ? `Order ${trackedOrder.status}`
                      : STAGES[Math.max(0, activeStage)].label}
                  </h2>
                  <p className="font-mono text-[11px] text-[#6B6B6B] mt-1">
                    Placed {formatDateTime(trackedOrder.created_at)} · Payment{' '}
                    <span className="uppercase text-[#111111]">
                      {trackedOrder.payment_method} ({trackedOrder.payment_status})
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={buildOrderWhatsAppUrl(trackedOrder, { toCustomer: false })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#2D4A3E] text-[#2D4A3E] text-xs font-mono uppercase tracking-[0.1em] hover:bg-[#2D4A3E] hover:text-white transition-colors"
                  >
                    WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowInvoice(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#111111] text-xs font-mono uppercase tracking-[0.1em] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> GST Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => setHelpOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E5E5E0] text-xs font-mono uppercase tracking-[0.1em] hover:border-[#111111] cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Order Help / Return
                  </button>
                </div>
              </div>

              {/* Cancelled / Refunded Banner */}
              {isCancelledOrReturned ? (
                <div className="p-4 border border-red-200 bg-red-50 text-xs text-red-800 space-y-1">
                  <p className="font-mono uppercase tracking-[0.12em] font-semibold">
                    {trackedOrder.status} ({trackedOrder.dispatch_status || 'closed'})
                  </p>
                  {Number(trackedOrder.refunded_amount || 0) > 0 && (
                    <p>
                      Refunded Amount: <strong className="font-mono">{formatINR(trackedOrder.refunded_amount)}</strong>
                    </p>
                  )}
                  {trackedOrder.delivery_notes && <p>{trackedOrder.delivery_notes}</p>}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  {STAGES.map((stage, idx) => {
                    const Icon = stage.icon;
                    const done = idx <= activeStage;
                    const current = idx === activeStage;
                    return (
                      <motion.div
                        key={stage.key}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: idx * 0.04 }}
                        className={`p-3.5 border transition-colors ${
                          current
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : done
                            ? 'border-[#2D4A3E]/40 bg-[#2D4A3E]/8 text-[#111111]'
                            : 'border-[#E5E5E0] bg-[#F9F8F6] text-[#6B6B6B]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <Icon className="w-4 h-4" />
                          <span className="font-mono text-[10px]">0{idx + 1}</span>
                        </div>
                        <p className="text-xs font-semibold">{stage.label}</p>
                        <p
                          className={`text-[10px] mt-0.5 ${
                            current ? 'text-white/80' : 'text-[#6B6B6B]'
                          }`}
                        >
                          {stage.sub}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Courier / AWB & Payment Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 border border-[#E5E5E0] bg-[#F9F8F6] space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                    Courier &amp; AWB Tracking
                  </p>
                  <p className="font-medium text-sm">
                    {trackedOrder.courier_name || 'Studio Dispatch Queue'}
                  </p>
                  {trackedOrder.tracking_number ? (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="font-mono text-xs px-2 py-0.5 bg-white border border-[#E5E5E0]">
                        {trackedOrder.tracking_number}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyAwb(trackedOrder.tracking_number)}
                        className="p-1 border border-[#E5E5E0] bg-white hover:border-[#111111] cursor-pointer"
                        title="Copy tracking number"
                      >
                        {copiedAwb ? <Check className="w-3.5 h-3.5 text-[#2D4A3E]" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#6B6B6B] inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> AWB assigned upon dispatch
                    </p>
                  )}
                  {trackedOrder.shipped_at && (
                    <p className="font-mono text-[10px] text-[#6B6B6B] pt-1">
                      Shipped: {formatDateTime(trackedOrder.shipped_at)}
                    </p>
                  )}
                  {trackedOrder.delivered_at && (
                    <p className="font-mono text-[10px] text-[#2D4A3E]">
                      Delivered: {formatDateTime(trackedOrder.delivered_at)}
                    </p>
                  )}
                  {trackedOrder.delivery_notes && (
                    <p className="text-[11px] text-[#6B6B6B] pt-1">{trackedOrder.delivery_notes}</p>
                  )}
                </div>

                <div className="p-4 border border-[#E5E5E0] bg-[#F9F8F6] space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                    Shipping Destination
                  </p>
                  <p className="font-medium text-sm">{trackedOrder.customer_name}</p>
                  <p className="text-[#6B6B6B]">
                    {trackedOrder.shipping_address?.line1}
                    <br />
                    {trackedOrder.shipping_address?.city}, {trackedOrder.shipping_address?.state} —{' '}
                    {trackedOrder.shipping_address?.pincode}
                  </p>
                  <p className="font-mono text-[11px] text-[#6B6B6B]">{trackedOrder.customer_email}</p>
                </div>

                <div className="p-4 border border-[#E5E5E0] bg-[#F9F8F6] space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                    Settlement &amp; GST Summary
                  </p>
                  <p className="font-mono text-lg font-semibold">
                    {formatINR(trackedOrder.total_amount)}
                  </p>
                  <p className="font-mono text-[11px] text-[#6B6B6B]">
                    Tax: {trackedOrder.tax_type === 'CGST_SGST' ? 'CGST + SGST' : 'IGST'} · Shipping{' '}
                    {Number(trackedOrder.shipping_fee) === 0 ? 'FREE' : formatINR(trackedOrder.shipping_fee)}
                  </p>
                  {trackedOrder.payment_reference && (
                    <p className="font-mono text-[10px] text-[#6B6B6B] break-all">
                      Pay Ref: {trackedOrder.payment_reference}
                    </p>
                  )}
                  {trackedOrder.razorpay_order_id && (
                    <p className="font-mono text-[10px] text-[#6B6B6B] break-all">
                      RZP Order: {trackedOrder.razorpay_order_id}
                    </p>
                  )}
                </div>
              </div>

              {/* Line Items */}
              <div className="border-t border-[#E5E5E0] pt-5 space-y-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                  Items in This Shipment ({(trackedOrder.items || []).length})
                </p>
                <div className="divide-y divide-[#E5E5E0] border border-[#E5E5E0]">
                  {(trackedOrder.items || []).map((item, idx) => (
                    <div key={idx} className="p-3.5 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-medium text-[#111111]">
                          {item.quantity}× {item.product_name}
                        </p>
                        <p className="font-mono text-[10px] text-[#6B6B6B]">
                          {item.variant_name || 'Standard'} · {item.sku} · HSN {item.hsn_code} ({item.gst_rate}% GST)
                        </p>
                      </div>
                      <span className="font-mono font-medium">
                        {formatINR(item.line_total ?? Number(item.unit_price || 0) * Number(item.quantity || 1))}
                      </span>
                    </div>
                  ))}
                  {(trackedOrder.items || []).length === 0 && (
                    <div className="p-4 text-xs text-[#6B6B6B]">
                      Item summary available inside GST Invoice.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Related Order Help / Cancellation / Return Request */}
            {(helpOpen || trackedTickets.length > 0 || trackedRefunds.length > 0) && (
              <div className="bg-white border border-[#E5E5E0] p-6 space-y-5 text-xs">
                {helpOpen && (
                  <form onSubmit={handleSupportSubmit} className="space-y-4">
                    <h3 className="text-sm font-semibold">Request Order Support, Return, or Cancellation</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                          Topic
                        </label>
                        <select
                          value={helpSubject}
                          onChange={(e) => setHelpSubject(e.target.value)}
                          className="w-full px-3 py-2 border border-[#E5E5E0] bg-white"
                        >
                          <option value="Delivery / Dispatch Update">Delivery / Dispatch Update</option>
                          <option value="Address / Delivery Instructions Change">Address / Instructions Change</option>
                          <option value="Request Cancellation & Refund">Request Cancellation &amp; Refund</option>
                          <option value="Return / Replacement Request">Return / Replacement Request</option>
                          <option value="GST Invoice Correction">GST Invoice Correction</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                        Details
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={helpMessage}
                        onChange={(e) => setHelpMessage(e.target.value)}
                        placeholder="Share your message for our studio support & dispatch team..."
                        className="w-full px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={helpSubmitting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white font-mono uppercase tracking-[0.12em] cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {helpSubmitting ? 'Submitting...' : 'Submit Request'}
                    </button>
                  </form>
                )}

                {helpNotice && (
                  <p className="p-3 border border-[#2D4A3E]/30 bg-[#2D4A3E]/8 text-[#2D4A3E] font-mono">
                    {helpNotice}
                  </p>
                )}

                {trackedRefunds.length > 0 && (
                  <div className="space-y-2 border-t border-[#E5E5E0] pt-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                      Refund Records
                    </p>
                    {trackedRefunds.map((rf) => (
                      <div key={rf.id} className="p-3 bg-[#F9F8F6] border border-[#E5E5E0] flex justify-between font-mono">
                        <span>{rf.gateway_refund_id || rf.status} · {rf.reason}</span>
                        <span>{formatINR(rf.amount)} ({rf.status})</span>
                      </div>
                    ))}
                  </div>
                )}

                {trackedTickets.length > 0 && (
                  <div className="space-y-2 border-t border-[#E5E5E0] pt-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                      Support Requests for {trackedOrder.order_number}
                    </p>
                    {trackedTickets.map((t) => (
                      <div key={t.id} className="p-3 bg-[#F9F8F6] border border-[#E5E5E0] space-y-1">
                        <div className="flex justify-between font-mono">
                          <span className="font-semibold">{t.ticket_number} · {t.subject}</span>
                          <span className="uppercase">{t.status}</span>
                        </div>
                        {t.resolution_reply && (
                          <p className="text-[#2D4A3E]">Studio Reply: {t.resolution_reply}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {showInvoice && trackedOrder && (
        <GstInvoiceModal order={trackedOrder} onClose={() => setShowInvoice(false)} />
      )}
    </div>
  );
}

export default TrackOrderPage;
