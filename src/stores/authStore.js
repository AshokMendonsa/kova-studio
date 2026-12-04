import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { INITIAL_USERS } from '../data/products';

const DEFAULT_PERMS = {
  can_manage_orders: false,
  can_manage_inventory: false,
  can_view_customers: false,
  can_manage_coupons: false,
};

let authListenerBound = false;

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
      full_name: sessionUser.user_metadata?.full_name || 'KOVA Member',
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
      message: `Supabase rejected "${cleanEmail}" (test addresses like test1@gmail.com are blocked by Supabase's email filter). Use a real email address, or continue in Local Test Mode below.`,
      isUnconfirmed: false,
    };
  }
  if (code === 'over_email_send_rate_limit' || /rate limit/i.test(rawMsg)) {
    return {
      message:
        'Supabase email rate limit reached (2 confirmation emails/hr on default SMTP). Wait briefly, use a custom SMTP in Supabase, or continue in Local Test Mode below.',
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
      message: `An account for ${cleanEmail} already exists. Please sign in or resend confirmation if you haven't verified yet.`,
      isUnconfirmed: true,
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

      initAuth: async () => {
        if (!isSupabaseConfigured || !supabase) return;

        // Inspect URL for confirmation callback (?code=..., #access_token=..., or ?error_description=...)
        const url = new URL(window.location.href);
        const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
        const errDesc =
          url.searchParams.get('error_description') || hashParams.get('error_description');
        const hasAuthCallback =
          url.searchParams.has('code') ||
          hashParams.has('access_token') ||
          url.searchParams.get('type') === 'signup' ||
          hashParams.get('type') === 'signup';

        if (!authListenerBound) {
          authListenerBound = true;
          supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_OUT') {
              set({ user: null });
              return;
            }
            if (session?.user && (event === 'SIGNED_IN' || event === 'USER_UPDATED')) {
              const profile = await fetchProfileForSession(session.user);
              set((state) => ({
                user: profile,
                authError: null,
                pendingConfirmationEmail: null,
                authMessage:
                  state.pendingConfirmationEmail || hasAuthCallback
                    ? 'Email confirmed! Your account is now active.'
                    : state.authMessage,
              }));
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

        // getSession() waits for Supabase detectSessionInUrl (PKCE ?code= or hash tokens) to finish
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
          const currentUser = get().user;
          // Preserve explicit Local Test Mode accounts across reloads, otherwise clear stale session
          if (currentUser && !String(currentUser.id).startsWith('usr-')) {
            set({ user: null });
          }
          return;
        }

        const profile = await fetchProfileForSession(session.user);
        set({
          user: profile,
          pendingConfirmationEmail: null,
          ...(hasAuthCallback
            ? { authMessage: 'Email confirmed! Your account is now active.', authError: null }
            : {}),
        });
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
          const userObj = await fetchProfileForSession(data.user);
          set({
            user: userObj,
            loading: false,
            authError: null,
            pendingConfirmationEmail: null,
          });
          return { ok: true, user: userObj };
        }

        // Local demo mode fallback
        const found = INITIAL_USERS.find((u) => u.email.toLowerCase() === cleanEmail);
        if (found) {
          set({ user: found, loading: false });
          return { ok: true, user: found };
        }
        const customUser = {
          id: `usr-${Date.now()}`,
          email: cleanEmail,
          full_name: cleanEmail.split('@')[0].replace(/[._]/g, ' '),
          phone: '',
          role: 'customer',
          permissions: DEFAULT_PERMS,
          addresses: [],
          created_at: new Date().toISOString(),
        };
        set({ user: customUser, loading: false });
        return { ok: true, user: customUser };
      },

      signUp: async ({ email, password, fullName }) => {
        set({ loading: true, authError: null, authMessage: null });
        const cleanEmail = email.trim().toLowerCase();
        const cleanName = fullName.trim() || 'KOVA Member';

        if (isSupabaseConfigured && supabase) {
          const redirectTo = `${window.location.origin}/account`;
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

          // When Confirm Email is ON, Supabase returns an empty identities array if email is already registered
          if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            const msg = `An account for ${cleanEmail} already exists. Please sign in or resend confirmation if unverified.`;
            set({
              loading: false,
              authError: msg,
              pendingConfirmationEmail: cleanEmail,
            });
            return { ok: false, error: msg };
          }

          // Confirmation required (session is null until user clicks email link)
          if (data?.user && !data?.session) {
            set({
              loading: false,
              authError: null,
              pendingConfirmationEmail: cleanEmail,
              resendCooldownUntil: Date.now() + 60000,
              authMessage: `Confirmation email sent to ${cleanEmail}. Click the link in your inbox (or spam folder) to activate your account.`,
            });
            return { ok: true, needsConfirmation: true, email: cleanEmail };
          }

          const userObj = await fetchProfileForSession(data.user);
          set({
            user: userObj,
            loading: false,
            pendingConfirmationEmail: null,
            authMessage: 'Account created and signed in.',
          });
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
            emailRedirectTo: `${window.location.origin}/account`,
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
          authMessage: `Verification request sent for ${cleanEmail}. Check inbox/spam (note: Supabase only sends mail if "Confirm email" is ON in Supabase Auth and within SMTP limits).`,
        });
        return { ok: true };
      },

      signUpLocalDemo: ({ email, fullName }) => {
        const cleanEmail = (email || 'guest@kova.studio').trim().toLowerCase();
        const cleanName = (fullName || '').trim() || cleanEmail.split('@')[0] || 'KOVA Member';
        const demoUser = {
          id: `usr-${Date.now()}`,
          email: cleanEmail,
          full_name: cleanName,
          phone: '',
          role: 'customer',
          permissions: DEFAULT_PERMS,
          addresses: [],
          created_at: new Date().toISOString(),
        };
        set({
          user: demoUser,
          loading: false,
          authError: null,
          authMessage: null,
          pendingConfirmationEmail: null,
        });
        return demoUser;
      },

      signOut: async () => {
        if (isSupabaseConfigured && supabase) {
          await supabase.auth.signOut();
        }
        set({
          user: null,
          authError: null,
          authMessage: null,
          pendingConfirmationEmail: null,
        });
      },

      switchDemoAccount: (userProfile) => {
        set({
          user: userProfile,
          authError: null,
          authMessage: null,
          pendingConfirmationEmail: null,
        });
      },

      addAddress: (address) => {
        const current = get().user;
        if (!current) return;
        const nextAddresses = [
          ...(current.addresses || []),
          { ...address, id: `addr-${Date.now()}` },
        ];
        set({ user: { ...current, addresses: nextAddresses } });
      },

      removeAddress: (addressId) => {
        const current = get().user;
        if (!current) return;
        set({
          user: {
            ...current,
            addresses: (current.addresses || []).filter((a) => a.id !== addressId),
          },
        });
      },

      syncPermissionsFromDirectory: (usersList) => {
        const current = get().user;
        if (!current) return;
        const updated = usersList.find((u) => u.id === current.id || u.email === current.email);
        if (updated) {
          set({
            user: {
              ...current,
              role: updated.role,
              permissions: updated.permissions,
            },
          });
        }
      },
    }),
    {
      name: 'kova-auth-storage',
    }
  )
);
