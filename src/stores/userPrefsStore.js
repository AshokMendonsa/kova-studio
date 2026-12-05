import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const GUEST_KEY = 'guest';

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

const EMPTY_PREFS_BUCKET = () => ({
  prefs: { ...DEFAULT_USER_PREFS },
  savedIds: [],
  compareIds: [],
  recentIds: [],
});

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
    (set, get) => {
      const saveActiveSlice = (patch) => {
        const key = get().ownerKey || GUEST_KEY;
        const currentBucket = get().byOwner?.[key] || EMPTY_PREFS_BUCKET();
        const nextBucket = {
          prefs: patch.prefs ?? currentBucket.prefs ?? get().prefs,
          savedIds: patch.savedIds ?? currentBucket.savedIds ?? get().savedIds,
          compareIds: patch.compareIds ?? currentBucket.compareIds ?? get().compareIds,
          recentIds: patch.recentIds ?? currentBucket.recentIds ?? get().recentIds,
        };
        return {
          ...nextBucket,
          byOwner: {
            ...(get().byOwner || {}),
            [key]: nextBucket,
          },
        };
      };

      return {
        ownerKey: GUEST_KEY,
        byOwner: { [GUEST_KEY]: EMPTY_PREFS_BUCKET() },
        prefs: { ...DEFAULT_USER_PREFS },
        savedIds: [],
        compareIds: [],
        recentIds: [],

        updatePrefs: (patch) => {
          const nextPrefs = { ...get().prefs, ...patch };
          set(saveActiveSlice({ prefs: nextPrefs }));
          if (get().ownerKey !== GUEST_KEY) {
            pushPrefsToSupabase({
              prefs: nextPrefs,
              savedIds: get().savedIds,
            });
          }
        },

        toggleSaved: (productId) => {
          if (!productId) return false;
          const current = get().savedIds;
          const exists = current.includes(productId);
          const nextSaved = exists
            ? current.filter((id) => id !== productId)
            : [productId, ...current].slice(0, 60);
          set(saveActiveSlice({ savedIds: nextSaved }));
          if (get().ownerKey !== GUEST_KEY) {
            pushPrefsToSupabase({
              prefs: get().prefs,
              savedIds: nextSaved,
            });
          }
          return !exists;
        },

        clearSaved: () => {
          set(saveActiveSlice({ savedIds: [] }));
          if (get().ownerKey !== GUEST_KEY) {
            pushPrefsToSupabase({ prefs: get().prefs, savedIds: [] });
          }
        },

        toggleCompare: (productId) => {
          if (!productId) return { ok: false };
          const current = get().compareIds;
          if (current.includes(productId)) {
            set(saveActiveSlice({ compareIds: current.filter((id) => id !== productId) }));
            return { ok: true, added: false };
          }
          if (current.length >= 3) {
            // Rotate oldest out cleanly so user never hits a dead-end
            set(saveActiveSlice({ compareIds: [...current.slice(1), productId] }));
            return { ok: true, added: true, rotated: true };
          }
          set(saveActiveSlice({ compareIds: [...current, productId] }));
          return { ok: true, added: true };
        },

        removeCompare: (productId) =>
          set(
            saveActiveSlice({
              compareIds: get().compareIds.filter((id) => id !== productId),
            })
          ),

        clearCompare: () => set(saveActiveSlice({ compareIds: [] })),

        recordRecentView: (productId) => {
          if (!productId) return;
          const next = [productId, ...get().recentIds.filter((id) => id !== productId)].slice(
            0,
            8
          );
          set(saveActiveSlice({ recentIds: next }));
        },

        /**
         * Isolates preferences, saved wishlist, compare tray, and recent history per account.
         * Never carries logged-out guest items into an authenticated account.
         */
        switchOwner: (userId, sessionUser = null) => {
          const nextKey = userId || GUEST_KEY;
          const buckets = { ...(get().byOwner || {}) };
          const base = buckets[nextKey] || EMPTY_PREFS_BUCKET();
          const remote = sessionUser?.user_metadata?.kova_prefs;

          const resolvedSlice = {
            prefs:
              remote && typeof remote === 'object'
                ? { ...DEFAULT_USER_PREFS, ...(base.prefs || {}), ...(remote.prefs || {}) }
                : { ...DEFAULT_USER_PREFS, ...(base.prefs || {}) },
            savedIds: Array.isArray(remote?.savedIds)
              ? remote.savedIds.slice(0, 60)
              : Array.isArray(base.savedIds)
              ? base.savedIds
              : [],
            compareIds: Array.isArray(base.compareIds) ? base.compareIds : [],
            recentIds: Array.isArray(base.recentIds) ? base.recentIds : [],
          };

          buckets[nextKey] = resolvedSlice;
          set({
            ownerKey: nextKey,
            byOwner: buckets,
            ...resolvedSlice,
          });
        },

        hydrateFromSessionUser: (sessionUser) => {
          if (!sessionUser?.id) return;
          get().switchOwner(sessionUser.id, sessionUser);
        },

        resetOnSignOut: () => {
          if (syncTimer) clearTimeout(syncTimer);
          const buckets = { ...(get().byOwner || {}) };
          const guestClean = EMPTY_PREFS_BUCKET();
          buckets[GUEST_KEY] = guestClean;
          set({
            ownerKey: GUEST_KEY,
            byOwner: buckets,
            ...guestClean,
          });
        },
      };
    },
    {
      name: 'kova-user-prefs',
      version: 2,
      migrate: () => ({
        ownerKey: GUEST_KEY,
        byOwner: { [GUEST_KEY]: EMPTY_PREFS_BUCKET() },
        ...EMPTY_PREFS_BUCKET(),
      }),
      partialize: (state) => ({
        ownerKey: state.ownerKey,
        byOwner: state.byOwner,
        prefs: state.prefs,
        savedIds: state.savedIds,
        compareIds: state.compareIds,
        recentIds: state.recentIds,
      }),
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
