import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Package,
  LifeBuoy,
  CheckSquare,
  Truck,
  ArrowRight,
  Clock,
  Lock,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';
import { formatINR } from '../../utils/commerce';

export function StaffDashboard() {
  const user = useAuthStore((s) => s.user);
  const orders = useStoreData((s) => s.orders) || [];
  const products = useStoreData((s) => s.products) || [];
  const staffTasks = useStoreData((s) => s.staffTasks) || [];
  const supportTickets = useStoreData((s) => s.supportTickets) || [];
  const activityLogs = useStoreData((s) => s.activityLogs) || [];

  const isAdmin = user?.role === 'admin';
  const has = (perm) => isAdmin || Boolean(user?.permissions?.[perm]);

  const pendingOrders = orders.filter(
    (o) => o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Processing'
  );
  const unfulfilledDispatch = orders.filter(
    (o) => o.status !== 'Cancelled' && (o.dispatch_status || 'unfulfilled') === 'unfulfilled'
  );
  const lowStockProducts = products.filter((p) => Number(p.stock) <= 8);
  const myTasks = staffTasks.filter(
    (t) => isAdmin || !t.assigned_to || t.assigned_to === user?.id
  );
  const openTasks = myTasks.filter((t) => t.status !== 'done');
  const openTickets = supportTickets.filter(
    (t) => t.status === 'open' || t.status === 'in_progress'
  );

  const myRecentLogs = activityLogs
    .filter((l) => isAdmin || l.actor_id === user?.id || l.actor === user?.full_name)
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5E5E0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Staff Dashboard · {user?.department || 'Operations'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">
            Welcome back, {user?.full_name || 'Team'}
          </h1>
          <p className="text-xs text-[#6B6B6B] mt-1">
            {user?.staff_title || 'Staff Associate'} · Only modules authorized for your role are
            unlocked.
          </p>
        </div>

        <Link
          to="/staff/profile"
          className="px-4 py-2 border border-[#E5E5E0] bg-white hover:border-[#111111] font-mono text-[11px] uppercase tracking-[0.12em] self-start sm:self-auto"
        >
          My Permissions &amp; Profile
        </Link>
      </div>

      {/* Role-Aware Operational KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-[#E5E5E0] p-5 space-y-2">
          <div className="flex items-center justify-between text-[#6B6B6B]">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
              Active Fulfillment
            </span>
            {has('can_manage_orders') ? (
              <ShoppingBag className="w-4 h-4 text-[#111111]" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
          </div>
          {has('can_manage_orders') ? (
            <>
              <p className="text-2xl font-semibold font-mono">{pendingOrders.length}</p>
              <Link
                to="/staff/orders"
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#2D4A3E] hover:underline"
              >
                Process Orders <ArrowRight className="w-3 h-3" />
              </Link>
            </>
          ) : (
            <p className="text-xs text-[#6B6B6B]">Permission locked</p>
          )}
        </div>

        <div className="bg-white border border-[#E5E5E0] p-5 space-y-2">
          <div className="flex items-center justify-between text-[#6B6B6B]">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
              Awaiting Dispatch
            </span>
            {has('can_manage_shipments') || has('can_manage_orders') ? (
              <Truck className="w-4 h-4 text-[#111111]" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
          </div>
          {has('can_manage_shipments') || has('can_manage_orders') ? (
            <>
              <p className="text-2xl font-semibold font-mono">{unfulfilledDispatch.length}</p>
              <Link
                to="/staff/orders"
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#2D4A3E] hover:underline"
              >
                Assign Tracking AWB <ArrowRight className="w-3 h-3" />
              </Link>
            </>
          ) : (
            <p className="text-xs text-[#6B6B6B]">Permission locked</p>
          )}
        </div>

        <div className="bg-white border border-[#E5E5E0] p-5 space-y-2">
          <div className="flex items-center justify-between text-[#6B6B6B]">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
              Low Stock SKUs (≤8)
            </span>
            {has('can_manage_inventory') ? (
              <Package className="w-4 h-4 text-[#111111]" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
          </div>
          {has('can_manage_inventory') ? (
            <>
              <p className="text-2xl font-semibold font-mono">{lowStockProducts.length}</p>
              <Link
                to="/staff/inventory"
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#2D4A3E] hover:underline"
              >
                Review Stock Levels <ArrowRight className="w-3 h-3" />
              </Link>
            </>
          ) : (
            <p className="text-xs text-[#6B6B6B]">Permission locked</p>
          )}
        </div>

        <div className="bg-white border border-[#E5E5E0] p-5 space-y-2">
          <div className="flex items-center justify-between text-[#6B6B6B]">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
              Open Tickets / Tasks
            </span>
            <CheckSquare className="w-4 h-4 text-[#111111]" />
          </div>
          <p className="text-2xl font-semibold font-mono">
            {openTasks.length}{' '}
            <span className="text-xs font-normal text-[#6B6B6B]">
              tasks · {has('can_handle_support') || has('can_view_customers') ? `${openTickets.length} tickets` : 'support locked'}
            </span>
          </p>
          <div className="flex gap-3">
            <Link
              to="/staff/tasks"
              className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#2D4A3E] hover:underline"
            >
              Tasks <ArrowRight className="w-3 h-3" />
            </Link>
            {(has('can_handle_support') || has('can_view_customers')) && (
              <Link
                to="/staff/customers"
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#111111] hover:underline"
              >
                Support Queue <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Split: Assigned Tasks & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <CheckSquare className="w-4 h-4" /> My Pending Tasks ({openTasks.length})
            </h2>
            <Link
              to="/staff/tasks"
              className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B] hover:text-[#111111]"
            >
              View All →
            </Link>
          </div>
          {openTasks.length === 0 ? (
            <p className="text-xs text-[#6B6B6B] py-4">No pending tasks assigned.</p>
          ) : (
            <div className="divide-y divide-[#E5E5E0]">
              {openTasks.slice(0, 4).map((t) => (
                <div key={t.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="font-medium text-[#111111]">{t.title}</p>
                    <p className="text-[#6B6B6B] mt-0.5 line-clamp-1">{t.description}</p>
                  </div>
                  <span className="font-mono text-[10px] uppercase px-2 py-0.5 border border-[#E5E5E0] bg-[#F9F8F6] shrink-0">
                    {t.priority}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4" /> Recent Work Log
            </h2>
            <Link
              to="/staff/activity"
              className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B] hover:text-[#111111]"
            >
              Full History →
            </Link>
          </div>
          {myRecentLogs.length === 0 ? (
            <p className="text-xs text-[#6B6B6B] py-4">No work events logged in this session yet.</p>
          ) : (
            <div className="divide-y divide-[#E5E5E0]">
              {myRecentLogs.map((log) => (
                <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <span className="font-mono text-[10px] font-semibold uppercase text-[#2D4A3E]">
                      {log.action}
                    </span>
                    <p className="text-[#111111] mt-0.5">{log.message}</p>
                  </div>
                  <span className="font-mono text-[10px] text-[#6B6B6B] shrink-0">
                    {new Date(log.created_at).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Low Stock Watchlist if authorized */}
      {has('can_manage_inventory') && lowStockProducts.length > 0 && (
        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E5E5E0] pb-3">
            <h2 className="text-sm font-semibold">Low Stock Replenishment Watchlist</h2>
            <Link
              to="/staff/inventory"
              className="font-mono text-[10px] uppercase text-[#111111] hover:underline"
            >
              Adjust Stock →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {lowStockProducts.slice(0, 4).map((p) => (
              <div key={p.id} className="p-3 bg-[#F9F8F6] border border-[#E5E5E0]">
                <p className="font-medium truncate">{p.name}</p>
                <div className="flex justify-between font-mono text-[11px] text-[#6B6B6B] mt-1">
                  <span>{p.sku}</span>
                  <span className="text-amber-700 font-semibold">{p.stock} left</span>
                </div>
                <p className="font-mono text-[11px] mt-1">{formatINR(p.price_inr)}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default StaffDashboard;
