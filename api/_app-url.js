const LOCAL_HOST_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

export function normalizeBaseUrl(raw) {
  const val = String(raw || '').trim().replace(/\/+$/, '');
  if (!val) return '';
  if (!/^https?:\/\/[^/\s]+/i.test(val)) return '';
  return val;
}

export function isLocalUrl(raw) {
  const normalized = normalizeBaseUrl(raw);
  return Boolean(normalized && LOCAL_HOST_RE.test(normalized));
}

/**
 * Resolves the canonical public application URL from server env or request headers.
 * Prefers APP_URL / VITE_APP_URL for production workflows (emails, links, callbacks),
 * preserving localhost origins only when developing locally.
 */
export function getServerAppUrl(env = process.env, req = null) {
  const configured =
    normalizeBaseUrl(env.APP_URL) || normalizeBaseUrl(env.VITE_APP_URL);

  const reqOrigin = req?.headers?.origin
    ? normalizeBaseUrl(req.headers.origin)
    : req?.headers?.host
    ? normalizeBaseUrl(
        `${req.headers['x-forwarded-proto'] || (req.headers.host.includes('localhost') ? 'http' : 'https')}://${req.headers.host}`
      )
    : '';

  // Allow localhost exclusively during local development requests
  if (reqOrigin && isLocalUrl(reqOrigin) && (!configured || isLocalUrl(configured) || env.NODE_ENV !== 'production')) {
    return reqOrigin;
  }

  if (configured && !isLocalUrl(configured)) {
    return configured;
  }

  if (reqOrigin && !isLocalUrl(reqOrigin)) {
    return reqOrigin;
  }

  return configured || reqOrigin || 'https://kova-studio-opal.vercel.app';
}

export function buildServerAppUrl(path = '/', env = process.env, req = null) {
  const base = getServerAppUrl(env, req);
  const cleanPath = String(path || '/').startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}`;
}
