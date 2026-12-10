// @ts-nocheck
// leanVM: shared helpers and the running example used by several figures.
// Ported from the author's draft. Colour names ('blue', 'orange', …) resolve through the page's ink
// (setInk in figures-1.ts), so meaning is carried by line treatment, not hue.
import { $, $$, tok, css, reducedMotion, redrawers, redrawAll, canvasFig, loop, stepper, range, draggable, typeset, ease, clamp01, rgb, mix, paintColor, paintFill, Scene, many, to, fadeIn, fadeOut, create, uncreate, indicate, set, lagged, partialPath, arrowHead, stroke, Dot, Line, Arrow, Circle, Arc, Path, Graph, Rect, Text, Tex, texWidth, texRow, Axes, Shape, plateText, INK, setInk, DASH, fillStyle, onFill, tex2text } from '../../../lib/explainer-runtime';
/* ================= leanVM lesson: shared helpers ================= */
// Toy field GF(16) = F2[x]/(x^4+x+1). Elements are 0..15, bit i = coefficient of x^i.
const G16 = {
  add: (a, b) => a ^ b,
  mul(a, b) { let r = 0; while (b) { if (b & 1) r ^= a; b >>= 1; a <<= 1; if (a & 16) a ^= 0b10011; } return r; },
  pow(a, n) { let r = 1; for (let i = 0; i < n; i++) r = G16.mul(r, a); return r; },
  inv(a) { for (let b = 1; b < 16; b++) if (G16.mul(a, b) === 1) return b; return 0; },
  log(a) { for (let i = 0; i < 15; i++) if (G16.pow(2, i) === a) return i; return -1; },
};
const hx = v => v.toString(16);
const clmul = (a, b) => { let r = 0; for (let i = 0; b >> i; i++) if (b >> i & 1) r ^= a << i; return r; };

// Pixel scale shared by all scenes: one visual vocabulary at every width.
const U = S => Math.max(.62, Math.min(1, S.w / 780));
const fpx = (S, size) => Math.max(11, size * U(S));
const font = (S, size, fam = 'sans', w = 500) => `${w} ${fpx(S, size)}px ${tok(fam)}`;

// A box with centred text (lines split on \n). x, y = centre, w, h in world units.
// Site ink: square corners, lines at most 1.5px. A meaning name as `stroke` gives the outline its dash,
// as `fill` its treatment (text on an inverted fill switches to the background colour). A thicker `lw`
// (the draft's emphasis) becomes a second outline 3px outside the first.
const Box = p => ({ color: 'fg', fill: 'bg-3', stroke: 'rule', text: '', size: 14, fam: 'mono', weight: 500, lw: 1.5, radius: 0, tc: null, ...p, paint(ctx, s, S) {
  const x = S.X(s.x - s.w / 2), y = S.Y(s.y + s.h / 2), w = s.w * S.sx, h = s.h * S.sy, g = 1 + .12 * (s.glow || 0);
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(g, g);
  ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h);
  if (s.fill) { ctx.fillStyle = paintFill(ctx, s.fill); ctx.fill(); }
  if (s.lw) {
    ctx.lineWidth = Math.min(1.5, s.lw); ctx.strokeStyle = paintColor(s.stroke); ctx.setLineDash(INK[s.stroke]?.dash ?? []); ctx.stroke();
    if (s.lw > 2) { ctx.beginPath(); ctx.rect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  if (s.text !== '') {
    ctx.fillStyle = INK[s.fill]?.fill === 'inverted' ? onFill(s.fill) : paintColor(s.tc || s.color); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(S, s.size, s.fam, s.weight);
    const lines = String(s.text).split('\n'), lh = fpx(S, s.size) * 1.2;
    if (INK[s.fill]?.fill === 'dots') {   // text over the dot-grid sits on a small background plate
      const tc = ctx.fillStyle; ctx.fillStyle = paintColor('bg');
      lines.forEach((t, i) => { const tw = ctx.measureText(t).width; ctx.fillRect(-tw / 2 - 3, (i - (lines.length - 1) / 2) * lh - lh / 2, tw + 6, lh); });
      ctx.fillStyle = tc;
    }
    lines.forEach((t, i) => ctx.fillText(t, 0, (i - (lines.length - 1) / 2) * lh));
  }
  ctx.restore();
} });
// Scaled text label.
const T = p => ({ color: 'fg', text: '', size: 14, fam: 'sans', weight: 500, align: 'center', base: 'middle', dx: 0, dy: 0, plate: false, ...p, paint(ctx, s, S) {
  ctx.fillStyle = paintColor(s.color); ctx.textAlign = s.align; ctx.textBaseline = s.base;
  ctx.font = font(S, s.size, s.fam, s.weight);
  const lines = String(s.fmt ? s.fmt(s.value) : s.text).split('\n'), lh = fpx(S, s.size) * 1.25;
  lines.forEach((t, i) => {
    const X = S.X(s.x) + s.dx * U(S), Y = S.Y(s.y) + s.dy * U(S) + (i - (lines.length - 1) / 2) * lh;
    if (s.plate) plateText(ctx, t, X, Y, s.align); else ctx.fillText(t, X, Y);
  });
} });
// A straight or bent arrow in world units; bend > 0 curves to the left of the direction of travel.
const Arr = p => ({ color: 'muted', width: 2, draw: 1, bend: 0, head: true, dash: null, ...p, paint(ctx, s, S) {
  const x1 = S.X(s.x1), y1 = S.Y(s.y1), x2 = S.X(s.x2), y2 = S.Y(s.y2);
  const mx = (x1 + x2) / 2 - (y2 - y1) * s.bend, my = (y1 + y2) / 2 + (x2 - x1) * s.bend;
  const N = 24, pts = [];
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([(1 - t) ** 2 * x1 + 2 * t * (1 - t) * mx + t * t * x2, (1 - t) ** 2 * y1 + 2 * t * (1 - t) * my + t * t * y2]); }
  ctx.strokeStyle = ctx.fillStyle = paintColor(s.color); ctx.lineWidth = Math.min(1.5, s.width) + 1.2 * (s.glow || 0); ctx.lineCap = 'butt';
  const dash = s.dash ?? INK[s.color]?.dash; if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); partialPath(ctx, pts, s.draw); ctx.stroke(); ctx.setLineDash([]);
  if (s.head && s.draw > .9) { const k = Math.round(N * s.draw); const a = pts[Math.max(0, k - 2)], b = pts[k]; arrowHead(ctx, a[0], a[1], b[0], b[1], 7 + s.width * 1.5); }
} });
// n bits of v as squares, most significant on the left. x = left edge, y = centre, cw = cell width (world).
// One ink: a 1-bit is an inverted (solid) square, a 0-bit an outlined one. A highlighted bit gets a second
// outline 3px outside it in the highlight's line treatment (dashed for the challenge/attention mark);
// when the highlight means "cancels" (red, cheat/error) the bit is also struck through.
const Bits = p => ({ v: 0, n: 4, cw: 1, ch: 1, color: 'blue', hi: 0, hiColor: 'yellow', ...p, paint(ctx, s, S) {
  const v = Math.round(s.v);
  for (let i = 0; i < s.n; i++) {
    const bit = s.n - 1 - i, on = v >> bit & 1, x = S.X(s.x + i * s.cw), y = S.Y(s.y + s.ch / 2), w = s.cw * S.sx - 3, h = s.ch * S.sy;
    ctx.beginPath(); ctx.rect(x, y, w, h);
    if (on) { ctx.fillStyle = paintColor('fg'); ctx.fill(); }
    ctx.lineWidth = 1; ctx.strokeStyle = paintColor(on ? 'fg' : 'muted'); ctx.stroke();
    if (s.digits) { ctx.fillStyle = paintColor(on ? 'bg' : 'muted'); ctx.font = font(S, 13, 'mono'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(on, x + w / 2, y + h / 2); }
    if (s.hi >> bit & 1) {
      ctx.save(); ctx.lineWidth = 1.5; ctx.strokeStyle = paintColor('fg'); ctx.setLineDash(INK[s.hiColor]?.dash ?? []);
      ctx.strokeRect(x - 3, y - 3, w + 6, h + 6); ctx.setLineDash([]);
      if (s.hiColor === 'red') { ctx.beginPath(); ctx.moveTo(x - 3, y + h + 3); ctx.lineTo(x + w + 3, y - 3); ctx.stroke(); }
      ctx.restore();
    }
  }
  if ((s.glow || 0) > .01) {
    ctx.save(); ctx.globalAlpha *= s.glow; ctx.lineWidth = 1.5; ctx.strokeStyle = paintColor('fg');
    ctx.strokeRect(S.X(s.x) - 6, S.Y(s.y + s.ch / 2) - 6, s.n * s.cw * S.sx + 9, s.ch * S.sy + 12); ctx.restore();
  }
} });
// A bus tuple chip: [sep | f1 | f2 | ...], centred at x,y; kind 'push' (green) or 'pull' (orange).
// One ink: the first field (the conversation label) carries the kind's fill, inverted for a push and the
// dot-grid for a pull; a bad tuple (cheat) gets the dashed outline. Square corners, 1.5px lines.
const Chip = p => ({ fields: [], kind: 'push', cw: 3, h: 1.6, size: 13, ...p, paint(ctx, s, S) {
  const col = s.kind === 'push' ? 'green' : s.kind === 'pull' ? 'orange' : s.kind;
  const n = s.fields.length, W = n * s.cw, x0 = s.x - W / 2, g = 1 + .1 * (s.glow || 0);
  ctx.save(); ctx.translate(S.X(s.x), S.Y(s.y)); ctx.scale(g, g); ctx.translate(-S.X(s.x), -S.Y(s.y));
  const top = S.Y(s.y + s.h / 2), H = s.h * S.sy;
  ctx.fillStyle = paintColor('bg'); ctx.fillRect(S.X(x0), top, W * S.sx, H);
  if (n) { ctx.fillStyle = fillStyle(ctx, col); ctx.fillRect(S.X(x0), top, s.cw * S.sx, H); }
  ctx.beginPath(); ctx.rect(S.X(x0), top, W * S.sx, H);
  ctx.lineWidth = 1.5; ctx.strokeStyle = paintColor('fg'); ctx.setLineDash(s.bad ? INK.red?.dash ?? [] : []); ctx.stroke(); ctx.setLineDash([]);
  ctx.font = font(S, s.size, 'mono'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  s.fields.forEach((f, i) => {
    if (i) { ctx.beginPath(); ctx.moveTo(S.X(x0 + i * s.cw), S.Y(s.y + s.h / 2) + 3); ctx.lineTo(S.X(x0 + i * s.cw), S.Y(s.y - s.h / 2) - 3); ctx.lineWidth = 1; ctx.strokeStyle = paintColor('rule'); ctx.stroke(); }
    const [txt, c] = Array.isArray(f) ? f : [f, i === 0 ? 'muted' : 'fg'];
    const tx = S.X(x0 + (i + .5) * s.cw), ty = S.Y(s.y);
    if (i === 0) { ctx.fillStyle = INK[col]?.fill === 'inverted' ? onFill(col) : paintColor('fg'); if (INK[col]?.fill === 'dots') { ctx.save(); ctx.fillStyle = paintColor('bg'); const tw = ctx.measureText(txt).width; ctx.fillRect(tx - tw / 2 - 2, ty - fpx(S, s.size) / 2 - 1, tw + 4, fpx(S, s.size) + 2); ctx.restore(); ctx.fillStyle = paintColor('fg'); } }
    else ctx.fillStyle = paintColor(c);
    ctx.fillText(txt, tx, ty);
  });
  ctx.restore();
} });
// Superscript helper for labels: g^3 -> g³ (canvas text cannot typeset).
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', 'n': 'ⁿ', 'i': 'ⁱ', 'k': 'ᵏ', 't': 'ᵗ' };
const gp = (e, base = 'g') => base + String(e).split('').map(c => SUP[c] ?? c).join('');
// Make the canvas of a scene respond to a click on a world-rectangle list: [{x,y,w,h,id}] -> cb(id).
function hitBoxes(sc, boxes, cb) {
  sc.canvas.addEventListener('click', e => {
    const r = sc.canvas.getBoundingClientRect(), [x, y] = sc.toWorld(e.clientX - r.left, e.clientY - r.top);
    const b = boxes().find(b => Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2);
    if (b) cb(b.id);
  });
}
// Deterministic PRNG.
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ===== shared: the running example ===== */
const RUN = {
  prog: [['SET_CONSTANT', '[g², 6, 0]'], ['MUL_NATIVE', '[g³, g², g⁰]'], ['XOR', '[g³, g¹, g⁴]'], ['exit', '']],
  mem: ['a', 'd', '6', '3', 'e', '', '', ''],
};
// Memory strip of 8 cells: returns {cells, vals, labels, pos(i)}.
function memStrip(sc, { x0, y0, cw, ch, perRow = 8, gapY = 0, show = [], tagp = 'm' }) {
  const pos = i => [x0 + (i % perRow) * cw + cw / 2, y0 - Math.floor(i / perRow) * (ch + gapY)];
  const cells = [], vals = [], labels = [];
  for (let i = 0; i < 8; i++) {
    const [x, y] = pos(i);
    cells.push(sc.add(Box({ x, y, w: cw - .8, h: ch, fill: 'bg-3', stroke: 'rule', tag: tagp + i })));
    labels.push(sc.add(T({ x, y: y + ch / 2 + 1.6, text: gp(i), size: 12, color: 'muted', tag: tagp + i })));
    const meaning = i < 2 ? 'teal' : i === 3 ? 'purple' : 'blue';
    // One ink: the value's meaning (public input dotted, hint dotted over the dot-grid) is drawn as an inner
    // frame that appears with the value.
    if (meaning !== 'blue') sc.add(Shape({ tag: tagp + i, paint(ctx, s, S) {
      const o = S.cur?.get(vals[i])?.opacity ?? 0; if (o <= .01) return;
      const X0 = S.X(x - (cw - .8) / 2) + 3, Y0 = S.Y(y + ch / 2) + 3, W = (cw - .8) * S.sx - 6, H = ch * S.sy - 6;
      ctx.save(); ctx.globalAlpha *= o;
      if (INK[meaning]?.fill === 'dots') { ctx.fillStyle = fillStyle(ctx, meaning); ctx.fillRect(X0, Y0, W, H); ctx.fillStyle = paintColor('bg'); ctx.fillRect(X0 + W / 2 - 9, Y0 + H / 2 - 10, 18, 20); }
      ctx.strokeStyle = paintColor('fg'); ctx.lineWidth = 1; ctx.setLineDash(INK[meaning]?.dash ?? []); ctx.strokeRect(X0, Y0, W, H);
      ctx.restore();
    } }));
    vals.push(sc.add(T({ x, y, text: RUN.mem[i] || '·', fam: 'mono', size: 18, color: meaning, opacity: show.includes(i) ? 1 : 0, tag: tagp + i })));
  }
  return { cells, vals, labels, pos };
}


export { G16, hx, clmul, U, fpx, font, Box, T, Arr, Bits, Chip, SUP, gp, hitBoxes, mulberry32, RUN, memStrip };
