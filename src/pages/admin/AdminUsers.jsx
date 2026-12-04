import React, { useState, useEffect, useMemo } from 'react';
import { UserPlus, Shield, RefreshCw, Search, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { useAuthStore } from '../../stores/authStore';
import { isSupabaseConfigured } from '../../lib/supabase';

const PERMISSION_KEYS = [
  { key: 'can_manage_orders', label: 'Manage Orders' },
  { key: 'can_manage_inventory', label: 'Manage Inventory' },
  { key: 'can_view_customers', label: 'View Customers' },
  { key: 'can_manage_coupons', label: 'Manage Coupons' },
];

export function AdminUsers() {
  const users = useStoreData((s) => s.users) || [];
  const createUserOrStaff = useStoreData((s) => s.createUserOrStaff);
  const updateUserRoleAndPermissions = useStoreData((s) => s.updateUserRoleAndPermissions);
  const refreshUsersFromSupabase = useStoreData((s) => s.refreshUsersFromSupabase);
  const currentUser = useAuthStore((s) => s.user);
  const syncPermissionsFromDirectory = useAuthStore((s) => s.syncPermissionsFromDirectory);

  const [showInvite, setShowInvite] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [savingId, setSavingId] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'staff',
    permissions: {
      can_manage_orders: true,
      can_manage_inventory: false,
      can_view_customers: true,
      can_manage_coupons: false,
    },
  });

  const handleRefresh = async () => {
    setLoadingUsers(true);
    setFeedback({ type: '', text: '' });
    const res = await refreshUsersFromSupabase();
    if (!res.ok && res.error) {
      setFeedback({ type: 'error', text: res.error });
    }
    setLoadingUsers(false);
  };

  useEffect(() => {
    if (isSupabaseConfigured) {
      handleRefresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.full_name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.role?.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const handleRoleChange = async (user, nextRole) => {
    if (user.id === currentUser?.id && nextRole !== 'admin') {
      const ok = window.confirm(
        'Demoting your own account will immediately remove your Admin access. Continue?'
      );
      if (!ok) return;
    }

    const nextPerms =
      nextRole === 'admin'
        ? {
            can_manage_orders: true,
            can_manage_inventory: true,
            can_view_customers: true,
            can_manage_coupons: true,
          }
        : nextRole === 'customer'
        ? {
            can_manage_orders: false,
            can_manage_inventory: false,
            can_view_customers: false,
            can_manage_coupons: false,
          }
        : user.permissions || {
            can_manage_orders: true,
            can_manage_inventory: false,
            can_view_customers: true,
            can_manage_coupons: false,
          };

    setSavingId(user.id);
    setFeedback({ type: '', text: '' });
    const res = await updateUserRoleAndPermissions(user.id, nextRole, nextPerms);
    setSavingId('');

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error || 'Failed to update role.' });
      return;
    }

    syncPermissionsFromDirectory(useStoreData.getState().users);
    setFeedback({
      type: 'success',
      text: `Updated ${user.full_name || user.email} to ${nextRole.toUpperCase()}.`,
    });
  };

  const handlePermissionToggle = async (user, permKey) => {
    const nextPerms = {
      ...(user.permissions || {}),
      [permKey]: !user.permissions?.[permKey],
    };

    setSavingId(user.id);
    setFeedback({ type: '', text: '' });
    const res = await updateUserRoleAndPermissions(user.id, user.role, nextPerms);
    setSavingId('');

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error || 'Failed to update permissions.' });
      return;
    }

    syncPermissionsFromDirectory(useStoreData.getState().users);
    setFeedback({
      type: 'success',
      text: `Updated permissions for ${user.full_name || user.email}.`,
    });
  };

  const handleCreateStaff = (e) => {
    e.preventDefault();
    createUserOrStaff(form);
    setShowInvite(false);
    setForm({
      full_name: '',
      email: '',
      phone: '',
      role: 'staff',
      permissions: {
        can_manage_orders: true,
        can_manage_inventory: false,
        can_view_customers: true,
        can_manage_coupons: false,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Role-Based Access Control
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Customers &amp; Staff</h1>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          {isSupabaseConfigured && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loadingUsers}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E5E5E0] bg-white text-xs font-mono uppercase tracking-[0.12em] hover:border-[#111111] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? 'animate-spin' : ''}`} />
              Refresh Profiles
            </button>
          )}
          {!isSupabaseConfigured && (
            <button
              type="button"
              onClick={() => setShowInvite((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-white text-xs uppercase tracking-[0.12em] hover:bg-[#2A2A2A] cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Create Staff / User
            </button>
          )}
        </div>
      </div>

      {/* RBAC Architecture Guide */}
      <div className="bg-white border border-[#E5E5E0] p-4 flex items-start gap-3 text-xs text-[#6B6B6B]">
        <Info className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#111111]">How Role Assignment Works:</strong> Every new account
          registered at <span className="font-mono text-[#111111]">/account</span> starts with role{' '}
          <span className="font-mono text-[#111111]">customer</span>. Admins promote users to{' '}
          <span className="font-mono text-[#111111]">staff</span> or{' '}
          <span className="font-mono text-[#111111]">admin</span> below—changes persist directly
          to Supabase <span className="font-mono text-[#111111]">public.profiles</span> and are
          enforced by PostgreSQL Row Level Security (RLS).
        </p>
      </div>

      {feedback.text && (
        <div
          className={`p-3.5 border text-xs flex items-center gap-2 ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-[#2D4A3E]/8 border-[#2D4A3E]/30 text-[#2D4A3E]'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {showInvite && !isSupabaseConfigured && (
        <form
          onSubmit={handleCreateStaff}
          className="bg-white border border-[#E5E5E0] p-6 space-y-4 text-xs"
        >
          <p className="font-mono uppercase tracking-[0.14em] text-[#6B6B6B]">
            Provision Demo Account
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <input
              required
              placeholder="Full Name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
            />
            <input
              required
              type="email"
              placeholder="Email Address"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
            />
            <input
              placeholder="Phone (+91 ...)"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
            />
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0] bg-white font-mono focus:outline-none focus:border-[#111111]"
            >
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
              <option value="customer">Customer</option>
            </select>
          </div>
          {form.role === 'staff' && (
            <div className="flex flex-wrap gap-5 pt-1">
              {PERMISSION_KEYS.map((perm) => (
                <label key={perm.key} className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.permissions[perm.key])}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        permissions: {
                          ...form.permissions,
                          [perm.key]: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>{perm.label}</span>
                </label>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowInvite(false)}
              className="px-4 py-2 border border-[#E5E5E0] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#111111] text-white uppercase tracking-[0.12em] cursor-pointer"
            >
              Save User
            </button>
          </div>
        </form>
      )}

      {/* Search & Role Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72 max-w-full">
          <Search className="w-3.5 h-3.5 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="w-full pl-8 pr-3 py-2 bg-white border border-[#E5E5E0] text-xs focus:outline-none focus:border-[#111111]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'admin', 'staff', 'customer'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] border cursor-pointer ${
                roleFilter === r
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white border-[#E5E5E0] text-[#6B6B6B] hover:border-[#111111]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E5E5E0] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E5E0] font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              <th className="py-3.5 px-5">User</th>
              <th className="py-3.5 px-4">Role</th>
              <th className="py-3.5 px-5">Granular Staff Permissions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E0]">
            {filteredUsers.map((u) => {
              const isSaving = savingId === u.id;
              return (
                <tr key={u.id} className="hover:bg-[#F9F8F6]/60">
                  <td className="py-4 px-5">
                    <p className="font-medium text-sm">
                      {u.full_name || 'KOVA Member'}{' '}
                      {u.id === currentUser?.id && (
                        <span className="font-mono text-[10px] uppercase text-[#2D4A3E] ml-1">
                          (You)
                        </span>
                      )}
                    </p>
                    <p className="text-[#6B6B6B]">{u.email}</p>
                    {u.phone && (
                      <p className="font-mono text-[11px] text-[#6B6B6B]">{u.phone}</p>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <select
                      disabled={isSaving}
                      value={u.role}
                      onChange={(e) => handleRoleChange(u, e.target.value)}
                      className="px-2.5 py-1.5 border border-[#E5E5E0] bg-white font-mono text-[11px] uppercase focus:outline-none focus:border-[#111111] disabled:opacity-50"
                    >
                      <option value="customer">customer</option>
                      <option value="staff">staff</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-4 px-5">
                    {u.role === 'admin' ? (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#2D4A3E]">
                        <Shield className="w-3.5 h-3.5" /> Full Root Permissions
                      </span>
                    ) : u.role === 'customer' ? (
                      <span className="text-[#6B6B6B]">Standard Storefront Account</span>
                    ) : (
                      <div className="flex flex-wrap gap-3">
                        {PERMISSION_KEYS.map((perm) => {
                          const enabled = Boolean(u.permissions?.[perm.key]);
                          return (
                            <label
                              key={perm.key}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 border cursor-pointer transition-colors ${
                                enabled
                                  ? 'border-[#111111] bg-[#111111] text-white'
                                  : 'border-[#E5E5E0] bg-[#F9F8F6] text-[#6B6B6B]'
                              } ${isSaving ? 'opacity-50 pointer-events-none' : ''}`}
                            >
                              <input
                                type="checkbox"
                                disabled={isSaving}
                                checked={enabled}
                                onChange={() => handlePermissionToggle(u, perm.key)}
                                className="sr-only"
                              />
                              <span className="font-mono text-[11px]">{perm.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={3} className="py-10 text-center text-[#6B6B6B]">
                  {loadingUsers
                    ? 'Loading registered profiles from Supabase...'
                    : 'No matching user profiles found.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminUsers;
