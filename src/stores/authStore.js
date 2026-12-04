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
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) {
            set({ loading: false, authError: error.message });
            return { ok: false, error: error.message };
          }
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .single();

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
        const cleanEmail = email.trim().toLowerCase();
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
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName } },
          });
          if (error) {
            set({ loading: false, authError: error.message });
            return { ok: false, error: error.message };
          }
          const userObj = {
            id: data.user?.id || `usr-${Date.now()}`,
            email,
            full_name: fullName,
            role: 'customer',
            permissions: DEFAULT_PERMS,
            addresses: [],
          };
          set({ user: userObj, loading: false });
          return { ok: true, user: userObj };
        }

        const newUser = {
          id: `usr-${Date.now()}`,
          email: email.trim().toLowerCase(),
          full_name: fullName.trim() || 'KOVA Member',
          phone: '',
          role: 'customer',
          permissions: DEFAULT_PERMS,
          addresses: [],
          created_at: new Date().toISOString(),
        };
        set({ user: newUser, loading: false });
        return { ok: true, user: newUser };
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
