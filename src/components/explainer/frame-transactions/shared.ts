// @ts-nocheck
// Frame transactions: shared data and helpers used by several figures.
// Ported from the author's draft. Colour names ('blue', 'orange', …) resolve through the page's ink
// (setInk in figures.ts), so meaning is carried by line treatment, not hue.
import { $, $$, tok, css, reducedMotion, redrawers, redrawAll, canvasFig, loop, stepper, range, draggable, typeset, ease, clamp01, rgb, mix, paintColor, paintFill, Scene, many, to, fadeIn, fadeOut, create, uncreate, indicate, set, lagged, partialPath, arrowHead, stroke, Dot, Line, Arrow, Circle, Arc, Path, Graph, Rect, Text, Tex, texWidth, texRow, Axes, Shape, plateText, INK, setInk, DASH, fillStyle, onFill, tex2text } from '../../../lib/explainer-runtime';
/* ================= EIP-8141 page: shared data and helpers ================= */
// keccak-256 (BigInt lanes; only used on a few short inputs)
const keccak256 = (() => {
  const RC = ['1','8082','800000000000808a','8000000080008000','808b','80000001','8000000080008081','8000000000008009','8a','88','80008009','8000000a',
    '8000808b','800000000000008b','8000000000008089','8000000000008003','8000000000008002','8000000000000080','800a','800000008000000a','8000000080008081',
    '8000000000008080','80000001','8000000080008008'].map(h => BigInt('0x' + h));
  const ROT = [[0,36,3,41,18],[1,44,10,45,2],[62,6,43,15,61],[28,55,25,21,56],[27,20,39,8,14]];
  const M = (1n << 64n) - 1n;
  const rol = (x, n) => n ? ((x << BigInt(n)) | (x >> BigInt(64 - n))) & M : x;
  const f = A => {
    for (const rc of RC) {
      const C = [0,1,2,3,4].map(x => A[x][0] ^ A[x][1] ^ A[x][2] ^ A[x][3] ^ A[x][4]);
      const D = [0,1,2,3,4].map(x => C[(x + 4) % 5] ^ rol(C[(x + 1) % 5], 1));
      A = A.map((col, x) => col.map(v => v ^ D[x]));
      const B = [0,1,2,3,4].map(() => [0n,0n,0n,0n,0n]);
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) B[y][(2 * x + 3 * y) % 5] = rol(A[x][y], ROT[x][y]);
      A = B.map((col, x) => col.map((v, y) => v ^ ((~B[(x + 1) % 5][y] & M) & B[(x + 2) % 5][y])));
      A[0][0] ^= rc;
    }
    return A;
  };
  return data => {
    const rate = 136, padLen = rate - (data.length % rate);
    const p = new Uint8Array(data.length + padLen); p.set(data); p[data.length] ^= 1; p[p.length - 1] ^= 0x80;
    let A = [0,1,2,3,4].map(() => [0n,0n,0n,0n,0n]);
    for (let off = 0; off < p.length; off += rate) {
      for (let i = 0; i < rate / 8; i++) {
        let v = 0n; for (let b = 7; b >= 0; b--) v = (v << 8n) | BigInt(p[off + 8 * i + b]);
        A[i % 5][Math.floor(i / 5)] ^= v;
      }
      A = f(A);
    }
    const out = new Uint8Array(32);
    for (let i = 0; i < 4; i++) { let v = A[i % 5][Math.floor(i / 5)]; for (let b = 0; b < 8; b++) { out[8 * i + b] = Number(v & 255n); v >>= 8n; } }
    return out;
  };
})();
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const unhex = h => Uint8Array.from(h.match(/../g) || [], x => parseInt(x, 16));

// RLP with labelled spans: a node is a BigInt/number, a Uint8Array, an array, or { label, color, v }.
function rlpEncode(node) {
  const spans = [];
  const be = n => { n = BigInt(n); const a = []; while (n > 0n) { a.unshift(Number(n & 255n)); n >>= 8n; } return a; };
  const hdr = (L, off) => L < 56 ? [off + L] : (b => [off + 55 + b.length, ...b])(be(L));
  const enc = (x, base) => {
    if (x && x.v !== undefined && !(x instanceof Uint8Array)) {
      const out = enc(x.v, base); spans.push({ label: x.label, color: x.color, start: base, end: base + out.length, key: x.key }); return out;
    }
    if (typeof x === 'number' || typeof x === 'bigint') x = Uint8Array.from(be(x));
    if (x instanceof Uint8Array) return x.length === 1 && x[0] < 0x80 ? [x[0]] : [...hdr(x.length, 0x80), ...x];
    let body = [], h0 = 0;
    const parts = []; let len = 0;
    // headers depend on body length: encode body once with a provisional base, then shift spans
    const mark = spans.length;
    for (const it of x) { const e = enc(it, len); parts.push(e); len += e.length; }
    const h = hdr(len, 0xc0);
    for (let i = mark; i < spans.length; i++) { spans[i].start += base + h.length; spans[i].end += base + h.length; }
    body = parts.flat(); h0 = h.length;
    return [...h, ...body];
  };
  const bytes = Uint8Array.from(enc(node, 0));
  return { bytes, spans };
}

// ---- the running example (values cross-checked against compute.py / values.json) ----
const ALICE = '328809bc894f92807417d2dad6b7c998c1afdac6';
const BOB = '3440326f551b8a7ee198cee35cb5d517f2d296a2';
const SIG = '01741675ee45bf1b8d74f1efb19ed5a43df020451264b5e139c76b3c28a9e4527231447f4bd4d3d4abac4368a0603e2aeca26d52d6d597378d4abf3123d33f7960';
const SIG_HASH = '1c03c4190adf8b4bae5f4c8e1767495e78fd9eea85cb87ecbaad04de806c4967';
const short = h => '0x' + h.slice(0, 4) + '…' + h.slice(-4);
const ETH = 10n ** 18n;

// Build Alice's transaction as an RLP tree. sigField is the raw signature bytes, or a number (its elided length).
function aliceTx({ sigField = unhex(SIG), value = 10n ** 16n } = {}) {
  const L = (label, color, v, key) => ({ label, color, v, key });
  const frame0 = L('frame 0: VERIFY, flags 3, target empty (= sender), limits [5000, 0]', 'purple', [1, 3, new Uint8Array(0), [5000, 0], 0, new Uint8Array(0)], 'f0');
  const frame1 = L('frame 1: SENDER, target Bob, limits [5000, 0], value ' + (Number(value) / 1e18) + ' ETH', 'blue', [2, 0, unhex(BOB), [5000, 0], value, new Uint8Array(0)], 'f1');
  const sigEntry = L('signature 0: scheme 1 (SECP256K1), signer empty, msg empty', 'orange',
    [1, new Uint8Array(0), new Uint8Array(0), L(typeof sigField === 'number' ? `signature replaced by its length, ${sigField}` : `signature bytes v‖r‖s (${sigField.length} bytes)`, 'red', sigField, 'sig')], 'sigs');
  return rlpEncode([
    L('chain_id = 1', 'muted', 1, 'chain'), L('nonce = 7', 'muted', 7, 'nonce'), L('sender = Alice', 'teal', unhex(ALICE), 'sender'),
    L('frames', 'fg-2', [frame0, frame1], 'frames'), L('signatures', 'fg-2', [sigEntry], 'siglist'),
    L('fees = [max_fee 10¹⁵ wei, priority 1 gwei]', 'yellow', [10n ** 15n, 10n ** 9n], 'fees'), L('blob hashes (none)', 'muted', [], 'blobs')]);
}
function withType({ bytes, spans }) {
  const out = new Uint8Array(bytes.length + 1); out[0] = 6; out.set(bytes, 1);
  return { bytes: out, spans: [{ label: 'type byte 0x06 (FRAME_TX_TYPE)', color: 'fg', start: 0, end: 1, key: 'type' }, ...spans.map(s => ({ ...s, start: s.start + 1, end: s.end + 1 }))] };
}
const sigHashOf = opts => hex(keccak256(withType(aliceTx({ sigField: 65, ...opts })).bytes));

// Gas for Alice's transaction (EIP-8141 "Gas Accounting"), every term named.
const GAS = (() => {
  const base = 12000, frames = 2 * 475, sigData = 4 * (65 * 4), sigVer = 2800, value = 6000;
  const intrinsic = base + frames + sigData + sigVer + value;
  const limits = 5000 + 5000, standard = intrinsic + limits;
  const floor = base + frames + sigVer + value + 16 * (65 * 4);
  const used = [100, 2600], unused = (5000 - used[0]) + (5000 - used[1]);
  const before = standard - unused, gasUsed = Math.max(before, floor), maxGas = Math.max(standard, floor);
  const baseFee = 1, tip = 1;                                // gwei per gas, an assumption for the example
  const maxCost = maxGas * baseFee + Math.min(tip * maxGas, 1e6 - maxGas * baseFee);   // max_fee = 10^15 wei = 10^6 gwei
  const paid = gasUsed * baseFee + Math.min(tip * gasUsed, maxCost - gasUsed * baseFee);
  return { base, frames, sigData, sigVer, value, intrinsic, limits, standard, floor, used, unused, before, gasUsed, maxGas, maxCost, paid, refund: maxCost - paid };
})();
const fmtN = n => n.toLocaleString('en-US');

// ---- drawing helpers shared by the scenes ----
// One ink: every colour name resolves to the text colour, and a meaning is carried by the treatment
// figures.ts sets with setInk(): the outline's dash, and for the two lights a fill (inverted or dots).
function rgba(c, a) { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; }
const U = S => Math.max(.62, Math.min(1, S.w / 860));      // px scale for fonts
const font = (S, size, w = 500, f = 'sans') => `${w} ${Math.max(11, Math.round(size * U(S)))}px ${tok(f)}`;
const dashOf = c => INK[c]?.dash ?? [];
const fillKind = c => INK[c]?.fill;
// A frame (or any card): square box in world units, outline dashed/dotted/solid by meaning. A meaning with
// a fill (the two lights) shows it as a band down the left edge, so the text stays on the background.
// `fillA` above .2 marks the frame that is running now: its outline thickens to 1.5px.
const Card = p => ({ color: 'fg', title: '', lines: [], fillA: .13, dim: 0, mark: '', markColor: 'fg', ...p, paint(ctx, s, S) {
  const x = Math.round(S.X(s.x)) + .5, y = Math.round(S.Y(s.y + s.h)) + .5, w = Math.round(s.w * S.sx), h = Math.round(s.h * S.sy), u = U(S);
  ctx.fillStyle = css('bg'); ctx.fillRect(x, y, w, h);
  const band = fillKind(s.color) === 'inverted' || fillKind(s.color) === 'dots' ? Math.max(10, Math.round(14 * u)) : 0;
  if (band) { ctx.fillStyle = fillStyle(ctx, s.color); ctx.fillRect(x, y, band, h); }
  ctx.setLineDash(dashOf(s.color));
  ctx.lineWidth = (s.fillA > .2 ? 1.5 : 1) + (s.glow || 0) * 1.5;
  ctx.strokeStyle = paintColor(s.color); ctx.strokeRect(x, y, w, h);
  ctx.setLineDash([]);
  if (band) { ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + band, y); ctx.lineTo(x + band, y + h); ctx.stroke(); }
  const tp = Math.max(11, Math.round(14 * u)), lp = Math.max(11, Math.round(12.5 * u)), pad = Math.max(7, 9 * u), tx = x + band + pad;
  let ty = y + pad + tp / 2;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  // the site's mono face is wider than the draft's sans: shrink a line that would overflow the card
  ctx.font = font(S, 13, 600);
  const avail = x + w - pad - tx - (s.mark ? ctx.measureText(s.mark).width + pad : 0);
  const fit = (t, size, wt) => { ctx.font = font(S, size, wt); const m = ctx.measureText(t).width; if (m > avail) ctx.font = `${wt} ${Math.max(8, Math.floor(Math.max(11, Math.round(size * u)) * avail / m))}px ${tok('sans')}`; ctx.fillText(t, tx, ty); };
  if (s.title) { ctx.fillStyle = css('text'); fit(s.title, 14, 600); ty += tp * .6 + lp * .9; }
  ctx.fillStyle = css('text-secondary');
  for (const l of s.lines) { fit(l, 12.5, 400); ty += lp * 1.35; }
  if (s.mark) { ctx.font = font(S, 13, 600); ctx.fillStyle = css('text'); ctx.textAlign = 'right'; ctx.fillText(s.mark, x + w - pad, y + pad + tp / 2); }
} });
// A lamp for one approval variable: a circle that fills (with its meaning's fill) as `on` goes 0 → 1.
const Lamp = p => ({ color: 'green', on: 0, name: '', val: '', ...p, paint(ctx, s, S) {
  const u = U(S), x = S.X(s.x), y = S.Y(s.y), r = Math.max(8, 10 * u);
  ctx.fillStyle = css('bg'); ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
  if (s.on > 0) { const a = ctx.globalAlpha; ctx.globalAlpha = a * s.on; ctx.fillStyle = fillStyle(ctx, s.color); ctx.fill(); ctx.globalAlpha = a; }
  ctx.lineWidth = 1 + (s.glow || 0) * 1.5; ctx.strokeStyle = css('text'); ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = font(S, 13, 500, 'mono'); ctx.fillStyle = css('text');
  ctx.fillText(s.name, x + r + 8 * u, y);
  const nw = ctx.measureText(s.name).width;
  ctx.font = font(S, 13, s.on > .5 ? 600 : 400, 'mono'); ctx.fillStyle = css(s.on > .5 ? 'text' : 'text-secondary'); ctx.fillText(' = ' + s.val, x + r + 8 * u + nw, y);
} });
// Free text that can wrap at a max width in world units.
const Note = p => ({ color: 'fg-2', text: '', size: 13, weight: 400, f: 'sans', align: 'left', maxW: 0, ...p, paint(ctx, s, S) {
  ctx.font = font(S, s.size, s.weight, s.f); ctx.fillStyle = paintColor(s.color); ctx.textAlign = s.align; ctx.textBaseline = 'middle';
  const lines = []; const maxPx = s.maxW ? s.maxW * S.sx : 1e9;
  for (const para of String(s.text).split('\n')) {
    let cur = '';
    for (const word of para.split(' ')) { const t = cur ? cur + ' ' + word : word; if (ctx.measureText(t).width > maxPx && cur) { lines.push(cur); cur = word; } else cur = t; }
    lines.push(cur);
  }
  const lh = Math.max(11, s.size * U(S)) * 1.35;
  lines.forEach((l, i) => ctx.fillText(l, S.X(s.x), S.Y(s.y) + i * lh));
} });
// A connector arrow between world points, drawn progressively.
const Link = p => Arrow({ width: 1, color: 'muted', draw: 0, ...p });
// A bar segment for the gas figure: square, 1px outline; fill 'bg', 'band' (text colour at low alpha) or a meaning.
const Bar = p => ({ fill: 'bg', ...p, paint(ctx, s, S) {
  const x = Math.round(S.X(s.x)) + .5, y = Math.round(S.Y(s.y + s.h)) + .5, w = Math.max(1, Math.round(s.w * S.sx)), h = Math.round(s.h * S.sy);
  if (s.fill === 'band') { ctx.fillStyle = css('bg'); ctx.fillRect(x, y, w, h); const a = ctx.globalAlpha; ctx.globalAlpha = a * .2; ctx.fillStyle = css('text'); ctx.fillRect(x, y, w, h); ctx.globalAlpha = a; }
  else { ctx.fillStyle = s.fill === 'bg' ? css('bg') : fillStyle(ctx, s.fill); ctx.fillRect(x, y, w, h); }
  ctx.lineWidth = 1 + (s.glow || 0) * 1.5; ctx.strokeStyle = css('text'); ctx.strokeRect(x, y, w, h);
} });

/* ================= SVG helpers (classes from explainer.css: one ink) ================= */
function svgFig(fig, build) {
  const host = $('.svghost', fig); let last = null;
  const draw = () => { const n = host.clientWidth < 560; if (n === last) return; last = n; host.innerHTML = build(n); };
  new ResizeObserver(draw).observe(host); draw();
}
const dashCls = c => { const d = INK[c]?.dash; return d === DASH.dashed ? ' ln-dash' : d === DASH.dotted ? ' ln-dot' : ''; };
const fillCls = c => (fillKind(c) === 'inverted' ? 'inv' : fillKind(c) === 'dots' ? 'dots' : '');
const sv = {
  // a card: outline by meaning; a light's meaning adds a filled band down the left edge
  card: (x, y, w, h, c, extra = '') => {
    const band = fillCls(c);
    return `<g ${extra}><rect x="${x}" y="${y}" width="${w}" height="${h}" class="face${dashCls(c)}"/>` +
      (band ? `<rect x="${x}" y="${y}" width="8" height="${h}" class="${band}" style="stroke:currentColor;stroke-width:1"/>` : '') + '</g>';
  },
  // a quiet container
  box: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="ln" style="stroke:var(--line)"/>`,
  t: (x, y, s, { c = 'fg-2', size = 13, w = 400, a = 'start', f = 'sans' } = {}) =>
    `<text x="${x}" y="${y}" text-anchor="${a}" class="${c === 'fg-2' || c === 'muted' ? 'muted' : ''}${f === 'serif' ? ' serif' : ''}" style="font-size:${size}px;font-weight:${w}">${s}</text>`,
  lamp: (x, y, on, c) => `<circle cx="${x}" cy="${y}" r="8" class="${on ? fillCls(c) || 'inv' : 'face'}" style="stroke:currentColor;stroke-width:1"/>`,
  arrow: (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), s = 8;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ln"/><path d="M${x2},${y2} L${x2 - s * Math.cos(a - .45)},${y2 - s * Math.sin(a - .45)} L${x2 - s * Math.cos(a + .45)},${y2 - s * Math.sin(a + .45)}Z" class="inv"/>`; },
};
const svgOpen = (W, H, label) => `<svg class="ex-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">`;
const P = n => n ? { x: [0, 56] } : { x: [0, 100] };


export { keccak256, hex, unhex, rlpEncode, ALICE, BOB, SIG, SIG_HASH, short, ETH, aliceTx, withType, sigHashOf, GAS, fmtN, rgba, U, font, Card, Lamp, Note, Link, Bar, svgFig, sv, svgOpen, P };
