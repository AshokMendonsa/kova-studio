import React, { useState, useEffect, useMemo } from 'react';
import {
  UserPlus,
  Shield,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Info,
  CheckSquare,
  Power,
} from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { useAuthStore } from '../../stores/authStore';
import { isSupabaseConfigured } from '../../lib/supabase';
import { STAFF_PERMISSION_DEFS, DEFAULT_STAFF_PERMISSIONS } from '../../utils/commerce';
import {
  formatIndianPhoneE164,
  sanitizeIndianPhoneInput,
  validateEmail,
  validateFullName,
  validateIndianPhone,
} from '../../utils/validation';

export function AdminUsers() {
  const users = useStoreData((s) => s.users) || [];
  const staffTasks = useStoreData((s) => s.staffTasks) || [];
  const activityLogs = useStoreData((s) => s.activityLogs) || [];
  const inviteStaffMember = useStoreData((s) => s.inviteStaffMember);
  const updateUserRoleAndPermissions = useStoreData((s) => s.updateUserRoleAndPermissions);
  const refreshUsersFromSupabase = useStoreData((s) => s.refreshUsersFromSupabase);
  const addStaffTask = useStoreData((s) => s.addStaffTask);
  const currentUser = useAuthStore((s) => s.user);
  const syncPermissionsFromDirectory = useAuthStore((s) => s.syncPermissionsFromDirectory);

  const [showInvite, setShowInvite] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [savingId, setSavingId] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [taskModalUser, setTaskModalUser] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'normal',
    related_ref: '',
  });

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'staff',
    staff_title: 'Operations Associate',
    department: 'Operations',
    permissions: {
      ...DEFAULT_STAFF_PERMISSIONS,
      can_manage_orders: true,
      can_manage_shipments: true,
      can_view_customers: true,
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

    const allTruePerms = Object.fromEntries(STAFF_PERMISSION_DEFS.map((p) => [p.key, true]));
    const nextPerms =
      nextRole === 'admin'
        ? allTruePerms
        : nextRole === 'customer'
        ? { ...DEFAULT_STAFF_PERMISSIONS }
        : user.permissions || {
            ...DEFAULT_STAFF_PERMISSIONS,
            can_manage_orders: true,
            can_view_customers: true,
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

  const handleToggleActive = async (user) => {
    if (user.id === currentUser?.id) {
      setFeedback({ type: 'error', text: 'You cannot suspend your own active admin account.' });
      return;
    }
    const nextActive = user.is_active === false;
    setSavingId(user.id);
    setFeedback({ type: '', text: '' });
    const res = await updateUserRoleAndPermissions(user.id, user.role, user.permissions || {}, {
      is_active: nextActive,
    });
    setSavingId('');
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error || 'Failed to update active state.' });
      return;
    }
    syncPermissionsFromDirectory(useStoreData.getState().users);
    setFeedback({
      type: 'success',
      text: `${user.full_name || user.email} is now ${nextActive ? 'Active' : 'Suspended'}.`,
    });
  };

  const handleAssignTask = async (e) => {
    e.preventDefault();
    if (!taskModalUser) return;
    await addStaffTask({
      ...taskForm,
      assigned_to: taskModalUser.id,
      related_entity: 'general',
    });
    setFeedback({
      type: 'success',
      text: `Assigned task "${taskForm.title}" to ${taskModalUser.full_name || taskModalUser.email}.`,
    });
    setTaskModalUser(null);
    setTaskForm({ title: '', description: '', priority: 'normal', related_ref: '' });
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    const nameRes = validateFullName(form.full_name);
    if (!nameRes.valid) {
      setFeedback({ type: 'error', text: nameRes.error });
      return;
    }
    const emailRes = validateEmail(form.email, { required: true });
    if (!emailRes.valid) {
      setFeedback({ type: 'error', text: emailRes.error });
      return;
    }
    const phoneRes = validateIndianPhone(form.phone, { required: false });
    if (!phoneRes.valid) {
      setFeedback({ type: 'error', text: phoneRes.error });
      return;
    }
    setSavingId('inviting');
    const res = await inviteStaffMember({
      ...form,
      full_name: nameRes.value,
      email: emailRes.value,
      phone: phoneRes.value ? formatIndianPhoneE164(phoneRes.value) : '',
    });
    setSavingId('');
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error || 'Failed to provision staff account.' });
      return;
    }
    setShowInvite(false);
    setFeedback({
      type: 'success',
      text: `Provisioned ${form.role} access for ${form.email}.`,
    });
    setForm({
      full_name: '',
      email: '',
      phone: '',
      role: 'staff',
      staff_title: 'Operations Associate',
      department: 'Operations',
      permissions: {
        ...DEFAULT_STAFF_PERMISSIONS,
        can_manage_orders: true,
        can_manage_shipments: true,
        can_view_customers: true,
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
          <button
            type="button"
            onClick={() => setShowInvite((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-white text-xs uppercase tracking-[0.12em] hover:bg-[#2A2A2A] cursor-pointer"
          >
            <UserPlus className="w-4 h-4" /> Create / Invite Staff
          </button>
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

      {showInvite && (
        <form
          onSubmit={handleCreateStaff}
          className="bg-white border border-[#E5E5E0] p-6 space-y-4 text-xs"
        >
          <p className="font-mono uppercase tracking-[0.14em] text-[#6B6B6B]">
            {isSupabaseConfigured
              ? 'Invite Staff Account via Supabase Admin API'
              : 'Provision Demo Staff / User'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="Phone (10 digits, optional)"
              value={form.phone}
              onChange={(e) =>
                setForm({ ...form, phone: sanitizeIndianPhoneInput(e.target.value) })
              }
              className="px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              placeholder="Job Title (e.g. Dispatch Lead)"
              value={form.staff_title}
              onChange={(e) => setForm({ ...form, staff_title: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0]"
            />
            <input
              placeholder="Department (e.g. Fulfillment)"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="px-3 py-2 border border-[#E5E5E0]"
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
            <div className="flex flex-wrap gap-4 pt-1">
              {STAFF_PERMISSION_DEFS.map((perm) => (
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
              disabled={savingId === 'inviting'}
              className="px-5 py-2 bg-[#111111] text-white uppercase tracking-[0.12em] cursor-pointer disabled:opacity-50"
            >
              {savingId === 'inviting' ? 'Provisioning...' : 'Save / Invite'}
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
              <th className="py-3.5 px-5">User &amp; Activity</th>
              <th className="py-3.5 px-4">Role / Status</th>
              <th className="py-3.5 px-5">Granular Staff Permissions &amp; Tasks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E0]">
            {filteredUsers.map((u) => {
              const isSaving = savingId === u.id;
              const isSuspended = u.is_active === false;
              const userActionsCount = activityLogs.filter(
                (l) => l.actor_id === u.id || l.actor === u.full_name
              ).length;
              const userDoneTasks = staffTasks.filter(
                (t) => t.assigned_to === u.id && t.status === 'done'
              ).length;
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
                      {isSuspended && (
                        <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 bg-red-50 border border-red-200 text-red-700 ml-1">
                          Suspended
                        </span>
                      )}
                    </p>
                    <p className="text-[#6B6B6B]">{u.email}</p>
                    {(u.staff_title || u.department) && (
                      <p className="font-mono text-[10px] text-[#6B6B6B]">
                        {[u.staff_title, u.department].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {u.role !== 'customer' && (
                      <p className="font-mono text-[10px] text-[#2D4A3E] mt-1">
                        {userActionsCount} actions logged · {userDoneTasks} tasks done
                      </p>
                    )}
                  </td>
                  <td className="py-4 px-4 space-y-2">
                    <select
                      disabled={isSaving}
                      value={u.role}
                      onChange={(e) => handleRoleChange(u, e.target.value)}
                      className="px-2.5 py-1.5 border border-[#E5E5E0] bg-white font-mono text-[11px] uppercase focus:outline-none focus:border-[#111111] disabled:opacity-50 block"
                    >
                      <option value="customer">customer</option>
                      <option value="staff">staff</option>
                      <option value="admin">admin</option>
                    </select>
                    {u.role !== 'customer' && u.id !== currentUser?.id && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleToggleActive(u)}
                        className={`inline-flex items-center gap-1 px-2 py-1 border font-mono text-[10px] uppercase cursor-pointer ${
                          isSuspended
                            ? 'border-[#2D4A3E] text-[#2D4A3E] bg-[#2D4A3E]/5'
                            : 'border-[#E5E5E0] text-[#6B6B6B] hover:border-red-500 hover:text-red-700'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        {isSuspended ? 'Reactivate' : 'Suspend'}
                      </button>
                    )}
                  </td>
                  <td className="py-4 px-5">
                    {u.role === 'admin' ? (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#2D4A3E]">
                        <Shield className="w-3.5 h-3.5" /> Full Root Permissions
                      </span>
                    ) : u.role === 'customer' ? (
                      <span className="text-[#6B6B6B]">Standard Storefront Account</span>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          {STAFF_PERMISSION_DEFS.map((perm) => {
                            const enabled = Boolean(u.permissions?.[perm.key]);
                            return (
                              <label
                                key={perm.key}
                                title={perm.desc}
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
                                <span className="font-mono text-[10px]">{perm.label}</span>
                              </label>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => setTaskModalUser(u)}
                          className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#2D4A3E] hover:underline cursor-pointer"
                        >
                          <CheckSquare className="w-3 h-3" /> Assign Task
                        </button>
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

      {/* Assign Task to Staff Modal */}
      {taskModalUser && (
        <div
          className="fixed inset-0 z-50 bg-[#111111]/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setTaskModalUser(null)}
        >
          <form
            onSubmit={handleAssignTask}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#E5E5E0] p-6 space-y-4 text-xs"
          >
            <div className="border-b border-[#E5E5E0] pb-3">
              <p className="font-mono text-[10px] uppercase text-[#6B6B6B]">Assign Staff Task</p>
              <h2 className="text-base font-semibold">
                To: {taskModalUser.full_name || taskModalUser.email}
              </h2>
            </div>
            <input
              required
              placeholder="Task Title (e.g. Pack priority orders before 4pm)"
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              className="w-full px-3 py-2 border border-[#E5E5E0]"
            />
            <textarea
              rows={2}
              placeholder="Instructions or checklist details..."
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-[#E5E5E0]"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                className="px-3 py-2 border border-[#E5E5E0] bg-white font-mono"
              >
                <option value="low">Low Priority</option>
                <option value="normal">Normal Priority</option>
                <option value="high">High Priority</option>
                <option value="urgent">Urgent</option>
              </select>
              <input
                placeholder="Ref (Order # / SKU)"
                value={taskForm.related_ref}
                onChange={(e) => setTaskForm({ ...taskForm, related_ref: e.target.value })}
                className="px-3 py-2 font-mono border border-[#E5E5E0]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTaskModalUser(null)}
                className="px-4 py-2 border border-[#E5E5E0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#111111] text-white font-mono uppercase cursor-pointer"
              >
                Send Task
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default AdminUsers;
