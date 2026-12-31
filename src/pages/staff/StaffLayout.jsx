import React, { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Users,
  Tag,
  CheckSquare,
  BarChart3,
  UserCheck,
  LogOut,
  Lock,
  ShieldCheck,
  Menu,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { KovaLogo } from '../../components/KovaLogo';
import { ThemeToggle } from '../../components/ThemeToggle';
import { prefetchRoute } from '../../utils/prefetch';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';

const STAFF_NAV = [
  {
    to: '/staff',
    label: 'Dashboard',
    icon: LayoutDashboard,
    perm: null,
    end: true,
  },
  {
    to: '/staff/orders',
    label: 'Orders & Dispatch',
    icon: ShoppingBag,
    perm: ['can_manage_orders', 'can_manage_shipments'],
  },
  {
    to: '/staff/inventory',
    label: 'Inventory & Stock',
    icon: Package,
    perm: 'can_manage_inventory',
  },
  {
    to: '/staff/customers',
    label: 'Customers & Support',
    icon: Users,
    perm: ['can_view_customers', 'can_handle_support'],
  },
  {
    to: '/staff/coupons',
    label: 'Coupons & Promos',
    icon: Tag,
    perm: 'can_manage_coupons',
  },
  {
    to: '/staff/tasks',
    label: 'Tasks & Alerts',
    icon: CheckSquare,
    perm: null,
  },
  {
    to: '/staff/activity',
    label: 'Work Log & Reports',
    icon: BarChart3,
    perm: null,
  },
  {
    to: '/staff/profile',
    label: 'My Profile',
    icon: UserCheck,
    perm: null,
  },
];

export function StaffLayout() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const navigate = useNavigate();
  const staffTasks = useStoreData((s) => s.staffTasks) || [];
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/staff/login', { replace: true });
  };

  const hasPerm = (perm) => {
    if (!perm || user?.role === 'admin') return true;
    const list = Array.isArray(perm) ? perm : [perm];
    return list.some((p) => Boolean(user?.permissions?.[p]));
  };

  const pendingTaskCount = staffTasks.filter(
    (t) => t.status !== 'done' && (user?.role === 'admin' || !t.assigned_to || t.assigned_to === user?.id)
  ).length;

  return (
    <div className="min-h-screen bg-[#F9F8F6] text-[#111111] flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#F9F8F6]/90 backdrop-blur-md border-b border-[#E5E5E0] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="p-1.5 border border-[#E5E5E0] bg-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <KovaLogo variant="full" markSize={20} />
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 border border-[#E5E5E0] bg-white">
            Staff
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-[0.12em] text-[#6B6B6B]"
          >
            Store <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E5E5E0] bg-white text-[11px] font-mono uppercase text-[#111111] hover:border-[#111111] cursor-pointer"
          >
            <LogOut className="w-3 h-3" /> Out
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E5E5E0] lg:sticky lg:top-0 lg:h-screen flex flex-col justify-between`}
      >
        <div>
          <div className="hidden lg:flex items-center justify-between h-16 px-6 border-b border-[#E5E5E0]">
            <Link to="/staff" className="flex items-center gap-2.5">
              <KovaLogo variant="mark" markSize={20} />
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B]">
                KOVA Staff
              </span>
            </Link>
            <ThemeToggle />
          </div>

          <nav className="p-4 space-y-1">
            {STAFF_NAV.map((item) => {
              const Icon = item.icon;
              const allowed = hasPerm(item.perm);
              if (!allowed) {
                return (
                  <div
                    key={item.to}
                    title={`Requires ${item.perm} permission`}
                    className="flex items-center justify-between px-3.5 py-2.5 text-sm text-[#6B6B6B]/60 border border-transparent bg-[#F9F8F6]/50 cursor-not-allowed select-none"
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                  </div>
                );
              }
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 text-sm transition-colors border ${
                      isActive
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'text-[#6B6B6B] border-transparent hover:text-[#111111] hover:bg-[#F9F8F6]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {item.to === '/staff/tasks' && pendingTaskCount > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#2D4A3E] text-white">
                      {pendingTaskCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#E5E5E0] space-y-3">
          <div className="p-3 bg-[#F9F8F6] border border-[#E5E5E0] space-y-1.5">
            <div className="flex items-center gap-2 text-[#2D4A3E]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
                {user?.role} RBAC
              </span>
            </div>
            <p className="text-xs font-medium truncate">{user?.full_name}</p>
            <p className="font-mono text-[10px] text-[#6B6B6B]">
              {Object.values(user?.permissions || {}).filter(Boolean).length}/7 permissions
              active
            </p>
          </div>
          <div className="flex gap-2 text-xs">
            <Link
              to="/"
              className="flex-1 text-center py-2 border border-[#E5E5E0] hover:border-[#111111]"
            >
              Storefront
            </Link>
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onMouseEnter={() => prefetchRoute('/admin')}
                onTouchStart={() => prefetchRoute('/admin')}
                className="flex-1 text-center py-2 border border-[#E5E5E0] hover:border-[#111111]"
              >
                Admin
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 py-2 border border-red-200 bg-red-50/40 text-red-700 hover:border-red-500 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-8 lg:p-10 max-w-6xl overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}

export default StaffLayout;
