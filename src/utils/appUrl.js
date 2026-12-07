const LOCAL_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

export function normalizeAppOrigin(raw) {
  const val = String(raw || '').trim().replace(/\/+$/, '');
  if (!val) return '';
  if (!/^https?:\/\/[^/\s]+/i.test(val)) return '';
  return val;
}

/**
 * Returns the canonical public application URL.
 * Uses VITE_APP_URL in production builds/deployments and preserves localhost only during local dev.
 */
export function getAppUrl() {
  const envUrl = normalizeAppOrigin(import.meta.env?.VITE_APP_URL);
  const browserOrigin =
    typeof window !== 'undefined' ? normalizeAppOrigin(window.location.origin) : '';

  if (import.meta.env?.DEV && browserOrigin && LOCAL_ORIGIN_RE.test(browserOrigin)) {
    return browserOrigin;
  }

  if (envUrl && !LOCAL_ORIGIN_RE.test(envUrl)) {
    return envUrl;
  }

  return browserOrigin || envUrl || 'https://kova-studio-opal.vercel.app';
}

export function buildAppUrl(path = '/') {
  const base = getAppUrl();
  const cleanPath = String(path || '/').startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}`;
}
