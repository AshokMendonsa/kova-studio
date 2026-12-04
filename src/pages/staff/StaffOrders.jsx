import React, { useState } from 'react';
import { FileText, Lock } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { useAuthStore } from '../../stores/authStore';
import { formatINR, ORDER_STATUSES } from '../../utils/commerce';
import { GstInvoiceModal } from '../../components/GstInvoiceModal';

export function StaffOrders() {
  const user = useAuthStore((s) => s.user);
  const orders = useStoreData((s) => s.orders);
  const updateOrderStatus = useStoreData((s) => s.updateOrderStatus);
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  const canManageOrders =
    user?.role === 'admin' || Boolean(user?.permissions?.can_manage_orders);

  if (!canManageOrders) {
    return (
      <div className="bg-white border border-[#E5E5E0] p-10 text-center max-w-lg mx-auto my-8">
        <Lock className="w-6 h-6 mx-auto mb-3 text-[#6B6B6B]" />
        <h2 className="text-lg font-semibold mb-1">Orders Permission Locked</h2>
        <p className="text-xs text-[#6B6B6B]">
          Your account lacks <code className="font-mono">can_manage_orders</code>. Ask an
          Administrator to grant access in `/admin/users`.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E5E0] pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
          Staff Operations · RBAC Active
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold">Orders Fulfillment</h1>
      </div>

      <div className="bg-white border border-[#E5E5E0] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              <th className="py-3.5 px-5">Order</th>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Items</th>
              <th className="py-3.5 px-4">Fulfillment Status</th>
              <th className="py-3.5 px-4 text-right">Amount</th>
              <th className="py-3.5 px-5 text-right">Invoice</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E0]">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-[#F9F8F6]/60">
                <td className="py-3.5 px-5 font-mono">
                  <p className="font-medium">{order.order_number}</p>
                  <p className="text-[11px] text-[#6B6B6B]">
                    {new Date(order.created_at).toLocaleDateString('en-IN')}
                  </p>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium">{order.customer_name}</p>
                  <p className="text-[11px] text-[#6B6B6B]">
                    {order.shipping_address?.city}, {order.shipping_address?.state}
                  </p>
                </td>
                <td className="py-3.5 px-4 font-mono text-[#6B6B6B]">
                  {(order.items || []).reduce((s, i) => s + i.quantity, 0)} unit(s)
                </td>
                <td className="py-3.5 px-4">
                  <select
                    value={order.status}
                    onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                    className="px-2.5 py-1.5 border border-[#E5E5E0] bg-white font-mono text-[11px] focus:outline-none focus:border-[#111111]"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3.5 px-4 text-right font-mono font-medium">
                  {formatINR(order.total_amount)}
                </td>
                <td className="py-3.5 px-5 text-right">
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(order)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[11px] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {invoiceOrder && (
        <GstInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}
    </div>
  );
}

export default StaffOrders;
