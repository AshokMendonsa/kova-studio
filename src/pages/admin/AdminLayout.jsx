import React, { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Building2,
  ShoppingBag,
  CreditCard,
  Users,
  Image as ImageIcon,
  Bell,
  Settings,
  ArrowUpRight,
  Menu,
  X,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { KovaLogo } from '../../components/KovaLogo';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products & Variants', icon: Package },
  { to: '/admin/categories', label: 'Categories & Brands', icon: FolderTree },
  { to: '/admin/dealers', label: 'Dealers & Suppliers', icon: Building2 },
  { to: '/admin/orders', label: 'Orders & Invoices', icon: ShoppingBag },
  { to: '/admin/payments', label: 'Payments & Ledger', icon: CreditCard },
  { to: '/admin/users', label: 'Customers & Staff', icon: Users },
  { to: '/admin/content', label: 'Banners & Content', icon: ImageIcon },
  { to: '/admin/activity', label: 'Activity & Alerts', icon: Bell, badge: true },
  { to: '/admin/settings', label: 'Store & GST Settings', icon: Settings },
];

export function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const navigate = useNavigate();
  const activityLogs = useStoreData((s) => s.activityLogs) || [];
  const unreadCount = activityLogs.filter((l) => l.unread).length;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/account', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F9F8F6] text-[#111111] flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#F9F8F6]/90 backdrop-blur-md border-b border-[#E5E5E0] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            className="p-1.5 border border-[#E5E5E0] bg-white cursor-pointer"
            aria-label="Toggle admin menu"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <KovaLogo variant="full" markSize={20} />
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 border border-[#E5E5E0] bg-white">
            Admin
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-[0.12em] text-[#6B6B6B] hover:text-[#111111]"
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
          mobileNavOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E5E5E0] lg:sticky lg:top-0 lg:h-screen flex flex-col justify-between overflow-y-auto`}
      >
        <div>
          <div className="hidden lg:flex items-center justify-between h-16 px-6 border-b border-[#E5E5E0]">
            <Link to="/admin" className="flex items-center gap-2.5">
              <KovaLogo variant="mark" markSize={20} />
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B]">
                KOVA Admin
              </span>
            </Link>
            <ThemeToggle />
          </div>

          <nav className="p-4 space-y-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileNavOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 text-sm transition-colors border ${
                      isActive
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'text-[#6B6B6B] border-transparent hover:text-[#111111] hover:bg-[#F9F8F6]'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && unreadCount > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#2D4A3E] text-white">
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#E5E5E0] space-y-3">
          <div className="p-3 bg-[#F9F8F6] border border-[#E5E5E0]">
            <div className="flex items-center gap-2 text-[#2D4A3E] mb-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
                {user?.role || 'admin'}
              </span>
            </div>
            <p className="text-xs font-medium truncate">{user?.full_name}</p>
            <p className="text-[11px] text-[#6B6B6B] truncate">{user?.email}</p>
          </div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <Link
              to="/"
              className="flex-1 text-center py-2 border border-[#E5E5E0] hover:border-[#111111] transition-colors"
            >
              Storefront
            </Link>
            <Link
              to="/staff"
              className="flex-1 text-center py-2 border border-[#E5E5E0] hover:border-[#111111] transition-colors"
            >
              Staff View
            </Link>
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

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-8 lg:p-10 max-w-7xl overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;
