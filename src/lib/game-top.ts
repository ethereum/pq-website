// The row of buttons across the top of a game, the same in each: "How to play" on the left; the theme
// switch, the sound and Close on the right. Q-Day's is in its markup (src/components/arcade/TowersGame.astro);
// Relock and Quantum Defender build theirs here. Styles: .gm-top in src/styles/global.css.

import { icon } from './icons';
import { THEME_ICONS } from './theme-icons';
import { setThemePref, themePref, type ThemePref } from './theme';

const ORDER: ThemePref[] = ['system', 'light', 'dark'];

export function gameTop(snd: { mute: boolean; wake(): void; step(n: number): void }) {
  const button = (cls: string, html: string) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; return b; };
  const label = (text: string) => { const s = document.createElement('span'); s.textContent = text; return s.outerHTML; };
  const top = document.createElement('div'), side = document.createElement('div');
  top.className = 'gm-top'; side.className = 'gm-side';
  const how = button('pq-btn quiet', icon('help') + label(pqUi('rlHow')));
  const theme = button('theme-switch', THEME_ICONS.map((o) => `<svg data-theme-icon="${o.id}" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">${o.icon}</svg>`).join(''));
  theme.dataset.themeCycle = '';
  const pref = themePref();
  theme.setAttribute('aria-label', pqUi(pref === 'light' ? 'themeLight' : pref === 'dark' ? 'themeDark' : 'themeSystem'));
  theme.addEventListener('click', () => setThemePref(ORDER[(ORDER.indexOf(themePref()) + 1) % ORDER.length]));
  // Sound: a speaker with waves and "On", or a crossed speaker and "Off".
  const sound = button('pq-btn quiet gm-snd', `<span class="gm-on">${icon('volume-up')}${label(pqUi('soundOn'))}</span><span class="gm-off">${icon('volume-mute')}${label(pqUi('soundOff'))}</span>`);
  sound.setAttribute('aria-label', pqUi('sound'));
  const sync = () => sound.setAttribute('aria-pressed', String(!snd.mute));
  sound.addEventListener('click', () => { snd.mute = !snd.mute; snd.wake(); sync(); if (!snd.mute) snd.step(3); });
  sync();
  const close = button('pq-btn quiet', icon('close') + label(pqUi('close')));
  side.append(theme, sound, close);
  top.append(how, side);
  return { top, how, close };
}
