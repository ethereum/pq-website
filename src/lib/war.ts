// War mode: an Easter egg. Hold W, A and R together, or tap the homepage's headline three times on a
// touch screen, and the page goes to war (a switch in the footer, there while it is on, turns it off): the accent turns red and the headings are stencilled (html[data-war], set before
// first paint by the script in BaseLayout; the colors and type are in src/styles/global.css), and
// as the reader scrolls, blood lands on the page and stays there.
//
// The blood's shapes are cut from a photograph of real spatter (public/war/stain-*.webp, fetched
// only once the mode is on); src/lib/war-splat.ts paints each one for the page, and says where the
// photograph is from. Each lands turned and flipped at random, so the same shape is not seen twice.
// The curved streaks among them are made there too: the photograph has none.
//
// The blood lies on the page itself, behind everything on it: one layer under the content, so text,
// cards and figures stay clean on top of it. Each stain is tied to the line of text it fell behind
// and follows it when the page is laid out again. As it crosses the screen it drifts behind the text,
// slower than the page (CSS, in global.css), so no line stays covered.

import { paintScar, paintStain, streakMask, type Mask, type Raster } from './war-splat';

const KEY = 'pq-war';
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)');

/** The most stains on one page, the most of them that are scars, and how far the reader scrolls between two (px). */
const MOST = 12, MOST_SCARS = 3;
const GAP = [520, 1050] as const;
/** How many shapes there are (public/war/stain-1.webp and on). */
const STAMPS = 6;
/** How far a stain drifts each way from where it fell as it crosses the screen (vh): each its own, for depth. */
const DRIFT = [7, 16] as const;

export const warOn = () => root.dataset.war === 'on';

/** What a stain is, enough to paint it again: a scar, a streak, or a stamp turned (quarter turns) and flipped. */
interface Spec { seed: number; scar: boolean; streak: boolean; stamp: number; turn: number; flip: boolean; size: number; scale: number }
interface Placed extends Spec { el: HTMLElement; anchor: Element; fx: number; fy: number; dark: boolean }
interface Ready { spec: Spec; dark: boolean; image: Raster }

let layer: HTMLElement | null = null;
let placed: Placed[] = [];
let ready: Ready | null = null;
let making = false;
let travelled = 0, nextAt = 0, lastY = 0;
let watch: ResizeObserver | null = null;

const between = (a: number, b: number) => a + (b - a) * Math.random();
const themeDark = () => root.dataset.theme !== 'light';
const idle = () => new Promise<void>((done) => { if (typeof window.requestIdleCallback === 'function') requestIdleCallback(() => done(), { timeout: 1200 }); else window.setTimeout(done, 120); });

const stamps = new Map<number, Promise<HTMLImageElement>>();
function stamp(n: number) {
  let p = stamps.get(n);
  if (!p) {
    p = new Promise<HTMLImageElement>((done, fail) => { const i = new Image(); i.decoding = 'async'; i.onload = () => done(i); i.onerror = fail; i.src = `/war/stain-${n}.webp`; });
    stamps.set(n, p);
  }
  return p;
}

/** A stamp as a shape `px` square, turned and flipped: its red channel is where the stain is, its green how dense. */
function shape(img: HTMLImageElement, px: number, turn: number, flip: boolean): Mask | null {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.translate(px / 2, px / 2); g.rotate(turn * Math.PI / 2); g.scale(flip ? -1 : 1, 1);
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, -px / 2, -px / 2, px, px);
  const d = g.getImageData(0, 0, px, px).data, alpha = new Float32Array(px * px), dense = new Float32Array(px * px);
  for (let i = 0; i < alpha.length; i++) { alpha[i] = d[i * 4] / 255; dense[i] = d[i * 4 + 1] / 255; }
  return { w: px, h: px, alpha, dense };
}

async function paint(s: Spec, dark: boolean): Promise<Raster | null> {
  const px = Math.round(s.size * s.scale);
  if (s.scar) return paintScar(s.seed, px, dark, s.scale);
  const m = s.streak ? streakMask(s.seed, px, s.scale) : shape(await stamp(s.stamp), px, s.turn, s.flip);
  return m && paintStain(m, s.scale, dark);
}

/** The next stain: drops and spatter, or a curved streak; now and then a scar cut into the page. */
function pick(first: boolean): Spec {
  // From small to large (200 to 660px across), a little more often small than large.
  const size = Math.round(Math.min(200 + 460 * Math.random() ** 1.25, innerWidth * 0.96));
  const scars = placed.filter((p) => p.scar).length;
  return {
    seed: (Math.random() * 2 ** 31) | 0, scar: !first && scars < MOST_SCARS && Math.random() < 0.14, streak: Math.random() < 0.3,
    stamp: 1 + Math.floor(Math.random() * STAMPS), turn: Math.floor(Math.random() * 4), flip: Math.random() < 0.5,
    size, scale: Math.min(2, devicePixelRatio || 1, 760 / size),
  };
}

/** Paints the next stain ahead of time, while the page is idle, so it lands the moment it is due. */
async function make(first = false): Promise<Ready | null> {
  const spec = pick(first), dark = themeDark();
  try { const image = await paint(spec, dark); return image && { spec, dark, image }; } catch { return null; }
}
async function queue() {
  if (ready || making || placed.length >= MOST) return;
  making = true;
  await idle();
  const r = warOn() ? await make() : null;
  making = false;
  if (layer && !ready) ready = r;
}

function show(el: HTMLElement, image: Raster, scale: number) {
  const c = document.createElement('canvas');
  c.width = image.w; c.height = image.h;
  c.style.width = `${image.w / scale}px`; c.style.height = `${image.h / scale}px`;
  c.getContext('2d')?.putImageData(new ImageData(image.data as Uint8ClampedArray<ArrayBuffer>, image.w, image.h), 0, 0);
  el.replaceChildren(c);
}

function place(p: Placed) {
  const r = p.anchor.getBoundingClientRect();
  p.el.style.left = `${r.left + scrollX + r.width * p.fx - p.size / 2}px`;
  p.el.style.top = `${r.top + scrollY + r.height * p.fy - p.size / 2}px`;
}

/** Whether an element sits on a filled surface (a card, a band): blood behind that would not be seen. */
function covered(el: Element): boolean {
  for (let e: Element | null = el; e && e !== document.body; e = e.parentElement) {
    const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
    if (m && m.length >= 3 && Number(m[3] ?? 1) > 0.5) return true;
  }
  return false;
}

/** A line of text in view to land on: a random one on the open page, clear of the stains already down. */
function target(size: number) {
  const scope = document.querySelector('main') ?? document.body;
  const els = [...scope.querySelectorAll<HTMLElement>('h1, h2, h3, h4, p, li, dt, .font-serif')].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 40 && r.height > 8 && r.bottom > innerHeight * 0.12 && r.top < innerHeight * 0.88 && e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false;
  });
  for (let tries = 0; tries < 8 && els.length; tries++) {
    const el = els[Math.floor(Math.random() * els.length)];
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = [...range.getClientRects()].filter((r) => r.width > 20 && r.bottom > innerHeight * 0.1 && r.top < innerHeight * 0.9);
    if (!lines.length || covered(el)) continue;
    const line = lines[Math.floor(Math.random() * lines.length)];
    const x = line.left + line.width * between(0.1, 0.9), y = line.top + line.height * between(0.2, 0.8);
    const dx = x + scrollX, dy = y + scrollY;
    if (placed.some((p) => { const r = p.el.getBoundingClientRect(); return Math.hypot(r.left + scrollX + p.size / 2 - dx, r.top + scrollY + p.size / 2 - dy) < (p.size + size) * 0.3; })) continue;
    const box = el.getBoundingClientRect();
    return { el, fx: (x - box.left) / box.width, fy: (y - box.top) / box.height };
  }
  return null;
}

async function land(first = false) {
  if (!layer || placed.length >= MOST) return;
  let r = ready;
  ready = null;
  r ??= await make(first);
  if (!layer || !r) return;
  // Painted for the other theme, which has changed since: painted again for this one.
  if (themeDark() !== r.dark) { const image = await paint(r.spec, themeDark()); if (!image || !layer) return; r = { spec: r.spec, dark: themeDark(), image }; }
  const t = target(r.spec.size);
  if (!t) { ready ??= r; return; }
  const el = document.createElement('div');
  el.className = 'war-splat';
  if (still.matches) el.style.animation = 'none';
  el.style.setProperty('--war-drift', `${between(DRIFT[0], DRIFT[1]).toFixed(1)}vh`);
  show(el, r.image, r.spec.scale);
  const p: Placed = { ...r.spec, el, anchor: t.el, fx: t.fx, fy: t.fy, dark: r.dark };
  place(p);
  layer.append(el);
  placed.push(p);
  queue();
}

function onScroll() {
  const y = scrollY;
  travelled += Math.abs(y - lastY);
  lastY = y;
  if (travelled < nextAt) return;
  travelled = 0;
  nextAt = between(GAP[0], GAP[1]);
  land();
}

function fit() {
  if (!layer) return;
  layer.style.height = `${document.body.scrollHeight}px`;
  placed.forEach(place);
}

/** The theme changed: each stain is painted again for the page's new color, one after another. */
async function repaint() {
  ready = null;
  const dark = themeDark();
  for (const p of [...placed]) {
    if (!layer || themeDark() !== dark) return;
    if (!p.el.isConnected || p.dark === dark) continue;
    const image = await paint(p, dark).catch(() => null);
    if (!image || !layer) continue;
    p.dark = dark;
    p.el.style.animation = 'none';
    show(p.el, image, p.scale);
    await idle();
  }
  queue();
}

/** Pages that keep clean of blood and scars: the FAQ, which is there to be read. The colors and the
 *  headings still change. */
const CLEAN = '#faq-list';

function start(first: boolean) {
  if (layer || document.querySelector(CLEAN)) return;
  layer = document.createElement('div');
  layer.className = 'war-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  lastY = scrollY; travelled = 0; nextAt = between(GAP[0], GAP[1]) * 0.6;
  fit();
  watch = new ResizeObserver(fit);
  watch.observe(document.body);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('themechange', repaint);
  // Turned on by the reader, here and now: the first one lands at once.
  if (first) land(true); else queue();
}

function stop() {
  removeEventListener('scroll', onScroll);
  removeEventListener('themechange', repaint);
  watch?.disconnect(); watch = null;
  layer?.remove();
  layer = null; placed = []; ready = null;
}

function mark() {
  const on = String(warOn());
  document.querySelectorAll<HTMLElement>('[data-war-toggle]').forEach((b) => b.setAttribute('aria-checked', on));
}

export function setWar(on: boolean) {
  try { if (on) localStorage.setItem(KEY, 'on'); else localStorage.removeItem(KEY); } catch { /* private mode: it lasts for this page */ }
  if (on === warOn()) return;
  // Nothing fades while the colors change, as when the theme does.
  root.classList.add('theme-switching');
  if (on) root.dataset.war = 'on'; else delete root.dataset.war;
  mark();
  if (on) start(true); else stop();
  // The canvases that paint with the page's colors paint again; what measures the headings measures again.
  window.dispatchEvent(new Event('themechange'));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
  const again = () => window.dispatchEvent(new Event('resize'));
  if (on && document.fonts?.load) document.fonts.load("800 32px 'Big Shoulders Stencil'").then(again, again); else again();
}

// W, A and R held together turn it on, and off again. Not while typing, and once for each press.
const held = new Set<string>();
let fired = false;
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) { held.clear(); return; }
  if (e.code !== 'KeyW' && e.code !== 'KeyA' && e.code !== 'KeyR') return;
  held.add(e.code);
  if (held.size === 3 && !fired) { fired = true; setWar(!warOn()); }
});
addEventListener('keyup', (e) => { held.delete(e.code); if (held.size < 3) fired = false; });
addEventListener('blur', () => { held.clear(); fired = false; });

// On a touch screen, where no keys can be held: three quick taps on the homepage's headline. A finger
// that scrolls ends in pointercancel, not pointerup, so only taps are counted.
const TAP_GAP = 500;
let taps = 0, lastTap = 0;
document.querySelector<HTMLElement>('.hero-title')?.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'touch') return;
  taps = e.timeStamp - lastTap < TAP_GAP ? taps + 1 : 1;
  lastTap = e.timeStamp;
  if (taps === 3) { taps = 0; setWar(!warOn()); }
});

document.querySelectorAll<HTMLElement>('[data-war-toggle]').forEach((b) => b.addEventListener('click', () => setWar(!warOn())));
// Another tab turned it on or off.
addEventListener('storage', (e) => { if (e.key === KEY) setWar(e.newValue === 'on'); });

mark();
if (warOn()) start(false);
