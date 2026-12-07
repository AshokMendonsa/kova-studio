import { buildAppUrl } from './appUrl.js';
import { formatINR } from './commerce.js';

export function normalizeWhatsAppPhone(rawPhone = '') {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith('0') && digits.length === 11) return `91${digits.slice(1)}`;
  return digits;
}

export function buildOrderWhatsAppUrl(order = {}, { toCustomer = false } = {}) {
  const orderNum = String(order.order_number || '').trim();
  const trackUrl = orderNum
    ? buildAppUrl(`/track-order?order=${encodeURIComponent(orderNum)}`)
    : buildAppUrl('/track-order');

  const lines = [
    `KOVA Studio - Order ${orderNum}`,
    order.status ? `Status: ${order.status}` : '',
    order.total_amount ? `Total: ${formatINR(order.total_amount)}` : '',
    order.invoice_number ? `Invoice: ${order.invoice_number}` : '',
    order.courier_name ? `Courier: ${order.courier_name}` : '',
    order.tracking_number ? `AWB Tracking: ${order.tracking_number}` : '',
    `Track order & invoice: ${trackUrl}`,
  ]
    .filter(Boolean)
    .join('\n');

  const phone = toCustomer ? normalizeWhatsAppPhone(order.customer_phone) : '';
  return phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(lines)}`
    : `https://wa.me/?text=${encodeURIComponent(lines)}`;
}
