// What this browser remembers about the update emails, so the sign-up prompts don't ask twice: one
// localStorage entry, never sent anywhere. 'subscribed' is set by any sign-up form once its request is
// accepted; 'closed' is set by the corner prompt's close button and lapses after CLOSED_DAYS. The
// inline script in SubscribeEnd.astro reads the same key, so keep the two in step.

export const NL_KEY = 'pq-nl';
export const CLOSED_DAYS = 90;
const DAY_MS = 86_400_000;

type Saved = { s: 'subscribed' | 'closed'; t: number };

export function nlState(now = Date.now()): 'subscribed' | 'closed' | null {
  try {
    const v = JSON.parse(localStorage.getItem(NL_KEY) ?? 'null') as Saved | null;
    if (v?.s === 'subscribed') return 'subscribed';
    if (v?.s === 'closed' && now - v.t < CLOSED_DAYS * DAY_MS) return 'closed';
  } catch { /* private mode or a broken entry: ask */ }
  return null;
}

export function setNlState(s: Saved['s']) {
  try { localStorage.setItem(NL_KEY, JSON.stringify({ s, t: Date.now() })); } catch { /* private mode: it lasts for this page */ }
}
