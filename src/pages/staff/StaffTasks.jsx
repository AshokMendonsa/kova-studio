import React, { useState } from 'react';
import { CheckSquare, Bell, Check, Clock } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';

export function StaffTasks() {
  const user = useAuthStore((s) => s.user);
  const staffTasks = useStoreData((s) => s.staffTasks) || [];
  const updateStaffTask = useStoreData((s) => s.updateStaffTask);
  const activityLogs = useStoreData((s) => s.activityLogs) || [];
  const products = useStoreData((s) => s.products) || [];
  const orders = useStoreData((s) => s.orders) || [];

  const [filter, setFilter] = useState('all'); // 'all' | 'todo' | 'in_progress' | 'done'
  const isAdmin = user?.role === 'admin';

  const visibleTasks = staffTasks.filter((t) => {
    const scopeOk = isAdmin || !t.assigned_to || t.assigned_to === user?.id;
    if (!scopeOk) return false;
    return filter === 'all' || t.status === filter;
  });

  // Operational alerts relevant to signed-in staff
  const alerts = [];
  if (isAdmin || user?.permissions?.can_manage_orders) {
    orders
      .filter((o) => o.status === 'Pending' || o.status === 'Confirmed')
      .slice(0, 3)
      .forEach((o) =>
        alerts.push({
          id: `al-ord-${o.id}`,
          tag: 'ORDER',
          text: `${o.order_number} (${o.customer_name}) is ${o.status} and awaits fulfillment.`,
        })
      );
  }
  if (isAdmin || user?.permissions?.can_manage_inventory) {
    products
      .filter((p) => Number(p.stock) <= 6)
      .slice(0, 3)
      .forEach((p) =>
        alerts.push({
          id: `al-stk-${p.id}`,
          tag: 'LOW STOCK',
          text: `${p.name} (${p.sku}) has only ${p.stock} units remaining.`,
        })
      );
  }
  activityLogs
    .filter((l) => l.entity === 'staff_tasks' && l.unread)
    .slice(0, 3)
    .forEach((l) =>
      alerts.push({
        id: `al-log-${l.id}`,
        tag: 'TASK ALERT',
        text: l.message,
      })
    );

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E5E0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Staff Workflow · Inbox &amp; Alerts
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Assigned Tasks &amp; Notifications</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {['all', 'todo', 'in_progress', 'done'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 font-mono text-[11px] uppercase border cursor-pointer ${
                filter === st
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white border-[#E5E5E0] text-[#6B6B6B]'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Task List */}
        <div className="lg:col-span-2 bg-white border border-[#E5E5E0] divide-y divide-[#E5E5E0]">
          <div className="px-6 py-4 bg-[#F9F8F6] flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <CheckSquare className="w-4 h-4" /> Task Queue ({visibleTasks.length})
            </h2>
          </div>

          {visibleTasks.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#6B6B6B]">
              No tasks match this filter.
            </p>
          ) : (
            visibleTasks.map((task) => (
              <div key={task.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase px-2 py-0.5 border border-[#E5E5E0] bg-[#F9F8F6]">
                      {task.priority}
                    </span>
                    {task.related_ref && (
                      <span className="font-mono text-[10px] text-[#2D4A3E]">
                        Ref: {task.related_ref}
                      </span>
                    )}
                    {task.due_date && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#6B6B6B]">
                        <Clock className="w-3 h-3" /> Due{' '}
                        {new Date(task.due_date).toLocaleDateString('en-IN')}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-medium text-[#111111]">{task.title}</h3>
                  {task.description && <p className="text-[#6B6B6B]">{task.description}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={task.status}
                    onChange={(e) => updateStaffTask(task.id, { status: e.target.value })}
                    className="px-2.5 py-1.5 border border-[#E5E5E0] bg-white font-mono text-[11px] focus:outline-none focus:border-[#111111]"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                  {task.status === 'done' && <Check className="w-4 h-4 text-[#2D4A3E]" />}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Operational Notifications */}
        <div className="bg-white border border-[#E5E5E0] divide-y divide-[#E5E5E0] self-start">
          <div className="px-5 py-4 bg-[#F9F8F6] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#2D4A3E]" />
            <h2 className="text-sm font-semibold">Operational Alerts ({alerts.length})</h2>
          </div>
          {alerts.length === 0 ? (
            <p className="p-6 text-xs text-[#6B6B6B]">All clear—no urgent operational alerts.</p>
          ) : (
            alerts.map((al) => (
              <div key={al.id} className="p-4 text-xs space-y-1">
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] px-1.5 py-0.5 bg-[#F9F8F6] border border-[#E5E5E0]">
                  {al.tag}
                </span>
                <p className="text-[#111111] leading-relaxed">{al.text}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default StaffTasks;
