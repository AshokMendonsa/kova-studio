const DEFAULT_INTENT_KEY = 'kova_pending_stripe_intent';
const DEFAULT_SESSION_KEY = 'kova_pending_stripe_checkout';

export function saveStripeDraft(draft, { intentId = '', sessionId = '' } = {}) {
  if (!draft) return;
  try {
    const serialized = JSON.stringify({
      ...draft,
      _saved_at: Date.now(),
    });
    const keys = new Set();
    if (intentId) {
      keys.add(`${DEFAULT_INTENT_KEY}:${intentId}`);
      keys.add(DEFAULT_INTENT_KEY);
    } else if (sessionId) {
      keys.add(`${DEFAULT_SESSION_KEY}:${sessionId}`);
      keys.add(DEFAULT_SESSION_KEY);
    } else {
      keys.add(DEFAULT_INTENT_KEY);
    }
    keys.forEach((k) => {
      try {
        sessionStorage.setItem(k, serialized);
      } catch {
        // ignore sessionStorage errors
      }
      try {
        localStorage.setItem(k, serialized);
      } catch {
        // ignore localStorage errors
      }
    });
  } catch {
    // ignore serialization failure
  }
}

export function loadStripeDraft({ intentId = '', sessionId = '' } = {}) {
  const candidates = [];
  if (intentId) {
    candidates.push(`${DEFAULT_INTENT_KEY}:${intentId}`, DEFAULT_INTENT_KEY);
  } else if (sessionId) {
    candidates.push(`${DEFAULT_SESSION_KEY}:${sessionId}`, DEFAULT_SESSION_KEY);
  } else {
    candidates.push(DEFAULT_INTENT_KEY, DEFAULT_SESSION_KEY);
  }

  for (const store of [sessionStorage, localStorage]) {
    for (const key of candidates) {
      try {
        const raw = store.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      } catch {
        // ignore parse errors
      }
    }
  }
  return null;
}

export function clearStripeDraft({ intentId = '', sessionId = '' } = {}) {
  const candidates = [];
  if (intentId) {
    candidates.push(`${DEFAULT_INTENT_KEY}:${intentId}`, DEFAULT_INTENT_KEY);
  }
  if (sessionId) {
    candidates.push(`${DEFAULT_SESSION_KEY}:${sessionId}`, DEFAULT_SESSION_KEY);
  }
  if (!intentId && !sessionId) {
    candidates.push(DEFAULT_INTENT_KEY, DEFAULT_SESSION_KEY);
  }
  for (const store of [sessionStorage, localStorage]) {
    for (const key of candidates) {
      try {
        store.removeItem(key);
      } catch {
        // ignore removal errors
      }
    }
  }
}
