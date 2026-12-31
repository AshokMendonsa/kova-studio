/**
 * Shared client-side validation & formatting helpers for Indian commerce forms.
 */

export const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;
export const INDIAN_PINCODE_RE = /^[1-9]\d{5}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
export const UPI_VPA_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

/**
 * Strips non-digit characters and caps length.
 */
export function sanitizeDigits(raw = '', maxLength = 10) {
  return String(raw ?? '').replace(/\D/g, '').slice(0, maxLength);
}

/**
 * Normalizes an Indian mobile input to 10 digits (strips +91 / 91 / leading 0).
 */
export function normalizeIndianPhone(raw = '') {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(0, 10);
}

/**
 * Sanitizes live typing inside a 10-digit Indian phone field.
 * Allows pasting "+91 98450 11223" or "09845011223" and trims cleanly to 10 digits.
 */
export function sanitizeIndianPhoneInput(raw = '') {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length > 10) {
    if (digits.startsWith('91')) return digits.slice(2, 12);
    if (digits.startsWith('0')) return digits.slice(1, 11);
  }
  return digits.slice(0, 10);
}

/**
 * Formats a 10-digit Indian mobile as "+91 98450 11223" for gateways/display.
 */
export function formatIndianPhoneE164(raw = '') {
  const digits = normalizeIndianPhone(raw);
  return INDIAN_MOBILE_RE.test(digits) ? `+91${digits}` : String(raw ?? '').trim();
}

export function validateIndianPhone(raw = '', { required = true, label = 'phone number' } = {}) {
  const rawStr = String(raw ?? '').trim();
  if (!rawStr) {
    return required
      ? { valid: false, value: '', error: `Please enter your 10-digit ${label}.` }
      : { valid: true, value: '', error: '' };
  }
  const digits = normalizeIndianPhone(rawStr);
  if (digits.length !== 10) {
    return {
      valid: false,
      value: digits,
      error: `Enter an exact 10-digit mobile number (${digits.length}/10 digits).`,
    };
  }
  if (!INDIAN_MOBILE_RE.test(digits)) {
    return {
      valid: false,
      value: digits,
      error: 'Indian mobile numbers must start with 6, 7, 8, or 9.',
    };
  }
  return { valid: true, value: digits, error: '' };
}

/**
 * Allows either a 10-digit Indian mobile OR a 10-12 digit Indian landline (e.g. +91 80 4120 8890).
 */
export function validateBusinessPhone(raw = '', { required = false } = {}) {
  const rawStr = String(raw ?? '').trim();
  if (!rawStr) {
    return required
      ? { valid: false, value: '', error: 'Please enter a contact phone number.' }
      : { valid: true, value: '', error: '' };
  }
  const digits = rawStr.replace(/\D/g, '');
  const trimmed =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith('0')
      ? digits.slice(1)
      : digits;
  if (trimmed.length < 10 || trimmed.length > 10) {
    return {
      valid: false,
      value: rawStr,
      error: `Enter a valid 10-digit phone number (${trimmed.length} digits entered).`,
    };
  }
  return { valid: true, value: rawStr, error: '' };
}

export function validatePincode(raw = '', { required = true } = {}) {
  const digits = sanitizeDigits(raw, 6);
  if (!digits) {
    return required
      ? { valid: false, value: '', error: 'Please enter a 6-digit Indian pincode.' }
      : { valid: true, value: '', error: '' };
  }
  if (digits.length !== 6 || !INDIAN_PINCODE_RE.test(digits)) {
    return {
      valid: false,
      value: digits,
      error:
        digits.length !== 6
          ? `Pincode must be exactly 6 digits (${digits.length}/6).`
          : 'Indian pincodes cannot start with 0.',
    };
  }
  return { valid: true, value: digits, error: '' };
}

export function validateEmail(raw = '', { required = true } = {}) {
  const clean = String(raw ?? '').trim();
  if (!clean) {
    return required
      ? { valid: false, value: '', error: 'Please enter your email address.' }
      : { valid: true, value: '', error: '' };
  }
  if (!EMAIL_RE.test(clean)) {
    return {
      valid: false,
      value: clean,
      error: 'Please enter a valid email address (e.g. name@example.com).',
    };
  }
  return { valid: true, value: clean, error: '' };
}

export function validateFullName(raw = '', { minLength = 2, label = 'full name' } = {}) {
  const clean = String(raw ?? '').trim();
  if (!clean) {
    return { valid: false, value: '', error: `Please enter your ${label}.` };
  }
  if (clean.length < minLength || !/[a-zA-Z]/.test(clean)) {
    return {
      valid: false,
      value: clean,
      error: `Enter a valid ${label} (at least ${minLength} letters).`,
    };
  }
  return { valid: true, value: clean, error: '' };
}

export function validateGstin(raw = '', { required = false } = {}) {
  const clean = String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 15);
  if (!clean) {
    return required
      ? { valid: false, value: '', error: 'Please enter a 15-character GSTIN.' }
      : { valid: true, value: '', error: '' };
  }
  if (clean.length !== 15) {
    return {
      valid: false,
      value: clean,
      error: `GSTIN must be exactly 15 characters (${clean.length}/15).`,
    };
  }
  if (!GSTIN_RE.test(clean)) {
    return {
      valid: false,
      value: clean,
      error: 'Invalid GSTIN format (e.g. 29AABCK4829L1Z5).',
    };
  }
  return { valid: true, value: clean, error: '' };
}

export function validateUpiVpa(raw = '', { required = false } = {}) {
  const clean = String(raw ?? '').trim();
  if (!clean) {
    return required
      ? { valid: false, value: '', error: 'Please enter a valid UPI ID (e.g. name@okicici).' }
      : { valid: true, value: '', error: '' };
  }
  if (!UPI_VPA_RE.test(clean)) {
    return {
      valid: false,
      value: clean,
      error: 'Enter a valid UPI ID format (e.g. name@okicici or 9845011223@ybl).',
    };
  }
  return { valid: true, value: clean, error: '' };
}

export function luhnCheck(digits = '') {
  const clean = String(digits).replace(/\D/g, '');
  if (clean.length < 13 || clean.length > 19) return false;
  let sum = 0;
  let doubleNext = false;
  for (let i = clean.length - 1; i >= 0; i -= 1) {
    let d = Number(clean[i]);
    if (doubleNext) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    doubleNext = !doubleNext;
  }
  return sum % 10 === 0;
}

export function validateCardNumber(raw = '') {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) {
    return {
      valid: false,
      error: `Enter a valid card number (13–19 digits, entered ${digits.length}).`,
    };
  }
  if (!luhnCheck(digits)) {
    return {
      valid: false,
      error: 'Card number appears invalid — please double-check the digits.',
    };
  }
  return { valid: true, error: '' };
}

export function validateCardExpiry(raw = '') {
  const clean = String(raw ?? '').trim();
  const match = clean.match(/^(\d{2})\/(\d{2})$/);
  if (!match) {
    return { valid: false, error: 'Enter expiry as MM/YY.' };
  }
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) {
    return { valid: false, error: 'Expiry month must be between 01 and 12.' };
  }
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return { valid: false, error: 'This card has expired.' };
  }
  return { valid: true, error: '' };
}

export function validateCvv(raw = '', isAmex = false) {
  const digits = String(raw ?? '').replace(/\D/g, '');
  const expected = isAmex ? 4 : 3;
  if (digits.length !== expected) {
    return {
      valid: false,
      error: `Enter an exact ${expected}-digit CVV.`,
    };
  }
  return { valid: true, error: '' };
}

export function validateOtp(raw = '', length = 6) {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length !== length) {
    return {
      valid: false,
      error: `Enter the exact ${length}-digit OTP (${digits.length}/${length}).`,
    };
  }
  return { valid: true, error: '' };
}
