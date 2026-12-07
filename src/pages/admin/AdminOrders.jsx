import React, { useState } from 'react';
import { FileText, Eye } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { formatINR, ORDER_STATUSES } from '../../utils/commerce';
import { GstInvoiceModal } from '../../components/GstInvoiceModal';
import { buildOrderWhatsAppUrl } from '../../utils/whatsapp';

export function AdminOrders() {
  const orders = useStoreData((s) => s.orders);
  const updateOrderStatus = useStoreData((s) => s.updateOrderStatus);
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  const visibleOrders =
    statusFilter === 'All'
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Fulfillment &amp; GST Ledger
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Order Management</h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['All', ...ORDER_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 font-mono text-[11px] border cursor-pointer transition-colors ${
                statusFilter === st
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white border-[#E5E5E0] text-[#6B6B6B] hover:border-[#111111]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E5E5E0] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              <th className="py-3.5 px-5">Order / Invoice</th>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Payment</th>
              <th className="py-3.5 px-4">GST</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Total</th>
              <th className="py-3.5 px-5 text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E0]">
            {visibleOrders.map((order) => {
              const gstTotal =
                Number(order.cgst_amount || 0) +
                Number(order.sgst_amount || 0) +
                Number(order.igst_amount || 0);
              return (
                <tr key={order.id} className="hover:bg-[#F9F8F6]/60">
                  <td className="py-3.5 px-5 font-mono">
                    <p className="font-medium text-[#111111]">{order.order_number}</p>
                    <p className="text-[11px] text-[#6B6B6B]">{order.invoice_number}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium">{order.customer_name}</p>
                    <p className="text-[11px] text-[#6B6B6B]">{order.customer_email}</p>
                  </td>
                  <td className="py-3.5 px-4 font-mono">
                    <p className="uppercase">{order.payment_method}</p>
                    <p className="text-[11px] text-[#2D4A3E]">{order.payment_status}</p>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#6B6B6B]">
                    <p>{formatINR(gstTotal)}</p>
                    <p className="text-[10px]">
                      {order.tax_type === 'CGST_SGST' ? 'CGST+SGST' : 'IGST'}
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={order.status}
                      onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                      className="px-2.5 py-1.5 border border-[#E5E5E0] bg-white font-mono text-[11px] focus:outline-none focus:border-[#111111]"
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-medium">
                    {formatINR(order.total_amount)}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedOrder(selectedOrder?.id === order.id ? null : order)
                        }
                        className="p-1.5 border border-[#E5E5E0] hover:border-[#111111] cursor-pointer"
                        title="View order items"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(order)}
                        className="p-1.5 border border-[#E5E5E0] hover:border-[#111111] cursor-pointer"
                        title="Open GST Invoice"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {visibleOrders.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#6B6B6B]">
                  No orders match this status filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Inline Order Breakdown Panel */}
      {selectedOrder && (
        <div className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E0] pb-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                Order Breakdown · {selectedOrder.order_number}
              </p>
              <p className="text-sm font-medium mt-1">
                Ship to: {selectedOrder.shipping_address?.line1},{' '}
                {selectedOrder.shipping_address?.city}, {selectedOrder.shipping_address?.state}{' '}
                — {selectedOrder.shipping_address?.pincode}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={buildOrderWhatsAppUrl(selectedOrder, { toCustomer: true })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#2D4A3E] text-[#2D4A3E] text-xs font-mono uppercase tracking-[0.12em] hover:bg-[#2D4A3E] hover:text-white transition-colors"
              >
                WhatsApp Customer
              </a>
              <button
                type="button"
                onClick={() => setInvoiceOrder(selectedOrder)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#111111] text-white text-xs font-mono uppercase tracking-[0.12em] cursor-pointer"
              >
              <FileText className="w-3.5 h-3.5" /> GST Invoice
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              {(selectedOrder.items || []).map((item, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-2 border-b border-[#E5E5E0]"
                >
                  <div>
                    <p className="font-medium">{item.product_name}</p>
                    <p className="font-mono text-[11px] text-[#6B6B6B]">
                      {item.variant_name} · HSN {item.hsn_code} ({item.gst_rate}% GST) ×{' '}
                      {item.quantity}
                    </p>
                  </div>
                  <p className="font-mono font-medium">{formatINR(item.line_total)}</p>
                </div>
              ))}
            </div>
            <div className="bg-[#F9F8F6] border border-[#E5E5E0] p-4 space-y-2 font-mono">
              <div className="flex justify-between">
                <span className="text-[#6B6B6B]">Subtotal</span>
                <span>{formatINR(selectedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B6B6B]">Discount</span>
                <span>-{formatINR(selectedOrder.discount_amount || 0)}</span>
              </div>
              {selectedOrder.tax_type === 'CGST_SGST' ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-[#6B6B6B]">CGST</span>
                    <span>{formatINR(selectedOrder.cgst_amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6B6B]">SGST</span>
                    <span>{formatINR(selectedOrder.sgst_amount)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between">
                  <span className="text-[#6B6B6B]">IGST</span>
                  <span>{formatINR(selectedOrder.igst_amount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#6B6B6B]">Shipping</span>
                <span>{formatINR(selectedOrder.shipping_fee || 0)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E5E5E0] font-semibold">
                <span>Total</span>
                <span>{formatINR(selectedOrder.total_amount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {invoiceOrder && (
        <GstInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}
    </div>
  );
}

export default AdminOrders;
