import React, { useState } from 'react';
import { UserPlus, Shield } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { useAuthStore } from '../../stores/authStore';

const PERMISSION_KEYS = [
  { key: 'can_manage_orders', label: 'Manage Orders' },
  { key: 'can_manage_inventory', label: 'Manage Inventory' },
  { key: 'can_view_customers', label: 'View Customers' },
  { key: 'can_manage_coupons', label: 'Manage Coupons' },
];

export function AdminUsers() {
  const users = useStoreData((s) => s.users);
  const createUserOrStaff = useStoreData((s) => s.createUserOrStaff);
  const updateUserRoleAndPermissions = useStoreData((s) => s.updateUserRoleAndPermissions);
  const syncPermissionsFromDirectory = useAuthStore((s) => s.syncPermissionsFromDirectory);

  const [showInvite, setShowInvite] = useState(false);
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

  const handleRoleChange = (user, nextRole) => {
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
        : user.permissions;

    updateUserRoleAndPermissions(user.id, nextRole, nextPerms);
    syncPermissionsFromDirectory(useStoreData.getState().users);
  };

  const handlePermissionToggle = (user, permKey) => {
    const nextPerms = {
      ...(user.permissions || {}),
      [permKey]: !user.permissions?.[permKey],
    };
    updateUserRoleAndPermissions(user.id, user.role, nextPerms);
    syncPermissionsFromDirectory(useStoreData.getState().users);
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
        <button
          type="button"
          onClick={() => setShowInvite((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-white text-xs uppercase tracking-[0.12em] hover:bg-[#2A2A2A] cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" /> Create Staff / User
        </button>
      </div>

      {showInvite && (
        <form
          onSubmit={handleCreateStaff}
          className="bg-white border border-[#E5E5E0] p-6 space-y-4 text-xs"
        >
          <p className="font-mono uppercase tracking-[0.14em] text-[#6B6B6B]">
            Provision New Account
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
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-[#F9F8F6]/60">
                <td className="py-4 px-5">
                  <p className="font-medium text-sm">{u.full_name}</p>
                  <p className="text-[#6B6B6B]">{u.email}</p>
                  {u.phone && (
                    <p className="font-mono text-[11px] text-[#6B6B6B]">{u.phone}</p>
                  )}
                </td>
                <td className="py-4 px-4">
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u, e.target.value)}
                    className="px-2.5 py-1.5 border border-[#E5E5E0] bg-white font-mono text-[11px] uppercase focus:outline-none focus:border-[#111111]"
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
                            }`}
                          >
                            <input
                              type="checkbox"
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminUsers;
