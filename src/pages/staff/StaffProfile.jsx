import React, { useState } from 'react';
import { Shield, KeyRound, Check, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { isSupabaseConfigured } from '../../lib/supabase';
import { STAFF_PERMISSION_DEFS } from '../../utils/commerce';
import {
  formatIndianPhoneE164,
  sanitizeIndianPhoneInput,
  validateFullName,
  validateIndianPhone,
} from '../../utils/validation';

export function StaffProfile() {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const updatePassword = useAuthStore((s) => s.updatePassword);
  const loading = useAuthStore((s) => s.loading);

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
  });
  const [profileNotice, setProfileNotice] = useState({ type: '', text: '' });

  const [pwd, setPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdNotice, setPwdNotice] = useState({ type: '', text: '' });

  const isAdmin = user?.role === 'admin';

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileNotice({ type: '', text: '' });
    const nameRes = validateFullName(form.full_name);
    if (!nameRes.valid) {
      setProfileNotice({ type: 'error', text: nameRes.error });
      return;
    }
    const phoneRes = validateIndianPhone(form.phone, { required: false });
    if (!phoneRes.valid) {
      setProfileNotice({ type: 'error', text: phoneRes.error });
      return;
    }
    const res = await updateProfile({
      full_name: nameRes.value,
      phone: phoneRes.value ? formatIndianPhoneE164(phoneRes.value) : '',
    });
    if (res.ok) {
      setProfileNotice({ type: 'ok', text: 'Staff profile contact details updated.' });
    } else {
      setProfileNotice({ type: 'error', text: res.error || 'Could not update profile.' });
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdNotice({ type: '', text: '' });
    if (pwd.length < 6) {
      setPwdNotice({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    if (pwd !== confirmPwd) {
      setPwdNotice({ type: 'error', text: 'Passwords do not match.' });
      return;
    }
    const res = await updatePassword(pwd);
    if (res.ok) {
      setPwd('');
      setConfirmPwd('');
      setPwdNotice({ type: 'ok', text: 'Password updated successfully.' });
    } else {
      setPwdNotice({ type: 'error', text: res.error || 'Failed to update password.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E5E0] pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
          Staff Identity &amp; Access Scope
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold">Staff Profile &amp; Permissions</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSaveProfile} className="bg-white border border-[#E5E5E0] p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E0]">
            <h2 className="text-sm font-semibold">Profile Details</h2>
            <span className="font-mono text-[10px] uppercase px-2 py-0.5 bg-[#F9F8F6] border border-[#E5E5E0]">
              Role: {user?.role}
            </span>
          </div>

          {profileNotice.text && (
            <div
              className={`p-3 border flex items-center gap-2 ${
                profileNotice.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-[#2D4A3E]/8 border-[#2D4A3E]/30 text-[#2D4A3E]'
              }`}
            >
              {profileNotice.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <Check className="w-4 h-4 shrink-0" />
              )}
              <span>{profileNotice.text}</span>
            </div>
          )}

          <div>
            <label className="block font-mono uppercase tracking-[0.1em] text-[#6B6B6B] mb-1">
              Full Name
            </label>
            <input
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full px-3 py-2 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono uppercase tracking-[0.1em] text-[#6B6B6B] mb-1">
                Work Email
              </label>
              <input
                disabled
                value={user?.email || ''}
                className="w-full px-3 py-2 border border-[#E5E5E0] bg-[#F9F8F6] text-[#6B6B6B]"
              />
            </div>
            <div>
              <label className="block font-mono uppercase tracking-[0.1em] text-[#6B6B6B] mb-1">
                Phone
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={sanitizeIndianPhoneInput(form.phone)}
                onChange={(e) =>
                  setForm({ ...form, phone: sanitizeIndianPhoneInput(e.target.value) })
                }
                placeholder="10-digit mobile (9845011223)"
                className="w-full px-3 py-2 font-mono border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3 bg-[#F9F8F6] border border-[#E5E5E0]">
              <span className="font-mono text-[10px] uppercase text-[#6B6B6B] block">Title</span>
              <span className="font-medium mt-0.5 block">
                {user?.staff_title || 'Operations Associate'}
              </span>
            </div>
            <div className="p-3 bg-[#F9F8F6] border border-[#E5E5E0]">
              <span className="font-mono text-[10px] uppercase text-[#6B6B6B] block">
                Department
              </span>
              <span className="font-medium mt-0.5 block">
                {user?.department || 'Operations'}
              </span>
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#111111] text-white font-mono text-[11px] uppercase tracking-[0.12em] cursor-pointer"
          >
            Save Contact Info
          </button>
        </form>

        <div className="space-y-6">
          {/* Permission Matrix (Read-Only) */}
          <div className="bg-white border border-[#E5E5E0] p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E0]">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#2D4A3E]" /> Assigned Permissions
              </h2>
              <span className="font-mono text-[10px] uppercase text-[#6B6B6B]">
                Managed by Admin
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {STAFF_PERMISSION_DEFS.map((perm) => {
                const enabled = isAdmin || Boolean(user?.permissions?.[perm.key]);
                return (
                  <div
                    key={perm.key}
                    className={`p-3 border ${
                      enabled
                        ? 'border-[#2D4A3E]/40 bg-[#2D4A3E]/5'
                        : 'border-[#E5E5E0] bg-[#F9F8F6]/60 opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[#111111]">{perm.label}</span>
                      <span className="font-mono text-[9px] uppercase">
                        {enabled ? 'GRANTED' : 'LOCKED'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B6B6B] mt-0.5">{perm.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Password Security */}
          <form onSubmit={handleChangePassword} className="bg-white border border-[#E5E5E0] p-6 space-y-3 text-xs">
            <h2 className="text-sm font-semibold flex items-center gap-2 pb-2 border-b border-[#E5E5E0]">
              <KeyRound className="w-4 h-4" /> Security &amp; Password
            </h2>
            {isSupabaseConfigured ? (
              <>
                {pwdNotice.text && (
                  <div
                    className={`p-2.5 border ${
                      pwdNotice.type === 'error'
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : 'bg-[#2D4A3E]/8 border-[#2D4A3E]/30 text-[#2D4A3E]'
                    }`}
                  >
                    {pwdNotice.text}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={pwd}
                    onChange={(e) => setPwd(e.target.value)}
                    placeholder="New password (min 6)"
                    className="px-3 py-2 border border-[#E5E5E0]"
                  />
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    placeholder="Confirm password"
                    className="px-3 py-2 border border-[#E5E5E0]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[#111111] text-white font-mono text-[11px] uppercase tracking-[0.12em] cursor-pointer"
                >
                  {loading ? 'Updating...' : 'Update Password'}
                </button>
              </>
            ) : (
              <p className="text-[#6B6B6B]">Password updates apply when Supabase Auth is active.</p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

export default StaffProfile;
