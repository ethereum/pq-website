// Quantum Defender: an Easter egg. Hold Q and D together, or tap the homepage's timeline three times
// on a touch screen, and a small game opens over the page
// (src/lib/defender-game.ts, fetched only then): the Ethereum mark at the foot of the screen, moved
// with the arrow keys and fired with space, against the two threats of the homepage's hero: qubits,
// each in two places at once, and AI agents.

let loading = false;
function launch() {
  if (loading) return;
  loading = true;
  import('./defender-game').then((m) => m.openDefender(), () => {}).finally(() => { loading = false; });
}

// Q and D held together open it. Not while typing, and once for each press.
const held = new Set<string>();
let fired = false;
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) { held.clear(); return; }
  if (e.code !== 'KeyQ' && e.code !== 'KeyD') return;
  held.add(e.code);
  if (held.size === 2 && !fired) { fired = true; launch(); }
});
addEventListener('keyup', (e) => { held.delete(e.code); if (held.size < 2) fired = false; });
addEventListener('blur', () => { held.clear(); fired = false; });

// On a touch screen, where no keys can be held: three quick taps on the homepage's timeline. A finger
// that scrolls ends in pointercancel, not pointerup, so only taps are counted.
const TAP_GAP = 500;
let taps = 0, lastTap = 0;
document.querySelector<HTMLElement>('.hero-progress')?.addEventListener('pointerup', (e) => {
  // (A tap on one of the timeline's links follows the link: it is not counted.)
  if (e.pointerType !== 'touch' || (e.target instanceof Element && e.target.closest('a'))) return;
  taps = e.timeStamp - lastTap < TAP_GAP ? taps + 1 : 1;
  lastTap = e.timeStamp;
  if (taps === 3) { taps = 0; launch(); }
});
