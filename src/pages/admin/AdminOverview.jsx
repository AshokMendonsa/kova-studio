import React from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Users,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { formatINR } from '../../utils/commerce';
import { SafeImage } from '../../components/SafeImage';

export function AdminOverview() {
  const products = useStoreData((s) => s.products);
  const orders = useStoreData((s) => s.orders);
  const users = useStoreData((s) => s.users);

  const nonCancelledOrders = orders.filter((o) => o.status !== 'Cancelled');
  const totalRevenue = nonCancelledOrders.reduce(
    (sum, o) => sum + Number(o.total_amount || 0),
    0
  );
  const customerCount = users.filter((u) => u.role === 'customer').length;
  const lowStockProducts = products.filter((p) => Number(p.stock) <= 10);

  // Aggregate top selling products from order line items
  const salesMap = {};
  nonCancelledOrders.forEach((order) => {
    (order.items || []).forEach((item) => {
      if (!salesMap[item.product_id]) {
        salesMap[item.product_id] = {
          product_id: item.product_id,
          name: item.product_name,
          units: 0,
          revenue: 0,
        };
      }
      salesMap[item.product_id].units += Number(item.quantity);
      salesMap[item.product_id].revenue += Number(item.line_total);
    });
  });

  const topSelling = Object.values(salesMap)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
    .map((entry) => ({
      ...entry,
      product: products.find((p) => p.id === entry.product_id),
    }));

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatINR(totalRevenue),
      sub: `${nonCancelledOrders.length} active orders`,
      icon: IndianRupee,
    },
    {
      label: 'Total Orders',
      value: String(orders.length),
      sub: `${orders.filter((o) => o.status === 'Pending' || o.status === 'Processing').length} awaiting fulfillment`,
      icon: ShoppingBag,
    },
    {
      label: 'Registered Customers',
      value: String(customerCount),
      sub: `${users.filter((u) => u.role === 'staff').length} staff members`,
      icon: Users,
    },
    {
      label: 'Low Stock Alerts',
      value: String(lowStockProducts.length),
      sub: 'Items with <= 10 units',
      icon: AlertTriangle,
      alert: lowStockProducts.length > 0,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Executive Console
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Studio Overview</h1>
        </div>
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-white text-xs uppercase tracking-[0.12em] hover:bg-[#2A2A2A] transition-colors self-start sm:self-auto"
        >
          Manage Catalog <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white border border-[#E5E5E0] p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                  {kpi.label}
                </span>
                <Icon
                  className={`w-4 h-4 ${
                    kpi.alert ? 'text-amber-700' : 'text-[#6B6B6B]'
                  }`}
                />
              </div>
              <p className="font-mono text-2xl font-semibold tracking-tight">{kpi.value}</p>
              <p className="text-xs text-[#6B6B6B] mt-1">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders Table */}
        <div className="lg:col-span-2 bg-white border border-[#E5E5E0]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E5E0]">
            <h2 className="text-base font-semibold">Recent Orders</h2>
            <Link
              to="/admin/orders"
              className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6B6B6B] hover:text-[#111111]"
            >
              View All →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                  <th className="py-3 px-6">Order</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E0]">
                {orders.slice(0, 6).map((order) => (
                  <tr key={order.id} className="hover:bg-[#F9F8F6]/60">
                    <td className="py-3.5 px-6 font-mono font-medium">
                      {order.order_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium">{order.customer_name}</p>
                      <p className="text-[#6B6B6B]">{order.shipping_address?.city}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block font-mono text-[10px] uppercase tracking-[0.1em] px-2 py-1 border border-[#E5E5E0] bg-[#F9F8F6]">
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono font-medium">
                      {formatINR(order.total_amount)}
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-[#6B6B6B]">
                      No orders recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Selling & Low Stock */}
        <div className="space-y-6">
          <div className="bg-white border border-[#E5E5E0]">
            <div className="px-6 py-4 border-b border-[#E5E5E0]">
              <h2 className="text-base font-semibold">Top-Selling Products</h2>
            </div>
            <div className="divide-y divide-[#E5E5E0]">
              {topSelling.map((row) => (
                <div key={row.product_id} className="p-4 flex items-center gap-3">
                  <SafeImage
                    src={row.product?.images?.[0]}
                    alt={row.name}
                    className="w-11 h-11 object-cover border border-[#E5E5E0] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">{row.name}</p>
                    <p className="font-mono text-[11px] text-[#6B6B6B]">
                      {row.units} sold
                    </p>
                  </div>
                  <p className="font-mono text-xs font-medium">
                    {formatINR(row.revenue)}
                  </p>
                </div>
              ))}
              {topSelling.length === 0 && (
                <p className="p-6 text-xs text-[#6B6B6B]">No sales data yet.</p>
              )}
            </div>
          </div>

          <div className="bg-white border border-[#E5E5E0]">
            <div className="px-6 py-4 border-b border-[#E5E5E0] flex items-center justify-between">
              <h2 className="text-base font-semibold">Low Stock Watch</h2>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                {lowStockProducts.length} SKUs &le; 10
              </span>
            </div>
            <div className="divide-y divide-[#E5E5E0]">
              {lowStockProducts.slice(0, 6).map((p) => (
                <div key={p.id} className="px-6 py-3 flex items-center justify-between text-xs">
                  <div className="min-w-0 pr-3">
                    <p className="font-medium truncate">{p.name}</p>
                    <p className="font-mono text-[11px] text-[#6B6B6B]">{p.sku}</p>
                  </div>
                  <span className="font-mono px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 shrink-0">
                    {p.stock} left
                  </span>
                </div>
              ))}
              {lowStockProducts.length === 0 && (
                <p className="p-6 text-xs text-[#2D4A3E]">All SKUs are well stocked.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminOverview;
