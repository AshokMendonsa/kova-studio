import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Lock,
  Tag,
  Truck,
  CreditCard,
  ArrowLeft,
  QrCode,
  Landmark,
  Wallet,
  CalendarClock,
  Banknote,
} from 'lucide-react';
import { useCartStore } from '../../stores/cartStore';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';
import {
  INDIAN_STATES,
  buildSellerSnapshot,
  calculateOrderTotals,
  formatINR,
  generateOrderIdentifiers,
  validatePincodeDelivery,
} from '../../utils/commerce';
import { buildAppUrl, getAppUrl } from '../../utils/appUrl';
import { getSupabaseAccessToken } from '../../lib/supabaseSync';
import { saveStripeDraft, loadStripeDraft, clearStripeDraft } from '../../utils/stripeDraft';
import { SafeImage } from '../../components/SafeImage';
import { GstInvoiceModal } from '../../components/GstInvoiceModal';
import { PaymentTerminalModal } from '../../components/PaymentTerminalModal';
import { StripePaymentModal } from '../../components/StripePaymentModal';
import { PaymentFailedCard } from '../../components/PaymentFailedCard';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const items = useCartStore((s) => s.items);
  const appliedCouponCode = useCartStore((s) => s.appliedCouponCode);
  const setCouponCode = useCartStore((s) => s.setCouponCode);
  const clearCoupon = useCartStore((s) => s.clearCoupon);
  const clearCart = useCartStore((s) => s.clearCart);

  const user = useAuthStore((s) => s.user);
  const coupons = useStoreData((s) => s.coupons);
  const orders = useStoreData((s) => s.orders);
  const storeSettings = useStoreData((s) => s.storeSettings);
  const createOrder = useStoreData((s) => s.createOrder);
  const upsertVerifiedOrder = useStoreData((s) => s.upsertVerifiedOrder);

  const defaultAddr = user?.addresses?.[0];

  const getFallbackName = (emailVal) => {
    const raw = (emailVal || '').split('@')[0].replace(/[._-]+/g, ' ').trim();
    if (!raw) return 'Aarav Mehta';
    return raw.replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const fillMissingCheckoutFields = (current) => {
    const resolvedEmail = current.customer_email?.trim() || user?.email || 'guest@kova.studio';
    return {
      customer_name:
        current.customer_name?.trim() || user?.full_name || getFallbackName(resolvedEmail),
      customer_email: resolvedEmail,
      customer_phone: current.customer_phone?.trim() || user?.phone || '+91 98450 11223',
      line1: current.line1?.trim() || defaultAddr?.line1 || '42 Indiranagar 100 Feet Road',
      city: current.city?.trim() || defaultAddr?.city || 'Bengaluru',
      state:
        current.state?.trim() ||
        defaultAddr?.state ||
        storeSettings.store_state ||
        'Karnataka',
      pincode: current.pincode?.trim() || defaultAddr?.pincode || '560038',
      zone: current.zone?.trim() || defaultAddr?.zone || 'Metro',
    };
  };

  const [form, setForm] = useState(() => ({
    customer_name: user?.full_name || '',
    customer_email: user?.email || '',
    customer_phone: user?.phone || '',
    line1: defaultAddr?.line1 || '',
    city: defaultAddr?.city || '',
    state: defaultAddr?.state || storeSettings.store_state || 'Karnataka',
    pincode: defaultAddr?.pincode || '',
    zone: defaultAddr?.zone || 'Metro',
  }));

  // Reset checkout form cleanly when active user account changes (login/logout/switch)
  const prevUserIdRef = useRef(user?.id || null);
  useEffect(() => {
    const nextId = user?.id || null;
    if (prevUserIdRef.current === nextId) return;
    prevUserIdRef.current = nextId;
    const addr = user?.addresses?.[0];
    setForm({
      customer_name: user?.full_name || '',
      customer_email: user?.email || '',
      customer_phone: user?.phone || '',
      line1: addr?.line1 || '',
      city: addr?.city || '',
      state: addr?.state || storeSettings.store_state || 'Karnataka',
      pincode: addr?.pincode || '',
      zone: addr?.zone || 'Metro',
    });
    setFailedPayment(null);
    setPaymentError('');
    setCouponInput(appliedCouponCode || '');
  }, [user, storeSettings.store_state, appliedCouponCode]);

  const [shippingSpeed, setShippingSpeed] = useState('standard');
  const [upiVpa, setUpiVpa] = useState('success@upi');
  const [copiedTestInfo, setCopiedTestInfo] = useState('');
  const [couponInput, setCouponInput] = useState(appliedCouponCode || '');
  const [couponFeedback, setCouponFeedback] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [failedPayment, setFailedPayment] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [verifyingStripe, setVerifyingStripe] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [showInvoice, setShowInvoice] = useState(false);
  const paymentSectionRef = useRef(null);

  // Embedded Stripe Payment Element state (auto-fills billing name, email, phone & address)
  const [stripeModalState, setStripeModalState] = useState({
    open: false,
    clientSecret: '',
    draftOrder: null,
    paymentMethodTypes: ['card', 'upi'],
  });

  // Interactive Terminal Modal state (for UPI QR, Card 3DS, Netbanking, Wallets, EMI)
  const [terminalState, setTerminalState] = useState({
    open: false,
    mode: 'upi',
    draftOrder: null,
    gatewayOrderId: null,
  });

  const verifiedSessionRef = useRef('');

  const razorpayKeyId =
    import.meta.env.VITE_RAZORPAY_KEY_ID || storeSettings.razorpay_key_id || '';
  const stripePubKey =
    import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ||
    storeSettings.stripe_publishable_key ||
    '';

  const activeCoupon = coupons.find(
    (c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase()
  );

  const totals = useMemo(
    () =>
      calculateOrderTotals({
        items,
        coupon: activeCoupon,
        customerState: form.state,
        zone: form.zone,
        shippingSpeed,
        storeSettings,
      }),
    [items, activeCoupon, form.state, form.zone, shippingSpeed, storeSettings]
  );

  const availableMethods = useMemo(() => {
    const methods = [];

    if (storeSettings.enable_stripe) {
      methods.push(
        {
          id: 'stripe',
          label: 'Stripe Checkout (Cards & UPI · Syncs to Stripe)',
          badge: 'Test Mode',
          note: stripePubKey
            ? 'Embedded Stripe Payment Element — Cards & UPI'
            : 'Hosted Stripe Checkout — Cards & UPI',
          icon: CreditCard,
        },
        {
          id: 'upi',
          label: 'UPI · GPay, PhonePe, Paytm (via Stripe)',
          badge: 'Stripe UPI · Test',
          note: 'Pays directly via Stripe UPI and records transaction in Stripe Dashboard',
          icon: QrCode,
        }
      );
    }

    if (storeSettings.enable_razorpay) {
      methods.push({
        id: 'razorpay',
        label: 'Razorpay Official Gateway',
        badge: 'Syncs to RZP Dashboard',
        note: razorpayKeyId
          ? 'Official Razorpay Checkout Modal (Test Mode)'
          : 'Razorpay Gateway (Unavailable until configured)',
        icon: CreditCard,
      });
    }

    if (!storeSettings.enable_stripe) {
      methods.push({
        id: 'upi',
        label: 'UPI · Mobile QR Scan & Apps',
        badge: 'Local Demo',
        note: 'Simulated UPI QR & VPA flow (enable Stripe in Settings to sync)',
        icon: QrCode,
      });
    }

    methods.push(
      {
        id: 'card',
        label: 'Credit / Debit Card (In-Page 3D Secure Demo)',
        badge: 'Local Demo',
        note: 'Simulated 3DS card terminal (use Stripe Checkout above to sync to Stripe)',
        icon: CreditCard,
      },
      {
        id: 'netbanking',
        label: 'Netbanking (Indian Retail Banks)',
        badge: 'Local Demo',
        note: 'Simulated bank portal authorization flow',
        icon: Landmark,
      },
      {
        id: 'wallet',
        label: 'Wallets & Pay Later',
        badge: 'Local Demo',
        note: 'Simulated digital wallet or BNPL debit',
        icon: Wallet,
      }
    );

    if (totals.totalAmount >= 3000) {
      methods.push({
        id: 'emi',
        label: 'No-Cost EMI',
        badge: `From ${formatINR(totals.totalAmount / 12)}/mo`,
        note: '3, 6, 9, or 12 monthly installments at 0% p.a. (Local Demo)',
        icon: CalendarClock,
      });
    }

    if (storeSettings.enable_cod) {
      methods.push({
        id: 'cod',
        label: 'Cash on Delivery (COD)',
        badge: 'Pay at Doorstep',
        note: 'Pay via cash or doorstep UPI scan upon delivery',
        icon: Banknote,
      });
    }

    return methods;
  }, [storeSettings, razorpayKeyId, stripePubKey, totals.totalAmount]);

  const [paymentMethod, setPaymentMethod] = useState(() =>
    storeSettings.enable_stripe ? 'stripe' : 'upi'
  );

  const normalizeFailureReason = (raw = '') => {
    const msg = String(raw || '').trim();
    if (/did not approve the PaymentIntent|authentication|requires_payment_method/i.test(msg)) {
      return 'Payment approval was declined or cancelled during authorization. You can retry or switch to another payment method below.';
    }
    return (
      msg || 'Transaction was declined or cancelled before completion. Please try again.'
    );
  };

  const triggerPaymentFailure = ({ reason, gateway = 'Payment Gateway', reference = '' }) => {
    const cleanReason = normalizeFailureReason(reason);
    setPaymentError(cleanReason);
    setFailedPayment({
      reason: cleanReason,
      gateway,
      reference,
      amount: totals.totalAmount,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Prevent browser bfcache back-navigation from leaving button stuck in "Connecting to Gateway..."
  useEffect(() => {
    const onPageShow = (e) => {
      if (e.persisted) setProcessing(false);
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const buildRecoveredStripeDraft = (data, refId) => {
    const fallbackItems = useCartStore.getState().items || [];
    const amountMajor = Number(data?.amount || data?.amount_total || 0) / 100 || totals.totalAmount;
    const customerState = data?.shipping?.address?.state || form.state || storeSettings.store_state || 'Karnataka';
    const fallbackTotals = calculateOrderTotals({
      items: fallbackItems,
      coupon: activeCoupon,
      customerState,
      zone: form.zone || 'Metro',
      shippingSpeed,
      storeSettings,
    });
    const ids = generateOrderIdentifiers(orders.length, storeSettings);
    const meta = data?.metadata || {};
    const channelHint = String(data?.payment_channel || meta.payment_channel || '').toLowerCase();
    const methodTypes = Array.isArray(data?.payment_method_types) ? data.payment_method_types : [];
    const isUpi = channelHint === 'upi' || (methodTypes.length === 1 && methodTypes[0] === 'upi');
    return {
      order_number: data?.order_number || meta.order_number || ids.orderNumber,
      invoice_number: data?.invoice_number || meta.invoice_number || ids.invoiceNumber,
      user_id: user?.id || null,
      customer_name:
        data?.customer_name ||
        meta.customer_name ||
        form.customer_name?.trim() ||
        user?.full_name ||
        'Customer',
      customer_email:
        data?.customer_email || form.customer_email?.trim() || user?.email || 'guest@kova.studio',
      customer_phone:
        data?.shipping?.phone || form.customer_phone?.trim() || user?.phone || '',
      shipping_address: {
        line1: data?.shipping?.address?.line1 || form.line1?.trim() || '',
        city: data?.shipping?.address?.city || form.city?.trim() || '',
        state: customerState,
        pincode: data?.shipping?.address?.postal_code || form.pincode?.trim() || '',
        zone: form.zone || 'Metro',
      },
      status: 'Confirmed',
      payment_method: isUpi ? 'upi' : 'stripe',
      payment_status: 'paid',
      payment_reference: data?.payment_intent || refId,
      currency: storeSettings.currency_code || 'INR',
      seller_snapshot: buildSellerSnapshot(storeSettings),
      tax_inclusive: fallbackTotals.taxInclusive,
      shipping_gst_amount: fallbackTotals.shippingGstAmount,
      coupon_code:
        meta.coupon_code && meta.coupon_code !== 'NONE'
          ? meta.coupon_code
          : fallbackTotals.couponEval.valid
          ? activeCoupon?.code || null
          : null,
      discount_amount: fallbackTotals.discountAmount,
      subtotal: fallbackItems.length ? fallbackTotals.subtotal : amountMajor,
      tax_type: fallbackTotals.taxType,
      cgst_amount: fallbackTotals.cgstAmount,
      sgst_amount: fallbackTotals.sgstAmount,
      igst_amount: fallbackTotals.igstAmount,
      shipping_fee: fallbackTotals.shippingFee,
      total_amount: amountMajor || fallbackTotals.totalAmount,
      items: fallbackTotals.enrichedItems,
    };
  };

  // Handle Stripe Checkout Session & PaymentIntent redirect verification
  useEffect(() => {
    const sessionId = searchParams.get('stripe_session_id');
    const paymentIntentId = searchParams.get('payment_intent');
    const redirectStatus = searchParams.get('redirect_status');
    const cancelled = searchParams.get('stripe_cancelled');

    if (cancelled) {
      triggerPaymentFailure({
        reason: 'Stripe test payment was cancelled. You can retry or switch payment method.',
        gateway: 'Stripe Checkout',
      });
      navigate('/checkout', { replace: true });
      return;
    }

    if (paymentIntentId && verifiedSessionRef.current !== paymentIntentId) {
      verifiedSessionRef.current = paymentIntentId;
      const verifyIntentReturn = async () => {
        setVerifyingStripe(true);
        setPaymentError('');
        try {
          if (redirectStatus === 'failed') {
            const resp = await fetch(
              `/api/stripe/verify-intent?payment_intent=${encodeURIComponent(paymentIntentId)}`
            );
            const data = await resp.json().catch(() => ({}));
            throw new Error(
              data.error || 'Stripe authentication failed or card was declined.'
            );
          }
          const resp = await fetch(
            `/api/stripe/verify-intent?payment_intent=${encodeURIComponent(paymentIntentId)}`
          );
          const data = await resp.json();
          if (!resp.ok || !data.verified) {
            throw new Error(
              data.error || `Stripe payment status: ${data.status || 'incomplete'}`
            );
          }

          const storedDraft = loadStripeDraft({ intentId: paymentIntentId });
          const draftOrder = storedDraft || buildRecoveredStripeDraft(data, paymentIntentId);

          const created = createOrder({
            ...draftOrder,
            status: 'Confirmed',
            payment_method: draftOrder.payment_method === 'upi' ? 'upi' : 'stripe',
            payment_status: 'paid',
            payment_reference: paymentIntentId,
            payment_channel:
              draftOrder.payment_method === 'upi' ? 'Stripe UPI' : 'Stripe Payment Element',
          });

          clearStripeDraft({ intentId: paymentIntentId });
          clearCart();
          setCompletedOrder(created);
          setFailedPayment(null);
          navigate('/checkout', { replace: true });
        } catch (err) {
          triggerPaymentFailure({
            reason: err.message || 'Unable to verify Stripe PaymentIntent.',
            gateway: 'Stripe',
            reference: paymentIntentId,
          });
          navigate('/checkout', { replace: true });
        } finally {
          setVerifyingStripe(false);
        }
      };
      verifyIntentReturn();
      return;
    }

    if (!sessionId || verifiedSessionRef.current === sessionId) return;
    verifiedSessionRef.current = sessionId;

    const verifyStripeReturn = async () => {
      setVerifyingStripe(true);
      setPaymentError('');
      try {
        const resp = await fetch(
          `/api/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`
        );
        const data = await resp.json();
        if (!resp.ok || !data.verified) {
          throw new Error(
            data.error || `Stripe payment status: ${data.payment_status || 'unpaid'}`
          );
        }

        const storedDraft = loadStripeDraft({ sessionId });
        const draftOrder = storedDraft || buildRecoveredStripeDraft(data, sessionId);

        const created = createOrder({
          ...draftOrder,
          status: 'Confirmed',
          payment_method: draftOrder.payment_method === 'upi' ? 'upi' : 'stripe',
          payment_status: 'paid',
          payment_reference: data.payment_intent || sessionId,
          payment_channel:
            draftOrder.payment_method === 'upi' ? 'Stripe UPI' : 'Stripe Checkout',
        });

        clearStripeDraft({ sessionId });
        clearCart();
        setCompletedOrder(created);
        setFailedPayment(null);
        navigate('/checkout', { replace: true });
      } catch (err) {
        triggerPaymentFailure({
          reason: err.message || 'Unable to verify Stripe Checkout session.',
          gateway: 'Stripe Checkout',
          reference: sessionId,
        });
        navigate('/checkout', { replace: true });
      } finally {
        setVerifyingStripe(false);
      }
    };

    verifyStripeReturn();
  }, [searchParams, createOrder, clearCart, navigate]);

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      clearCoupon();
      setCouponFeedback('');
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === code);
    if (!found) {
      setCouponFeedback('Coupon code not found.');
      return;
    }
    setCouponCode(code);
    setCouponFeedback('');
  };

  const buildOrderDraft = (method, sourceForm = form) => {
    const { orderNumber, invoiceNumber } = generateOrderIdentifiers(orders.length, storeSettings);
    return {
      order_number: orderNumber,
      invoice_number: invoiceNumber,
      user_id: user?.id || null,
      customer_name: sourceForm.customer_name.trim(),
      customer_email: sourceForm.customer_email.trim(),
      customer_phone: sourceForm.customer_phone.trim(),
      shipping_address: {
        line1: sourceForm.line1.trim(),
        city: sourceForm.city.trim(),
        state: sourceForm.state,
        pincode: sourceForm.pincode.trim(),
        zone: sourceForm.zone,
      },
      status: method === 'cod' ? 'Pending' : 'Confirmed',
      payment_method: method,
      payment_status: method === 'cod' ? 'pending' : 'paid',
      currency: storeSettings.currency_code || 'INR',
      seller_snapshot: buildSellerSnapshot(storeSettings),
      tax_inclusive: totals.taxInclusive,
      shipping_gst_amount: totals.shippingGstAmount,
      upi_vpa: method === 'upi' ? upiVpa.trim() || 'success@upi' : undefined,
      coupon_code: totals.couponEval.valid ? activeCoupon.code : null,
      discount_amount: totals.discountAmount,
      subtotal: totals.subtotal,
      tax_type: totals.taxType,
      cgst_amount: totals.cgstAmount,
      sgst_amount: totals.sgstAmount,
      igst_amount: totals.igstAmount,
      shipping_fee: totals.shippingFee,
      total_amount: totals.totalAmount,
      items: totals.enrichedItems,
    };
  };

  const createOptionalRazorpayOrderId = async (draftOrder) => {
    if (!razorpayKeyId) return null;
    try {
      const resp = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: draftOrder.order_number,
          invoiceNumber: draftOrder.invoice_number,
          totalAmount: draftOrder.total_amount,
          customerEmail: draftOrder.customer_email,
          taxType: draftOrder.tax_type,
        }),
      });
      const data = await resp.json();
      return resp.ok ? data.orderId : null;
    } catch {
      return null;
    }
  };

  const handleStripeCheckout = async (draftOrder, paymentMethodTypes = ['card', 'upi']) => {
    const itemsSummary = draftOrder.items
      .map((i) => `${i.quantity}x ${i.product_name} (${i.variant_name})`)
      .join(', ');

    const resp = await fetch('/api/stripe/create-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin: getAppUrl(),
        orderNumber: draftOrder.order_number,
        invoiceNumber: draftOrder.invoice_number,
        customerName: draftOrder.customer_name,
        customerEmail: draftOrder.customer_email,
        totalAmount: draftOrder.total_amount,
        itemsSummary,
        taxType: draftOrder.tax_type,
        totalTax: totals.totalTax,
        couponCode: draftOrder.coupon_code,
        paymentMethodTypes,
        preferredMethod: draftOrder.payment_method,
      }),
    });

    const data = await resp.json();
    if (!resp.ok || !data.url) {
      throw new Error(data.error || 'Could not initiate Stripe Checkout session.');
    }

    saveStripeDraft(draftOrder, { sessionId: data.sessionId || '' });
    window.location.href = data.url;
  };

  const handleEmbeddedStripeCheckout = async (
    draftOrder,
    paymentMethodTypes = ['card', 'upi']
  ) => {
    if (!stripePubKey) {
      await handleStripeCheckout(draftOrder, paymentMethodTypes);
      return;
    }

    const resp = await fetch('/api/stripe/create-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNumber: draftOrder.order_number,
        invoiceNumber: draftOrder.invoice_number,
        customerName: draftOrder.customer_name,
        customerEmail: draftOrder.customer_email,
        customerPhone: draftOrder.customer_phone,
        shippingAddress: draftOrder.shipping_address,
        totalAmount: draftOrder.total_amount,
        taxType: draftOrder.tax_type,
        totalTax: totals.totalTax,
        couponCode: draftOrder.coupon_code,
        paymentMethodTypes,
        preferredMethod: draftOrder.payment_method,
      }),
    });

    const data = await resp.json();
    if (!resp.ok || !data.clientSecret) {
      throw new Error(data.error || 'Could not initiate embedded Stripe payment.');
    }

    saveStripeDraft(draftOrder, { intentId: data.paymentIntentId || '' });
    setProcessing(false);
    setStripeModalState({
      open: true,
      clientSecret: data.clientSecret,
      draftOrder,
      paymentMethodTypes,
    });
  };

  const handleRazorpayCheckout = async (draftOrder) => {
    const scriptReady = await loadRazorpayScript();
    if (!scriptReady || !window.Razorpay) {
      throw new Error('Failed to load Razorpay Checkout SDK.');
    }

    const accessToken = await getSupabaseAccessToken();
    const authHeaders = {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    };

    const orderResp = await fetch('/api/razorpay/create-order', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        orderNumber: draftOrder.order_number,
        invoiceNumber: draftOrder.invoice_number,
        totalAmount: draftOrder.total_amount,
        customerName: draftOrder.customer_name,
        customerEmail: draftOrder.customer_email,
        customerPhone: draftOrder.customer_phone,
        shippingAddress: draftOrder.shipping_address,
        shippingSpeed,
        couponCode: draftOrder.coupon_code,
        taxType: draftOrder.tax_type,
        items: items.map((it) => ({
          id: it.id,
          sku: it.sku,
          variantSku: it.variantSku,
          variantName: it.variantName,
          name: it.name,
          hsn_code: it.hsn_code,
          gst_rate: it.gst_rate,
          price_inr: it.price_inr,
          quantity: it.quantity,
        })),
      }),
    });

    const orderData = await orderResp.json();
    if (!orderResp.ok || !orderData.orderId) {
      throw new Error(orderData.error || 'Failed to create Razorpay order.');
    }

    const rzp = new window.Razorpay({
      key: orderData.keyId || razorpayKeyId,
      amount: orderData.amount,
      currency: orderData.currency || 'INR',
      name: storeSettings.store_name || 'KOVA Studio',
      description: `Order ${orderData.orderNumber || draftOrder.order_number}`,
      order_id: orderData.orderId,
      prefill: {
        name: draftOrder.customer_name,
        email: draftOrder.customer_email,
        contact: draftOrder.customer_phone,
      },
      notes: {
        order_number: orderData.orderNumber || draftOrder.order_number,
        invoice_number: orderData.invoiceNumber || draftOrder.invoice_number,
      },
      theme: {
        color: '#111111',
      },
      modal: {
        ondismiss: () => {
          setProcessing(false);
          triggerPaymentFailure({
            reason: 'Razorpay checkout was closed before payment completed.',
            gateway: 'Razorpay',
          });
        },
      },
      handler: async (response) => {
        try {
          const freshToken = await getSupabaseAccessToken();
          const verifyResp = await fetch('/api/razorpay/verify-payment', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(freshToken ? { Authorization: `Bearer ${freshToken}` } : {}),
            },
            body: JSON.stringify({
              ...response,
              internalOrderId: orderData.internalOrderId || undefined,
              orderNumber: orderData.orderNumber || draftOrder.order_number,
            }),
          });
          const verifyData = await verifyResp.json();
          if (!verifyResp.ok || !verifyData.verified) {
            throw new Error(verifyData.error || 'Razorpay signature verification failed.');
          }

          const verifiedOrder = verifyData.order
            ? upsertVerifiedOrder(verifyData.order, {
                ...draftOrder,
                order_number: orderData.orderNumber || draftOrder.order_number,
                invoice_number: orderData.invoiceNumber || draftOrder.invoice_number,
                razorpay_order_id: orderData.orderId,
                payment_method: 'razorpay',
                payment_channel: verifyData.payment_method || 'razorpay',
                payment_status: 'paid',
                status: 'Confirmed',
                payment_reference: response.razorpay_payment_id,
              })
            : createOrder(
                {
                  ...draftOrder,
                  order_number: orderData.orderNumber || draftOrder.order_number,
                  invoice_number: orderData.invoiceNumber || draftOrder.invoice_number,
                  razorpay_order_id: orderData.orderId,
                  status: 'Confirmed',
                  payment_method: 'razorpay',
                  payment_channel: verifyData.payment_method || 'razorpay',
                  payment_status: 'paid',
                  payment_reference: response.razorpay_payment_id,
                },
                { skipConfirmationEmail: Boolean(verifyData.email_sent) }
              );

          clearCart();
          setFailedPayment(null);
          setCompletedOrder(verifiedOrder);
        } catch (err) {
          triggerPaymentFailure({
            reason: err.message || 'Razorpay verification failed.',
            gateway: 'Razorpay',
            reference: response?.razorpay_payment_id || '',
          });
        } finally {
          setProcessing(false);
        }
      },
    });

    rzp.on('payment.failed', (resp) => {
      setProcessing(false);
      triggerPaymentFailure({
        reason: resp?.error?.description || 'Razorpay test payment failed.',
        gateway: 'Razorpay',
        reference: resp?.error?.metadata?.payment_id || '',
      });
    });

    rzp.open();
  };

  const handlePlaceOrder = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setPaymentError('');
    setFailedPayment(null);

    const resolvedForm = {
      ...form,
      customer_name: form.customer_name?.trim() || '',
      customer_email: form.customer_email?.trim() || '',
      customer_phone: form.customer_phone?.trim() || '',
      line1: form.line1?.trim() || '',
      city: form.city?.trim() || '',
      pincode: form.pincode?.trim() || '',
    };

    if (!resolvedForm.customer_name) {
      triggerPaymentFailure({
        reason: 'Please enter your full name before proceeding to payment.',
        gateway: 'Checkout Details',
      });
      return;
    }

    if (!resolvedForm.customer_email.includes('@')) {
      triggerPaymentFailure({
        reason: 'Please enter a valid email address before proceeding to payment.',
        gateway: 'Checkout Details',
      });
      return;
    }

    if (!resolvedForm.line1 || !resolvedForm.city) {
      triggerPaymentFailure({
        reason: 'Please enter your street address and city before proceeding to payment.',
        gateway: 'Checkout Details',
      });
      return;
    }

    const pinCheck = validatePincodeDelivery(resolvedForm.pincode, storeSettings);
    if (!pinCheck.valid) {
      triggerPaymentFailure({
        reason: pinCheck.reason,
        gateway: 'Checkout Details',
      });
      return;
    }

    const selectedMethod = availableMethods.some((m) => m.id === paymentMethod)
      ? paymentMethod
      : availableMethods[0]?.id;

    if (!selectedMethod) {
      triggerPaymentFailure({
        reason: 'Please select a payment method to complete settlement.',
        gateway: 'Payment Method',
      });
      return;
    }

    setProcessing(true);
    const draftOrder = buildOrderDraft(selectedMethod, resolvedForm);

    try {
      if (selectedMethod === 'stripe') {
        await handleEmbeddedStripeCheckout(draftOrder, ['card', 'upi']);
        return;
      }

      if (selectedMethod === 'upi' && storeSettings.enable_stripe) {
        if (!upiVpa.trim()) setUpiVpa('success@upi');
        await handleEmbeddedStripeCheckout(draftOrder, ['upi']);
        return;
      }

      if (selectedMethod === 'razorpay') {
        await handleRazorpayCheckout(draftOrder);
        return;
      }

      if (selectedMethod === 'cod') {
        const created = createOrder({
          ...draftOrder,
          payment_reference: 'COD-COLLECT',
        });
        clearCart();
        setCompletedOrder(created);
        setProcessing(false);
        return;
      }

      // Interactive Real-Feel Terminal (UPI QR, Card 3DS, Netbanking, Wallet, EMI)
      const gatewayOrderId = await createOptionalRazorpayOrderId(draftOrder);
      setProcessing(false);
      setTerminalState({
        open: true,
        mode: selectedMethod,
        draftOrder,
        gatewayOrderId,
      });
    } catch (err) {
      triggerPaymentFailure({
        reason: err.message || 'Payment gateway error.',
        gateway: selectedMethod.toUpperCase(),
      });
      setProcessing(false);
    }
  };

  const handleTerminalSuccess = ({ payment_reference, payment_channel, gateway_order_id }) => {
    const draft = terminalState.draftOrder;
    if (!draft) return;

    const created = createOrder({
      ...draft,
      status: 'Confirmed',
      payment_status: 'paid',
      payment_reference: gateway_order_id
        ? `${payment_reference} (${gateway_order_id})`
        : payment_reference,
      payment_channel,
    });

    setTerminalState({ open: false, mode: 'upi', draftOrder: null, gatewayOrderId: null });
    clearCart();
    setCompletedOrder(created);
  };

  if (verifyingStripe) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#6B6B6B]">
          Stripe Checkout
        </p>
        <h1 className="text-2xl font-semibold">Verifying Test Payment...</h1>
        <p className="text-sm text-[#6B6B6B]">
          Confirming settlement status with Stripe and generating your GST Tax Invoice.
        </p>
      </div>
    );
  }

  if (completedOrder) {
    const easePro = [0.22, 1, 0.36, 1];
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: easePro }}
          className="relative bg-white border border-[#E5E5E0] overflow-hidden"
        >
          {/* Minimal architectural settlement bar */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.7, ease: easePro }}
            style={{ transformOrigin: 'left' }}
            className="h-[2px] w-full bg-[#2D4A3E]"
          />

          <div className="p-8 sm:p-10 space-y-6">
            {/* Pro minimal SVG precision check seal */}
            <div className="flex items-center gap-4">
              <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                <motion.span
                  initial={{ scale: 0.8, opacity: 0.4 }}
                  animate={{ scale: 1.35, opacity: 0 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                  className="absolute inset-0 rounded-full border border-[#2D4A3E]"
                />
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.35, ease: easePro }}
                  className="w-12 h-12 rounded-full bg-[#2D4A3E]/8 flex items-center justify-center"
                >
                  <svg
                    viewBox="0 0 36 36"
                    className="w-8 h-8"
                    fill="none"
                    aria-hidden="true"
                  >
                    <motion.circle
                      cx="18"
                      cy="18"
                      r="15"
                      stroke="#2D4A3E"
                      strokeWidth="1.5"
                      initial={{ pathLength: 0, opacity: 0.4 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.5, ease: easePro }}
                    />
                    <motion.path
                      d="M11.5 18.5L16 23L25 13.5"
                      stroke="#2D4A3E"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.35, delay: 0.28, ease: easePro }}
                    />
                  </svg>
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.15, ease: easePro }}
                className="space-y-0.5"
              >
                <div className="flex items-center gap-2 text-[#2D4A3E]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2D4A3E]" />
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em]">
                    {completedOrder.payment_status === 'paid'
                      ? 'Payment Settled · Order Confirmed'
                      : 'Order Confirmed'}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-[#6B6B6B]">
                  {completedOrder.payment_channel || completedOrder.payment_method.toUpperCase()}
                </p>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.22, ease: easePro }}
            >
              <h1 className="text-2xl sm:text-3xl font-semibold">
                Thank you, {completedOrder.customer_name}.
              </h1>
              <p className="text-sm text-[#6B6B6B] mt-2">
                Your order{' '}
                <span className="font-mono text-[#111111] font-medium">
                  {completedOrder.order_number}
                </span>{' '}
                has been registered with invoice{' '}
                <span className="font-mono text-[#111111] font-medium">
                  {completedOrder.invoice_number}
                </span>
                .
              </p>
              {completedOrder.payment_reference && (
                <p className="font-mono text-xs text-[#6B6B6B] mt-1">
                  Payment Ref: {completedOrder.payment_reference}
                  {completedOrder.payment_channel
                    ? ` · ${completedOrder.payment_channel}`
                    : ''}
                </p>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.32, ease: easePro }}
              className="bg-[#F9F8F6] border border-[#E5E5E0] p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs"
            >
              <div>
                <p className="font-mono text-[10px] uppercase text-[#6B6B6B]">Total Paid</p>
                <p className="font-mono font-semibold mt-1">
                  {formatINR(completedOrder.total_amount)}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase text-[#6B6B6B]">Tax Regime</p>
                <p className="font-mono mt-1">
                  {completedOrder.tax_type === 'CGST_SGST' ? 'CGST + SGST' : 'IGST'}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase text-[#6B6B6B]">Method</p>
                <p className="font-mono uppercase mt-1">{completedOrder.payment_method}</p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase text-[#6B6B6B]">Status</p>
                <p className="font-mono text-[#2D4A3E] mt-1">{completedOrder.status}</p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.4, ease: easePro }}
              className="flex flex-wrap gap-3 pt-2"
            >
              <button
                type="button"
                onClick={() => setShowInvoice(true)}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#111111] text-white text-xs font-mono uppercase tracking-[0.14em] hover:bg-[#2A2A2A] cursor-pointer"
              >
                <FileText className="w-4 h-4" /> View / Print GST Invoice
              </button>
              <Link
                to={`/track-order?order=${encodeURIComponent(completedOrder.order_number)}`}
                className="inline-flex items-center gap-2 px-5 py-3 border border-[#111111] text-xs font-mono uppercase tracking-[0.14em] hover:bg-[#111111] hover:text-white transition-colors"
              >
                <Truck className="w-4 h-4" /> Track Order
              </Link>
              <Link
                to="/account"
                className="inline-flex items-center gap-2 px-5 py-3 border border-[#E5E5E0] text-xs font-mono uppercase tracking-[0.14em] hover:border-[#111111]"
              >
                Order History
              </Link>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-5 py-3 border border-[#E5E5E0] text-xs font-mono uppercase tracking-[0.14em] hover:border-[#111111]"
              >
                Continue Shopping
              </Link>
            </motion.div>
          </div>
        </motion.div>

        {showInvoice && (
          <GstInvoiceModal
            order={completedOrder}
            onClose={() => setShowInvoice(false)}
          />
        )}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-4">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#6B6B6B]">
          Empty Bag
        </p>
        <h1 className="text-2xl font-semibold">Nothing in Checkout</h1>
        <p className="text-sm text-[#6B6B6B]">
          Add objects from the catalog before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-5 py-3 bg-[#111111] text-white text-xs font-mono uppercase tracking-[0.14em]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Explore Catalog
        </Link>
      </div>
    );
  }

  const ctaLabel =
    processing
      ? 'Connecting to Gateway...'
      : paymentMethod === 'upi'
      ? storeSettings.enable_stripe
        ? `Pay via Stripe UPI — ${formatINR(totals.totalAmount)}`
        : `Scan UPI QR & Pay — ${formatINR(totals.totalAmount)}`
      : paymentMethod === 'stripe'
      ? `Pay via Stripe — ${formatINR(totals.totalAmount)}`
      : paymentMethod === 'razorpay'
      ? `Pay via Razorpay — ${formatINR(totals.totalAmount)}`
      : paymentMethod === 'cod'
      ? `Complete COD Order — ${formatINR(totals.totalAmount)}`
      : `Proceed to Pay — ${formatINR(totals.totalAmount)}`;

  const shortCtaLabel =
    processing
      ? 'Connecting...'
      : paymentMethod === 'cod'
      ? `Complete COD · ${formatINR(totals.totalAmount)}`
      : `Pay · ${formatINR(totals.totalAmount)}`;

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-12 pb-24 lg:pb-14">
      <div className="border-b border-[#E5E5E0] pb-4 sm:pb-6 mb-6 sm:mb-8 flex items-end justify-between">
        <div>
          <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Encrypted Checkout · GST &amp; Multi-Mode Gateways
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Shipping &amp; Settlement</h1>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] text-[#6B6B6B]">
          <Lock className="w-3.5 h-3.5" /> Origin: {storeSettings.store_state}
        </span>
      </div>

      <AnimatePresence>
        {failedPayment && (
          <PaymentFailedCard
            failure={failedPayment}
            onRetry={() => handlePlaceOrder()}
            onSwitchMethod={() => {
              paymentSectionRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
              });
            }}
            onDismiss={() => setFailedPayment(null)}
          />
        )}
      </AnimatePresence>

      <form
        id="kova-checkout-form"
        onSubmit={handlePlaceOrder}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8"
      >
        {/* Left Column: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-6 text-xs">
          {/* Quick Saved Address Fill */}
          {user?.addresses?.length > 0 && (
            <div className="bg-white border border-[#E5E5E0] p-4 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                Saved Addresses:
              </span>
              <div className="flex flex-wrap gap-2">
                {user.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        line1: addr.line1,
                        city: addr.city,
                        state: addr.state,
                        pincode: addr.pincode,
                        zone: addr.zone || 'Metro',
                      }))
                    }
                    className="px-3 py-1.5 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[11px] cursor-pointer"
                  >
                    Use {addr.label} ({addr.city})
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Contact & Address */}
          <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">1. Contact &amp; Delivery Address</h2>
              <button
                type="button"
                onClick={() => setForm((prev) => fillMissingCheckoutFields(prev))}
                className="px-3 py-1.5 border border-[#E5E5E0] bg-[#F9F8F6] hover:border-[#111111] font-mono text-[10px] uppercase tracking-[0.12em] cursor-pointer"
              >
                Auto-Fill Test Info
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  Full Name *
                </label>
                <input
                  required
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  className="w-full px-3 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  Email *
                </label>
                <input
                  required
                  type="email"
                  value={form.customer_email}
                  onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                  className="w-full px-3 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  Phone *
                </label>
                <input
                  required
                  value={form.customer_phone}
                  onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                  placeholder="+91 98..."
                  className="w-full px-3 py-2.5 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Street Address *
              </label>
              <input
                required
                value={form.line1}
                onChange={(e) => setForm({ ...form, line1: e.target.value })}
                placeholder="Building, Street, Locality"
                className="w-full px-3 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  City *
                </label>
                <input
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-3 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  State (Determines GST) *
                </label>
                <select
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full px-3 py-2.5 border border-[#E5E5E0] bg-white focus:outline-none focus:border-[#111111]"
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
                  Pincode *
                </label>
                <input
                  required
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  placeholder="560038"
                  className="w-full px-3 py-2.5 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>
          </section>

          {/* Shipping Zone & Speed */}
          <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Truck className="w-4 h-4" /> 2. Shipping Zone &amp; Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {['Metro', 'Rest of India', 'North East & Islands'].map((zone) => (
                <button
                  key={zone}
                  type="button"
                  onClick={() => setForm({ ...form, zone })}
                  className={`p-3 border text-left cursor-pointer transition-colors ${
                    form.zone === zone
                      ? 'border-[#111111] bg-[#F9F8F6]'
                      : 'border-[#E5E5E0] hover:border-[#111111]'
                  }`}
                >
                  <p className="font-medium">{zone}</p>
                  <p className="font-mono text-[11px] text-[#6B6B6B] mt-0.5">
                    Base {formatINR(storeSettings.zone_rates?.[zone] ?? 199)}
                  </p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShippingSpeed('standard')}
                className={`p-3.5 border text-left cursor-pointer flex justify-between items-center ${
                  shippingSpeed === 'standard'
                    ? 'border-[#111111] bg-[#F9F8F6]'
                    : 'border-[#E5E5E0]'
                }`}
              >
                <div>
                  <p className="font-medium">Standard Insured Ground</p>
                  <p className="text-[#6B6B6B]">
                    Free above {formatINR(storeSettings.free_shipping_threshold)}
                  </p>
                </div>
                <span className="font-mono font-medium">
                  {totals.discountedSubtotal >=
                  Number(storeSettings.free_shipping_threshold)
                    ? 'FREE'
                    : formatINR(storeSettings.zone_rates?.[form.zone] ?? 199)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShippingSpeed('express')}
                className={`p-3.5 border text-left cursor-pointer flex justify-between items-center ${
                  shippingSpeed === 'express'
                    ? 'border-[#111111] bg-[#F9F8F6]'
                    : 'border-[#E5E5E0]'
                }`}
              >
                <div>
                  <p className="font-medium">Express Air Priority (1–2 Days)</p>
                  <p className="text-[#6B6B6B]">Flat priority air rate</p>
                </div>
                <span className="font-mono font-medium">
                  {formatINR(storeSettings.express_shipping_rate)}
                </span>
              </button>
            </div>
          </section>

          {/* Payment Gateway */}
          <section
            ref={paymentSectionRef}
            id="payment-method-section"
            className="bg-white border border-[#E5E5E0] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <CreditCard className="w-4 h-4" /> 3. Payment Method
              </h2>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#2D4A3E]">
                All Modes · Test Enabled
              </span>
            </div>

            <div className="space-y-2.5">
              {availableMethods.map((method) => {
                const Icon = method.icon;
                const active = paymentMethod === method.id;
                return (
                  <label
                    key={method.id}
                    className={`flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-3 p-3.5 sm:p-4 border cursor-pointer transition-colors ${
                      active
                        ? 'border-[#111111] bg-[#F9F8F6]'
                        : 'border-[#E5E5E0] hover:border-[#111111]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="payment_method"
                        checked={active}
                        onChange={() => setPaymentMethod(method.id)}
                        className="mt-1"
                      />
                      <div>
                        <p className="font-medium flex items-center gap-2">
                          <Icon className="w-3.5 h-3.5 text-[#111111]" />
                          <span>{method.label}</span>
                        </p>
                        <p className="font-mono text-[11px] text-[#6B6B6B] mt-0.5">
                          {method.note}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] uppercase px-2 py-0.5 border border-[#E5E5E0] bg-white shrink-0">
                      {method.badge}
                    </span>
                  </label>
                );
              })}
            </div>

            {paymentMethod === 'upi' && (
              <div className="p-4 bg-[#F9F8F6] border border-[#E5E5E0] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                    Auto-Filled Test UPI ID (VPA)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setUpiVpa('success@upi')}
                      className="px-2.5 py-1 border border-[#E5E5E0] bg-white hover:border-[#111111] font-mono text-[10px] uppercase cursor-pointer"
                    >
                      Auto-Fill Test UPI
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(upiVpa || 'success@upi');
                        setCopiedTestInfo('upi');
                        setTimeout(() => setCopiedTestInfo(''), 1800);
                      }}
                      className="px-2.5 py-1 border border-[#111111] bg-[#111111] text-white font-mono text-[10px] uppercase cursor-pointer"
                    >
                      {copiedTestInfo === 'upi' ? 'Copied' : 'Copy UPI ID'}
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={upiVpa}
                  onChange={(e) => setUpiVpa(e.target.value)}
                  placeholder="success@upi"
                  className="w-full px-3 py-2 font-mono bg-white border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
                <p className="font-mono text-[10px] text-[#6B6B6B]">
                  {storeSettings.enable_stripe
                    ? 'Stripe Test UPI uses success@upi — copied & ready if Stripe asks on checkout.stripe.com.'
                    : 'Auto-filled into the UPI payment terminal.'}
                </p>
              </div>
            )}

            {paymentMethod === 'stripe' && (
              <div className="p-3.5 bg-[#F9F8F6] border border-[#E5E5E0] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                <span className="text-[#6B6B6B]">
                  Test Card: <strong className="text-[#111111]">4242 4242 4242 4242</strong> ·
                  Test UPI: <strong className="text-[#111111]">success@upi</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText('4242424242424242');
                      setCopiedTestInfo('card');
                      setTimeout(() => setCopiedTestInfo(''), 1800);
                    }}
                    className="px-2 py-1 border border-[#E5E5E0] bg-white hover:border-[#111111] text-[10px] uppercase cursor-pointer"
                  >
                    {copiedTestInfo === 'card' ? 'Copied Card' : 'Copy Card'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText('success@upi');
                      setCopiedTestInfo('upi_s');
                      setTimeout(() => setCopiedTestInfo(''), 1800);
                    }}
                    className="px-2 py-1 border border-[#E5E5E0] bg-white hover:border-[#111111] text-[10px] uppercase cursor-pointer"
                  >
                    {copiedTestInfo === 'upi_s' ? 'Copied UPI' : 'Copy UPI'}
                  </button>
                </div>
              </div>
            )}

          </section>
        </div>

        {/* Right Column: Summary & GST Breakdown */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 bg-white border border-[#E5E5E0] p-4 sm:p-6 space-y-5 text-xs">
            <h2 className="text-base font-semibold">Order Summary</h2>

            <div className="divide-y divide-[#E5E5E0] max-h-64 overflow-y-auto">
              {items.map((item) => (
                <div key={item.key} className="py-3 flex items-center gap-3">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    className="w-12 h-14 object-cover border border-[#E5E5E0] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{item.name}</p>
                    <p className="font-mono text-[11px] text-[#6B6B6B]">
                      {item.variantName} × {item.quantity} · GST {item.gst_rate}%
                    </p>
                  </div>
                  <p className="font-mono font-medium">
                    {formatINR(item.price_inr * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            {/* Coupon Code */}
            <div className="pt-2 border-t border-[#E5E5E0] space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon (e.g. KOVA10)"
                    className="w-full pl-8 pr-3 py-2 font-mono uppercase border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 border border-[#111111] font-mono uppercase tracking-[0.1em] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {(couponFeedback || totals.couponEval.message) && (
                <p
                  className={`font-mono text-[11px] ${
                    totals.couponEval.valid ? 'text-[#2D4A3E]' : 'text-red-700'
                  }`}
                >
                  {couponFeedback || totals.couponEval.message}
                </p>
              )}
            </div>

            {/* GST + Totals */}
            <div className="space-y-2 pt-3 border-t border-[#E5E5E0]">
              <div className="flex justify-between text-[#6B6B6B]">
                <span>Subtotal ({totals.taxInclusive ? 'MRP incl. GST' : 'Excl. GST'})</span>
                <span className="font-mono text-[#111111]">
                  {formatINR(totals.subtotal)}
                </span>
              </div>

              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-[#2D4A3E]">
                  <span>Discount ({activeCoupon?.code})</span>
                  <span className="font-mono">-{formatINR(totals.discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between text-[#6B6B6B] pt-1 border-t border-[#E5E5E0]">
                <span>Taxable Value</span>
                <span className="font-mono text-[#111111]">
                  {formatINR(totals.taxableValue)}
                </span>
              </div>

              {totals.taxType === 'CGST_SGST' ? (
                <>
                  <div className="flex justify-between text-[#6B6B6B]">
                    <span>CGST (Intra-State · {form.state})</span>
                    <span className="font-mono text-[#111111]">
                      {formatINR(totals.cgstAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#6B6B6B]">
                    <span>SGST (Intra-State · {form.state})</span>
                    <span className="font-mono text-[#111111]">
                      {formatINR(totals.sgstAmount)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-[#6B6B6B]">
                  <span>IGST (Inter-State · {form.state})</span>
                  <span className="font-mono text-[#111111]">
                    {formatINR(totals.igstAmount)}
                  </span>
                </div>
              )}

              <div className="flex justify-between text-[#6B6B6B]">
                <span>Shipping ({form.zone})</span>
                <span className="font-mono text-[#111111]">
                  {totals.shippingFee === 0 ? 'FREE' : formatINR(totals.shippingFee)}
                </span>
              </div>

              <div className="flex justify-between pt-3 border-t border-[#111111] text-base font-semibold">
                <span>Total Payable</span>
                <span className="font-mono">{formatINR(totals.totalAmount)}</span>
              </div>
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={processing}
              className="w-full py-4 bg-[#111111] text-white font-mono uppercase tracking-[0.16em] hover:bg-[#2A2A2A] transition-colors cursor-pointer"
            >
              {ctaLabel}
            </motion.button>
          </div>
        </div>
      </form>

      {/* Mobile Sticky Checkout Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E5E0] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3 shadow-sm">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
            Total ({items.reduce((s, i) => s + i.quantity, 0)} {items.reduce((s, i) => s + i.quantity, 0) === 1 ? 'item' : 'items'})
          </p>
          <p className="font-mono text-base font-semibold text-[#111111]">
            {formatINR(totals.totalAmount)}
          </p>
        </div>
        <button
          type="submit"
          form="kova-checkout-form"
          disabled={processing}
          className="px-5 py-3 bg-[#111111] text-white font-mono text-xs uppercase tracking-[0.14em] hover:bg-[#2A2A2A] disabled:opacity-60 cursor-pointer shrink-0"
        >
          {shortCtaLabel}
        </button>
      </div>

      <StripePaymentModal
        isOpen={stripeModalState.open}
        publishableKey={stripePubKey}
        clientSecret={stripeModalState.clientSecret}
        draftOrder={stripeModalState.draftOrder}
        storeName={storeSettings.store_name}
        onClose={() =>
          setStripeModalState((prev) => ({ ...prev, open: false }))
        }
        onSuccess={(paymentIntent) => {
          const draft = stripeModalState.draftOrder;
          if (!draft) return;
          const created = createOrder({
            ...draft,
            status: 'Confirmed',
            payment_method: draft.payment_method === 'upi' ? 'upi' : 'stripe',
            payment_status: 'paid',
            payment_reference: paymentIntent.id,
            payment_channel:
              draft.payment_method === 'upi' ? 'Stripe UPI' : 'Stripe Payment Element',
          });
          setStripeModalState({
            open: false,
            clientSecret: '',
            draftOrder: null,
            paymentMethodTypes: ['card', 'upi'],
          });
          clearCart();
          setCompletedOrder(created);
        }}
        onFailure={(msg) => {
          setStripeModalState((prev) => ({ ...prev, open: false }));
          triggerPaymentFailure({
            reason: msg,
            gateway: 'Stripe Payment Element',
          });
          paymentSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }}
        onFallbackHosted={async () => {
          const draft = stripeModalState.draftOrder;
          const types = stripeModalState.paymentMethodTypes;
          if (!draft) return;
          setStripeModalState((prev) => ({ ...prev, open: false }));
          setProcessing(true);
          try {
            await handleStripeCheckout(draft, types);
          } catch (err) {
            setPaymentError(err.message || 'Hosted Stripe Checkout error.');
            setProcessing(false);
          }
        }}
      />

      <PaymentTerminalModal
        isOpen={terminalState.open}
        mode={terminalState.mode}
        draftOrder={terminalState.draftOrder}
        gatewayOrderId={terminalState.gatewayOrderId}
        storeName={storeSettings.store_name}
        onClose={() =>
          setTerminalState((prev) => ({ ...prev, open: false }))
        }
        onSuccess={handleTerminalSuccess}
      />
    </div>
  );
}

export default CheckoutPage;
