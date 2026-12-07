import React, { useEffect, useRef, useState } from 'react';
import { X, Lock, ShieldCheck, Loader2, AlertCircle, ExternalLink } from 'lucide-react';
import { KovaLogo } from './KovaLogo';
import { formatINR } from '../utils/commerce';
import { buildAppUrl } from '../utils/appUrl';
import { saveStripeDraft, clearStripeDraft } from '../utils/stripeDraft';

let stripeScriptPromise = null;
function loadStripeJs() {
  if (window.Stripe) return Promise.resolve(window.Stripe);
  if (!stripeScriptPromise) {
    stripeScriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src="https://js.stripe.com/v3/"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.Stripe));
        existing.addEventListener('error', () => reject(new Error('Failed to load Stripe.js')));
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://js.stripe.com/v3/';
      script.async = true;
      script.onload = () => resolve(window.Stripe);
      script.onerror = () => reject(new Error('Failed to load Stripe.js'));
      document.head.appendChild(script);
    });
  }
  return stripeScriptPromise;
}

export function StripePaymentModal({
  isOpen,
  publishableKey,
  clientSecret,
  draftOrder,
  storeName = 'KOVA Studio',
  onClose,
  onSuccess,
  onFailure,
  onFallbackHosted,
}) {
  const mountRef = useRef(null);
  const stripeRef = useRef(null);
  const elementsRef = useRef(null);

  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState('');

  useEffect(() => {
    if (!isOpen || !publishableKey || !clientSecret) return;

    let cancelled = false;
    let paymentElement = null;

    setReady(false);
    setErrorMsg('');

    const init = async () => {
      try {
        const StripeCtor = await loadStripeJs();
        if (cancelled || !StripeCtor || !mountRef.current) return;

        const stripe = StripeCtor(publishableKey);
        stripeRef.current = stripe;

        const elements = stripe.elements({
          clientSecret,
          appearance: {
            theme: 'stripe',
            variables: {
              colorPrimary: '#111111',
              colorBackground: '#ffffff',
              colorText: '#111111',
              colorDanger: '#b91c1c',
              fontFamily: 'Inter, system-ui, sans-serif',
              borderRadius: '0px',
              spacingUnit: '4px',
            },
          },
        });
        elementsRef.current = elements;

        const addr = draftOrder?.shipping_address || {};
        paymentElement = elements.create('payment', {
          layout: 'tabs',
          defaultValues: {
            billingDetails: {
              name: draftOrder?.customer_name || 'Aarav Mehta',
              email: draftOrder?.customer_email || 'guest@kova.studio',
              phone: draftOrder?.customer_phone || '+91 98450 11223',
              address: {
                line1: addr.line1 || '42 Indiranagar 100 Feet Road',
                city: addr.city || 'Bengaluru',
                state: addr.state || 'Karnataka',
                postal_code: addr.pincode || '560038',
                country: 'IN',
              },
            },
          },
        });

        mountRef.current.innerHTML = '';
        paymentElement.mount(mountRef.current);
        paymentElement.on('ready', () => {
          if (!cancelled) setReady(true);
        });
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Could not initialize embedded Stripe Payment Element.');
        }
      }
    };

    init();

    return () => {
      cancelled = true;
      try {
        paymentElement?.destroy();
      } catch {
        // ignore unmount cleanup error
      }
    };
  }, [isOpen, publishableKey, clientSecret, draftOrder]);

  if (!isOpen || !draftOrder) return null;

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!stripeRef.current || !elementsRef.current || submitting) return;

    setSubmitting(true);
    setErrorMsg('');

    try {
      const intentId = String(clientSecret || '').split('_secret_')[0];
      saveStripeDraft(draftOrder, { intentId });

      const { error, paymentIntent } = await stripeRef.current.confirmPayment({
        elements: elementsRef.current,
        confirmParams: {
          return_url: buildAppUrl('/checkout'),
          receipt_email: draftOrder.customer_email,
        },
        redirect: 'if_required',
      });

      if (error) {
        setErrorMsg(error.message || 'Stripe payment confirmation failed.');
        setSubmitting(false);
        return;
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        clearStripeDraft({ intentId: paymentIntent.id || intentId });
        setSubmitting(false);
        onSuccess(paymentIntent);
        return;
      }

      if (paymentIntent) {
        setErrorMsg(`Payment status: ${paymentIntent.status}. Please complete authorization.`);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unexpected Stripe confirmation error.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyValue = (key, value) => {
    navigator.clipboard?.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(''), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111111]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#F9F8F6] border border-[#E5E5E0] overflow-hidden my-0 sm:my-6 max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="bg-[#111111] text-white px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <KovaLogo variant="mark" markSize={20} className="text-white" />
            <div>
              <p className="text-xs font-semibold tracking-wide">{storeName}</p>
              <p className="font-mono text-[10px] text-white/70">
                Secured by Stripe · 256-Bit Encrypted Checkout
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="font-mono text-[10px] text-white/60 uppercase">Payable</p>
              <p className="font-mono text-sm font-semibold">
                {formatINR(draftOrder.total_amount)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Stripe payment modal"
              className="p-1.5 border border-white/20 hover:border-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-bar */}
        <div className="px-4 sm:px-6 py-2.5 bg-white border-b border-[#E5E5E0] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#6B6B6B] shrink-0">
          <span className="inline-flex items-center gap-1.5 text-[#2D4A3E]">
            <ShieldCheck className="w-3.5 h-3.5" /> Billing Details Ready
          </span>
          <span>{draftOrder.order_number}</span>
        </div>

        <form onSubmit={handleConfirm} className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto flex-1">
          {/* Collapsible Test Card & UPI Hints */}
          <details className="bg-white border border-[#E5E5E0] font-mono text-[11px]">
            <summary className="px-3 py-2 text-[#6B6B6B] hover:text-[#111111] cursor-pointer select-none">
              Sandbox test mode? Show test card &amp; UPI credentials
            </summary>
            <div className="px-3 pb-3 pt-1 border-t border-[#E5E5E0] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#6B6B6B]">
                Card: <strong className="text-[#111111]">4242 4242 4242 4242</strong> (12/28 · 424) ·
                UPI: <strong className="text-[#111111]">success@upi</strong>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyValue('card', '4242424242424242')}
                  className="px-2 py-1 border border-[#E5E5E0] hover:border-[#111111] text-[10px] uppercase cursor-pointer"
                >
                  {copied === 'card' ? 'Copied' : 'Copy Card'}
                </button>
                <button
                  type="button"
                  onClick={() => copyValue('upi', 'success@upi')}
                  className="px-2 py-1 border border-[#E5E5E0] hover:border-[#111111] text-[10px] uppercase cursor-pointer"
                >
                  {copied === 'upi' ? 'Copied' : 'Copy UPI'}
                </button>
              </div>
            </div>
          </details>

          {/* Embedded Stripe Element Container */}
          <div className="bg-white border border-[#E5E5E0] p-4 min-h-[180px] relative">
            {!ready && !errorMsg && (
              <div className="py-10 flex items-center justify-center gap-2 font-mono text-[#6B6B6B]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading Stripe Payment Element...</span>
              </div>
            )}
            <div ref={mountRef} />
          </div>

          {errorMsg && (
            <div className="p-3.5 bg-red-50 border border-red-300 text-red-800 space-y-2 kova-shake">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#991B1B]" />
                <div className="flex-1">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#991B1B] font-semibold">
                    Payment Declined / Not Completed
                  </p>
                  <p className="mt-0.5">{errorMsg}</p>
                </div>
              </div>
              {onFailure && (
                <button
                  type="button"
                  onClick={() => onFailure(errorMsg)}
                  className="px-3 py-1.5 bg-white border border-red-300 text-[#991B1B] font-mono text-[10px] uppercase tracking-[0.12em] hover:border-[#991B1B] cursor-pointer"
                >
                  Stay on Checkout &amp; Switch Method
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={!ready || submitting}
            className="w-full py-3.5 bg-[#111111] text-white font-mono uppercase tracking-[0.15em] hover:bg-[#2A2A2A] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting
              ? 'Confirming with Stripe...'
              : `Pay ${formatINR(draftOrder.total_amount)} via Stripe`}
          </button>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#6B6B6B] pt-1">
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3 h-3" /> Encrypted by Stripe
            </span>
            {onFallbackHosted && (
              <button
                type="button"
                onClick={onFallbackHosted}
                className="inline-flex items-center gap-1 underline hover:text-[#111111] cursor-pointer"
              >
                Hosted Page <ExternalLink className="w-3 h-3" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default StripePaymentModal;
