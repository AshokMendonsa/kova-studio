/**
 * Builds Supabase Admin/Service headers supporting both legacy service_role JWTs (eyJ...)
 * and new Supabase Secret API keys (sb_secret_...), avoiding JWT parse errors on PostgREST.
 */
export function buildSupabaseServiceHeaders(serviceKey, extra = {}) {
  const key = String(serviceKey || '').trim();
  const headers = {
    apikey: key,
    'Content-Type': 'application/json',
    ...extra,
  };
  if (key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}
