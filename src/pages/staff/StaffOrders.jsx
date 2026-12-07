import React, { useState, useMemo } from 'react';
import { FileText, Lock, Truck, Search, X } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { useAuthStore } from '../../stores/authStore';
import { formatINR, ORDER_STATUSES, DISPATCH_STATUSES } from '../../utils/commerce';
import { GstInvoiceModal } from '../../components/GstInvoiceModal';
import { buildOrderWhatsAppUrl } from '../../utils/whatsapp';

export function StaffOrders() {
  const user = useAuthStore((s) => s.user);
  const orders = useStoreData((s) => s.orders) || [];
  const updateOrderStatus = useStoreData((s) => s.updateOrderStatus);
  const updateOrderDispatch = useStoreData((s) => s.updateOrderDispatch);

  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [dispatchOrder, setDispatchOrder] = useState(null);
  const [dispatchForm, setDispatchForm] = useState({
    courier_name: '',
    tracking_number: '',
    dispatch_status: 'packed',
    delivery_notes: '',
  });
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const isAdmin = user?.role === 'admin';
  const canManageOrders = isAdmin || Boolean(user?.permissions?.can_manage_orders);
  const canManageShipments =
    isAdmin || Boolean(user?.permissions?.can_manage_shipments) || canManageOrders;

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.order_number?.toLowerCase().includes(q) ||
        o.customer_name?.toLowerCase().includes(q) ||
        o.customer_email?.toLowerCase().includes(q) ||
        o.tracking_number?.toLowerCase().includes(q)
      );
    });
  }, [orders, query, statusFilter]);

  if (!canManageOrders && !canManageShipments) {
    return (
      <div className="bg-white border border-[#E5E5E0] p-10 text-center max-w-lg mx-auto my-8">
        <Lock className="w-6 h-6 mx-auto mb-3 text-[#6B6B6B]" />
        <h2 className="text-lg font-semibold mb-1">Orders Permission Locked</h2>
        <p className="text-xs text-[#6B6B6B]">
          Your account lacks <code className="font-mono">can_manage_orders</code> or{' '}
          <code className="font-mono">can_manage_shipments</code>. Ask an Administrator to grant
          access in <code className="font-mono">/admin/users</code>.
        </p>
      </div>
    );
  }

  const openDispatchModal = (order) => {
    setDispatchOrder(order);
    setDispatchForm({
      courier_name: order.courier_name || 'BlueDart Express',
      tracking_number: order.tracking_number || '',
      dispatch_status: order.dispatch_status || 'packed',
      delivery_notes: order.delivery_notes || '',
    });
  };

  const handleSaveDispatch = async (e) => {
    e.preventDefault();
    if (!dispatchOrder) return;
    await updateOrderDispatch(dispatchOrder.id, dispatchForm);
    setDispatchOrder(null);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E5E0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Staff Operations · Orders &amp; Delivery Tracking
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Orders &amp; Dispatch</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Order #, customer, AWB..."
              className="pl-8 pr-3 py-2 bg-white border border-[#E5E5E0] text-xs w-52 focus:outline-none focus:border-[#111111]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-[#E5E5E0] font-mono text-xs focus:outline-none focus:border-[#111111]"
          >
            <option value="all">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white border border-[#E5E5E0] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              <th className="py-3.5 px-5">Order</th>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Fulfillment</th>
              <th className="py-3.5 px-4">Shipment / AWB</th>
              <th className="py-3.5 px-4 text-right">Amount</th>
              <th className="py-3.5 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E0]">
            {filteredOrders.map((order) => (
              <tr key={order.id} className="hover:bg-[#F9F8F6]/60">
                <td className="py-3.5 px-5 font-mono">
                  <p className="font-medium">{order.order_number}</p>
                  <p className="text-[11px] text-[#6B6B6B]">
                    {new Date(order.created_at).toLocaleDateString('en-IN')} ·{' '}
                    {(order.items || []).reduce((s, i) => s + Number(i.quantity || 1), 0)} unit(s)
                  </p>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium">{order.customer_name}</p>
                  <p className="text-[11px] text-[#6B6B6B]">
                    {order.shipping_address?.city}, {order.shipping_address?.state}
                  </p>
                </td>
                <td className="py-3.5 px-4">
                  <select
                    disabled={!canManageOrders}
                    value={order.status}
                    onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                    className="px-2.5 py-1.5 border border-[#E5E5E0] bg-white font-mono text-[11px] focus:outline-none focus:border-[#111111] disabled:opacity-50"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3.5 px-4 font-mono text-[11px]">
                  <span className="uppercase px-2 py-0.5 bg-[#F9F8F6] border border-[#E5E5E0] text-[10px]">
                    {order.dispatch_status || 'unfulfilled'}
                  </span>
                  {order.tracking_number && (
                    <p className="text-[#6B6B6B] mt-1">
                      {order.courier_name ? `${order.courier_name} · ` : ''}
                      {order.tracking_number}
                    </p>
                  )}
                </td>
                <td className="py-3.5 px-4 text-right font-mono font-medium">
                  {formatINR(order.total_amount)}
                </td>
                <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                  {canManageShipments && (
                    <button
                      type="button"
                      onClick={() => openDispatchModal(order)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[11px] cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" /> Dispatch
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(order)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[11px] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> Invoice
                  </button>
                </td>
              </tr>
            ))}
            {filteredOrders.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[#6B6B6B]">
                  No orders match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Delivery / AWB Modal */}
      {dispatchOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#111111]/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDispatchOrder(null)}
        >
          <form
            onSubmit={handleSaveDispatch}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#E5E5E0] p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E0]">
              <div>
                <p className="font-mono text-[10px] uppercase text-[#6B6B6B]">
                  Shipment Management
                </p>
                <h2 className="text-base font-semibold">{dispatchOrder.order_number}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDispatchOrder(null)}
                className="p-1 border border-[#E5E5E0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block font-mono uppercase text-[#6B6B6B] mb-1">
                Dispatch Stage
              </label>
              <select
                value={dispatchForm.dispatch_status}
                onChange={(e) =>
                  setDispatchForm({ ...dispatchForm, dispatch_status: e.target.value })
                }
                className="w-full px-3 py-2 border border-[#E5E5E0] bg-white font-mono"
              >
                {DISPATCH_STATUSES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-mono uppercase text-[#6B6B6B] mb-1">
                  Courier Partner
                </label>
                <input
                  value={dispatchForm.courier_name}
                  onChange={(e) =>
                    setDispatchForm({ ...dispatchForm, courier_name: e.target.value })
                  }
                  placeholder="BlueDart / Delhivery"
                  className="w-full px-3 py-2 border border-[#E5E5E0]"
                />
              </div>
              <div>
                <label className="block font-mono uppercase text-[#6B6B6B] mb-1">
                  Tracking Number (AWB)
                </label>
                <input
                  value={dispatchForm.tracking_number}
                  onChange={(e) =>
                    setDispatchForm({ ...dispatchForm, tracking_number: e.target.value })
                  }
                  placeholder="AWB-84729100"
                  className="w-full px-3 py-2 font-mono border border-[#E5E5E0]"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono uppercase text-[#6B6B6B] mb-1">
                Delivery &amp; Packing Notes
              </label>
              <textarea
                rows={2}
                value={dispatchForm.delivery_notes}
                onChange={(e) =>
                  setDispatchForm({ ...dispatchForm, delivery_notes: e.target.value })
                }
                placeholder="Fragile sleeve verified, handover signature required..."
                className="w-full px-3 py-2 border border-[#E5E5E0]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <a
                href={buildOrderWhatsAppUrl(
                  { ...dispatchOrder, ...dispatchForm },
                  { toCustomer: true }
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 border border-[#2D4A3E] text-[#2D4A3E] font-mono uppercase tracking-[0.1em] hover:bg-[#2D4A3E] hover:text-white transition-colors"
              >
                WhatsApp Customer
              </a>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDispatchOrder(null)}
                  className="px-4 py-2 border border-[#E5E5E0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#111111] text-white font-mono uppercase tracking-[0.12em] cursor-pointer"
                >
                  Save Shipment
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {invoiceOrder && (
        <GstInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}
    </div>
  );
}

export default StaffOrders;
