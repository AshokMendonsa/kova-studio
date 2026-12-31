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
  ArrowRight,
  Loader2,
  Pause,
  Play,
  Check,
  ShieldCheck,
  ChevronDown,
  X,
} from 'lucide-react';
import { useCartStore } from '../../stores/cartStore';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';
import { useUserPrefsStore } from '../../stores/userPrefsStore';
import {
  INDIAN_STATES,
  buildSellerSnapshot,
  calculateOrderTotals,
  formatINR,
  generateOrderIdentifiers,
  validatePincodeDelivery,
} from '../../utils/commerce';
import {
  formatIndianPhoneE164,
  sanitizeDigits,
  sanitizeIndianPhoneInput,
  validateEmail,
  validateFullName,
  validateIndianPhone,
  validatePincode,
  validateUpiVpa,
} from '../../utils/validation';
import {
  getSupabaseAccessToken,
  allocateOrderIdentifiersFromServer,
} from '../../lib/supabaseSync';
import { buildOrderWhatsAppUrl } from '../../utils/whatsapp';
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
  const prefs = useUserPrefsStore((s) => s.prefs);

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
      customer_phone:
        sanitizeIndianPhoneInput(current.customer_phone) ||
        sanitizeIndianPhoneInput(user?.phone) ||
        '9845011223',
      line1: current.line1?.trim() || defaultAddr?.line1 || '42 Indiranagar 100 Feet Road',
      city: current.city?.trim() || defaultAddr?.city || 'Bengaluru',
      state:
        current.state?.trim() ||
        defaultAddr?.state ||
        storeSettings.store_state ||
        'Karnataka',
      pincode:
        sanitizeDigits(current.pincode, 6) ||
        sanitizeDigits(defaultAddr?.pincode, 6) ||
        '560038',
      zone: current.zone?.trim() || defaultAddr?.zone || 'Metro',
    };
  };

  const [form, setForm] = useState(() => ({
    customer_name: user?.full_name || '',
    customer_email: user?.email || '',
    customer_phone: sanitizeIndianPhoneInput(user?.phone || ''),
    line1: defaultAddr?.line1 || '',
    city: defaultAddr?.city || '',
    state: defaultAddr?.state || storeSettings.store_state || 'Karnataka',
    pincode: sanitizeDigits(defaultAddr?.pincode || '', 6),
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
      customer_phone: sanitizeIndianPhoneInput(user?.phone || ''),
      line1: addr?.line1 || '',
      city: addr?.city || '',
      state: addr?.state || storeSettings.store_state || 'Karnataka',
      pincode: sanitizeDigits(addr?.pincode || '', 6),
      zone: addr?.zone || 'Metro',
    });
    setFailedPayment(null);
    setPaymentError('');
    setFieldErrors({});
    setCouponInput(appliedCouponCode || '');
  }, [user, storeSettings.store_state, appliedCouponCode]);

  const [fieldErrors, setFieldErrors] = useState({});
  const fieldRefs = useRef({});
  const contactSectionRef = useRef(null);
  const shippingSectionRef = useRef(null);
  const summarySectionRef = useRef(null);
  const [gatewayModalOpen, setGatewayModalOpen] = useState(false);

  const isContactComplete =
    validateFullName(form.customer_name).valid &&
    validateEmail(form.customer_email).valid &&
    validateIndianPhone(form.customer_phone, { required: true }).valid &&
    form.line1?.trim().length >= 5 &&
    form.city?.trim().length >= 2 &&
    validatePincode(form.pincode, { required: true }).valid;

  const totalItemCount = useMemo(
    () => items.reduce((s, i) => s + i.quantity, 0),
    [items]
  );

  const registerFieldRef = (key) => (el) => {
    if (el) fieldRefs.current[key] = el;
  };

  const clearFieldError = (key) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    clearFieldError(key);
  };

  const focusFirstError = (errors) => {
    const orderedKeys = [
      'customer_name',
      'customer_email',
      'customer_phone',
      'line1',
      'city',
      'pincode',
      'upi_vpa',
    ];
    const firstKey = orderedKeys.find((k) => errors[k]);
    if (!firstKey) return;
    const target = fieldRefs.current[firstKey] || contactSectionRef.current;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => {
        if (typeof target.focus === 'function') {
          target.focus({ preventScroll: true });
        }
      }, 280);
    }
  };

  const [shippingSpeed, setShippingSpeed] = useState('standard');
  const [upiVpa, setUpiVpa] = useState('success@upi');
  const [copiedTestInfo, setCopiedTestInfo] = useState('');
  const [couponInput, setCouponInput] = useState(appliedCouponCode || '');
  const [couponFeedback, setCouponFeedback] = useState('');
  const [showMoreMethods, setShowMoreMethods] = useState(false);
  const [showTestHints, setShowTestHints] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [failedPayment, setFailedPayment] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [verifyingStripe, setVerifyingStripe] = useState(false);
  const [settlingMessage, setSettlingMessage] = useState('');
  const [completedOrder, setCompletedOrder] = useState(null);
  const [redirectSeconds, setRedirectSeconds] = useState(5);
  const [redirectPaused, setRedirectPaused] = useState(false);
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

  const freeShippingRemaining = Math.max(
    0,
    Number(storeSettings.free_shipping_threshold || 0) - totals.discountedSubtotal
  );

  const availableMethods = useMemo(() => {
    const primary = [];
    const secondary = [];

    primary.push({
      id: 'upi',
      label: 'UPI (GPay, PhonePe, Paytm)',
      badge: 'Instant',
      note: 'Pay directly via any UPI app or VPA ID',
      icon: QrCode,
      group: 'primary',
    });

    if (storeSettings.enable_razorpay) {
      primary.push({
        id: 'razorpay',
        label: 'Cards, UPI & Netbanking (Razorpay)',
        badge: 'Popular',
        note: razorpayKeyId
          ? 'Visa, Mastercard, RuPay, UPI, Wallets & Indian banks'
          : 'Razorpay Gateway (Unavailable until configured)',
        icon: CreditCard,
        group: 'primary',
      });
    }

    if (storeSettings.enable_stripe) {
      primary.push({
        id: 'stripe',
        label: 'Credit / Debit Card (Stripe)',
        badge: 'Cards & UPI',
        note: 'Visa, Mastercard, RuPay & international cards',
        icon: CreditCard,
        group: 'primary',
      });
    }

    if (storeSettings.enable_cod) {
      primary.push({
        id: 'cod',
        label: 'Cash on Delivery',
        badge: 'Pay at Door',
        note: 'Pay via cash or doorstep UPI scan on delivery',
        icon: Banknote,
        group: 'primary',
      });
    }

    secondary.push(
      {
        id: 'netbanking',
        label: 'Netbanking',
        badge: 'Bank Portal',
        note: 'Direct online transfer via major Indian banks',
        icon: Landmark,
        group: 'more',
      },
      {
        id: 'wallet',
        label: 'Wallets & Pay Later',
        badge: 'Digital Wallet',
        note: 'Paytm Wallet, Amazon Pay & deferred pay',
        icon: Wallet,
        group: 'more',
      },
      {
        id: 'card',
        label: 'Card (3D Secure Express)',
        badge: 'OTP Flow',
        note: 'In-page card & 3DS authorization terminal',
        icon: CreditCard,
        group: 'more',
      }
    );

    if (totals.totalAmount >= 3000) {
      secondary.push({
        id: 'emi',
        label: 'No-Cost EMI',
        badge: `From ${formatINR(totals.totalAmount / 12)}/mo`,
        note: '3, 6, 9, or 12 monthly installments at 0% p.a.',
        icon: CalendarClock,
        group: 'more',
      });
    }

    return [...primary, ...secondary];
  }, [storeSettings, razorpayKeyId, totals.totalAmount]);

  const [paymentMethod, setPaymentMethod] = useState(() =>
    storeSettings.enable_razorpay ? 'razorpay' : storeSettings.enable_stripe ? 'stripe' : 'upi'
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
      if (e.persisted) {
        setProcessing(false);
        setGatewayModalOpen(false);
        setSettlingMessage('');
      }
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  // Keep coupon input synced when coupon is cleared/changed externally
  useEffect(() => {
    setCouponInput(appliedCouponCode || '');
  }, [appliedCouponCode]);

  // Preload Razorpay script silently while on checkout so clicking Pay opens instantaneously
  useEffect(() => {
    if (storeSettings.enable_razorpay && items.length > 0 && !completedOrder) {
      loadRazorpayScript();
    }
  }, [storeSettings.enable_razorpay, items.length, completedOrder]);

  // Smoothly scroll to top, ensure cart is cleared & prefetch TrackOrderPage when order settles
  useEffect(() => {
    if (!completedOrder) {
      setRedirectSeconds(5);
      setRedirectPaused(false);
      return;
    }
    clearCart(completedOrder.user_id || user?.id || null);
    setRedirectSeconds(5);
    setRedirectPaused(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [completedOrder, clearCart, user?.id]);

  // 5-second automatic transition to Track Order page (pauses cleanly if invoice modal is open or paused)
  useEffect(() => {
    if (!completedOrder || redirectPaused || showInvoice) return;
    if (redirectSeconds <= 0) {
      navigate(`/track-order?order=${encodeURIComponent(completedOrder.order_number)}`, {
        replace: true,
        state: { prefetchedOrder: completedOrder },
      });
      return;
    }
    const timer = setTimeout(() => {
      setRedirectSeconds((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [completedOrder, redirectSeconds, redirectPaused, showInvoice, navigate]);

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

  const buildOrderDraft = (method, sourceForm = form, serverIds = null) => {
    const { orderNumber, invoiceNumber } =
      serverIds?.orderNumber && serverIds?.invoiceNumber
        ? serverIds
        : generateOrderIdentifiers(orders.length, storeSettings);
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
        company_name: prefs?.companyName || '',
        gstin: prefs?.gstin || '',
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
        orderNumber: draftOrder.order_number,
        invoiceNumber: draftOrder.invoice_number,
        customerName: draftOrder.customer_name,
        customerEmail: draftOrder.customer_email,
        customerPhone: draftOrder.customer_phone,
        shippingAddress: draftOrder.shipping_address,
        shippingSpeed,
        totalAmount: draftOrder.total_amount,
        itemsSummary,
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
        shippingSpeed,
        totalAmount: draftOrder.total_amount,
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
          setGatewayModalOpen(false);
          setProcessing(false);
          triggerPaymentFailure({
            reason: 'Razorpay checkout was closed before payment completed.',
            gateway: 'Razorpay',
          });
        },
      },
      handler: async (response) => {
        setGatewayModalOpen(false);
        setSettlingMessage('Payment authorized · Confirming order & generating GST invoice...');
        window.scrollTo({ top: 0, behavior: 'smooth' });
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
          setSettlingMessage('');
          setProcessing(false);
        }
      },
    });

    rzp.on('payment.failed', (resp) => {
      setGatewayModalOpen(false);
      setProcessing(false);
      triggerPaymentFailure({
        reason: resp?.error?.description || 'Razorpay test payment failed.',
        gateway: 'Razorpay',
        reference: resp?.error?.metadata?.payment_id || '',
      });
    });

    try {
      setGatewayModalOpen(true);
      rzp.open();
    } catch (openErr) {
      setGatewayModalOpen(false);
      setProcessing(false);
      throw openErr;
    }
  };

  const handlePlaceOrder = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setPaymentError('');
    setFailedPayment(null);

    const nameRes = validateFullName(form.customer_name);
    const emailRes = validateEmail(form.customer_email);
    const phoneRes = validateIndianPhone(form.customer_phone, { required: true });
    const pinCheckBase = validatePincode(form.pincode, { required: true });
    const pinRuleCheck = pinCheckBase.valid
      ? validatePincodeDelivery(pinCheckBase.value, storeSettings)
      : { valid: false, reason: pinCheckBase.error };

    const selectedMethod = availableMethods.some((m) => m.id === paymentMethod)
      ? paymentMethod
      : availableMethods[0]?.id;

    const nextErrors = {};
    if (!nameRes.valid) nextErrors.customer_name = nameRes.error;
    if (!emailRes.valid) nextErrors.customer_email = emailRes.error;
    if (!phoneRes.valid) nextErrors.customer_phone = phoneRes.error;
    if (!form.line1?.trim() || form.line1.trim().length < 5) {
      nextErrors.line1 = 'Please enter a complete street address (at least 5 characters).';
    }
    if (!form.city?.trim() || form.city.trim().length < 2) {
      nextErrors.city = 'Please enter your city name.';
    }
    if (!pinRuleCheck.valid) {
      nextErrors.pincode = pinRuleCheck.reason;
    }
    if (selectedMethod === 'upi' && upiVpa.trim()) {
      const upiRes = validateUpiVpa(upiVpa, { required: false });
      if (!upiRes.valid) nextErrors.upi_vpa = upiRes.error;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      focusFirstError(nextErrors);
      return;
    }

    setFieldErrors({});

    if (!selectedMethod) {
      triggerPaymentFailure({
        reason: 'Please select a payment method to complete settlement.',
        gateway: 'Payment Method',
      });
      return;
    }

    const resolvedForm = {
      ...form,
      customer_name: nameRes.value,
      customer_email: emailRes.value,
      customer_phone: formatIndianPhoneE164(phoneRes.value),
      line1: form.line1.trim(),
      city: form.city.trim(),
      pincode: pinCheckBase.value,
    };

    setProcessing(true);

    try {
      const serverIds = await allocateOrderIdentifiersFromServer();
      const draftOrder = buildOrderDraft(selectedMethod, resolvedForm, serverIds);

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
      setGatewayModalOpen(false);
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

  if (verifyingStripe || settlingMessage) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-20 sm:py-28">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white border border-[#E5E5E0] p-8 sm:p-10 text-center space-y-4"
        >
          <div className="w-11 h-11 mx-auto border border-[#E5E5E0] bg-[#FAF9F6] flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#2D4A3E]" />
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#2D4A3E]">
            {verifyingStripe ? 'Verifying Settlement' : 'Finalizing Order'}
          </p>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#111111]">
            {settlingMessage || 'Confirming Payment & Generating GST Invoice...'}
          </h1>
          <p className="text-xs sm:text-sm text-[#6B6B6B]">
            Please hold a moment while we prepare your confirmation summary.
          </p>
        </motion.div>
      </div>
    );
  }

  if (completedOrder) {
    const easePro = [0.22, 1, 0.36, 1];
    const trackTarget = `/track-order?order=${encodeURIComponent(completedOrder.order_number)}`;
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.35, ease: easePro }}
          className="relative bg-white border border-[#E5E5E0] overflow-hidden shadow-xs"
        >
          {/* Minimal architectural settlement bar */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.55, ease: easePro }}
            style={{ transformOrigin: 'left' }}
            className="h-[2px] w-full bg-[#2D4A3E]"
          />

          <div className="p-6 sm:p-10 space-y-6">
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
                to={trackTarget}
                state={{ prefetchedOrder: completedOrder }}
                className="inline-flex items-center gap-2 px-5 py-3 border border-[#111111] text-xs font-mono uppercase tracking-[0.14em] hover:bg-[#111111] hover:text-white transition-colors"
              >
                <Truck className="w-4 h-4" /> Track Order
              </Link>
              <a
                href={buildOrderWhatsAppUrl(completedOrder, { toCustomer: false })}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setRedirectPaused(true)}
                className="inline-flex items-center gap-2 px-5 py-3 border border-[#2D4A3E] text-[#2D4A3E] text-xs font-mono uppercase tracking-[0.14em] hover:bg-[#2D4A3E] hover:text-white transition-colors"
              >
                WhatsApp Receipt
              </a>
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

            {/* 5-Second Automatic Redirect Strip */}
            <div className="pt-4 border-t border-[#E5E5E0] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[11px] text-[#6B6B6B]">
                  {redirectPaused || showInvoice
                    ? 'Auto-redirect paused — inspect your receipt or choose next step.'
                    : `Redirecting seamlessly to live order tracking in ${redirectSeconds}s...`}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRedirectPaused((p) => !p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E5E5E0] bg-[#FAF9F6] hover:border-[#111111] font-mono text-[10px] uppercase tracking-[0.1em] cursor-pointer"
                  >
                    {redirectPaused ? (
                      <>
                        <Play className="w-3 h-3" /> Resume
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3" /> Stay
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(trackTarget, {
                        replace: true,
                        state: { prefetchedOrder: completedOrder },
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2D4A3E] text-white font-mono text-[10px] uppercase tracking-[0.1em] hover:bg-[#111111] transition-colors cursor-pointer"
                  >
                    Go Now <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <div className="w-full h-1 bg-[#E5E5E0] overflow-hidden">
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{
                    scaleX: redirectPaused || showInvoice ? redirectSeconds / 5 : 0,
                  }}
                  transition={{
                    duration: redirectPaused || showInvoice ? 0.2 : redirectSeconds,
                    ease: 'linear',
                  }}
                  style={{ transformOrigin: 'left' }}
                  className="h-full bg-[#2D4A3E]"
                />
              </div>
            </div>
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
    gatewayModalOpen
      ? 'Complete Payment in Gateway...'
      : processing
      ? 'Connecting to Gateway...'
      : paymentMethod === 'upi'
      ? `Pay with UPI — ${formatINR(totals.totalAmount)}`
      : paymentMethod === 'stripe'
      ? `Pay by Card — ${formatINR(totals.totalAmount)}`
      : paymentMethod === 'razorpay'
      ? `Pay with Razorpay — ${formatINR(totals.totalAmount)}`
      : paymentMethod === 'cod'
      ? `Place COD Order — ${formatINR(totals.totalAmount)}`
      : `Complete Order — ${formatINR(totals.totalAmount)}`;

  const shortCtaLabel =
    gatewayModalOpen
      ? 'Finish Payment...'
      : processing
      ? 'Connecting...'
      : paymentMethod === 'cod'
      ? `Complete COD · ${formatINR(totals.totalAmount)}`
      : `Pay · ${formatINR(totals.totalAmount)}`;

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-10 pb-28 lg:pb-16">
      {/* Editorial Header & 3-Step Progress */}
      <div className="border-b border-[#E5E5E0] pb-5 sm:pb-6 mb-6 sm:mb-8 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B] hover:text-[#111111] mb-2 transition-colors"
            >
              <ArrowLeft className="w-3 h-3" /> Back to Shop
            </Link>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em]">
              Checkout &amp; Settlement
            </h1>
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
            <span className="inline-flex items-center gap-1 text-[#2D4A3E]">
              <ShieldCheck className="w-3.5 h-3.5" /> SSL Encrypted
            </span>
            <span className="hidden sm:inline text-[#E5E5E0]">|</span>
            <span className="hidden sm:inline">Origin: {storeSettings.store_state}</span>
          </div>
        </div>

        {/* Clickable 3-Step Hairline Progress Strip */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.1em]">
          <button
            type="button"
            onClick={() =>
              contactSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="text-left group cursor-pointer"
          >
            <div
              className={`h-[2px] mb-2 transition-colors ${
                isContactComplete ? 'bg-[#2D4A3E]' : 'bg-[#111111]'
              }`}
            />
            <span
              className={`inline-flex items-center gap-1.5 ${
                isContactComplete ? 'text-[#2D4A3E]' : 'text-[#111111]'
              }`}
            >
              {isContactComplete ? (
                <Check className="w-3 h-3 shrink-0" />
              ) : (
                <span className="opacity-60">01</span>
              )}
              <span className="truncate">Details</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              shippingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="text-left group cursor-pointer"
          >
            <div
              className={`h-[2px] mb-2 transition-colors ${
                isContactComplete ? 'bg-[#2D4A3E]' : 'bg-[#E5E5E0] group-hover:bg-[#111111]'
              }`}
            />
            <span
              className={`inline-flex items-center gap-1.5 ${
                isContactComplete ? 'text-[#2D4A3E]' : 'text-[#6B6B6B] group-hover:text-[#111111]'
              }`}
            >
              {isContactComplete ? (
                <Check className="w-3 h-3 shrink-0" />
              ) : (
                <span className="opacity-60">02</span>
              )}
              <span className="truncate">Delivery</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              paymentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="text-left group cursor-pointer"
          >
            <div
              className={`h-[2px] mb-2 transition-colors ${
                isContactComplete ? 'bg-[#111111]' : 'bg-[#E5E5E0] group-hover:bg-[#111111]'
              }`}
            />
            <span
              className={`inline-flex items-center gap-1.5 ${
                isContactComplete ? 'text-[#111111]' : 'text-[#6B6B6B] group-hover:text-[#111111]'
              }`}
            >
              <span className="opacity-60">03</span>
              <span className="truncate">Payment</span>
            </span>
          </button>
        </div>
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
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
      >
        {/* Left Column: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-5 sm:space-y-6 text-xs">
          {/* Contact & Address */}
          <section
            ref={contactSectionRef}
            className="bg-white border border-[#E5E5E0] p-4 sm:p-6 space-y-4 scroll-mt-20"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E5E0]">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] px-1.5 py-0.5 border border-[#E5E5E0] bg-[#FAF9F6] text-[#6B6B6B]">
                  01
                </span>
                <h2 className="text-sm sm:text-base font-semibold">Contact &amp; Delivery Address</h2>
                {isContactComplete && (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#2D4A3E] bg-[#2D4A3E]/8 px-2 py-0.5">
                    <Check className="w-3 h-3" /> Ready
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => fillMissingCheckoutFields(prev));
                  setFieldErrors({});
                }}
                className="px-2.5 py-1 border border-[#E5E5E0] bg-[#FAF9F6] hover:border-[#111111] font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6B6B] hover:text-[#111111] cursor-pointer transition-colors"
              >
                Sample Fill
              </button>
            </div>

            {user?.addresses?.length > 0 && (
              <div className="p-3 bg-[#FAF9F6] border border-[#E5E5E0] flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B] mr-1">
                  Saved:
                </span>
                {user.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        line1: addr.line1,
                        city: addr.city,
                        state: addr.state,
                        pincode: sanitizeDigits(addr.pincode, 6),
                        zone: addr.zone || 'Metro',
                      }));
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.line1;
                        delete next.city;
                        delete next.pincode;
                        return next;
                      });
                    }}
                    className="px-2.5 py-1 bg-white border border-[#E5E5E0] hover:border-[#111111] font-mono text-[10px] cursor-pointer transition-colors"
                  >
                    {addr.label} · {addr.city}
                  </button>
                ))}
              </div>
            )}

            {Object.keys(fieldErrors).length > 0 && (
              <div
                role="alert"
                className="p-3 bg-red-50 border border-red-200 text-red-800 flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                <span>
                  Please fix <strong>{Object.keys(fieldErrors).length}</strong> highlighted{' '}
                  {Object.keys(fieldErrors).length === 1 ? 'field' : 'fields'} below before
                  proceeding to payment.
                </span>
                <button
                  type="button"
                  onClick={() => focusFirstError(fieldErrors)}
                  className="font-mono uppercase text-[10px] underline cursor-pointer shrink-0"
                >
                  Jump to first error
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  Full Name *
                </label>
                <input
                  ref={registerFieldRef('customer_name')}
                  required
                  autoComplete="name"
                  value={form.customer_name}
                  onChange={(e) => updateField('customer_name', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.customer_name)}
                  className={`w-full px-3 py-2.5 border focus:outline-none ${
                    fieldErrors.customer_name
                      ? 'border-red-600 bg-red-50/40 focus:border-red-700'
                      : 'border-[#E5E5E0] focus:border-[#111111]'
                  }`}
                />
                {fieldErrors.customer_name && (
                  <p className="mt-1 text-[10px] text-red-700">{fieldErrors.customer_name}</p>
                )}
              </div>
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  Email *
                </label>
                <input
                  ref={registerFieldRef('customer_email')}
                  required
                  type="email"
                  autoComplete="email"
                  value={form.customer_email}
                  onChange={(e) => updateField('customer_email', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.customer_email)}
                  className={`w-full px-3 py-2.5 border focus:outline-none ${
                    fieldErrors.customer_email
                      ? 'border-red-600 bg-red-50/40 focus:border-red-700'
                      : 'border-[#E5E5E0] focus:border-[#111111]'
                  }`}
                />
                {fieldErrors.customer_email && (
                  <p className="mt-1 text-[10px] text-red-700">{fieldErrors.customer_email}</p>
                )}
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                    Phone (10 digits) *
                  </label>
                  <span
                    className={`font-mono text-[10px] ${
                      form.customer_phone.length === 10 ? 'text-[#2D4A3E]' : 'text-[#6B6B6B]'
                    }`}
                  >
                    {form.customer_phone.length}/10
                  </span>
                </div>
                <div className="flex">
                  <span className="inline-flex items-center px-2.5 border border-r-0 border-[#E5E5E0] bg-[#FAF9F6] font-mono text-[11px] text-[#6B6B6B]">
                    +91
                  </span>
                  <input
                    ref={registerFieldRef('customer_phone')}
                    required
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    value={form.customer_phone}
                    onChange={(e) =>
                      updateField('customer_phone', sanitizeIndianPhoneInput(e.target.value))
                    }
                    placeholder="9845011223"
                    aria-invalid={Boolean(fieldErrors.customer_phone)}
                    className={`w-full px-3 py-2.5 font-mono border focus:outline-none ${
                      fieldErrors.customer_phone
                        ? 'border-red-600 bg-red-50/40 focus:border-red-700'
                        : 'border-[#E5E5E0] focus:border-[#111111]'
                    }`}
                  />
                </div>
                {fieldErrors.customer_phone && (
                  <p className="mt-1 text-[10px] text-red-700">{fieldErrors.customer_phone}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Street Address *
              </label>
              <input
                ref={registerFieldRef('line1')}
                required
                autoComplete="street-address"
                value={form.line1}
                onChange={(e) => updateField('line1', e.target.value)}
                placeholder="Building, Street, Locality"
                aria-invalid={Boolean(fieldErrors.line1)}
                className={`w-full px-3 py-2.5 border focus:outline-none ${
                  fieldErrors.line1
                    ? 'border-red-600 bg-red-50/40 focus:border-red-700'
                    : 'border-[#E5E5E0] focus:border-[#111111]'
                }`}
              />
              {fieldErrors.line1 && (
                <p className="mt-1 text-[10px] text-red-700">{fieldErrors.line1}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  City *
                </label>
                <input
                  ref={registerFieldRef('city')}
                  required
                  autoComplete="address-level2"
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.city)}
                  className={`w-full px-3 py-2.5 border focus:outline-none ${
                    fieldErrors.city
                      ? 'border-red-600 bg-red-50/40 focus:border-red-700'
                      : 'border-[#E5E5E0] focus:border-[#111111]'
                  }`}
                />
                {fieldErrors.city && (
                  <p className="mt-1 text-[10px] text-red-700">{fieldErrors.city}</p>
                )}
              </div>
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  State (Determines GST) *
                </label>
                <select
                  value={form.state}
                  onChange={(e) => updateField('state', e.target.value)}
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
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                    Pincode (6 digits) *
                  </label>
                  <span
                    className={`font-mono text-[10px] ${
                      form.pincode.length === 6 ? 'text-[#2D4A3E]' : 'text-[#6B6B6B]'
                    }`}
                  >
                    {form.pincode.length}/6
                  </span>
                </div>
                <input
                  ref={registerFieldRef('pincode')}
                  required
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) => updateField('pincode', sanitizeDigits(e.target.value, 6))}
                  placeholder="560038"
                  aria-invalid={Boolean(fieldErrors.pincode)}
                  className={`w-full px-3 py-2.5 font-mono border focus:outline-none ${
                    fieldErrors.pincode
                      ? 'border-red-600 bg-red-50/40 focus:border-red-700'
                      : 'border-[#E5E5E0] focus:border-[#111111]'
                  }`}
                />
                {fieldErrors.pincode && (
                  <p className="mt-1 text-[10px] text-red-700">{fieldErrors.pincode}</p>
                )}
              </div>
            </div>
          </section>

          {/* Shipping Zone & Speed */}
          <section
            ref={shippingSectionRef}
            className="bg-white border border-[#E5E5E0] p-4 sm:p-6 space-y-4 scroll-mt-20"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E5E0]">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] px-1.5 py-0.5 border border-[#E5E5E0] bg-[#FAF9F6] text-[#6B6B6B]">
                  02
                </span>
                <h2 className="text-sm sm:text-base font-semibold flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#6B6B6B]" /> Shipping Zone &amp; Speed
                </h2>
              </div>
              {freeShippingRemaining === 0 ? (
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#2D4A3E]">
                  Free Ground Unlocked
                </span>
              ) : (
                <span className="font-mono text-[10px] text-[#6B6B6B]">
                  Add {formatINR(freeShippingRemaining)} for free ground
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {['Metro', 'Rest of India', 'North East & Islands'].map((zone) => {
                const active = form.zone === zone;
                return (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setForm({ ...form, zone })}
                    className={`p-3 border text-left cursor-pointer transition-all flex items-start justify-between gap-2 ${
                      active
                        ? 'border-[#111111] bg-[#FAF9F6] ring-1 ring-[#111111]'
                        : 'border-[#E5E5E0] hover:border-[#111111]'
                    }`}
                  >
                    <div>
                      <p className="font-medium text-[#111111]">{zone}</p>
                      <p className="font-mono text-[10px] text-[#6B6B6B] mt-0.5">
                        Base {formatINR(storeSettings.zone_rates?.[zone] ?? 199)}
                      </p>
                    </div>
                    {active && <Check className="w-3.5 h-3.5 text-[#111111] shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShippingSpeed('standard')}
                className={`p-3.5 border text-left cursor-pointer flex justify-between items-center gap-3 transition-all ${
                  shippingSpeed === 'standard'
                    ? 'border-[#111111] bg-[#FAF9F6] ring-1 ring-[#111111]'
                    : 'border-[#E5E5E0] hover:border-[#111111]'
                }`}
              >
                <div>
                  <p className="font-medium text-[#111111]">Standard Insured Ground</p>
                  <p className="text-[11px] text-[#6B6B6B] mt-0.5">
                    3–5 business days · Free above {formatINR(storeSettings.free_shipping_threshold)}
                  </p>
                </div>
                <span
                  className={`font-mono font-medium shrink-0 ${
                    freeShippingRemaining === 0 ? 'text-[#2D4A3E]' : 'text-[#111111]'
                  }`}
                >
                  {freeShippingRemaining === 0
                    ? 'FREE'
                    : formatINR(storeSettings.zone_rates?.[form.zone] ?? 199)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShippingSpeed('express')}
                className={`p-3.5 border text-left cursor-pointer flex justify-between items-center gap-3 transition-all ${
                  shippingSpeed === 'express'
                    ? 'border-[#111111] bg-[#FAF9F6] ring-1 ring-[#111111]'
                    : 'border-[#E5E5E0] hover:border-[#111111]'
                }`}
              >
                <div>
                  <p className="font-medium text-[#111111]">Express Air Priority</p>
                  <p className="text-[11px] text-[#6B6B6B] mt-0.5">
                    1–2 business days · Priority air
                  </p>
                </div>
                <span className="font-mono font-medium shrink-0">
                  {formatINR(storeSettings.express_shipping_rate)}
                </span>
              </button>
            </div>
          </section>

          {/* Payment Gateway */}
          <section
            ref={paymentSectionRef}
            id="payment-method-section"
            className="bg-white border border-[#E5E5E0] p-4 sm:p-6 space-y-4 scroll-mt-20"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E5E0]">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] px-1.5 py-0.5 border border-[#E5E5E0] bg-[#FAF9F6] text-[#6B6B6B]">
                  03
                </span>
                <h2 className="text-sm sm:text-base font-semibold flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-[#6B6B6B]" /> Payment Method
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#2D4A3E]">
                <Lock className="w-3 h-3" /> 256-Bit SSL
              </span>
            </div>

            <div className="space-y-2.5">
              {availableMethods
                .filter((m) => m.group === 'primary')
                .map((method) => {
                  const Icon = method.icon;
                  const active = paymentMethod === method.id;
                  return (
                    <label
                      key={method.id}
                      className={`flex items-start gap-3 p-3.5 sm:p-4 border cursor-pointer transition-all ${
                        active
                          ? 'border-[#111111] bg-[#FAF9F6] ring-1 ring-[#111111]'
                          : 'border-[#E5E5E0] hover:border-[#111111]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment_method"
                        checked={active}
                        onChange={() => setPaymentMethod(method.id)}
                        className="mt-1 shrink-0 accent-[#111111]"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[13px] sm:text-sm text-[#111111] flex items-center gap-2 min-w-0">
                            <Icon className="w-4 h-4 text-[#111111] shrink-0" />
                            <span className="truncate">{method.label}</span>
                          </span>
                          <span
                            className={`font-mono text-[9px] uppercase tracking-[0.06em] px-2 py-0.5 border shrink-0 whitespace-nowrap ${
                              active
                                ? 'bg-[#111111] text-white border-[#111111]'
                                : 'bg-white text-[#6B6B6B] border-[#E5E5E0]'
                            }`}
                          >
                            {method.badge}
                          </span>
                        </div>
                        <p className="text-[11px] sm:text-xs text-[#6B6B6B] leading-snug">
                          {method.note}
                        </p>
                      </div>
                    </label>
                  );
                })}
            </div>

            {/* Collapsible Additional Payment Options */}
            <div className="border border-[#E5E5E0]">
              <button
                type="button"
                onClick={() => setShowMoreMethods((v) => !v)}
                aria-expanded={showMoreMethods}
                className="w-full px-3.5 py-3 flex items-center justify-between text-left text-xs font-medium text-[#6B6B6B] hover:text-[#111111] hover:bg-[#FAF9F6] cursor-pointer transition-colors"
              >
                <span className="pr-2">
                  More options (Netbanking, Wallets{totals.totalAmount >= 3000 ? ', No-Cost EMI' : ''})
                </span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    showMoreMethods ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {(showMoreMethods ||
                availableMethods.some((m) => m.group === 'more' && m.id === paymentMethod)) && (
                <div className="p-3 pt-1 space-y-2 border-t border-[#E5E5E0] bg-[#FAF9F6]/60">
                  {availableMethods
                    .filter((m) => m.group === 'more')
                    .map((method) => {
                      const Icon = method.icon;
                      const active = paymentMethod === method.id;
                      return (
                        <label
                          key={method.id}
                          className={`flex items-start justify-between gap-3 p-3 border cursor-pointer transition-colors rounded-sm ${
                            active
                              ? 'border-[#111111] bg-white ring-1 ring-[#111111]'
                              : 'border-[#E5E5E0] bg-white hover:border-[#111111]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <input
                              type="radio"
                              name="payment_method"
                              checked={active}
                              onChange={() => setPaymentMethod(method.id)}
                              className="mt-1 shrink-0 accent-[#111111]"
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-xs text-[#111111] flex items-center gap-1.5">
                                <Icon className="w-3.5 h-3.5 text-[#111111] shrink-0" />
                                <span>{method.label}</span>
                              </p>
                              <p className="text-[11px] text-[#6B6B6B] mt-0.5">{method.note}</p>
                            </div>
                          </div>
                          <span className="font-mono text-[10px] uppercase px-2 py-0.5 border border-[#E5E5E0] bg-[#FAF9F6] text-[#6B6B6B] shrink-0">
                            {method.badge}
                          </span>
                        </label>
                      );
                    })}
                </div>
              )}
            </div>

            {paymentMethod === 'upi' && (
              <div className="p-3.5 bg-[#FAF9F6] border border-[#E5E5E0] space-y-2 rounded-sm">
                <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                  Your UPI ID / VPA (Optional)
                </label>
                <input
                  ref={registerFieldRef('upi_vpa')}
                  type="text"
                  value={upiVpa}
                  onChange={(e) => {
                    setUpiVpa(e.target.value);
                    clearFieldError('upi_vpa');
                  }}
                  placeholder="yourname@okicici"
                  aria-invalid={Boolean(fieldErrors.upi_vpa)}
                  className={`w-full px-3 py-2 font-mono bg-white border focus:outline-none ${
                    fieldErrors.upi_vpa
                      ? 'border-red-600 bg-red-50/40 focus:border-red-700'
                      : 'border-[#E5E5E0] focus:border-[#111111]'
                  }`}
                />
                {fieldErrors.upi_vpa && (
                  <p className="text-[10px] text-red-700">{fieldErrors.upi_vpa}</p>
                )}
              </div>
            )}

            {(paymentMethod === 'upi' || paymentMethod === 'stripe') && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowTestHints((v) => !v)}
                  className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6B6B] hover:text-[#111111] underline cursor-pointer"
                >
                  {showTestHints ? 'Hide test credentials' : 'Using sandbox test mode? Show test card & UPI'}
                </button>
                {showTestHints && (
                  <div className="mt-2 p-3 bg-[#FAF9F6] border border-[#E5E5E0] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-[#6B6B6B]">
                      Card: <strong className="text-[#111111]">4242 4242 4242 4242</strong> ·
                      UPI: <strong className="text-[#111111]">success@upi</strong>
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
                          setUpiVpa('success@upi');
                          navigator.clipboard?.writeText('success@upi');
                          setCopiedTestInfo('upi');
                          setTimeout(() => setCopiedTestInfo(''), 1800);
                        }}
                        className="px-2 py-1 border border-[#E5E5E0] bg-white hover:border-[#111111] text-[10px] uppercase cursor-pointer"
                      >
                        {copiedTestInfo === 'upi' ? 'Copied UPI' : 'Use Test UPI'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Summary & GST Breakdown */}
        <div ref={summarySectionRef} className="lg:col-span-5 scroll-mt-20">
          <div className="lg:sticky lg:top-24 bg-white border border-[#E5E5E0] p-4 sm:p-6 space-y-5 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E0]">
              <h2 className="text-sm sm:text-base font-semibold">Order Summary</h2>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] px-2 py-0.5 bg-[#FAF9F6] border border-[#E5E5E0] text-[#6B6B6B]">
                {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="divide-y divide-[#E5E5E0] max-h-64 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.key} className="py-3 flex items-center gap-3">
                  <div className="relative shrink-0">
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-14 object-cover border border-[#E5E5E0]"
                    />
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[#111111] text-white font-mono text-[9px] flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate text-[#111111]">{item.name}</p>
                    <p className="font-mono text-[10px] text-[#6B6B6B] mt-0.5">
                      {item.variantName} · GST {item.gst_rate}%
                    </p>
                  </div>
                  <p className="font-mono font-medium shrink-0">
                    {formatINR(item.price_inr * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            {/* Coupon Code */}
            <div className="pt-3 border-t border-[#E5E5E0] space-y-2">
              {appliedCouponCode && totals.couponEval.valid ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#2D4A3E]/8 border border-[#2D4A3E]/25">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#2D4A3E]">
                    <Tag className="w-3.5 h-3.5" />
                    <strong>{activeCoupon?.code}</strong> applied (-{formatINR(totals.discountAmount)})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      clearCoupon();
                      setCouponInput('');
                      setCouponFeedback('');
                    }}
                    aria-label="Remove coupon"
                    className="p-0.5 text-[#2D4A3E] hover:text-[#111111] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponFeedback) setCouponFeedback('');
                      }}
                      placeholder="Coupon code (e.g. KOVA10)"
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
              )}
              {(couponFeedback || (appliedCouponCode && !totals.couponEval.valid && totals.couponEval.message)) && (
                <p className="font-mono text-[10px] text-red-700">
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
              className="w-full py-4 bg-[#111111] text-white font-mono uppercase tracking-[0.16em] hover:bg-[#2A2A2A] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {processing && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
              <span>{ctaLabel}</span>
            </motion.button>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E5E5E0] text-center font-mono text-[9px] uppercase tracking-[0.06em] text-[#6B6B6B]">
              <div className="flex flex-col items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-[#111111]" />
                <span>GST Invoice</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#111111]" />
                <span>2-Yr Warranty</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-[#111111]" />
                <span>Verified Pay</span>
              </div>
            </div>

            <p className="text-[10px] text-center text-[#6B6B6B] leading-relaxed">
              By placing this order you agree to our{' '}
              <Link to="/policies/terms" className="underline hover:text-[#111111]">
                Terms
              </Link>
              ,{' '}
              <Link to="/policies/privacy" className="underline hover:text-[#111111]">
                Privacy Policy
              </Link>{' '}
              &amp;{' '}
              <Link to="/policies/returns" className="underline hover:text-[#111111]">
                14-Day Return Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </form>

      {/* Mobile Sticky Checkout Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E5E0] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3 shadow-sm">
        <button
          type="button"
          onClick={() =>
            summarySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
          className="min-w-0 text-left cursor-pointer"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B6B6B]">
            {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'} · View Summary
          </p>
          <p className="font-mono text-base font-semibold text-[#111111]">
            {formatINR(totals.totalAmount)}
          </p>
        </button>
        <button
          type="submit"
          form="kova-checkout-form"
          disabled={processing}
          className="px-4 sm:px-5 py-3 bg-[#111111] text-white font-mono text-[11px] uppercase tracking-[0.12em] hover:bg-[#2A2A2A] disabled:opacity-60 cursor-pointer shrink-0 inline-flex items-center gap-1.5"
        >
          {processing && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
          <span>{shortCtaLabel}</span>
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
