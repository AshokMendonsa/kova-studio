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

  const buyerCompany = order.shipping_address?.company_name || prefs.companyName || '';
  const buyerGstin = order.shipping_address?.gstin || prefs.gstin || '';

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const lines = [
      `TAX INVOICE — ${storeSettings.legal_name}`,
      `GSTIN: ${storeSettings.gstin} | State: ${storeSettings.store_state}`,
      `------------------------------------------------------------`,
      `Invoice No: ${order.invoice_number}`,
      `Order No:   ${order.order_number}`,
      `Date:       ${new Date(order.created_at).toLocaleString('en-IN')}`,
      `Payment:    ${order.payment_method.toUpperCase()} (${order.payment_status})`,
      `------------------------------------------------------------`,
      `Billed To:  ${buyerCompany ? `${buyerCompany} (${order.customer_name})` : order.customer_name}`,
      ...(buyerGstin ? [`Buyer GSTIN:${buyerGstin}`] : []),
      `Email:      ${order.customer_email}`,
      `Address:    ${order.shipping_address?.line1}, ${order.shipping_address?.city}, ${order.shipping_address?.state} - ${order.shipping_address?.pincode}`,
      `------------------------------------------------------------`,
      `ITEMS:`,
      ...(order.items || []).map(
        (it, idx) =>
          `${idx + 1}. ${it.product_name} (${it.variant_name}) | HSN: ${it.hsn_code} | Qty: ${it.quantity} x ${formatINR(it.unit_price)} | GST ${it.gst_rate}% = ${formatINR(it.line_total)}`
      ),
      `------------------------------------------------------------`,
      `Subtotal:        ${formatINR(order.subtotal)}`,
      `Discount:       -${formatINR(order.discount_amount || 0)}`,
      order.tax_type === 'CGST_SGST'
        ? `CGST + SGST:     ${formatINR(order.cgst_amount)} + ${formatINR(order.sgst_amount)}`
        : `IGST:            ${formatINR(order.igst_amount)}`,
      `Shipping Fee:    ${formatINR(order.shipping_fee || 0)}`,
      `GRAND TOTAL:     ${formatINR(order.total_amount)}`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${order.order_number}-GST-Invoice.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalTax =
    Number(order.cgst_amount || 0) +
    Number(order.sgst_amount || 0) +
    Number(order.igst_amount || 0);
  const taxableValue = Math.max(
    0,
    Number(order.subtotal || 0) - Number(order.discount_amount || 0) - totalTax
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
            <p className="text-xs font-medium">{storeSettings.legal_name}</p>
            <p className="text-xs text-[#6B6B6B] mt-0.5">
              State of Supply Origin: {storeSettings.store_state}
            </p>
            <p className="font-mono text-xs mt-1">GSTIN: {storeSettings.gstin}</p>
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
              <span>Subtotal (MRP incl. GST)</span>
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
          </div>
        </div>
      </div>
    </div>
  );
}

export default GstInvoiceModal;
