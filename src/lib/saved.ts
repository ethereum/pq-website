// Saved briefs, kept in this browser only.
const KEY = 'mission-pqai-saved-v1';
export const SAVED_EVENT = 'pqai:saved';

export function getSaved(valid?: (id: string) => boolean): Set<string> {
  try {
    const ids: string[] = JSON.parse(localStorage.getItem(KEY) || '[]');
    return new Set(valid ? ids.filter(valid) : ids);
  } catch {
    return new Set();
  }
}

export function toggleSaved(id: string): boolean {
  const saved = getSaved();
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...saved]));
  } catch {
    /* storage blocked: the change lasts for this page only */
  }
  document.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: { id, saved: saved.has(id) } }));
  return saved.has(id);
}

let toastTimer: number | undefined;
export function toast(message: string) {
  const el = document.getElementById('pqToast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.hidden = true), 2200);
}
