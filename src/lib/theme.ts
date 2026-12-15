// The theme. The reader's choice is system (the default), light or dark; html[data-theme] is what
// that comes to ("light" or "dark") and html[data-theme-pref] the choice itself. Both are set before
// first paint by the inline script in BaseLayout; this module keeps them afterwards: it follows the
// system while the choice is system, stores a choice, and tells the page when the colors change
// (a `themechange` event on window, for the canvases that paint with the page's colors).

export type ThemePref = 'system' | 'light' | 'dark';

const THEME_KEY = 'pq-theme';
const root = document.documentElement;
const system = matchMedia('(prefers-color-scheme: light)');

const stored = () => { try { return localStorage.getItem(THEME_KEY); } catch { return null; } };
const store = (value: string | null) => {
  try { if (value === null) localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, value); } catch { /* private mode: the choice lasts for this page */ }
};

export const themePref = (): ThemePref => (root.dataset.themePref === 'light' || root.dataset.themePref === 'dark' ? root.dataset.themePref : 'system');

/** The switch (a button with data-theme-cycle) says which choice is on. */
function mark() {
  const pref = themePref();
  // The label in the page's language (src/lib/ui-text.ts, read with the page global pqUi).
  const label = pqUi(pref === 'light' ? 'themeLight' : pref === 'dark' ? 'themeDark' : 'themeSystem');
  document.querySelectorAll<HTMLElement>('[data-theme-cycle]').forEach((b) => b.setAttribute('aria-label', label));
}

/** The browser's own chrome (the address bar on a phone) takes the page's color. */
function chrome() {
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}

function apply(pref: ThemePref) {
  const theme = pref === 'system' ? (system.matches ? 'light' : 'dark') : pref;
  const changed = root.dataset.theme !== theme;
  // Nothing fades while the colors change: each component has its own timings, and they would not agree.
  if (changed) root.classList.add('theme-switching');
  root.dataset.themePref = pref;
  root.dataset.theme = theme;
  mark();
  chrome();
  if (!changed) return;
  window.dispatchEvent(new Event('themechange'));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
}

export function setThemePref(pref: ThemePref) {
  store(pref === 'system' ? null : pref);
  apply(pref);
}

system.addEventListener('change', () => { if (themePref() === 'system') apply('system'); });
// Another tab changed the choice.
addEventListener('storage', (e) => {
  if (e.key !== THEME_KEY) return;
  const p = stored();
  apply(p === 'light' || p === 'dark' ? p : 'system');
});
mark();
chrome();
