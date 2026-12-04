import React from 'react';
import { useStoreData } from '../../stores/storeData';
import { formatINR } from '../../utils/commerce';

export function StaffCustomers() {
  const users = useStoreData((s) => s.users);
  const orders = useStoreData((s) => s.orders);

  const customers = users.filter((u) => u.role === 'customer');

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E5E0] pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
          Staff Operations · Read-Only Directory
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold">Customer Directory</h1>
      </div>

      <div className="bg-white border border-[#E5E5E0] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              <th className="py-3.5 px-5">Customer</th>
              <th className="py-3.5 px-4">Phone</th>
              <th className="py-3.5 px-4">Orders</th>
              <th className="py-3.5 px-5 text-right">Lifetime Spend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E0]">
            {customers.map((c) => {
              const custOrders = orders.filter(
                (o) =>
                  o.user_id === c.id ||
                  o.customer_email?.toLowerCase() === c.email.toLowerCase()
              );
              const spend = custOrders.reduce(
                (s, o) => s + Number(o.total_amount || 0),
                0
              );
              return (
                <tr key={c.id} className="hover:bg-[#F9F8F6]/60">
                  <td className="py-4 px-5">
                    <p className="font-medium text-sm">{c.full_name}</p>
                    <p className="text-[#6B6B6B]">{c.email}</p>
                  </td>
                  <td className="py-4 px-4 font-mono text-[#6B6B6B]">
                    {c.phone || '—'}
                  </td>
                  <td className="py-4 px-4 font-mono">{custOrders.length}</td>
                  <td className="py-4 px-5 text-right font-mono font-medium">
                    {formatINR(spend)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default StaffCustomers;
