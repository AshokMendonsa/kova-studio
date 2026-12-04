import React, { useState } from 'react';
import {
  Sliders,
  Bell,
  KeyRound,
  Download,
  LogOut,
  Check,
  ShieldCheck,
} from 'lucide-react';
import { useUserPrefsStore } from '../stores/userPrefsStore';
import { COLOR_CATEGORIES } from '../utils/colorPreview';
import { isSupabaseConfigured } from '../lib/supabase';

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <label className="flex items-start justify-between gap-4 py-3 cursor-pointer select-none">
      <div>
        <p className="text-xs font-medium text-[#111111]">{label}</p>
        {description && <p className="text-[11px] text-[#6B6B6B] mt-0.5">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center border transition-colors cursor-pointer ${
          checked
            ? 'bg-[#111111] border-[#111111]'
            : 'bg-[#F9F8F6] border-[#C8C5BE]'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform transition-transform ${
            checked ? 'translate-x-4 bg-white' : 'translate-x-0.5 bg-[#6B6B6B]'
          }`}
        />
      </button>
    </label>
  );
}

export function AccountSettingsTab({ user, myOrders, loading, updatePassword, signOut }) {
  const prefs = useUserPrefsStore((s) => s.prefs);
  const savedIds = useUserPrefsStore((s) => s.savedIds);
  const updatePrefs = useUserPrefsStore((s) => s.updatePrefs);

  const [pwd, setPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdFeedback, setPwdFeedback] = useState({ type: '', text: '' });
  const [savedNotice, setSavedNotice] = useState('');

  const flashNotice = (text) => {
    setSavedNotice(text);
    setTimeout(() => setSavedNotice(''), 2000);
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdFeedback({ type: '', text: '' });
    if (pwd.length < 6) {
      setPwdFeedback({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    if (pwd !== confirmPwd) {
      setPwdFeedback({ type: 'error', text: 'Passwords do not match.' });
      return;
    }
    const res = await updatePassword(pwd);
    if (res?.ok) {
      setPwd('');
      setConfirmPwd('');
      setPwdFeedback({ type: 'ok', text: 'Password updated for future sign-ins.' });
    } else {
      setPwdFeedback({
        type: 'error',
        text: res?.error || 'Could not update password.',
      });
    }
  };

  const handleExportData = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      account: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone || '',
        role: user.role,
        addresses: user.addresses || [],
      },
      preferences: prefs,
      saved_product_ids: savedIds,
      orders: myOrders,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kova-account-${user.email?.split('@')[0] || 'export'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {savedNotice && (
        <div className="p-3 bg-[#2D4A3E]/8 border border-[#2D4A3E]/30 text-xs text-[#2D4A3E] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Storefront & Display Preferences */}
        <section className="bg-white border border-[#E5E5E0] p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E0]">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Sliders className="w-4 h-4" /> Storefront &amp; Display
            </h3>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              Synced to Profile
            </span>
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              Default Preferred Finish
            </p>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_CATEGORIES.map((cat) => {
                const active = prefs.preferredFinish === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      updatePrefs({ preferredFinish: cat.id });
                      flashNotice(`Default finish set to ${cat.label}.`);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-[0.08em] border cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white border-[#E5E5E0] text-[#6B6B6B] hover:border-[#111111]'
                    }`}
                  >
                    {cat.swatch && (
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: cat.swatch }}
                      />
                    )}
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                Price Tax Display
              </p>
              <div className="grid grid-cols-2 border border-[#E5E5E0]">
                <button
                  type="button"
                  onClick={() => {
                    updatePrefs({ taxDisplay: 'incl' });
                    flashNotice('Prices set to Incl. GST.');
                  }}
                  className={`py-2 font-mono text-[11px] uppercase cursor-pointer ${
                    prefs.taxDisplay === 'incl'
                      ? 'bg-[#111111] text-white'
                      : 'bg-white text-[#6B6B6B] hover:text-[#111111]'
                  }`}
                >
                  Incl. GST
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updatePrefs({ taxDisplay: 'excl' });
                    flashNotice('Prices set to Base (Excl. GST).');
                  }}
                  className={`py-2 font-mono text-[11px] uppercase cursor-pointer ${
                    prefs.taxDisplay === 'excl'
                      ? 'bg-[#111111] text-white'
                      : 'bg-white text-[#6B6B6B] hover:text-[#111111]'
                  }`}
                >
                  Excl. GST
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                Catalog Grid Density
              </p>
              <div className="grid grid-cols-2 border border-[#E5E5E0]">
                <button
                  type="button"
                  onClick={() => {
                    updatePrefs({ gridDensity: 'comfortable' });
                    flashNotice('4-column comfortable grid selected.');
                  }}
                  className={`py-2 font-mono text-[11px] uppercase cursor-pointer ${
                    prefs.gridDensity === 'comfortable'
                      ? 'bg-[#111111] text-white'
                      : 'bg-white text-[#6B6B6B] hover:text-[#111111]'
                  }`}
                >
                  4-Column
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updatePrefs({ gridDensity: 'compact' });
                    flashNotice('5-column compact grid selected.');
                  }}
                  className={`py-2 font-mono text-[11px] uppercase cursor-pointer ${
                    prefs.gridDensity === 'compact'
                      ? 'bg-[#111111] text-white'
                      : 'bg-white text-[#6B6B6B] hover:text-[#111111]'
                  }`}
                >
                  Compact
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E5E5E0]">
            <ToggleRow
              label="Reduced Motion"
              description="Minimize page transitions and scroll animations."
              checked={Boolean(prefs.reducedMotion)}
              onChange={(val) => {
                updatePrefs({ reducedMotion: val });
                flashNotice(`Reduced motion ${val ? 'enabled' : 'disabled'}.`);
              }}
            />
          </div>
        </section>

        {/* Notifications */}
        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E0]">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Bell className="w-4 h-4" /> Communication Preferences
            </h3>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              Email Alerts
            </span>
          </div>

          <div className="divide-y divide-[#E5E5E0]">
            <ToggleRow
              label="Order Dispatch & Tracking"
              description="AWB courier tracking and GST invoice notifications."
              checked={Boolean(prefs.notifyOrderUpdates)}
              onChange={(val) => updatePrefs({ notifyOrderUpdates: val })}
            />
            <ToggleRow
              label="Saved Object Restock Alerts"
              description="Notify when items on your wishlist return to stock."
              checked={Boolean(prefs.notifyRestocks)}
              onChange={(val) => updatePrefs({ notifyRestocks: val })}
            />
            <ToggleRow
              label="Studio Editions & Drops"
              description="Low-volume numbered hardware releases (max 1/month)."
              checked={Boolean(prefs.notifyReleases)}
              onChange={(val) => updatePrefs({ notifyReleases: val })}
            />
          </div>
        </section>
      </div>

      {/* Security & Account Data Utilities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E0]">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <KeyRound className="w-4 h-4" /> Password &amp; Authentication
            </h3>
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#2D4A3E]">
              <ShieldCheck className="w-3.5 h-3.5" /> Active Session
            </span>
          </div>

          {isSupabaseConfigured ? (
            <form onSubmit={handlePasswordChange} className="space-y-3 text-xs">
              {pwdFeedback.text && (
                <div
                  className={`p-2.5 border ${
                    pwdFeedback.type === 'error'
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-[#2D4A3E]/8 border-[#2D4A3E]/30 text-[#2D4A3E]'
                  }`}
                >
                  {pwdFeedback.text}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwd}
                  onChange={(e) => setPwd(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  className="px-3 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  placeholder="Confirm new password"
                  className="px-3 py-2.5 border border-[#E5E5E0] focus:outline-none focus:border-[#111111]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2.5 bg-[#111111] text-white font-mono text-[11px] uppercase tracking-[0.12em] hover:bg-[#2A2A2A] cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          ) : (
            <p className="text-xs text-[#6B6B6B]">
              Password updates require live Supabase authentication.
            </p>
          )}
        </section>

        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E0]">
            <h3 className="text-sm font-semibold">Privacy, Data &amp; Session</h3>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
              {user.email}
            </span>
          </div>
          <p className="text-xs text-[#6B6B6B] leading-relaxed">
            Download a portable JSON archive of your KOVA profile, addresses, preferences, and
            order records, or sign out cleanly to wipe all local session caches on this browser.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportData}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E5E5E0] bg-[#F9F8F6] hover:border-[#111111] font-mono text-[11px] uppercase tracking-[0.12em] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Account JSON
            </button>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-red-200 bg-red-50/50 text-red-700 hover:border-red-500 font-mono text-[11px] uppercase tracking-[0.12em] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out &amp; Wipe Cache
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default AccountSettingsTab;
