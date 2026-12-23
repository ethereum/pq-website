// The arcade's shortcuts: typing G twice, anywhere on the site, goes to /arcade/ (src/pages/arcade.astro),
// where the games are; so do three quick taps on the homepage's timeline on a touch screen, where
// there are no keys. On a translated page they go to that language's arcade.

// G, then G again within half a second. Not while typing, not with a modifier, and not over an open dialog.
const GAP = 500;
let last = -1e9;
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
addEventListener('keydown', (e) => {
  if (e.code !== 'KeyG' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || typing(e.target) || document.querySelector('dialog[open]')) { last = -1e9; return; }
  if (e.timeStamp - last >= GAP) { last = e.timeStamp; return; }
  last = -1e9;
  go();
});
function go() {
  // A translated page lives under its language's code (/zh/, /es/): the arcade is beside it.
  const lang = /^\/([a-z]{2})\//.exec(location.pathname), home = lang && !document.documentElement.lang.startsWith('en') ? `/${lang[1]}` : '';
  if (location.pathname !== `${home}/arcade/`) location.assign(`${home}/arcade/`);
}

// Three taps on the homepage's timeline. A finger that scrolls ends in pointercancel, not pointerup,
// so only taps are counted.
let taps = 0, lastTap = 0;
document.querySelector<HTMLElement>('.hero-progress')?.addEventListener('pointerup', (e) => {
  // (A tap on one of the timeline's links follows the link: it is not counted.)
  if (e.pointerType !== 'touch' || (e.target instanceof Element && e.target.closest('a'))) return;
  taps = e.timeStamp - lastTap < GAP ? taps + 1 : 1;
  lastTap = e.timeStamp;
  if (taps === 3) { taps = 0; go(); }
});

// (A module, so its names are its own.)
export {};
