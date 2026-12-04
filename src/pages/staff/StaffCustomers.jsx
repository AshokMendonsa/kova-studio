import React, { useState } from 'react';
import { Users, LifeBuoy, Plus, Lock, MessageSquare } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';
import { formatINR } from '../../utils/commerce';

export function StaffCustomers() {
  const user = useAuthStore((s) => s.user);
  const users = useStoreData((s) => s.users) || [];
  const orders = useStoreData((s) => s.orders) || [];
  const supportTickets = useStoreData((s) => s.supportTickets) || [];
  const addSupportTicket = useStoreData((s) => s.addSupportTicket);
  const updateSupportTicket = useStoreData((s) => s.updateSupportTicket);

  const isAdmin = user?.role === 'admin';
  const canViewCustomers = isAdmin || Boolean(user?.permissions?.can_view_customers);
  const canHandleSupport =
    isAdmin || Boolean(user?.permissions?.can_handle_support) || canViewCustomers;

  const [tab, setTab] = useState(canHandleSupport ? 'support' : 'directory');
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    customer_name: '',
    customer_email: '',
    subject: '',
    message: '',
    priority: 'normal',
  });
  const [activeTicketId, setActiveTicketId] = useState(null);
  const [replyDraft, setReplyDraft] = useState({ staff_notes: '', resolution_reply: '' });

  const customers = users.filter((u) => u.role === 'customer');

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    await addSupportTicket({
      ...ticketForm,
      assigned_to: user?.id || null,
    });
    setTicketForm({
      customer_name: '',
      customer_email: '',
      subject: '',
      message: '',
      priority: 'normal',
    });
    setShowNewTicket(false);
  };

  const openTicketEdit = (t) => {
    setActiveTicketId(t.id === activeTicketId ? null : t.id);
    setReplyDraft({
      staff_notes: t.staff_notes || '',
      resolution_reply: t.resolution_reply || '',
    });
  };

  const saveTicketEdit = async (ticketId, status) => {
    await updateSupportTicket(ticketId, {
      ...replyDraft,
      ...(status ? { status } : {}),
    });
    setActiveTicketId(null);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E5E0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Staff Operations · Client Care &amp; Directory
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Customers &amp; Support</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {canHandleSupport && (
            <button
              type="button"
              onClick={() => setTab('support')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 border font-mono text-[11px] uppercase cursor-pointer ${
                tab === 'support'
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white border-[#E5E5E0] text-[#6B6B6B]'
              }`}
            >
              <LifeBuoy className="w-3.5 h-3.5" /> Support Queue ({supportTickets.length})
            </button>
          )}
          {canViewCustomers && (
            <button
              type="button"
              onClick={() => setTab('directory')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 border font-mono text-[11px] uppercase cursor-pointer ${
                tab === 'directory'
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white border-[#E5E5E0] text-[#6B6B6B]'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Customers ({customers.length})
            </button>
          )}
        </div>
      </div>

      {tab === 'support' && canHandleSupport && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowNewTicket((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#111111] text-white font-mono text-[11px] uppercase tracking-[0.12em] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Log Customer Ticket
            </button>
          </div>

          {showNewTicket && (
            <form
              onSubmit={handleCreateTicket}
              className="bg-white border border-[#E5E5E0] p-5 space-y-3 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="Customer Name"
                  value={ticketForm.customer_name}
                  onChange={(e) =>
                    setTicketForm({ ...ticketForm, customer_name: e.target.value })
                  }
                  className="px-3 py-2 border border-[#E5E5E0]"
                />
                <input
                  required
                  type="email"
                  placeholder="Customer Email"
                  value={ticketForm.customer_email}
                  onChange={(e) =>
                    setTicketForm({ ...ticketForm, customer_email: e.target.value })
                  }
                  className="px-3 py-2 border border-[#E5E5E0]"
                />
                <select
                  value={ticketForm.priority}
                  onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}
                  className="px-3 py-2 border border-[#E5E5E0] bg-white font-mono"
                >
                  <option value="low">Priority: Low</option>
                  <option value="normal">Priority: Normal</option>
                  <option value="high">Priority: High</option>
                </select>
              </div>
              <input
                required
                placeholder="Subject (e.g. Order #KOVA-2026-1002 tracking question)"
                value={ticketForm.subject}
                onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E5E0]"
              />
              <textarea
                required
                rows={2}
                placeholder="Customer inquiry details..."
                value={ticketForm.message}
                onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5E5E0]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#111111] text-white font-mono uppercase text-[11px] cursor-pointer"
              >
                Create Ticket
              </button>
            </form>
          )}

          <div className="bg-white border border-[#E5E5E0] divide-y divide-[#E5E5E0]">
            {supportTickets.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#6B6B6B]">No support tickets yet.</p>
            ) : (
              supportTickets.map((t) => (
                <div key={t.id} className="p-5 space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold">{t.ticket_number}</span>
                        <span className="font-mono text-[10px] uppercase px-2 py-0.5 border border-[#E5E5E0] bg-[#F9F8F6]">
                          {t.status.replace('_', ' ')}
                        </span>
                        <span className="font-mono text-[10px] uppercase text-[#6B6B6B]">
                          {t.priority}
                        </span>
                      </div>
                      <h3 className="text-sm font-medium mt-1">{t.subject}</h3>
                      <p className="text-[#6B6B6B]">
                        {t.customer_name} ({t.customer_email})
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={t.status}
                        onChange={(e) => updateSupportTicket(t.id, { status: e.target.value })}
                        className="px-2.5 py-1.5 border border-[#E5E5E0] bg-white font-mono text-[11px]"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => openTicketEdit(t)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#E5E5E0] hover:border-[#111111] font-mono text-[11px] cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> Reply / Notes
                      </button>
                    </div>
                  </div>
                  <p className="text-[#111111] bg-[#F9F8F6] border border-[#E5E5E0] p-3">
                    {t.message}
                  </p>
                  {t.resolution_reply && activeTicketId !== t.id && (
                    <p className="text-[#2D4A3E] text-xs">
                      <strong>Reply:</strong> {t.resolution_reply}
                    </p>
                  )}

                  {activeTicketId === t.id && (
                    <div className="p-4 border border-[#111111] bg-[#F9F8F6] space-y-3">
                      <textarea
                        rows={2}
                        value={replyDraft.staff_notes}
                        onChange={(e) =>
                          setReplyDraft({ ...replyDraft, staff_notes: e.target.value })
                        }
                        placeholder="Internal staff note (not shown to customer)..."
                        className="w-full px-3 py-2 bg-white border border-[#E5E5E0]"
                      />
                      <textarea
                        rows={2}
                        value={replyDraft.resolution_reply}
                        onChange={(e) =>
                          setReplyDraft({ ...replyDraft, resolution_reply: e.target.value })
                        }
                        placeholder="Customer resolution reply..."
                        className="w-full px-3 py-2 bg-white border border-[#E5E5E0]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => saveTicketEdit(t.id, 'in_progress')}
                          className="px-3.5 py-2 border border-[#111111] bg-white font-mono text-[11px] uppercase cursor-pointer"
                        >
                          Save Note
                        </button>
                        <button
                          type="button"
                          onClick={() => saveTicketEdit(t.id, 'resolved')}
                          className="px-3.5 py-2 bg-[#2D4A3E] text-white font-mono text-[11px] uppercase cursor-pointer"
                        >
                          Save &amp; Mark Resolved
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'directory' && canViewCustomers && (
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
                    <td className="py-4 px-4 font-mono text-[#6B6B6B]">{c.phone || '—'}</td>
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
      )}

      {!canHandleSupport && !canViewCustomers && (
        <div className="bg-white border border-[#E5E5E0] p-10 text-center text-xs text-[#6B6B6B]">
          <Lock className="w-5 h-5 mx-auto mb-2" /> Customer &amp; Support access requires
          permission from an Administrator.
        </div>
      )}
    </div>
  );
}

export default StaffCustomers;
