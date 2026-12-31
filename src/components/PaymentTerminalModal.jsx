import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  X,
  ShieldCheck,
  Smartphone,
  CreditCard,
  Landmark,
  Wallet,
  CheckCircle2,
  Clock,
  Lock,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { KovaLogo } from './KovaLogo';
import { formatINR } from '../utils/commerce';
import {
  sanitizeDigits,
  validateCardExpiry,
  validateCardNumber,
  validateCvv,
  validateOtp,
  validateUpiVpa,
} from '../utils/validation';

const UPI_APPS = [
  { id: 'gpay', name: 'Google Pay', short: 'GPay' },
  { id: 'phonepe', name: 'PhonePe', short: 'PhonePe' },
  { id: 'paytm', name: 'Paytm', short: 'Paytm' },
  { id: 'bhim', name: 'BHIM UPI', short: 'BHIM' },
];

const VPA_SUFFIXES = ['@okicici', '@okhdfcbank', '@ybl', '@paytm', '@oksbi'];

function detectCardNetwork(num) {
  const digits = num.replace(/\D/g, '');
  if (digits.startsWith('4')) return 'VISA';
  if (/^5[1-5]/.test(digits) || /^2[2-7]/.test(digits)) return 'MASTERCARD';
  if (/^(60|65|81|82|508)/.test(digits)) return 'RUPAY';
  if (/^3[47]/.test(digits)) return 'AMEX';
  return 'CARD';
}

function formatCardNumber(val) {
  return val
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim();
}

function formatExpiry(val) {
  const digits = val.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

export function PaymentTerminalModal({
  isOpen,
  mode, // 'upi' | 'card' | 'netbanking' | 'wallet' | 'emi'
  draftOrder,
  gatewayOrderId,
  initialBank = 'HDFC Bank',
  initialWallet = 'Amazon Pay',
  initialEmiMonths = 6,
  storeName = 'KOVA Studio',
  onClose,
  onSuccess,
}) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [upiTab, setUpiTab] = useState('qr'); // 'qr' | 'vpa'
  const [selectedApp, setSelectedApp] = useState('gpay');
  const [vpa, setVpa] = useState('');
  const [vpaVerified, setVpaVerified] = useState(false);
  const [vpaCollectSent, setVpaCollectSent] = useState(false);

  // Card + 3DS state
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState(draftOrder?.customer_name || '');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardStep, setCardStep] = useState('form'); // 'form' | '3ds'
  const [otp, setOtp] = useState('');

  // Netbanking / Wallet / EMI state
  const [selectedBank, setSelectedBank] = useState(initialBank);
  const [selectedWallet, setSelectedWallet] = useState(initialWallet);
  const [emiMonths, setEmiMonths] = useState(initialEmiMonths);

  const [stepStatus, setStepStatus] = useState('idle'); // 'idle' | 'processing' | 'failed'
  const [errorMsg, setErrorMsg] = useState('');

  const amount = Number(draftOrder?.total_amount || 0);
  const upiUri = `upi://pay?pa=kovastudio@okicici&pn=${encodeURIComponent(
    storeName
  )}&tr=${encodeURIComponent(
    gatewayOrderId || draftOrder?.order_number || 'KOVA'
  )}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(
    `KOVA Order ${draftOrder?.order_number || ''}`
  )}`;

  useEffect(() => {
    if (!isOpen) return;
    setSecondsLeft(300);
    setStepStatus('idle');
    setErrorMsg('');
    setVpaCollectSent(false);
    setCardStep('form');
    setSelectedBank(initialBank);
    setSelectedWallet(initialWallet);
    setEmiMonths(initialEmiMonths);

    const emailHandle = (draftOrder?.customer_email || 'arjun.kova')
      .split('@')[0]
      .replace(/[^a-zA-Z0-9._-]/g, '')
      .toLowerCase();
    setVpa(draftOrder?.upi_vpa || `${emailHandle || 'arjun.kova'}@okicici`);
    setVpaVerified(true);

    setCardNumber('4242 4242 4242 4242');
    setCardName(draftOrder?.customer_name || 'Aarav Mehta');
    setCardExpiry('12/29');
    setCardCvv('424');
    setOtp('123456');

    if (mode === 'upi') {
      QRCode.toDataURL(upiUri, {
        width: 240,
        margin: 2,
        color: { dark: '#111111', light: '#FFFFFF' },
      })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(''));
    }
  }, [isOpen, mode, upiUri, initialBank, initialWallet, initialEmiMonths, draftOrder]);

  useEffect(() => {
    if (!isOpen || mode !== 'upi') return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, mode]);

  if (!isOpen || !draftOrder) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const completeWithReference = (prefix, channelLabel) => {
    setStepStatus('processing');
    setErrorMsg('');
    setTimeout(() => {
      const ref = `${prefix}_${Date.now().toString().slice(-8)}`;
      onSuccess({
        payment_reference: ref,
        payment_channel: channelLabel,
        gateway_order_id: gatewayOrderId || null,
      });
    }, 850);
  };

  const handleVerifyVpa = () => {
    const res = validateUpiVpa(vpa, { required: true });
    if (!res.valid) {
      setVpaVerified(false);
      setErrorMsg(res.error);
      return;
    }
    setVpa(res.value);
    setErrorMsg('');
    setVpaVerified(true);
  };

  const handleSendCollect = () => {
    const res = validateUpiVpa(vpa, { required: true });
    if (!res.valid) {
      setVpaVerified(false);
      setErrorMsg(res.error);
      return;
    }
    setVpa(res.value);
    setVpaVerified(true);
    setErrorMsg('');
    setVpaCollectSent(true);
  };

  const handleCardSubmit = (e) => {
    e.preventDefault();
    const cardRes = validateCardNumber(cardNumber);
    if (!cardRes.valid) {
      setErrorMsg(cardRes.error);
      return;
    }
    if (!cardName.trim() || cardName.trim().length < 2) {
      setErrorMsg('Please enter the cardholder name.');
      return;
    }
    const expRes = validateCardExpiry(cardExpiry);
    if (!expRes.valid) {
      setErrorMsg(expRes.error);
      return;
    }
    const isAmex = detectCardNetwork(cardNumber) === 'AMEX';
    const cvvRes = validateCvv(cardCvv, isAmex);
    if (!cvvRes.valid) {
      setErrorMsg(cvvRes.error);
      return;
    }
    setErrorMsg('');
    setCardStep('3ds');
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    const otpRes = validateOtp(otp, 6);
    if (!otpRes.valid) {
      setErrorMsg(otpRes.error);
      return;
    }
    setErrorMsg('');
    const network = detectCardNetwork(cardNumber);
    const last4 = cardNumber.replace(/\D/g, '').slice(-4);
    completeWithReference(`card_${network.toLowerCase()}`, `${network} •••• ${last4}`);
  };

  const headerTitle =
    mode === 'upi'
      ? 'UPI Instant Pay'
      : mode === 'card'
      ? 'Card Payment · 3D Secure'
      : mode === 'netbanking'
      ? 'Netbanking Portal'
      : mode === 'wallet'
      ? 'Wallet Checkout'
      : 'No-Cost EMI Plan';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111111]/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#F9F8F6] border border-[#E5E5E0] overflow-hidden my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gateway Top Bar */}
        <div className="bg-[#111111] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <KovaLogo variant="mark" markSize={20} className="text-white" />
            <div>
              <p className="text-xs font-semibold tracking-wide">{storeName}</p>
              <p className="font-mono text-[10px] text-white/70">
                {headerTitle} · Test Mode
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="font-mono text-[10px] text-white/60 uppercase">Payable</p>
              <p className="font-mono text-sm font-semibold">{formatINR(amount)}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment gateway"
              className="p-1.5 border border-white/20 hover:border-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-bar with Gateway Order ID */}
        <div className="px-6 py-2.5 bg-white border-b border-[#E5E5E0] flex items-center justify-between text-[11px] font-mono text-[#6B6B6B]">
          <span className="inline-flex items-center gap-1.5 text-[#2D4A3E]">
            <ShieldCheck className="w-3.5 h-3.5" /> 256-Bit Encrypted · PCI-DSS
          </span>
          <span>
            {gatewayOrderId ? `Ref: ${gatewayOrderId}` : draftOrder.order_number}
          </span>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-xs">
          {/* ---------------- UPI QR & VPA ---------------- */}
          {mode === 'upi' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 border border-[#E5E5E0] bg-white">
                <button
                  type="button"
                  onClick={() => setUpiTab('qr')}
                  className={`py-2.5 font-mono uppercase tracking-[0.12em] cursor-pointer ${
                    upiTab === 'qr'
                      ? 'bg-[#111111] text-white'
                      : 'text-[#6B6B6B] hover:text-[#111111]'
                  }`}
                >
                  Scan UPI QR
                </button>
                <button
                  type="button"
                  onClick={() => setUpiTab('vpa')}
                  className={`py-2.5 font-mono uppercase tracking-[0.12em] cursor-pointer ${
                    upiTab === 'vpa'
                      ? 'bg-[#111111] text-white'
                      : 'text-[#6B6B6B] hover:text-[#111111]'
                  }`}
                >
                  Enter UPI ID
                </button>
              </div>

              {upiTab === 'qr' ? (
                <div className="bg-white border border-[#E5E5E0] p-5 flex flex-col items-center text-center space-y-4">
                  <div className="flex items-center justify-between w-full font-mono text-[11px] text-[#6B6B6B]">
                    <span>Scan with any UPI app</span>
                    <span className="inline-flex items-center gap-1 text-[#111111]">
                      <Clock className="w-3.5 h-3.5" /> {mins}:{secs}
                    </span>
                  </div>

                  {/* Real Scannable QR Code */}
                  <div className="p-3 border border-[#E5E5E0] bg-white relative">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="UPI Payment QR Code"
                        className="w-48 h-48 block"
                      />
                    ) : (
                      <div className="w-48 h-48 flex items-center justify-center bg-[#F9F8F6]">
                        Generating QR...
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="font-mono text-[11px] text-[#111111]">
                      UPI ID: <span className="font-semibold">kovastudio@okicici</span>
                    </p>
                    <p className="text-[11px] text-[#6B6B6B]">
                      Point your phone camera or GPay / PhonePe / Paytm scanner to test live
                      UPI URI recognition ({formatINR(amount)}).
                    </p>
                  </div>

                  {/* Quick UPI App Buttons */}
                  <div className="grid grid-cols-4 gap-2 w-full pt-1">
                    {UPI_APPS.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => setSelectedApp(app.id)}
                        className={`py-2 px-1 border font-mono text-[10px] cursor-pointer transition-colors ${
                          selectedApp === app.id
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-[#E5E5E0] bg-[#F9F8F6] hover:border-[#111111]'
                        }`}
                      >
                        {app.short}
                      </button>
                    ))}
                  </div>

                  <div className="w-full pt-2 border-t border-[#E5E5E0] space-y-2.5">
                    <div className="flex items-center justify-center gap-2 text-[#6B6B6B] font-mono text-[11px]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Waiting for mobile UPI confirmation...</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={stepStatus === 'processing'}
                        onClick={() =>
                          completeWithReference(
                            'upi_qr',
                            `UPI QR (${
                              UPI_APPS.find((a) => a.id === selectedApp)?.name || 'UPI'
                            })`
                          )
                        }
                        className="py-3 px-4 bg-[#2D4A3E] text-white font-mono uppercase tracking-[0.12em] hover:opacity-95 cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {stepStatus === 'processing'
                          ? 'Confirming...'
                          : 'Simulate Mobile Scan & Pay'}
                      </button>
                      <a
                        href={upiUri}
                        className="py-3 px-4 border border-[#E5E5E0] bg-white hover:border-[#111111] font-mono uppercase tracking-[0.12em] flex items-center justify-center gap-1.5"
                      >
                        <Smartphone className="w-3.5 h-3.5" /> Open UPI App
                      </a>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-[#E5E5E0] p-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                        Enter UPI ID / VPA
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setVpa(draftOrder?.upi_vpa || 'arjun.kova@okicici');
                          setVpaVerified(true);
                          setErrorMsg('');
                        }}
                        className="font-mono text-[10px] uppercase px-2.5 py-1 border border-[#E5E5E0] hover:border-[#111111] cursor-pointer"
                      >
                        Auto-Fill Test UPI
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={vpa}
                        onChange={(e) => {
                          setVpa(e.target.value);
                          setVpaVerified(false);
                          setVpaCollectSent(false);
                        }}
                        placeholder="yourname@okicici"
                        className="flex-1 px-3 py-2.5 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyVpa}
                        className="px-4 py-2.5 border border-[#111111] font-mono uppercase hover:bg-[#111111] hover:text-white cursor-pointer"
                      >
                        Verify
                      </button>
                    </div>
                  </div>

                  {/* Quick handle chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {VPA_SUFFIXES.map((suffix) => (
                      <button
                        key={suffix}
                        type="button"
                        onClick={() => {
                          const prefix = (vpa.split('@')[0] || 'arjun.kova').trim();
                          setVpa(`${prefix}${suffix}`);
                          setVpaVerified(true);
                        }}
                        className="px-2.5 py-1 bg-[#F9F8F6] border border-[#E5E5E0] hover:border-[#111111] font-mono text-[10px] cursor-pointer"
                      >
                        {suffix}
                      </button>
                    ))}
                  </div>

                  {vpaVerified && (
                    <p className="font-mono text-[11px] text-[#2D4A3E]">
                      ✓ Verified VPA: {vpa} ({draftOrder.customer_name || 'Verified User'})
                    </p>
                  )}

                  {!vpaCollectSent ? (
                    <button
                      type="button"
                      onClick={handleSendCollect}
                      className="w-full py-3.5 bg-[#111111] text-white font-mono uppercase tracking-[0.14em] hover:bg-[#2A2A2A] cursor-pointer"
                    >
                      Send Payment Request ({formatINR(amount)})
                    </button>
                  ) : (
                    <div className="p-4 bg-[#F9F8F6] border border-[#E5E5E0] space-y-3 text-center">
                      <p className="font-mono text-[#111111]">
                        Collect request sent to <strong>{vpa}</strong>
                      </p>
                      <p className="text-[#6B6B6B]">
                        Approve the notification in your UPI app, or click below to simulate
                        approval in Test Mode.
                      </p>
                      <button
                        type="button"
                        disabled={stepStatus === 'processing'}
                        onClick={() =>
                          completeWithReference('upi_vpa', `UPI ID (${vpa})`)
                        }
                        className="w-full py-3 bg-[#2D4A3E] text-white font-mono uppercase tracking-[0.14em] cursor-pointer"
                      >
                        {stepStatus === 'processing'
                          ? 'Settling Payment...'
                          : 'Approve UPI Request ✓'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ---------------- CREDIT / DEBIT CARD + 3DS ---------------- */}
          {mode === 'card' && (
            <div className="bg-white border border-[#E5E5E0] p-5 space-y-4">
              {cardStep === 'form' ? (
                <form onSubmit={handleCardSubmit} noValidate className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono uppercase tracking-[0.12em] text-[#6B6B6B] flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" /> Card Details
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCardNumber('4242 4242 4242 4242');
                        setCardExpiry('12/29');
                        setCardCvv('424');
                        setCardName(draftOrder.customer_name || 'Aarav Mehta');
                        setErrorMsg('');
                      }}
                      className="font-mono text-[10px] uppercase px-2.5 py-1 border border-[#E5E5E0] hover:border-[#111111] cursor-pointer"
                    >
                      Fill Test Visa
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <label className="font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                        Card Number
                      </label>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#F9F8F6] border border-[#E5E5E0]">
                        {detectCardNetwork(cardNumber)}
                      </span>
                    </div>
                    <input
                      required
                      inputMode="numeric"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => {
                        setCardNumber(formatCardNumber(e.target.value));
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="4242 4242 4242 4242"
                      className="w-full px-3 py-2.5 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                    />
                  </div>

                  <div>
                    <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                      Cardholder Name
                    </label>
                    <input
                      required
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      placeholder="Name on Card"
                      className="w-full px-3 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                        Expiry (MM/YY)
                      </label>
                      <input
                        required
                        inputMode="numeric"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => {
                          setCardExpiry(formatExpiry(e.target.value));
                          if (errorMsg) setErrorMsg('');
                        }}
                        placeholder="12/29"
                        className="w-full px-3 py-2.5 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <div>
                      <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                        CVV
                      </label>
                      <input
                        required
                        type="password"
                        inputMode="numeric"
                        maxLength={detectCardNetwork(cardNumber) === 'AMEX' ? 4 : 3}
                        value={cardCvv}
                        onChange={(e) => {
                          setCardCvv(sanitizeDigits(e.target.value, detectCardNetwork(cardNumber) === 'AMEX' ? 4 : 3));
                          if (errorMsg) setErrorMsg('');
                        }}
                        placeholder="•••"
                        className="w-full px-3 py-2.5 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 bg-[#111111] text-white font-mono uppercase tracking-[0.14em] hover:bg-[#2A2A2A] cursor-pointer"
                  >
                    Proceed to 3D Secure ({formatINR(amount)})
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
                  <div className="p-3.5 bg-[#F9F8F6] border border-[#E5E5E0] space-y-1">
                    <p className="font-mono text-[11px] uppercase text-[#6B6B6B]">
                      ACS · 3D Secure Bank Verification
                    </p>
                    <p className="font-medium">
                      Enter the 6-digit OTP sent to {draftOrder.customer_phone || 'mobile'}
                    </p>
                    <p className="font-mono text-[11px] text-[#2D4A3E]">
                      Test OTP: <strong>123456</strong>
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <input
                      required
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => {
                        setOtp(sanitizeDigits(e.target.value, 6));
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="123456"
                      className="flex-1 px-3 py-2.5 font-mono text-center tracking-[0.3em] border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                    />
                    <button
                      type="button"
                      onClick={() => setOtp('123456')}
                      className="px-3 py-2 border border-[#E5E5E0] font-mono text-[11px] hover:border-[#111111] cursor-pointer"
                    >
                      Auto-Fill
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={stepStatus === 'processing'}
                    className="w-full py-3.5 bg-[#2D4A3E] text-white font-mono uppercase tracking-[0.14em] cursor-pointer"
                  >
                    {stepStatus === 'processing'
                      ? 'Authorizing Card...'
                      : `Authorize & Pay ${formatINR(amount)}`}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ---------------- NETBANKING ---------------- */}
          {mode === 'netbanking' && (
            <div className="bg-white border border-[#E5E5E0] p-5 space-y-4">
              <div className="flex items-center gap-2 font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                <Landmark className="w-4 h-4" /> Select Bank ({selectedBank})
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  'HDFC Bank',
                  'ICICI Bank',
                  'State Bank of India',
                  'Axis Bank',
                  'Kotak Mahindra',
                  'Yes Bank',
                ].map((bank) => (
                  <button
                    key={bank}
                    type="button"
                    onClick={() => setSelectedBank(bank)}
                    className={`p-3 border text-left cursor-pointer ${
                      selectedBank === bank
                        ? 'border-[#111111] bg-[#F9F8F6] font-medium'
                        : 'border-[#E5E5E0] hover:border-[#111111]'
                    }`}
                  >
                    {bank}
                  </button>
                ))}
              </div>

              <div className="p-3.5 bg-[#F9F8F6] border border-[#E5E5E0] text-[#6B6B6B]">
                Simulated Retail Netbanking portal for <strong>{selectedBank}</strong>. Click
                below to authorize the test debit of{' '}
                <span className="font-mono text-[#111111]">{formatINR(amount)}</span>.
              </div>

              <button
                type="button"
                disabled={stepStatus === 'processing'}
                onClick={() =>
                  completeWithReference('nb', `Netbanking (${selectedBank})`)
                }
                className="w-full py-3.5 bg-[#111111] text-white font-mono uppercase tracking-[0.14em] cursor-pointer"
              >
                {stepStatus === 'processing'
                  ? 'Connecting to Bank...'
                  : `Authorize via ${selectedBank}`}
              </button>
            </div>
          )}

          {/* ---------------- WALLETS & PAY LATER ---------------- */}
          {mode === 'wallet' && (
            <div className="bg-white border border-[#E5E5E0] p-5 space-y-4">
              <div className="flex items-center gap-2 font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                <Wallet className="w-4 h-4" /> Select Wallet / Pay Later
              </div>

              <div className="grid grid-cols-2 gap-2">
                {['Amazon Pay', 'PhonePe Wallet', 'Paytm Wallet', 'Simpl Pay Later'].map(
                  (w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setSelectedWallet(w)}
                      className={`p-3 border text-left cursor-pointer ${
                        selectedWallet === w
                          ? 'border-[#111111] bg-[#F9F8F6] font-medium'
                          : 'border-[#E5E5E0] hover:border-[#111111]'
                      }`}
                    >
                      {w}
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                disabled={stepStatus === 'processing'}
                onClick={() =>
                  completeWithReference('wlt', `Wallet (${selectedWallet})`)
                }
                className="w-full py-3.5 bg-[#111111] text-white font-mono uppercase tracking-[0.14em] cursor-pointer"
              >
                {stepStatus === 'processing'
                  ? 'Debiting Wallet...'
                  : `Pay ${formatINR(amount)} via ${selectedWallet}`}
              </button>
            </div>
          )}

          {/* ---------------- NO-COST EMI ---------------- */}
          {mode === 'emi' && (
            <div className="bg-white border border-[#E5E5E0] p-5 space-y-4">
              <p className="font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                Select No-Cost EMI Tenure (0% p.a. Test Plan)
              </p>
              <div className="space-y-2">
                {[3, 6, 9, 12].map((months) => {
                  const perMonth = amount / months;
                  return (
                    <button
                      key={months}
                      type="button"
                      onClick={() => setEmiMonths(months)}
                      className={`w-full p-3.5 border flex items-center justify-between cursor-pointer ${
                        emiMonths === months
                          ? 'border-[#111111] bg-[#F9F8F6] font-medium'
                          : 'border-[#E5E5E0]'
                      }`}
                    >
                      <span>{months} Months No-Cost EMI</span>
                      <span className="font-mono">{formatINR(perMonth)} / mo</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={stepStatus === 'processing'}
                onClick={() =>
                  completeWithReference('emi', `No-Cost EMI (${emiMonths}m)`)
                }
                className="w-full py-3.5 bg-[#111111] text-white font-mono uppercase tracking-[0.14em] cursor-pointer"
              >
                {stepStatus === 'processing'
                  ? 'Confirming EMI Mandate...'
                  : `Confirm ${emiMonths}-Month EMI (${formatINR(amount / emiMonths)}/mo)`}
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Test Simulation Footer */}
          <div className="flex items-center justify-between text-[11px] font-mono text-[#6B6B6B] pt-1">
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3 h-3" /> Sandbox Test Mode
            </span>
            <button
              type="button"
              onClick={() => setErrorMsg('Test Mode: Simulated bank decline. Retry anytime.')}
              className="underline hover:text-[#111111] cursor-pointer"
            >
              Simulate Decline
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PaymentTerminalModal;
