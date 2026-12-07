import React from 'react';
import { X, Printer, Download } from 'lucide-react';
import { KovaLogo } from './KovaLogo';
import { formatINR } from '../utils/commerce';
import { useStoreData } from '../stores/storeData';
import { useUserPrefsStore } from '../stores/userPrefsStore';

/**
 * GstInvoiceModal - Tax invoice view with CGST/SGST or IGST breakdown, HSN codes,
 * printable layout, and HTML/Text download support.
 */
export function GstInvoiceModal({ order, onClose }) {
  const storeSettings = useStoreData((s) => s.storeSettings);
  const prefs = useUserPrefsStore((s) => s.prefs);

  if (!order) return null;

  const buyerSnapshot = order.buyer_snapshot || {};
  const snapAddr = buyerSnapshot.shipping_address || order.shipping_address || {};
  const hasFrozenBuyer = Boolean(
    order.buyer_snapshot ||
      'company_name' in (order.shipping_address || {}) ||
      'gstin' in (order.shipping_address || {})
  );
  const buyerCompany =
    snapAddr.company_name || buyerSnapshot.company_name || (hasFrozenBuyer ? '' : prefs.companyName || '');
  const buyerGstin =
    snapAddr.gstin || buyerSnapshot.gstin || (hasFrozenBuyer ? '' : prefs.gstin || '');
  const seller = {
    legal_name: order.seller_snapshot?.legal_name || storeSettings.legal_name,
    store_name: order.seller_snapshot?.store_name || storeSettings.store_name,
    gstin: order.seller_snapshot?.gstin || storeSettings.gstin,
    store_state: order.seller_snapshot?.store_state || storeSettings.store_state,
    business_address:
      order.seller_snapshot?.business_address || storeSettings.business_address || '',
    support_email: order.seller_snapshot?.support_email || storeSettings.support_email || '',
    support_phone: order.seller_snapshot?.support_phone || storeSettings.support_phone || '',
  };
  const taxInclusive = order.tax_inclusive !== false;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>GST Tax Invoice - ${order.invoice_number}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111; margin: 32px; background: #fff; }
  .header { display: flex; justify-content: space-between; border-bottom: 1px solid #e5e5e0; padding-bottom: 16px; margin-bottom: 20px; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .muted { color: #6b6b6b; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 13px; }
  th { text-align: left; border-bottom: 1px solid #111; padding: 8px 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; }
  td { border-bottom: 1px solid #e5e5e0; padding: 10px 6px; }
  .right { text-align: right; }
  .summary { width: 320px; margin-left: auto; font-size: 13px; }
  .row { display: flex; justify-content: space-between; padding: 4px 0; }
  .total { border-top: 1px solid #111; padding-top: 8px; margin-top: 6px; font-weight: 700; font-size: 15px; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h2 style="margin:0 0 6px">${seller.legal_name}</h2>
      <div class="muted">${seller.business_address}</div>
      <div class="muted">State of Supply Origin: ${seller.store_state}</div>
      <div class="mono" style="font-size:12px;margin-top:4px">GSTIN: ${seller.gstin}</div>
    </div>
    <div class="right">
      <div class="muted mono">TAX INVOICE</div>
      <div class="mono" style="font-weight:600;margin-top:4px">${order.invoice_number}</div>
      <div class="muted mono">Order: ${order.order_number}</div>
      <div class="muted mono">Date: ${new Date(order.created_at).toLocaleDateString('en-IN')}</div>
    </div>
  </div>
  <div class="header">
    <div>
      <div class="muted mono">BILLED &amp; SHIPPED TO</div>
      <div><strong>${buyerCompany ? `${buyerCompany} (${order.customer_name})` : order.customer_name}</strong></div>
      ${buyerGstin ? `<div class="mono" style="font-size:12px">Buyer GSTIN: ${buyerGstin}</div>` : ''}
      <div class="muted">${order.customer_email} ${order.customer_phone ? `· ${order.customer_phone}` : ''}</div>
      <div class="muted">${order.shipping_address?.line1 || ''}, ${order.shipping_address?.city || ''}, ${order.shipping_address?.state || ''} - ${order.shipping_address?.pincode || ''}</div>
    </div>
    <div class="right mono" style="font-size:12px">
      <div>Tax Regime: ${order.tax_type === 'CGST_SGST' ? 'Intra-State (CGST + SGST)' : 'Inter-State (IGST)'}</div>
      <div>Payment: ${(order.payment_method || '').toUpperCase()} (${order.payment_status})</div>
      ${order.razorpay_order_id ? `<div>RZP Order: ${order.razorpay_order_id}</div>` : ''}
      ${order.payment_reference ? `<div>Ref: ${order.payment_reference}</div>` : ''}
    </div>
  </div>
  <table>
    <thead>
      <tr><th>Item</th><th>HSN</th><th class="right">Qty</th><th class="right">Rate</th><th class="right">GST</th><th class="right">Amount</th></tr>
    </thead>
    <tbody>
      ${(order.items || []).map((it) => `<tr><td>${it.product_name} (${it.variant_name || 'Standard'})</td><td class="mono">${it.hsn_code}</td><td class="right mono">${it.quantity}</td><td class="right mono">${formatINR(it.unit_price)}</td><td class="right mono">${it.gst_rate}%</td><td class="right mono">${formatINR(it.line_total)}</td></tr>`).join('')}
    </tbody>
  </table>
  <div class="summary">
    <div class="row"><span>Subtotal (${taxInclusive ? 'incl. GST' : 'excl. GST'})</span><span class="mono">${formatINR(order.subtotal)}</span></div>
    ${Number(order.discount_amount || 0) > 0 ? `<div class="row"><span>Discount (${order.coupon_code || 'Promo'})</span><span class="mono">-${formatINR(order.discount_amount)}</span></div>` : ''}
    <div class="row"><span>Taxable Value</span><span class="mono">${formatINR(taxableValue)}</span></div>
    ${order.tax_type === 'CGST_SGST' ? `<div class="row"><span>CGST</span><span class="mono">${formatINR(order.cgst_amount)}</span></div><div class="row"><span>SGST</span><span class="mono">${formatINR(order.sgst_amount)}</span></div>` : `<div class="row"><span>IGST</span><span class="mono">${formatINR(order.igst_amount)}</span></div>`}
    <div class="row"><span>Shipping</span><span class="mono">${Number(order.shipping_fee) === 0 ? 'FREE' : formatINR(order.shipping_fee)}</span></div>
    <div class="row total"><span>Grand Total</span><span class="mono">${formatINR(order.total_amount)}</span></div>
    ${Number(order.refunded_amount || 0) > 0 ? `<div class="row" style="color:#991b1b"><span>Refunded</span><span class="mono">-${formatINR(order.refunded_amount)}</span></div>` : ''}
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${order.order_number}-GST-Invoice.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalTax =
    Number(order.cgst_amount || 0) +
    Number(order.sgst_amount || 0) +
    Number(order.igst_amount || 0);
  const taxableValue = Math.max(
    0,
    Number(order.subtotal || 0) -
      Number(order.discount_amount || 0) -
      (taxInclusive ? totalTax - Number(order.shipping_gst_amount || 0) : 0)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111111]/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E5E5E0] w-full max-w-2xl p-6 sm:p-8 my-8 text-[#111111]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="flex items-center justify-between pb-5 mb-6 border-b border-[#E5E5E0] no-print">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B]">
            Tax Invoice · GST Compliant
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E5E5E0] text-xs hover:border-[#111111] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#111111] text-white text-xs hover:bg-[#2A2A2A] transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-1.5 border border-[#E5E5E0] hover:border-[#111111] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Invoice Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#E5E5E0]">
          <div>
            <KovaLogo variant="full" className="mb-3" />
            <p className="text-xs font-medium">{seller.legal_name}</p>
            {seller.business_address && (
              <p className="text-xs text-[#6B6B6B] mt-0.5">{seller.business_address}</p>
            )}
            <p className="text-xs text-[#6B6B6B] mt-0.5">
              State of Supply Origin: {seller.store_state}
            </p>
            <p className="font-mono text-xs mt-1">GSTIN: {seller.gstin}</p>
          </div>
          <div className="sm:text-right">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#6B6B6B]">
              Tax Invoice
            </p>
            <p className="font-mono text-sm font-semibold mt-1">{order.invoice_number}</p>
            <p className="font-mono text-xs text-[#6B6B6B] mt-1">
              Order: {order.order_number}
            </p>
            <p className="font-mono text-xs text-[#6B6B6B]">
              Date: {new Date(order.created_at).toLocaleDateString('en-IN')}
            </p>
          </div>
        </div>

        {/* Billing & Shipping Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-5 border-b border-[#E5E5E0] text-xs">
          <div>
            <p className="font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1.5">
              Billed &amp; Shipped To
            </p>
            <p className="font-medium text-sm">{order.customer_name}</p>
            {buyerCompany && <p className="font-medium text-xs text-[#111111]">{buyerCompany}</p>}
            {buyerGstin && (
              <p className="font-mono text-[11px] text-[#2D4A3E]">GSTIN: {buyerGstin}</p>
            )}
            <p className="text-[#6B6B6B] mt-0.5">{order.customer_email}</p>
            {order.customer_phone && (
              <p className="font-mono text-[#6B6B6B]">{order.customer_phone}</p>
            )}
            <p className="text-[#6B6B6B] mt-1">
              {order.shipping_address?.line1}, {order.shipping_address?.city},{' '}
              {order.shipping_address?.state} — {order.shipping_address?.pincode}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1.5">
              Settlement &amp; Tax Regime
            </p>
            <p className="font-mono">
              Regime:{' '}
              {order.tax_type === 'CGST_SGST'
                ? 'Intra-State (CGST + SGST)'
                : 'Inter-State (IGST)'}
            </p>
            <p className="font-mono text-[#6B6B6B] mt-1">
              Method: {order.payment_method?.toUpperCase()}
            </p>
            <p className="font-mono text-[#2D4A3E] mt-1 uppercase">
              Status: {order.payment_status}
            </p>
            {order.razorpay_order_id && (
              <p className="font-mono text-[11px] text-[#6B6B6B] mt-1">
                RZP Order: {order.razorpay_order_id}
              </p>
            )}
            {order.payment_reference && (
              <p className="font-mono text-[11px] text-[#6B6B6B] mt-1">
                Ref: {order.payment_reference}
              </p>
            )}
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto py-4 border-b border-[#E5E5E0]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                <th className="pb-2.5 pr-3">Item</th>
                <th className="pb-2.5 pr-3">HSN</th>
                <th className="pb-2.5 pr-3 text-right">Qty</th>
                <th className="pb-2.5 pr-3 text-right">Rate</th>
                <th className="pb-2.5 pr-3 text-right">GST</th>
                <th className="pb-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E0]">
              {(order.items || []).map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3 pr-3">
                    <p className="font-medium text-[#111111]">{item.product_name}</p>
                    <p className="font-mono text-[11px] text-[#6B6B6B]">
                      {item.variant_name} · {item.sku}
                    </p>
                  </td>
                  <td className="py-3 pr-3 font-mono text-[#6B6B6B]">{item.hsn_code}</td>
                  <td className="py-3 pr-3 font-mono text-right">{item.quantity}</td>
                  <td className="py-3 pr-3 font-mono text-right">
                    {formatINR(item.unit_price)}
                  </td>
                  <td className="py-3 pr-3 font-mono text-right text-[#6B6B6B]">
                    {item.gst_rate}%
                  </td>
                  <td className="py-3 font-mono text-right font-medium">
                    {formatINR(item.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary Breakdown */}
        <div className="pt-5 flex justify-end">
          <div className="w-full sm:w-72 space-y-2 text-xs">
            <div className="flex justify-between text-[#6B6B6B]">
              <span>Subtotal ({taxInclusive ? 'MRP incl. GST' : 'Excl. GST'})</span>
              <span className="font-mono text-[#111111]">{formatINR(order.subtotal)}</span>
            </div>
            {Number(order.discount_amount) > 0 && (
              <div className="flex justify-between text-[#2D4A3E]">
                <span>Coupon ({order.coupon_code})</span>
                <span className="font-mono">-{formatINR(order.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#6B6B6B] pt-1 border-t border-[#E5E5E0]">
              <span>Taxable Value</span>
              <span className="font-mono text-[#111111]">{formatINR(taxableValue)}</span>
            </div>
            {order.tax_type === 'CGST_SGST' ? (
              <>
                <div className="flex justify-between text-[#6B6B6B]">
                  <span>CGST</span>
                  <span className="font-mono text-[#111111]">
                    {formatINR(order.cgst_amount)}
                  </span>
                </div>
                <div className="flex justify-between text-[#6B6B6B]">
                  <span>SGST</span>
                  <span className="font-mono text-[#111111]">
                    {formatINR(order.sgst_amount)}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-[#6B6B6B]">
                <span>IGST</span>
                <span className="font-mono text-[#111111]">
                  {formatINR(order.igst_amount)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#6B6B6B]">
              <span>Shipping</span>
              <span className="font-mono text-[#111111]">
                {Number(order.shipping_fee) === 0 ? 'FREE' : formatINR(order.shipping_fee)}
              </span>
            </div>
            <div className="flex justify-between pt-2.5 border-t border-[#111111] text-sm font-semibold">
              <span>Grand Total</span>
              <span className="font-mono">{formatINR(order.total_amount)}</span>
            </div>
            {Number(order.refunded_amount || 0) > 0 && (
              <div className="flex justify-between text-red-700 font-mono text-[11px] pt-1">
                <span>Refunded Amount</span>
                <span>-{formatINR(order.refunded_amount)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default GstInvoiceModal;
