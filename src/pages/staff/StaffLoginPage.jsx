import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';
import { isSupabaseConfigured } from '../../lib/supabase';
import { KovaLogo } from '../../components/KovaLogo';

export function StaffLoginPage() {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const authError = useAuthStore((s) => s.authError);
  const signIn = useAuthStore((s) => s.signIn);
  const signOut = useAuthStore((s) => s.signOut);
  const switchDemoAccount = useAuthStore((s) => s.switchDemoAccount);
  const clearError = useAuthStore((s) => s.clearError);
  const usersDirectory = useStoreData((s) => s.users) || [];

  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');

  const destination = location.state?.from?.startsWith('/staff')
    ? location.state.from
    : '/staff';

  useEffect(() => {
    if (user && (user.role === 'staff' || user.role === 'admin') && user.is_active !== false) {
      navigate(destination, { replace: true });
    }
  }, [user, destination, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    clearError();
    const res = await signIn({ email, password });
    if (!res.ok) return;

    const signedUser = res.user;
    if (!signedUser || !['staff', 'admin'].includes(signedUser.role)) {
      setLocalError(
        'This account has customer role only. Staff Portal requires role "staff" or "admin".'
      );
      await signOut();
      return;
    }
    if (signedUser.is_active === false) {
      setLocalError('Your staff account is currently suspended. Contact an Administrator.');
      await signOut();
      return;
    }
    navigate(destination, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F9F8F6] text-[#111111] flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5 text-[#111111]">
            <KovaLogo variant="full" markSize={22} />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#6B6B6B] hover:text-[#111111]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Storefront
          </Link>
        </div>

        <div className="bg-white border border-[#E5E5E0] p-8 space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#2D4A3E] mb-2">
              <ShieldCheck className="w-4 h-4" /> RBAC Operations Gateway
            </div>
            <h1 className="text-2xl font-semibold">KOVA Staff Portal</h1>
            <p className="text-xs text-[#6B6B6B] mt-1">
              Authorized staff &amp; studio administrators only. Access is enforced by database
              Row Level Security.
            </p>
          </div>

          {user && user.role === 'customer' && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-2">
              <p>
                Signed in as customer <strong>{user.email}</strong>. Sign out or use a staff
                account below.
              </p>
              <button
                type="button"
                onClick={signOut}
                className="font-mono text-[10px] uppercase underline cursor-pointer"
              >
                Sign out current customer session
              </button>
            </div>
          )}

          {(localError || authError) && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{localError || authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Work Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ops@kova.studio"
                className="w-full px-3.5 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                Password
              </label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#111111] text-white font-mono uppercase tracking-[0.14em] hover:bg-[#2A2A2A] cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Enter Staff Workspace'}
            </button>
          </form>

          {!isSupabaseConfigured && (
            <div className="pt-4 border-t border-[#E5E5E0] space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B]">
                Offline Demo Quick Switch
              </p>
              <div className="flex flex-wrap gap-2">
                {usersDirectory
                  .filter((u) => u.role === 'staff' || u.role === 'admin')
                  .map((demoAcc) => (
                    <button
                      key={demoAcc.id}
                      type="button"
                      onClick={() => {
                        switchDemoAccount(demoAcc);
                        navigate(destination, { replace: true });
                      }}
                      className="px-3 py-1.5 border border-[#E5E5E0] bg-[#F9F8F6] hover:border-[#111111] font-mono text-[10px] uppercase cursor-pointer"
                    >
                      {demoAcc.full_name} ({demoAcc.role})
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default StaffLoginPage;
