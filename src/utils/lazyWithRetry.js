import { lazy } from 'react';

const RELOAD_GUARD_KEY = 'kova_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 10000;

export function isChunkLoadError(err) {
  const msg = String(err?.message || err || '');
  return (
    err?.name === 'ChunkLoadError' ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Loading chunk [\w-]+ failed/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /Unable to preload CSS/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg)
  );
}

export function triggerSingleReload() {
  if (typeof window === 'undefined') return false;
  try {
    const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || 0);
    if (Date.now() - last < RELOAD_COOLDOWN_MS) {
      return false;
    }
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
  window.location.reload();
  return true;
}

/**
 * Wraps React.lazy() so if a new Vercel deployment invalidates old chunk hashes
 * while the user's tab is open, clicking any route button auto-reloads cleanly once
 * instead of getting stuck or forcing a manual browser refresh.
 */
export function lazyWithRetry(importer) {
  return lazy(async () => {
    try {
      return await importer();
    } catch (err) {
      if (isChunkLoadError(err) && triggerSingleReload()) {
        // Return a pending promise while the page performs the clean single reload
        return new Promise(() => {});
      }
      throw err;
    }
  });
}
