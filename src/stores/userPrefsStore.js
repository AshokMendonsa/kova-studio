import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const DEFAULT_USER_PREFS = {
  preferredFinish: 'all', // 'all' | 'black' | 'silver' | 'white' | 'earth' | 'sage'
  taxDisplay: 'incl', // 'incl' | 'excl'
  gridDensity: 'comfortable', // 'comfortable' | 'compact'
  reducedMotion: false,
  notifyOrderUpdates: true,
  notifyRestocks: true,
  notifyReleases: false,
  companyName: '',
  gstin: '',
};

let syncTimer = null;

function pushPrefsToSupabase(payload) {
  if (!isSupabaseConfigured || !supabase) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) return;
      await supabase.auth.updateUser({
        data: { kova_prefs: payload },
      });
    } catch {
      // Non-fatal: local store already updated
    }
  }, 350);
}

export const useUserPrefsStore = create(
  persist(
    (set, get) => ({
      prefs: { ...DEFAULT_USER_PREFS },
      savedIds: [],
      compareIds: [],
      recentIds: [],

      updatePrefs: (patch) => {
        const nextPrefs = { ...get().prefs, ...patch };
        set({ prefs: nextPrefs });
        pushPrefsToSupabase({
          prefs: nextPrefs,
          savedIds: get().savedIds,
        });
      },

      toggleSaved: (productId) => {
        if (!productId) return false;
        const current = get().savedIds;
        const exists = current.includes(productId);
        const nextSaved = exists
          ? current.filter((id) => id !== productId)
          : [productId, ...current].slice(0, 60);
        set({ savedIds: nextSaved });
        pushPrefsToSupabase({
          prefs: get().prefs,
          savedIds: nextSaved,
        });
        return !exists;
      },

      clearSaved: () => {
        set({ savedIds: [] });
        pushPrefsToSupabase({ prefs: get().prefs, savedIds: [] });
      },

      toggleCompare: (productId) => {
        if (!productId) return { ok: false };
        const current = get().compareIds;
        if (current.includes(productId)) {
          set({ compareIds: current.filter((id) => id !== productId) });
          return { ok: true, added: false };
        }
        if (current.length >= 3) {
          // Rotate oldest out cleanly so user never hits a dead-end
          set({ compareIds: [...current.slice(1), productId] });
          return { ok: true, added: true, rotated: true };
        }
        set({ compareIds: [...current, productId] });
        return { ok: true, added: true };
      },

      removeCompare: (productId) =>
        set({ compareIds: get().compareIds.filter((id) => id !== productId) }),

      clearCompare: () => set({ compareIds: [] }),

      recordRecentView: (productId) => {
        if (!productId) return;
        const next = [productId, ...get().recentIds.filter((id) => id !== productId)].slice(
          0,
          8
        );
        set({ recentIds: next });
      },

      hydrateFromSessionUser: (sessionUser) => {
        const remote = sessionUser?.user_metadata?.kova_prefs;
        if (!remote || typeof remote !== 'object') return;
        set((state) => ({
          prefs: { ...DEFAULT_USER_PREFS, ...state.prefs, ...(remote.prefs || {}) },
          savedIds: Array.isArray(remote.savedIds)
            ? Array.from(new Set([...remote.savedIds, ...state.savedIds])).slice(0, 60)
            : state.savedIds,
        }));
      },

      resetOnSignOut: () => {
        if (syncTimer) clearTimeout(syncTimer);
        set({
          prefs: { ...DEFAULT_USER_PREFS },
          savedIds: [],
          compareIds: [],
          recentIds: [],
        });
      },
    }),
    {
      name: 'kova-user-prefs',
    }
  )
);

export function formatConfiguredPrice(priceInclGst, gstRate = 18, taxDisplay = 'incl') {
  const gross = Number(priceInclGst) || 0;
  if (taxDisplay === 'excl') {
    const rate = Number(gstRate) || 18;
    return Math.round((gross / (1 + rate / 100)) * 100) / 100;
  }
  return gross;
}
