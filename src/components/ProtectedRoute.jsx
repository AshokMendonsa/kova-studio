import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

/**
 * ProtectedRoute - Guards routes by user role and optional granular staff permission.
 * @param {{ allowedRoles?: string[], requiredPermission?: string, children: React.ReactNode }} props
 */
export function ProtectedRoute({
  allowedRoles = ['customer', 'staff', 'admin'],
  requiredPermission,
  children,
}) {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (!user) {
    return <Navigate to="/account" state={{ from: location.pathname }} replace />;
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
            not have access to this workspace. Sign in with an authorized account or switch demo
            roles from your Account page.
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

  if (
    requiredPermission &&
    user.role === 'staff' &&
    !user.permissions?.[requiredPermission]
  ) {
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
          The permission <code className="font-mono text-[#111111]">{requiredPermission}</code> is
          disabled for your staff profile. Contact an Administrator to enable it.
        </p>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
