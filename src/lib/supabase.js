import { createClient } from '@supabase/supabase-js';

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
export const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;

let cachedProviders = null;
let cachedAt = 0;

export async function getEnabledOAuthProviders(force = false) {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    return { checked: false, external: {} };
  }
  if (!force && cachedProviders && Date.now() - cachedAt < 30000) {
    return cachedProviders;
  }
  try {
    const resp = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/settings`, {
      headers: { apikey: supabaseAnonKey },
    });
    if (!resp.ok) return { checked: false, external: {} };
    const json = await resp.json();
    cachedProviders = { checked: true, external: json?.external || {} };
    cachedAt = Date.now();
    return cachedProviders;
  } catch {
    return { checked: false, external: {} };
  }
}
