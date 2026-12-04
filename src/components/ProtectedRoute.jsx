import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

/**
 * ProtectedRoute - Guards routes by user role, active account status, and optional granular staff permission(s).
 * @param {{ allowedRoles?: string[], requiredPermission?: string | string[], children: React.ReactNode }} props
 */
export function ProtectedRoute({
  allowedRoles = ['customer', 'staff', 'admin'],
  requiredPermission,
  children,
}) {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (!user) {
    const loginTarget = location.pathname.startsWith('/staff') ? '/staff/login' : '/account';
    return <Navigate to={loginTarget} state={{ from: location.pathname }} replace />;
  }

  if (user.is_active === false) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-6 bg-[#F9F8F6]">
        <div className="max-w-md w-full bg-white border border-[#E5E5E0] p-8 text-center">
          <div className="w-10 h-10 mx-auto mb-4 border border-red-200 bg-red-50 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-red-700" />
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-red-700 mb-2">
            Account Suspended
          </p>
          <h1 className="text-xl font-semibold mb-2">Staff Access Disabled</h1>
          <p className="text-sm text-[#6B6B6B] mb-6 leading-relaxed">
            Your staff account has been deactivated by an Administrator. Contact Admin to restore
            workspace access.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E5E5E0] text-xs uppercase tracking-[0.12em] hover:border-[#111111]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Storefront
          </Link>
        </div>
      </div>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-6 bg-[#F9F8F6]">
        <div className="max-w-md w-full bg-white border border-[#E5E5E0] p-8 text-center">
          <div className="w-10 h-10 mx-auto mb-4 border border-[#E5E5E0] flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-[#111111]" />
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-2">
            Access Restricted · RBAC Guard
          </p>
          <h1 className="text-xl font-semibold mb-2">Insufficient Role Permissions</h1>
          <p className="text-sm text-[#6B6B6B] mb-6 leading-relaxed">
            Your current role (<span className="font-mono text-[#111111]">{user.role}</span>) does
            not have access to this workspace.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              to="/account"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-white text-xs uppercase tracking-[0.12em] hover:bg-[#2A2A2A] transition-colors"
            >
              Manage Account
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E5E5E0] text-xs uppercase tracking-[0.12em] hover:border-[#111111] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (requiredPermission && user.role === 'staff') {
    const reqList = Array.isArray(requiredPermission) ? requiredPermission : [requiredPermission];
    const hasAny = reqList.some((perm) => Boolean(user.permissions?.[perm]));
    if (!hasAny) {
      return (
        <div className="p-8 max-w-lg mx-auto my-12 bg-white border border-[#E5E5E0]">
          <div className="flex items-center gap-3 mb-3">
            <ShieldAlert className="w-5 h-5 text-[#111111]" />
            <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#6B6B6B]">
              Permission Locked
            </span>
          </div>
          <h2 className="text-lg font-semibold mb-2">Action Not Authorized</h2>
          <p className="text-sm text-[#6B6B6B] leading-relaxed">
            The permission{' '}
            <code className="font-mono text-[#111111]">{reqList.join(' or ')}</code> is disabled
            for your staff profile. Contact an Administrator to enable it.
          </p>
        </div>
      );
    }
  }

  return children;
}

export default ProtectedRoute;
