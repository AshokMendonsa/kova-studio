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

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: isSupabaseConfigured ? null : INITIAL_USERS[2], // Live Supabase starts signed-out until session verified; demo mode defaults to sample customer
      loading: false,
      authError: null,

      initAuth: async () => {
        if (!isSupabaseConfigured || !supabase) return;
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.user) {
          set({ user: null });
          return;
        }
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .maybeSingle();

        set({
          user: profile || {
            id: session.user.id,
            email: session.user.email,
            full_name: session.user.user_metadata?.full_name || 'KOVA Member',
            role: 'customer',
            permissions: DEFAULT_PERMS,
            addresses: [],
          },
        });
      },

      setUser: (user) => set({ user, authError: null }),

      clearError: () => set({ authError: null }),

      signIn: async ({ email, password }) => {
        set({ loading: true, authError: null });
        const cleanEmail = email.trim().toLowerCase();
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (error) {
            const msg = /email not confirmed/i.test(error.message || '')
              ? 'Email not confirmed yet. Check your inbox, disable "Confirm email" in Supabase Auth settings, or continue in Local Test Mode below.'
              : error.message;
            set({ loading: false, authError: msg });
            return { ok: false, error: msg };
          }
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .maybeSingle();

          const userObj = profile || {
            id: data.user.id,
            email: data.user.email,
            full_name: data.user.user_metadata?.full_name || 'KOVA Member',
            role: 'customer',
            permissions: DEFAULT_PERMS,
            addresses: [],
          };
          set({ user: userObj, loading: false });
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
        set({ loading: true, authError: null });
        const cleanEmail = email.trim().toLowerCase();
        const cleanName = fullName.trim() || 'KOVA Member';
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: { data: { full_name: cleanName } },
          });
          if (error) {
            const rawMsg = error.message || '';
            const msg =
              error.code === 'email_address_invalid' || /is invalid/i.test(rawMsg)
                ? `Supabase blocked "${cleanEmail}" (test addresses like test1@gmail.com are rejected by Supabase's email filter). Use a real email address, or continue in Local Test Mode below.`
                : error.code === 'over_email_send_rate_limit' || /rate limit/i.test(rawMsg)
                ? 'Supabase email rate limit reached (2 confirmation emails/hr on default SMTP). Disable "Confirm email" in Supabase Auth settings, or continue in Local Test Mode below.'
                : rawMsg;
            set({ loading: false, authError: msg });
            return { ok: false, error: msg };
          }
          const userObj = {
            id: data.user?.id || `usr-${Date.now()}`,
            email: cleanEmail,
            full_name: cleanName,
            role: 'customer',
            permissions: DEFAULT_PERMS,
            addresses: [],
          };
          set({ user: userObj, loading: false });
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
        set({ user: demoUser, loading: false, authError: null });
        return demoUser;
      },

      signOut: async () => {
        if (isSupabaseConfigured && supabase) {
          await supabase.auth.signOut();
        }
        set({ user: null, authError: null });
      },

      // Quick Demo Role Switcher for offline/unconfigured evaluation
      switchDemoAccount: (userProfile) => {
        set({ user: userProfile, authError: null });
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
