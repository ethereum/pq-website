// The arcade's shortcut: typing G twice, anywhere on the site, goes to /arcade/ (src/pages/arcade.astro),
// where the games are. On a translated page it goes to that language's arcade.

// G, then G again within half a second. Not while typing, not with a modifier, and not over an open dialog.
const GAP = 500;
let last = -1e9;
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
addEventListener('keydown', (e) => {
  if (e.code !== 'KeyG' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || typing(e.target) || document.querySelector('dialog[open]')) { last = -1e9; return; }
  if (e.timeStamp - last >= GAP) { last = e.timeStamp; return; }
  last = -1e9;
  // A translated page lives under its language's code (/zh/, /es/): the arcade is beside it.
  const lang = /^\/([a-z]{2})\//.exec(location.pathname), home = lang && !document.documentElement.lang.startsWith('en') ? `/${lang[1]}` : '';
  if (location.pathname !== `${home}/arcade/`) location.assign(`${home}/arcade/`);
});

// (A module, so its names are its own.)
export {};
