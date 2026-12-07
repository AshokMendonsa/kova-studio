import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  supabase,
  supabaseUrl,
  isSupabaseConfigured,
  getEnabledOAuthProviders,
} from '../lib/supabase';
import { syncProfileDetails } from '../lib/supabaseSync';
import { useStoreData, setStoreActor } from './storeData';
import { useUserPrefsStore } from './userPrefsStore';
import { useCartStore } from './cartStore';
import { INITIAL_USERS } from '../data/products';
import { buildAppUrl } from '../utils/appUrl';

const DEFAULT_PERMS = {
  can_manage_orders: false,
  can_manage_shipments: false,
  can_manage_inventory: false,
  can_view_customers: false,
  can_handle_support: false,
  can_manage_coupons: false,
  can_view_reports: false,
};

let authListenerBound = false;

function clearTransientCheckoutDrafts() {
  try {
    sessionStorage.removeItem('kova_pending_stripe_order');
    sessionStorage.removeItem('kova_pending_stripe_intent');
  } catch {
    // Ignore storage access restrictions
  }
}

function syncUserScopedEnvironment(profile, sessionUser = null, previousUserId = null) {
  const nextUserId = profile?.id || null;
  if (previousUserId !== nextUserId) {
    clearTransientCheckoutDrafts();
  }
  setStoreActor(profile || null);
  useCartStore.getState().switchOwner(nextUserId);
  if (sessionUser) {
    useUserPrefsStore.getState().hydrateFromSessionUser(sessionUser);
  } else {
    useUserPrefsStore.getState().switchOwner(nextUserId, null);
  }
}

function purgeClientSessionStorage() {
  try {
    localStorage.removeItem('kova-auth-storage');
    localStorage.removeItem('kova-store-data');
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('sb-') || key.includes('supabase.auth')) {
        localStorage.removeItem(key);
      }
    }
    clearTransientCheckoutDrafts();
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith('sb-') || key.includes('supabase.auth')) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage access restrictions
  }
}

async function fetchProfileForSession(sessionUser) {
  if (!sessionUser || !supabase) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', sessionUser.id)
    .maybeSingle();

  return (
    profile || {
      id: sessionUser.id,
      email: sessionUser.email,
      full_name:
        sessionUser.user_metadata?.full_name ||
        sessionUser.user_metadata?.name ||
        'KOVA Member',
      phone: '',
      role: 'customer',
      permissions: DEFAULT_PERMS,
      addresses: [],
    }
  );
}

function parseFriendlyAuthError(error, cleanEmail) {
  const code = error?.code || '';
  const rawMsg = error?.message || 'Authentication failed.';

  if (code === 'email_address_invalid' || /email address .* is invalid/i.test(rawMsg)) {
    return {
      message: `Email "${cleanEmail}" was rejected. Please use a valid real email address.`,
      isUnconfirmed: false,
    };
  }
  if (code === 'over_email_send_rate_limit' || /rate limit/i.test(rawMsg)) {
    return {
      message:
        'Email rate limit reached on the auth mail server. Please wait a few minutes or configure Custom SMTP in Supabase Auth settings.',
      isUnconfirmed: false,
    };
  }
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(rawMsg)) {
    return {
      message: `Your email (${cleanEmail}) is not confirmed yet. Check your inbox or click Resend Confirmation Email below.`,
      isUnconfirmed: true,
    };
  }
  if (/user already registered/i.test(rawMsg)) {
    return {
      message: `An account for ${cleanEmail} already exists. Please sign in or reset your password.`,
      isUnconfirmed: false,
    };
  }
  return { message: rawMsg, isUnconfirmed: false };
}

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: isSupabaseConfigured ? null : INITIAL_USERS[2],
      loading: false,
      authError: null,
      authMessage: null,
      pendingConfirmationEmail: null,
      resendCooldownUntil: 0,
      recoveryMode: false,
      oauthProviders: { checked: false, external: {} },

      loadOAuthProviders: async (force = false) => {
        const res = await getEnabledOAuthProviders(force);
        set({ oauthProviders: res });
        return res;
      },

      initAuth: async () => {
        if (!isSupabaseConfigured || !supabase) return;

        const url = new URL(window.location.href);
        const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
        const errDesc =
          url.searchParams.get('error_description') || hashParams.get('error_description');
        const linkType = url.searchParams.get('type') || hashParams.get('type');
        const hasAuthCallback =
          url.searchParams.has('code') ||
          hashParams.has('access_token') ||
          linkType === 'signup' ||
          linkType === 'recovery';

        if (!authListenerBound) {
          authListenerBound = true;
          supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_OUT') {
              purgeClientSessionStorage();
              setStoreActor(null);
              useStoreData.getState().clearPrivateDataOnLogout();
              useCartStore.getState().resetOnSignOut();
              useUserPrefsStore.getState().resetOnSignOut();
              set({
                user: null,
                pendingConfirmationEmail: null,
                recoveryMode: false,
              });
              return;
            }
            if (event === 'PASSWORD_RECOVERY') {
              set({
                recoveryMode: true,
                authError: null,
                authMessage: 'Enter a new password for your account below.',
              });
            }
            if (
              session?.user &&
              (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'PASSWORD_RECOVERY')
            ) {
              const prevId = get().user?.id || null;
              const profile = await fetchProfileForSession(session.user);
              syncUserScopedEnvironment(profile, session.user, prevId);
              set((state) => ({
                user: profile,
                authError: null,
                pendingConfirmationEmail: null,
                authMessage:
                  event === 'PASSWORD_RECOVERY'
                    ? 'Enter a new password for your account below.'
                    : state.pendingConfirmationEmail || linkType === 'signup'
                    ? 'Email confirmed! Your account is now active.'
                    : state.authMessage,
              }));
              useStoreData.getState().hydrateFromSupabase();
            }
          });
        }

        if (errDesc) {
          set({
            authError: decodeURIComponent(errDesc.replace(/\+/g, ' ')),
            authMessage: null,
          });
          window.history.replaceState({}, '', url.pathname);
          return;
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (hasAuthCallback) {
          window.history.replaceState({}, '', url.pathname);
        }

        if (sessionError) {
          set({ authError: sessionError.message });
          return;
        }

        if (!session?.user) {
          useCartStore.getState().switchOwner(null);
          useUserPrefsStore.getState().switchOwner(null, null);
          if (get().user) {
            purgeClientSessionStorage();
            useStoreData.getState().clearPrivateDataOnLogout();
            useCartStore.getState().resetOnSignOut();
            useUserPrefsStore.getState().resetOnSignOut();
            set({ user: null, pendingConfirmationEmail: null, recoveryMode: false });
          }
          return;
        }

        const prevId = get().user?.id || null;
        const profile = await fetchProfileForSession(session.user);
        syncUserScopedEnvironment(profile, session.user, prevId);
        set({
          user: profile,
          pendingConfirmationEmail: null,
          recoveryMode: linkType === 'recovery' ? true : get().recoveryMode,
          ...(linkType === 'signup'
            ? { authMessage: 'Email confirmed! Your account is now active.', authError: null }
            : {}),
        });
        useStoreData.getState().hydrateFromSupabase();
      },

      setUser: (user) => set({ user, authError: null }),

      clearError: () => set({ authError: null, authMessage: null }),

      clearPendingConfirmation: () =>
        set({ pendingConfirmationEmail: null, authError: null, authMessage: null }),

      signIn: async ({ email, password }) => {
        set({ loading: true, authError: null, authMessage: null });
        const cleanEmail = email.trim().toLowerCase();

        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (error) {
            const parsed = parseFriendlyAuthError(error, cleanEmail);
            set({
              loading: false,
              authError: parsed.message,
              pendingConfirmationEmail: parsed.isUnconfirmed ? cleanEmail : null,
            });
            return { ok: false, error: parsed.message };
          }
          const prevId = get().user?.id || null;
          const userObj = await fetchProfileForSession(data.user);
          syncUserScopedEnvironment(userObj, data.user, prevId);
          set({
            user: userObj,
            loading: false,
            authError: null,
            pendingConfirmationEmail: null,
          });
          await useStoreData.getState().hydrateFromSupabase();
          return { ok: true, user: userObj };
        }

        const found = INITIAL_USERS.find((u) => u.email.toLowerCase() === cleanEmail);
        if (found) {
          syncUserScopedEnvironment(found, null, get().user?.id || null);
          set({ user: found, loading: false });
          return { ok: true, user: found };
        }
        set({ loading: false, authError: 'Account not found in offline demo directory.' });
        return { ok: false, error: 'Account not found.' };
      },

      signUp: async ({ email, password, fullName }) => {
        set({ loading: true, authError: null, authMessage: null });
        const cleanEmail = email.trim().toLowerCase();
        const cleanName = fullName.trim() || 'KOVA Member';

        if (isSupabaseConfigured && supabase) {
          const redirectTo = buildAppUrl('/account');
          const { data, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: { full_name: cleanName },
              emailRedirectTo: redirectTo,
            },
          });

          if (error) {
            const parsed = parseFriendlyAuthError(error, cleanEmail);
            set({
              loading: false,
              authError: parsed.message,
              pendingConfirmationEmail: parsed.isUnconfirmed ? cleanEmail : null,
            });
            return { ok: false, error: parsed.message };
          }

          if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            const msg = `An account for ${cleanEmail} already exists. Please sign in or reset your password.`;
            set({
              loading: false,
              authError: msg,
              pendingConfirmationEmail: null,
            });
            return { ok: false, error: msg };
          }

          if (data?.user && !data?.session) {
            set({
              loading: false,
              authError: null,
              pendingConfirmationEmail: cleanEmail,
              resendCooldownUntil: Date.now() + 60000,
              authMessage: `Confirmation link sent to ${cleanEmail}. Click the link in your inbox (or spam folder) to activate your account.`,
            });
            return { ok: true, needsConfirmation: true, email: cleanEmail };
          }

          const userObj = await fetchProfileForSession(data.user);
          syncUserScopedEnvironment(userObj, data.user, get().user?.id || null);
          set({
            user: userObj,
            loading: false,
            pendingConfirmationEmail: null,
            authMessage: 'Account created and signed in.',
          });
          await useStoreData.getState().hydrateFromSupabase();
          return { ok: true, user: userObj };
        }

        const newUser = {
          id: `usr-${Date.now()}`,
          email: cleanEmail,
          full_name: cleanName,
          phone: '',
          role: 'customer',
          permissions: DEFAULT_PERMS,
          addresses: [],
          created_at: new Date().toISOString(),
        };
        syncUserScopedEnvironment(newUser, null, get().user?.id || null);
        set({ user: newUser, loading: false });
        return { ok: true, user: newUser };
      },

      resendConfirmation: async (email) => {
        if (!isSupabaseConfigured || !supabase) return { ok: false };
        const cleanEmail = (email || get().pendingConfirmationEmail || '').trim().toLowerCase();
        if (!cleanEmail) return { ok: false, error: 'Enter your email address first.' };

        set({ loading: true, authError: null, authMessage: null });
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email: cleanEmail,
          options: {
            emailRedirectTo: buildAppUrl('/account'),
          },
        });

        if (error) {
          const parsed = parseFriendlyAuthError(error, cleanEmail);
          set({ loading: false, authError: parsed.message });
          return { ok: false, error: parsed.message };
        }

        set({
          loading: false,
          pendingConfirmationEmail: cleanEmail,
          resendCooldownUntil: Date.now() + 60000,
          authMessage: `Verification email requested for ${cleanEmail}. Check inbox and spam.`,
        });
        return { ok: true };
      },

      requestPasswordReset: async (email) => {
        if (!isSupabaseConfigured || !supabase) {
          return { ok: false, error: 'Password reset requires live Supabase Auth.' };
        }
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail) return { ok: false, error: 'Please enter your email address.' };

        set({ loading: true, authError: null, authMessage: null });
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: buildAppUrl('/account?type=recovery'),
        });

        if (error) {
          const parsed = parseFriendlyAuthError(error, cleanEmail);
          set({ loading: false, authError: parsed.message });
          return { ok: false, error: parsed.message };
        }

        set({
          loading: false,
          authMessage: `Password reset link sent to ${cleanEmail}. Open the link in your email to set a new password.`,
        });
        return { ok: true };
      },

      updatePassword: async (newPassword) => {
        if (!isSupabaseConfigured || !supabase) {
          return { ok: false, error: 'Password update requires live Supabase Auth.' };
        }
        set({ loading: true, authError: null, authMessage: null });
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) {
          set({ loading: false, authError: error.message });
          return { ok: false, error: error.message };
        }
        set({
          loading: false,
          recoveryMode: false,
          authMessage: 'Password updated successfully.',
        });
        return { ok: true };
      },

      signInWithOAuth: async (provider) => {
        if (!isSupabaseConfigured || !supabase) {
          const msg = 'Social sign-in requires live Supabase Authentication configuration.';
          set({ authError: msg });
          return { ok: false, error: msg };
        }
        set({ loading: true, authError: null, authMessage: null });

        const status = await getEnabledOAuthProviders(true);
        set({ oauthProviders: status });

        if (status.checked && status.external?.[provider] === false) {
          const callbackUrl = `${supabaseUrl.replace(/\/+$/, '')}/auth/v1/callback`;
          const msg =
            provider === 'azure'
              ? 'Microsoft / Outlook sign-in is not configured on this store yet. Please continue with Google, GitHub, or Email.'
              : `${
                  provider === 'google' ? 'Google' : 'GitHub'
                } sign-in is not enabled in Supabase yet. Enable it in Supabase -> Authentication -> Providers using callback ${callbackUrl}.`;
          set({ loading: false, authError: msg });
          return { ok: false, error: msg };
        }

        const options = {
          redirectTo: buildAppUrl('/account'),
        };
        if (provider === 'azure') {
          options.scopes = 'email openid profile';
        } else if (provider === 'google') {
          options.queryParams = { prompt: 'select_account' };
        }

        const { error } = await supabase.auth.signInWithOAuth({
          provider,
          options,
        });

        if (error) {
          const friendly =
            /provider is not enabled|unsupported provider/i.test(error.message || '')
              ? `${provider === 'azure' ? 'Microsoft / Outlook' : provider.toUpperCase()} OAuth is not enabled yet in Supabase Dashboard -> Authentication -> Providers.`
              : error.message || 'OAuth sign-in failed.';
          set({ loading: false, authError: friendly });
          return { ok: false, error: friendly };
        }
        return { ok: true };
      },

      signOut: async () => {
        try {
          if (isSupabaseConfigured && supabase) {
            await supabase.auth.signOut({ scope: 'local' });
          }
        } finally {
          purgeClientSessionStorage();
          setStoreActor(null);
          useStoreData.getState().clearPrivateDataOnLogout();
          useCartStore.getState().resetOnSignOut();
          useUserPrefsStore.getState().resetOnSignOut();
          set({
            user: null,
            loading: false,
            authError: null,
            authMessage: null,
            pendingConfirmationEmail: null,
            resendCooldownUntil: 0,
            recoveryMode: false,
          });
          // Force fresh OAuth provider status & auto-reload if a newer deploy is live on server
          getEnabledOAuthProviders(true)
            .then((res) => set({ oauthProviders: res }))
            .catch(() => {});
          if (typeof window !== 'undefined' && typeof __KOVA_BUILD_ID__ !== 'undefined') {
            fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' })
              .then((r) => (r.ok ? r.json() : null))
              .then((d) => {
                if (d?.buildId && d.buildId !== __KOVA_BUILD_ID__) {
                  window.location.reload();
                }
              })
              .catch(() => {});
          }
        }
      },

      switchDemoAccount: (userProfile) => {
        if (isSupabaseConfigured) return;
        syncUserScopedEnvironment(userProfile, null, get().user?.id || null);
        set({ user: userProfile, authError: null, authMessage: null });
      },

      updateProfile: async ({ full_name, phone }) => {
        const current = get().user;
        if (!current) return { ok: false, error: 'Not signed in.' };
        const patch = {
          full_name: full_name.trim() || current.full_name,
          phone: (phone || '').trim(),
        };
        set({ user: { ...current, ...patch } });
        const res = await syncProfileDetails(current.id, patch);
        if (!res.ok) {
          set({ user: current });
          return { ok: false, error: res.error };
        }
        if (res.data) {
          set({ user: res.data });
        }
        return { ok: true };
      },

      addAddress: async (address) => {
        const current = get().user;
        if (!current) return;
        const nextAddresses = [
          ...(current.addresses || []),
          { ...address, id: `addr-${Date.now()}` },
        ];
        set({ user: { ...current, addresses: nextAddresses } });
        const res = await syncProfileDetails(current.id, { addresses: nextAddresses });
        if (!res.ok) {
          set({ user: current });
        }
      },

      removeAddress: async (addressId) => {
        const current = get().user;
        if (!current) return;
        const nextAddresses = (current.addresses || []).filter((a) => a.id !== addressId);
        set({ user: { ...current, addresses: nextAddresses } });
        const res = await syncProfileDetails(current.id, { addresses: nextAddresses });
        if (!res.ok) {
          set({ user: current });
        }
      },

      setDefaultAddress: async (addressId) => {
        const current = get().user;
        if (!current) return;
        const list = current.addresses || [];
        const target = list.find((a) => a.id === addressId);
        if (!target) return;
        const nextAddresses = [target, ...list.filter((a) => a.id !== addressId)];
        set({ user: { ...current, addresses: nextAddresses } });
        const res = await syncProfileDetails(current.id, { addresses: nextAddresses });
        if (!res.ok) {
          set({ user: current });
        }
      },

      syncPermissionsFromDirectory: (usersList) => {
        const current = get().user;
        if (!current) return;
        const updated = usersList.find((u) => u.id === current.id || u.email === current.email);
        if (updated) {
          const nextUser = {
            ...current,
            role: updated.role,
            staff_title: updated.staff_title ?? current.staff_title,
            department: updated.department ?? current.department,
            is_active: updated.is_active ?? current.is_active,
            permissions: updated.permissions,
          };
          setStoreActor(nextUser);
          set({ user: nextUser });
        }
      },
    }),
    {
      name: 'kova-auth-storage',
      partialize: (state) => ({
        user: state.user,
      }),
    }
  )
);
