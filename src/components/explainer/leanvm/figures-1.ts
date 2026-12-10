// @ts-nocheck
/* =====================================================================================================
   leanVM figures, sections 1–7 (Figures 1–18). This module owns the page's ink.

   INK MAPPING FOR THE WHOLE leanVM PAGE (sections 1–15). The draft gives each hue one meaning
   ("one meaning each, everywhere on the page"). The site has one ink, so each meaning becomes a
   (line, fill) pair. Lines: solid / dashed / dotted. Fills: plain (background) / inverted (solid ink,
   text on it in the background colour) / dots (the dot-grid).

     draft hue  meaning                         line     fill       how it reads
     ---------  ------------------------------  -------  ---------  -------------------------------------
     blue       prover's data                   solid    plain      the default ink
     teal       public (program, input, roots)  dotted   plain      dotted outline
     yellow     verifier's random challenge     dashed   plain      dashed outline; a point is a dashed ring
                (also the "current step" mark)
     purple     hint (prover-supplied, checked) dotted   dots       dotted outline over the dot-grid
     green      push / accepted                 solid    inverted   solid block; outlines stay solid
     orange     pull                            solid    dots       dot-grid fill
     red        cheat / error                   dashed   inverted   solid block with a dashed outline

   Rules for figure code (both figures-1.ts and figures-2.ts):
   - Pass the draft's hue names as `color`/`stroke`/`fill`; the runtime applies INK[name].dash to strokes
     and fillStyle(ctx, name) to fills. Text drawn in a hue is plain ink: the words carry the meaning.
   - Only paint a fill in a meaning when the draft fills a mark (dot, cell, bit, bar). Outlined boxes
     keep a plain fill and take the line treatment only, so green vs red boxes read solid vs dashed.
   - Text on an inverted fill uses onFill(name) (the background colour).
   - Translucent hue washes (rgba(tok('blue'), .2), globalAlpha bands) become the dot-grid fill, or
     the text colour at low alpha for a highlight band.
   - Prose: never name a hue. Say the meaning ("the challenge r") or the treatment ("the dashed ring").
   - Multi-series figures that use the hues only to tell series apart (e.g. stacked polynomials
     P1..P6, the four corners of the square) label each series in text instead; treatments may repeat.
   - InkKey under Figure 1: solid = prover's data; dashed = verifier's challenge; dotted = public;
     inverted = push / accepted; dots = pull; with the two combinations (dotted + dots = hint,
     dashed + inverted = cheat / error) named in the labels.
   ===================================================================================================== */
import { $, tok, css, range, ease, mix, paintColor, paintFill, fillStyle, onFill, INK, DASH, setInk, Scene, to, fadeIn, fadeOut, create, indicate, set, lagged, arrowHead, Shape, Line, Dot, Circle } from '../../../lib/explainer-runtime';
import { G16, hx, font, fpx, Box, T, Arr, Bits, Chip, SUP, gp, mulberry32, RUN, memStrip } from './shared';

setInk({
  blue: { dash: DASH.solid, fill: 'bg' },
  teal: { dash: DASH.dotted, fill: 'bg' },
  yellow: { dash: DASH.dashed, fill: 'bg' },
  purple: { dash: DASH.dotted, fill: 'dots' },
  green: { dash: DASH.solid, fill: 'inverted' },
  orange: { dash: DASH.solid, fill: 'dots' },
  red: { dash: DASH.dashed, fill: 'inverted' },
});

// The draft's live readout line under a canvas (the site's Figure component has none, so make one).
const readout = fig => {
  let el = fig.querySelector('.readout');
  if (!el) {
    el = document.createElement('p'); el.className = 'readout'; el.setAttribute('aria-live', 'polite');
    el.style.cssText = "margin:8px 0 0;font-family:'JetBrains Mono', 'Courier New', monospace;font-size:12px;letter-spacing:.04em;color:var(--text-secondary);font-variant-numeric:tabular-nums";
    fig.querySelector('.ex-stage').appendChild(el);
  }
  return el;
};

/* ===== Figure 1: sizes to scale ===== */
(() => {
  if (!document.getElementById('fig-scale')) return;
  const N = 1300, PROOF = 134.5; // 204.4 KiB / 1,556 bytes: the proof's size in squares
  const sc = new Scene('#fig-scale', n => n ? { x: [0, 60], y: [0, 69], pad: 10 } : { x: [0, 100], y: [0, 50], pad: 14 }, sc => {
    const nw = sc.narrow, cols = 50, c = nw ? 1 : .9;
    const gx = nw ? 5 : 3, gy = nw ? 62 : 44;                    // top-left of the signature grid
    const px = nw ? 5 : 68, py = nw ? 14 : 30;                   // top-left of the proof block
    const pcols = 15;
    const grid = sc.add(Shape({ n: 0, fade: 1, tag: 'sig', paint(ctx, s, S) {
      ctx.fillStyle = paintColor('muted');   // signatures: prover's data, drawn in the secondary ink so the proof stands out
      for (let i = 0; i < Math.round(s.n); i++) {
        const x = gx + (i % cols) * c, y = gy - Math.floor(i / cols) * c;
        ctx.globalAlpha = s.fade * .85; ctx.fillRect(S.X(x), S.Y(y), c * S.sx - 1, c * S.sy - 1);
      }
    } }));
    const gl = sc.add(T({ x: gx, y: gy + 2.4, align: 'left', text: '1,300 leanXMSS signatures · 2.02 MB', size: 15, opacity: 0 }));
    const prover = sc.add(Box({ x: nw ? 30 : 59, y: nw ? 22 : 42, w: nw ? 50 : 18, h: nw ? 5 : 7, text: nw ? 'prover · 693,523 machine steps · 0.38 s' : 'prover\n693,523 steps\n0.38 s', size: 13, fill: 'bg-3', stroke: 'blue', opacity: 0 }));
    const arrow = sc.add(Arr({ x1: nw ? 52 : 50, y1: nw ? 33 : 33, x2: nw ? 52 : 66, y2: nw ? 25.5 : 28, draw: 0, color: 'muted' }));
    const proof = sc.add(Shape({ n: 0, tag: 'proof', paint(ctx, s, S) {
      ctx.fillStyle = fillStyle(ctx, 'green');   // the proof, accepted: inverted (solid) squares
      const k = s.n;
      for (let i = 0; i < Math.ceil(k); i++) {
        const fr = Math.min(1, k - i), x = px + (i % pcols) * c, y = py - Math.floor(i / pcols) * c;
        ctx.globalAlpha = .9; ctx.fillRect(S.X(x), S.Y(y), (c * S.sx - 1) * fr, c * S.sy - 1);
      }
    } }));
    const pl = sc.add(T({ x: px, y: py + 2.2, align: 'left', text: 'one proof · 204 KiB', size: 15, color: 'green', opacity: 0 }));
    const ver = sc.add(Box({ x: nw ? 40 : 84, y: nw ? 7 : 12, w: nw ? 30 : 26, h: nw ? 6 : 8, text: 'verifier\naccepts in 5.2 ms', size: 13, stroke: 'green', opacity: 0 }));
    const varr = sc.add(Arr({ x1: nw ? 21 : 74, y1: nw ? 7 : py - 9.6, x2: nw ? 25 : 77, y2: nw ? 7 : 15, draw: 0, color: 'muted' }));
    sc.play('Each square is one signature of 1,556 bytes. 1,300 of them make 2.02 MB.', [lagged([to(grid, { n: N }, { n: 0 }), fadeIn(gl)], .6)], 1.6, ease.linear);
    sc.play('The prover runs a signature-checking program on leanVM: 693,523 machine steps, 0.38 s.', [fadeIn(prover), create(arrow)], 1.1);
    sc.play('Out comes one proof of 204 KiB, drawn to the same scale: about 135 squares.', [to(proof, { n: PROOF }, { n: 0 }), fadeIn(pl), to(grid, { fade: .35 })], 1.4, ease.linear);
    sc.play('The verifier reads only the proof and accepts in 5.2 ms. Checking every signature would cost 130,000 Keccak permutations.', [fadeIn(ver), create(varr), indicate(ver)], 1.1);
  });
  const out = readout(sc.fig);
  sc.onFrame = s => { const g = s.get(sc.objs[0]), p = s.get(sc.objs[4]); out.textContent = `${Math.round(g.n)} signatures · ${(p.n * 1556 / 1024).toFixed(0)} KiB of proof`; };
})();

/* ===== Figure 2: the map ===== */
(() => {
  if (!document.getElementById('fig-map')) return;
  const stages = [
    ['program + public input', 'teal', '§3'],
    ['run → memory', 'blue', '§3-4'],
    ['tables of rows', 'blue', '§5'],
    ['commit: one root', 'blue', '§9'],
    ['tables fit together?\nbus balance', 'yellow', '§6, 8'],
    ['every row obeys?\nconstraints', 'yellow', '§7-8'],
    ['Keccak rows', 'yellow', '§11'],
    ['few column values\n→ one opening', 'yellow', '§10'],
    ['accept', 'green', ''],
  ];
  const lines = [
    'The statement: a public program and a public input.',
    'The prover runs the program and records the whole memory it used.',
    'Each executed instruction becomes one row of a table, one table per instruction type.',
    'The prover commits to all tables at once: a single 32-byte Merkle root fixes every value.',
    'Question 1: do the rows fit together into one run? A “bus” of pushed and pulled tuples must balance.',
    'Question 2: does every row obey its own rule? Polynomial constraints must vanish on every row.',
    'Rows of the Keccak instruction get their own protocol, one layer per round of the permutation.',
    'All questions end as claims about a few values of the committed data, and one opening proves them all.',
    'If every check passes, the verifier accepts. Fiat-Shamir (§12) replaces its random questions by hashes.',
  ];
  new Scene('#fig-map', n => n ? { x: [0, 40], y: [0, 62], pad: 10 } : { x: [0, 100], y: [0, 46], pad: 14 }, sc => {
    const nw = sc.narrow;
    const pos = nw
      ? [[20, 58], [20, 51.5], [20, 45], [20, 38.5], [10.5, 30], [29.5, 30], [29.5, 21], [20, 12.5], [20, 4.5]]
      : [[10, 38], [32, 38], [54, 38], [76, 38], [32, 22], [54, 22], [76, 22], [54, 6], [91, 6]];
    const w = nw ? 18 : 16, h = nw ? 5 : 8;
    const boxes = stages.map(([t, c, sec], i) => sc.add(Box({ x: pos[i][0], y: pos[i][1], w: nw && (i === 4 || i === 5 || i === 6) ? 17.5 : (i === 8 ? 12 : !nw && i === 7 ? 56 : w), h: nw && (i >= 4 && i <= 7) ? 6.5 : (nw ? 5 : h), text: t.replace('\n', ' ').length > 22 ? t + (sec ? '  ' + sec : '') : t + (sec ? '\n' + sec : ''), size: 12.5, fam: 'sans', stroke: c, opacity: 0, tag: 's' + i })));
    const edge = (i, ux, uy) => { const B = boxes[i], hw = B.w / 2 + .8, hh = B.h / 2 + .8; const t = Math.min(ux ? hw / Math.abs(ux) : 1e9, uy ? hh / Math.abs(uy) : 1e9); return [B.x + ux * t, B.y + uy * t]; };
    const link = (a, b, bend = 0) => {
      const dx = pos[b][0] - pos[a][0], dy = pos[b][1] - pos[a][1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      const [x1, y1] = edge(a, ux, uy), [x2, y2] = edge(b, -ux, -uy);
      return sc.add(Arr({ x1, y1, x2, y2, bend, draw: 0 }));
    };
    const down = a => sc.add(Arr({ x1: pos[a][0], y1: pos[a][1] - h / 2 - .8, x2: pos[a][0], y2: 6 + h / 2 + .8, draw: 0 }));
    const L = nw
      ? [link(0, 1), link(1, 2), link(2, 3), link(3, 4), link(3, 5), link(5, 6), link(4, 7), link(6, 7), link(7, 8)]
      : [link(0, 1), link(1, 2), link(2, 3), link(3, 4), link(3, 5), link(3, 6), down(4), down(5), down(6), link(7, 8)];
    const arrowsFor = nw ? [[0], [1], [2], [3], [4], [5], [6, 7], [8]] : [[0], [1], [2], [3], [4], [5], [6, 7, 8], [9]];
    for (let i = 0; i < stages.length; i++) {
      const anims = [fadeIn(boxes[i]), indicate(boxes[i])];
      if (i > 0) anims.push(create(arrowsFor[i - 1].map(k => L[k])));
      sc.play(lines[i], anims, .9);
    }
  });
})();
/* ===== Figure 3: addition is XOR ===== */
(() => {
  if (!document.getElementById('fig-xor')) return;
  const poly = (v, n = 4) => { const t = []; for (let i = n - 1; i >= 0; i--) if (v >> i & 1) t.push(i === 0 ? '1' : i === 1 ? 'x' : 'x' + SUP[i]); return t.join(' + ') || '0'; };
  new Scene('#fig-xor', n => n ? { x: [0, 60], y: [0, 51], pad: 10 } : { x: [0, 100], y: [0, 36], pad: 14 }, sc => {
    const nw = sc.narrow, cw = nw ? 7 : 6, bx = nw ? 16 : 34, ys = nw ? [43, 33, 19] : [30, 21, 7];
    const hxX = bx - (nw ? 6 : 8), pX = nw ? 6 : bx + 4 * cw + 6;
    const pY = k => nw ? ys[k] - 5.2 : ys[k];
    const A = 0xb, B = 0x6, C = A ^ B;
    const ra = sc.add(Bits({ x: bx, y: ys[0], v: A, cw, ch: cw * .8, digits: true, opacity: 0 }));
    const la = sc.add(T({ x: hxX, y: ys[0], text: 'b', fam: 'mono', size: 20, color: 'blue', opacity: 0 }));
    const pa = sc.add(T({ x: pX, y: pY(0), text: '= ' + poly(A), fam: 'mono', size: 15, align: 'left', opacity: 0 }));
    const rb = sc.add(Bits({ x: bx, y: ys[1], v: B, cw, ch: cw * .8, digits: true, opacity: 0 }));
    const lb = sc.add(T({ x: hxX, y: ys[1], text: '+ 6', fam: 'mono', size: 20, color: 'blue', opacity: 0 }));
    const pb = sc.add(T({ x: pX, y: pY(1), text: '= ' + poly(B), fam: 'mono', size: 15, align: 'left', opacity: 0 }));
    const bar = sc.add(Line({ x1: bx - 2, y1: (ys[1] + ys[2]) / 2 + 1, x2: bx + 4 * cw, y2: (ys[1] + ys[2]) / 2 + 1, color: 'muted', width: 1.5, draw: 0 }));
    const cols = [3, 2, 1, 0].map(bit => sc.add(Bits({ x: bx + (3 - bit) * cw, y: ys[2], v: (C >> bit & 1), n: 1, cw, ch: cw * .8, color: 'green', digits: true, opacity: 0 })));
    const lc = sc.add(T({ x: hxX, y: ys[2], text: '= d', fam: 'mono', size: 20, color: 'green', opacity: 0 }));
    const pc = sc.add(T({ x: pX, y: pY(2), text: '= ' + poly(C), fam: 'mono', size: 15, align: 'left', color: 'green', opacity: 0 }));
    const kill = sc.add(T({ x: bx + 2.5 * cw, y: ys[2] - cw * .9, text: '1 + 1 = 0', fam: 'mono', size: 13, color: 'red', opacity: 0 }));
    const self = sc.add(T({ x: nw ? 30 : 86, y: nw ? 4 : 19, text: 'b + b = 0\nevery element is\nits own negative', size: 14, color: 'fg-2', opacity: 0 }));
    sc.play('The bits 1011 are the polynomial x³ + x + 1, written b in hexadecimal.', [fadeIn([ra, la, pa])], .9);
    sc.play('The bits 0110 are x² + x, written 6.', [fadeIn([rb, lb, pb])], .8);
    sc.play('Add column by column. In the x column, 1 + 1 = 0 and nothing carries.', [create(bar), lagged(cols.map(fadeIn), .6), fadeIn(kill)], 1.4);
    sc.play('The sum is 1101 = x³ + x² + 1, written d. Addition is XOR.', [fadeIn([lc, pc]), indicate(cols)], .9);
    sc.play('Adding b to itself clears every bit: b + b = 0.', [fadeIn(self)], .8);
  });
})();

/* ===== Figure 4: multiplication = carry-less product, then reduction ===== */
(() => {
  if (!document.getElementById('fig-mul')) return;
  new Scene('#fig-mul', n => n ? { x: [0, 62], y: [0, 134], pad: 8 } : { x: [0, 100], y: [6, 80], pad: 14 }, sc => {
    const nw = sc.narrow, cw = nw ? 6.4 : 4.6, ch = cw * .78, bx = nw ? 17 : 27, top = nw ? 128 : 76, dy = nw ? 11.4 : 6.2;
    const Y = k => top - k * dy, cx = j => bx + (j + .5) * cw - .3;
    const tx = nw ? bx : bx + 6 * cw + 3, sub = nw ? -(ch / 2 + 2.6) : 0;
    const heads = ['x⁵', 'x⁴', 'x³', 'x²', 'x', '1'].map((t, j) => sc.add(T({ x: cx(j), y: Y(0), text: t, fam: 'mono', size: 13, color: 'muted', opacity: 0 })));
    const row = (k, v, label, text, color = 'blue') => {
      const bits = sc.add(Bits({ x: bx, y: Y(k), v, n: 6, cw, ch, color, hiColor: 'red', digits: true, opacity: 0 }));
      const lab = sc.add(T({ x: bx - 1.5, y: Y(k), text: label, fam: 'mono', size: 14, align: 'right', color: color === 'fg-2' ? 'fg-2' : color, opacity: 0 }));
      const txt = sc.add(T({ x: tx, y: Y(k) + sub, text, fam: 'mono', size: nw ? 12 : 13, align: 'left', color: color === 'green' ? 'green' : 'fg-2', opacity: 0 }));
      return { bits, all: [bits, lab, txt] };
    };
    const bar = k => { const y = nw ? Y(k - .5) - 7.6 : Y(k); return sc.add(Line({ x1: bx - 1, y1: y, x2: bx + 6 * cw - .5, y2: y, color: 'muted', width: 1.5, draw: 0 })); };
    const tag = (k, text) => nw ? null : sc.add(T({ x: 1, y: Y(k), text, size: 12.5, align: 'left', color: 'fg-2', opacity: 0 }));
    const rB = row(1, 0b001011, 'b', '= x³ + x + 1');
    const r6 = row(2, 0b000110, '× 6', '= x² + x');
    const c1 = row(3, 0b010110, 'b · x', nw ? 'b shifted 1 place' : 'b shifted 1 place   (bit x of 6)');
    const c2 = row(4, 0b101100, 'b · x²', nw ? 'b shifted 2 places' : 'b shifted 2 places  (bit x² of 6)');
    const b1 = bar(4.5);
    const p = row(5, 0b111010, '= 3a', '= x⁵ + x⁴ + x³ + x', 'orange');
    const s1 = row(6, 0b100110, '+', nw ? 'x⁵ + x² + x' : 'x⁵ + x² + x   swaps x⁵ for x² + x', 'fg-2');
    const b2 = bar(6.5);
    const q = row(7, 0b011100, '=', '= x⁴ + x³ + x²', 'orange');
    const s2 = row(8, 0b010011, '+', nw ? 'x⁴ + x + 1' : 'x⁴ + x + 1    swaps x⁴ for x + 1', 'fg-2');
    const b3 = bar(8.5);
    const f = row(9, 0b001111, '= f', '= x³ + x² + x + 1', 'green');
    const t1 = tag(1, '1 · multiply'), t2 = tag(6, '2 · reduce\nx⁴ = x + 1\nx⁵ = x² + x');
    const chk = sc.add(T({ x: nw ? 31 : 50, y: nw ? 9 : 12.5, text: nw ? 'check: 3a = (x + 1)·m(x) + f\nthe remainder of 3a ÷ m is f' : 'check: the swaps added x·m(x) and m(x), so  3a = (x + 1)·m(x) + f :  f is the remainder of 3a ÷ m(x)', size: 13, color: 'green', opacity: 0 }));
    const hi = (r, mask) => set(r.bits, { hi: mask });
    sc.play('Write b = 1011 = x³ + x + 1 and 6 = 0110 = x² + x. Each column is one power of x.', [lagged([fadeIn(heads), fadeIn([...rB.all, ...r6.all, t1].filter(Boolean))], .5)], 1);
    sc.play('Look at the bits of 6: it has 1s at x and x², and 0s at 1 and x³.', [hi(r6, 0b000110), set(r6.bits, { hiColor: 'yellow' }), indicate(r6.bits)], .9);
    sc.play('The 1 at x gives b · x: the bits of b shifted one column left, x⁴ + x² + x.', [fadeIn(c1.all)], .9);
    sc.play('The 1 at x² gives b · x²: b shifted two columns left, x⁵ + x³ + x².', [fadeIn(c2.all)], .9);
    sc.play('Add the two copies column by column, with XOR. In column x² both have a 1, and 1 + 1 = 0.', [create(b1), hi(c1, 0b000100), hi(c2, 0b000100)], .9);
    sc.play('The sum is 111010 = x⁵ + x⁴ + x³ + x, written 3a. Its bits at x⁵ and x⁴ do not fit in four bits.', [fadeIn(p.all), hi(c1, 0), hi(c2, 0), set(p.bits, { hiColor: 'yellow' }), hi(p, 0b110000), indicate(p.bits)], 1.1);
    sc.play('Since x⁴ = x + 1, x⁵ = x · x⁴ = x² + x. To swap x⁵ for x² + x, add the row x⁵ + x² + x.', [fadeIn([t2, ...s1.all].filter(Boolean))], 1);
    sc.play('XOR: the x⁵ bits cancel and so do the x bits, while x² comes in. Left: 011100 = x⁴ + x³ + x².', [create(b2), set(p.bits, { hiColor: 'red' }), hi(p, 0b100010), hi(s1, 0b100010), fadeIn(q.all)], 1.1);
    sc.play('One bit is still too high, x⁴. Swap it for x + 1: add the row x⁴ + x + 1.', [hi(p, 0), hi(s1, 0), set(q.bits, { hiColor: 'yellow' }), hi(q, 0b010000), fadeIn(s2.all)], 1);
    sc.play('XOR: x⁴ cancels. Four bits remain, 1111 = x³ + x² + x + 1, so b · 6 = f.', [create(b3), set(q.bits, { hiColor: 'red' }), hi(s2, 0b010000), fadeIn(f.all), indicate(f.bits)], 1.1);
    sc.play('Check: the two swaps added x·m(x) and m(x), so 3a = (x + 1)·m(x) + f. f is the remainder of 3a divided by m(x).', [hi(q, 0), hi(s2, 0), fadeIn(chk)], 1);
  });
})();

/* ===== Figure 5: the wheel of powers of g ===== */
(() => {
  if (!document.getElementById('fig-wheel')) return;
  const powers = [...Array(15)].map((_, i) => G16.pow(2, i));
  const bits = v => v.toString(2).padStart(4, '0');
  const sc = new Scene('#fig-wheel', n => n ? { x: [-1.5, 1.5], y: [-2.3, 1.45], equal: true, pad: 12, controls: false } : { x: [-2.9, 2.9], y: [-1.45, 1.45], equal: true, controls: false }, (sc, { i = 9, from = 9 }) => {
    const nw = sc.narrow, C = nw ? [0, 0] : [-1.1, 0], R = 1.05;
    const ang = k => Math.PI / 2 - 2 * Math.PI * k / 15;
    const at = (k, r = R) => [C[0] + r * Math.cos(ang(k)), C[1] + r * Math.sin(ang(k))];
    sc.add(Circle({ x: C[0], y: C[1], R, color: 'rule', width: 2 }));
    for (let k = 0; k < 15; k++) {
      const [x, y] = at(k), [lx, ly] = at(k, 1.27);
      sc.add(Dot({ x, y, r: 4, color: 'muted' }));
      sc.add(T({ x: lx, y: ly, text: hx(powers[k]), fam: 'mono', size: 16, color: 'fg' }));
      sc.add(T({ x: lx, y: ly, dy: 14, text: gp(k), size: 10.5, color: 'muted' }));
    }
    const walker = sc.add(Shape({ k: from, paint(ctx, s, S) {
      if (s.k > 0) { ctx.strokeStyle = paintColor('fg'); ctx.lineWidth = 1.5; ctx.setLineDash(INK.yellow?.dash ?? []); ctx.beginPath(); ctx.ellipse(S.X(C[0]), S.Y(C[1]), R * .9 * S.sx, R * .9 * S.sy, 0, -ang(0), -ang(s.k), false); ctx.stroke(); ctx.setLineDash([]); }
      const [x, y] = at(s.k); ctx.fillStyle = paintColor('blue'); ctx.beginPath(); ctx.arc(S.X(x), S.Y(y), 10, 0, 2 * Math.PI); ctx.fill();
    } }));
    const v = powers[i % 15], prev = powers[(i + 14) % 15], sh = prev << 1;
    const E = nw ? [0, -1.75] : [1.55, .5];
    const lines = i === 0 ? ['g⁰ = 1', 'the start'] : [
      `${gp(i - 1)} = ${bits(prev)}`,
      `× g shifts left: ${sh.toString(2).padStart(5, '0')}`,
      sh & 16 ? `bit x⁴ → x + 1: ${bits(v)}` : 'no bit reaches x⁴',
      `${gp(i)} = ${hx(v)}${i === 15 ? '  = g⁰, full turn' : ''}`,
    ];
    lines.forEach((t, k) => sc.add(T({ x: E[0], y: E[1] - k * (nw ? .27 : .3), text: t, fam: 'mono', size: 15, color: k === lines.length - 1 ? 'green' : 'fg-2' })));
    sc.play('', [to(walker, { k: i }, { k: from })], .2 + .08 * Math.abs(i - from), ease.linear);
  });
  const out = readout(sc.fig);
  let cur = 9;
  range($('#wheel-i'), v => { sc.animateTo({ i: v, from: cur }); cur = v; out.textContent = `${gp(v)} = ${hx(powers[v % 15])} = ${bits(powers[v % 15])}`; });
})();
/* ===== shared: the running example ===== */

/* ===== Figure 7: fp-relative addressing ===== */
(() => {
  if (!document.getElementById('fig-addr')) return;
  new Scene('#fig-addr', n => n ? { x: [0, 60], y: [0, 57], pad: 8 } : { x: [0, 100], y: [0, 34], pad: 14 }, sc => {
    const nw = sc.narrow, cw = nw ? 7.2 : 10, x0 = nw ? 1.2 : 10, y0 = nw ? 22 : 14;
    const M = memStrip(sc, { x0, y0, cw, ch: nw ? 7 : 7, show: [] });
    const fpArrow = sc.add(Shape({ f: 0, o: 0, k: 0, paint(ctx, s, S) {
      const [x] = M.pos(Math.round(s.f)), [xo] = M.pos(s.f + s.k), yb = y0 - 3.5 - 1;
      ctx.fillStyle = paintColor('teal'); ctx.font = font(S, 14, 'mono'); ctx.textAlign = 'center';
      const xf = M.pos(0)[0] + s.f * cw;
      ctx.beginPath(); ctx.moveTo(S.X(xf), S.Y(yb)); ctx.lineTo(S.X(xf) - 7, S.Y(yb) + 12); ctx.lineTo(S.X(xf) + 7, S.Y(yb) + 12); ctx.fill();
      ctx.fillText('fp = ' + gp(Math.round(s.f)), S.X(xf), S.Y(yb) + 28);
      if (s.k > 0) {
        ctx.strokeStyle = paintColor('yellow'); ctx.lineWidth = 1.5; ctx.setLineDash(INK.yellow?.dash ?? []); ctx.beginPath();
        const ya = y0 + 3.5 + 4.5; ctx.moveTo(S.X(xf), S.Y(ya - 2)); ctx.quadraticCurveTo(S.X((xf + xo) / 2), S.Y(ya + 4), S.X(xo), S.Y(ya - 2)); ctx.stroke(); ctx.setLineDash([]);
        arrowHead(ctx, S.X(xo) - 4, S.Y(ya - 1), S.X(xo), S.Y(ya - 2) + 2, 10);
        ctx.fillStyle = paintColor('yellow'); ctx.fillText('× ' + gp(3), S.X((xf + xo) / 2), S.Y(ya + 4) - 8);
      }
    } }));
    const hit = sc.add(Box({ x: M.pos(3)[0], y: y0, w: cw - .8, h: 7, fill: null, stroke: 'yellow', lw: 3, opacity: 0 }));
    sc.play('The frame pointer is fp = g⁰: the frame starts at the first cell.', [indicate(M.cells[0])], .8);
    sc.play('The offset g³ names mem[fp · g³] = mem[g⁰ · g³] = mem[g³].', [to(fpArrow, { k: 3 }), fadeIn(hit)], 1.1);
    sc.play('A call moves the frame: now fp = g².', [to(fpArrow, { f: 2, k: 0 }), fadeOut(hit)], 1);
    sc.play('The same offset g³ now names mem[g² · g³] = mem[g⁵]: exponents add.', [to(fpArrow, { k: 3 }), to(hit, { x: M.pos(5)[0], opacity: 1 })], 1.1);
  });
})();

/* ===== Figure 8: the run ===== */
(() => {
  if (!document.getElementById('fig-run')) return;
  const sc = new Scene('#fig-run', n => n ? { x: [0, 60], y: [0, 87], pad: 8 } : { x: [0, 100], y: [0, 56], pad: 14 }, sc => {
    const nw = sc.narrow;
    const bx = nw ? 32 : 26, bw = nw ? 52 : 44, by = nw ? [79, 72, 65, 58] : [44, 36, 28, 20], bh = nw ? 5.6 : 6.4;
    sc.add(T({ x: bx - bw / 2, y: by[0] + bh / 2 + 2.6, text: 'bytecode', size: 13, color: 'teal', align: 'left' }));
    const slots = RUN.prog.map(([op, args], i) => sc.add(Box({ x: bx, y: by[i], w: bw, h: bh, text: `${gp(i)}   ${op} ${args}`, size: nw ? 12 : 13.5, fam: 'mono', tc: i === 3 ? 'muted' : 'teal', stroke: 'rule', tag: 'i' + i })));
    const pcm = sc.add(Shape({ k: 0, paint(ctx, s, S) {
      const y = by[0] + (by[1] - by[0]) * s.k, x = bx - bw / 2 - 1;
      ctx.fillStyle = paintColor('yellow'); ctx.beginPath(); ctx.moveTo(S.X(x), S.Y(y)); ctx.lineTo(S.X(x) - 12, S.Y(y) - 8); ctx.lineTo(S.X(x) - 12, S.Y(y) + 8); ctx.fill();
    } }));
    const memx = nw ? 2.4 : 54, memy = nw ? 44 : 38, cw = nw ? 13.8 : 11;
    sc.add(T({ x: memx, y: memy + 8, text: 'memory', size: 13, color: 'blue', align: 'left' }));
    const M = memStrip(sc, { x0: memx, y0: memy, cw, ch: nw ? 7 : 7.5, perRow: 4, gapY: nw ? 5 : 5, show: [] });
    const regs = sc.add(T({ x: nw ? 30 : 76, y: nw ? 51.5 : 50, value: 0, fmt: v => `pc = ${gp(Math.round(v))}    fp = g⁰`, fam: 'mono', size: 15, color: 'yellow' }));
    const ay = nw ? 13 : 9, ax = nw ? 30 : 50;
    const say = (t, c = 'fg') => sc.add(T({ x: ax, y: ay, text: t, fam: 'mono', size: nw ? 12.5 : 14.5, color: c, opacity: 0 }));
    const a1 = say(nw ? 'mem[g²] is unset → write 6' : 'assert mem[g²] = 6     cell unset → write it');
    const a2 = say(nw ? 'assert mem[g³] · 6 = a\nmem[g³] unset: who chooses it?' : 'assert mem[g³] · mem[g²] = mem[g⁰]     that is  ? · 6 = a');
    const a3 = say(nw ? 'hint q = 3; check 3 · 6 = a\n(11 · 110 = 1010)' : 'prover writes the hint q = 3;  machine checks 3 · 6 = 11 · 110 = 1010 = a', 'purple');
    const a4 = say(nw ? 'assert mem[g⁴] = 3 + d = e' : 'assert mem[g⁴] = mem[g³] + mem[g¹] = 3 + d = e    cell unset → write it');
    const a5 = say(nw ? '(pc, fp) = (g³, g⁰): stop' : '(pc, fp) = (g³, g⁰) is the final state: the run ends', 'green');
    const box3 = M.cells[3];
    sc.play('Start: pc = g⁰ and fp = g⁰. The public input fills cells g⁰ = a and g¹ = d.', [fadeIn([M.vals[0], M.vals[1]]), indicate([M.cells[0], M.cells[1]])], 1);
    sc.play('pc = g⁰: SET_CONSTANT [g², 6, 0] asserts mem[g²] = 6. The cell is unset, so 6 is written.', [indicate(slots[0]), fadeIn(a1), fadeIn(M.vals[2]), indicate(M.cells[2])], 1.2);
    sc.play('pc ← g · pc = g¹: MUL_NATIVE [g³, g², g⁰] asserts mem[g³] · mem[g²] = mem[g⁰], that is ? · 6 = a.', [to(pcm, { k: 1 }), to(regs, { value: 1 }), fadeOut(a1), fadeIn(a2), indicate(slots[1]), to(box3, { stroke: 'purple' })], 1.3);
    sc.play('Cell g³ is unset. The prover divides outside the machine and writes the hint q = a / 6 = 3; the machine only checks 3 · 6 = a.', [fadeOut(a2), fadeIn(a3), fadeIn(M.vals[3]), indicate(M.cells[3])], 1.3);
    sc.play('pc = g²: XOR [g³, g¹, g⁴] asserts mem[g⁴] = mem[g³] + mem[g¹] = 3 + d = e, and writes it.', [to(pcm, { k: 2 }), to(regs, { value: 2 }), fadeOut(a3), fadeIn(a4), indicate(slots[2]), fadeIn(M.vals[4]), indicate(M.cells[4])], 1.3);
    sc.play('pc = g³ with fp = g⁰ is the final state: the run stops before slot g³. Cells g⁵ to g⁷ were never used and may hold anything.', [to(pcm, { k: 3 }), to(regs, { value: 3 }), fadeOut(a4), fadeIn(a5), fadeIn([M.vals[5], M.vals[6], M.vals[7]])], 1.3);
  });
  const out = readout(sc.fig);
  sc.onFrame = (s, t) => { out.textContent = `step ${Math.min(3, sc.beatAt(t))} of 3`; };
})();

/* ===== Figure 9: instruction cards ===== */
(() => {
  if (!document.getElementById('fig-isa')) return;
  // mini diagram laid out left to right: items are ['cell', text, meaning] or ['op', text].
  // One ink: a cell's meaning is its outline (prover's data solid, public dotted, register change dashed).
  const LN = { blue: '', teal: ' ln-dot', yellow: ' ln-dash' };
  const svg = (...items) => { let x = 2, out = '';
    for (const [k, t, c] of items) {
      if (k === 'op') { out += `<text x="${x + 9}" y="28" text-anchor="middle" style="font-size:15px">${t}</text>`; x += 18; continue; }
      const w = Math.max(44, t.length * 8.4 + 14);
      out += `<rect x="${x}" y="8" width="${w}" height="30" class="face${LN[c] ?? ''}"/><text x="${x + w / 2}" y="28" text-anchor="middle" style="font-size:13px">${t}</text>`; x += w + 2; }
    return `<svg class="ex-svg" viewBox="0 0 ${Math.max(300, x + 2)} 46" aria-hidden="true" style="margin:.3rem 0 .5rem">${out}</svg>`; };
  const cell = (t, c = 'blue') => ['cell', t, c], op = t => ['op', t];
  const cards = [
    ['XOR [oA, oB, oC]', svg(cell('[oA]'), op('+'), cell('[oB]'), op('='), cell('[oC]')), 'Addition in 𝔼, which is XOR of the 128 bits.'],
    ['MUL_NATIVE [oA, oB, oC]', svg(cell('[oA]'), op('·'), cell('[oB]'), op('='), cell('[oC]')), 'Multiplication in 𝔼. With an unset input, it is a division.'],
    ['SET_CONSTANT [o, k₀, k₁]', svg(cell('[o]'), op('='), cell('k₀ + k₁y', 'teal')), 'Puts a constant from the bytecode into a cell.'],
    ['DEREF [o₁, o₂, o₃; mode]', svg(cell('mem[[o₁]·o₂]'), op('='), cell('source')), 'Follows the pointer p = [o₁]. Source: the cell [o₃], the return address g²·pc, or fp.'],
    ['JUMP [oc, od, of]', svg(cell('[oc] ≠ 0'), op('⇒'), cell('pc ← [od]', 'yellow'), cell('fp ← [of]', 'yellow')), 'If the condition is nonzero, jump; otherwise pc ← g·pc.'],
    ['KECCAK [13 operands]', svg(cell('13 cells'), op('→'), cell('Keccak-f', 'teal'), op('→'), cell('cells')), 'One 1600-bit permutation; flags choose how many output cells are written.'],
  ];
  const host = $('#isa-cards');
  host.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(min(17rem,100%),1fr));gap:12px';
  host.innerHTML = cards.map(([h, s, t]) => `<div style="border:1px solid var(--line);padding:12px 14px;font-family:'Figtree', system-ui, sans-serif;font-size:15px;line-height:1.5;color:var(--text-secondary)"><p style="margin:0 0 .35rem;font-family:'JetBrains Mono', 'Courier New', monospace;font-size:13px;font-weight: 600;color:var(--text)">${h}</p>${s}<div>${t}</div></div>`).join('');
})();
/* ===== Figure 10: a function call ===== */
(() => {
  if (!document.getElementById('fig-call')) return;
  new Scene('#fig-call', n => n ? { x: [0, 60], y: [0, 78], pad: 8 } : { x: [0, 100], y: [0, 50], pad: 14 }, sc => {
    const nw = sc.narrow, cw = nw ? 11.4 : 13, h = nw ? 7 : 7;
    const rowC = nw ? 62 : 38, rowF = nw ? 30 : 15, x0 = nw ? 1.6 : 22;
    const names = ['ret pc', 'ret fp', 'arg', 'result', 'nfp'];
    const X = i => x0 + i * cw + cw / 2;
    sc.add(T({ x: nw ? 1.6 : 3, y: rowC + (nw ? 7.5 : 0), text: 'caller frame', size: 13, color: 'fg-2', align: 'left' }));
    const caller = names.map((t, i) => sc.add(Box({ x: X(i), y: rowC, w: cw - .8, h, text: i === 2 ? 'x = 7' : i === 4 ? '' : '·', size: 13, fam: 'mono', tc: i === 4 ? 'purple' : 'fg', stroke: i === 4 ? 'purple' : 'rule' })));
    caller.forEach((b, i) => sc.add(T({ x: X(i), y: rowC + h / 2 + 1.7, text: nw ? names[i] : `${names[i]} · ${gp(i)}`, size: 11, color: 'muted' })));
    const nfpVal = sc.add(T({ x: X(4), y: rowC, text: 'nfp', fam: 'mono', size: 14, color: 'purple', opacity: 0 }));
    const lblF = sc.add(T({ x: nw ? 1.6 : 3, y: rowF + (nw ? 7.5 : 0), text: 'callee frame at nfp', size: 13, color: 'purple', align: 'left', opacity: 0 }));
    const callee = names.slice(0, 4).map((t, i) => sc.add(Box({ x: X(i), y: rowF, w: cw - .8, h, text: '', size: 13, fam: 'mono', stroke: 'purple', opacity: 0 })));
    const calleeL = names.slice(0, 4).map((t, i) => sc.add(T({ x: X(i), y: rowF - h / 2 - 1.8, text: nw ? t : `${t} · nfp·${gp(i)}`, size: 11, color: 'muted', opacity: 0 })));
    const v = ['g²·pc', 'fp', '7', 'f(7)'].map((t, i) => sc.add(T({ x: X(i), y: rowF, text: t, fam: 'mono', size: 13, color: i === 3 ? 'green' : 'blue', opacity: 0 })));
    const ar = (i, j, c = 'blue', up = false) => sc.add(Arr({ x1: X(i), y1: up ? rowF + h / 2 + .6 : rowC - h / 2 - 2.6, x2: X(j), y2: up ? rowC - h / 2 - 2.6 : rowF + h / 2 + .6, color: c, draw: 0, bend: (i - j) * .04 }));
    const a1 = ar(2, 2), a2 = sc.add(Arr({ x1: X(4), y1: rowC - h / 2 - .6, x2: X(1), y2: rowF + h / 2 + .6, color: 'blue', draw: 0, bend: .08 })), a3 = sc.add(Arr({ x1: X(4) + 2, y1: rowC - h / 2 - .6, x2: X(0), y2: rowF + h / 2 + .6, color: 'blue', draw: 0, bend: .12 }));
    const back = ar(3, 3, 'green', true);
    const jumpBox = sc.add(Box({ x: nw ? 30 : 89, y: nw ? 46 : 26.5, w: nw ? 40 : 18, h: nw ? 6 : 12, text: nw ? 'JUMP: pc ← entry, fp ← nfp' : 'JUMP\npc ← entry\nfp ← nfp', size: 12.5, fam: 'mono', stroke: 'yellow', tc: 'yellow', opacity: 0 }));
    const retBox = sc.add(Box({ x: nw ? 30 : 89, y: nw ? 14 : 8, w: nw ? 46 : 18, h: nw ? 6 : 12, text: nw ? 'return: JUMP pc ← [g⁰], fp ← [g¹]' : 'return\nJUMP\npc ← [g⁰]\nfp ← [g¹]', size: 12, fam: 'mono', stroke: 'green', tc: 'green', opacity: 0 }));
    sc.play('The caller wants f(x) for x = 7, stored in its frame.', [indicate(caller[2])], .8);
    sc.play('The prover supplies the callee\'s frame pointer as a hint, nfp, in a fresh cell.', [fadeIn(nfpVal), indicate(caller[4]), fadeIn([lblF, ...callee, ...calleeL])], 1);
    sc.play('DEREF in cell mode copies the argument: mem[nfp · g²] = 7.', [create(a1), fadeIn(v[2])], 1);
    sc.play('DEREF in fp mode stores the caller\'s frame pointer: mem[nfp · g¹] = fp.', [create(a2), fadeIn(v[1])], 1);
    sc.play('DEREF in pc mode stores the return address g² · pc: mem[nfp · g⁰]. This memory access only succeeds if nfp is a real address.', [create(a3), fadeIn(v[0])], 1.2);
    sc.play('JUMP with a nonzero condition enters the function: pc ← its first instruction, fp ← nfp.', [fadeIn(jumpBox), to(callee, { lw: 3 })], 1);
    sc.play('The callee computes and writes its result into its own result cell.', [fadeIn(v[3]), indicate(callee[3])], .9);
    sc.play('Return is one JUMP to pc ← mem[fp], fp ← mem[fp · g]. The caller reads the result through nfp. Total: 1 argument + 1 result + 4 instructions.', [fadeIn(retBox), create(back)], 1.2);
  });
})();

/* ===== Figure 11: range check on the wheel of exponents ===== */
(() => {
  if (!document.getElementById('fig-range')) return;
  const K = 10;
  const sc = new Scene('#fig-range', n => n ? { x: [-1.5, 1.5], y: [-2.1, 1.5], equal: true, pad: 10, controls: false } : { x: [-2.9, 2.9], y: [-1.45, 1.45], equal: true, controls: false }, (sc, { e = 4 }) => {
    const nw = sc.narrow, C = nw ? [0, 0] : [-1.05, 0], R = 1.1;
    const span = Math.PI * .5, A0 = Math.PI / 2;          // memory arc: exponents 0..15 over 90 degrees, clockwise from the top
    const angE = k => A0 - span * k / 16;                  // a small exponent
    const angW = d => A0 + .06 * d;                         // 2^64 - 1 - d: just before the top, counter-clockwise side
    const P = (a, r = R) => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)];
    sc.add(Circle({ x: C[0], y: C[1], R, color: 'rule', width: 2 }));
    sc.add(Shape({ paint(ctx, s, S) { ctx.strokeStyle = paintColor('fg'); ctx.lineWidth = 9; ctx.globalAlpha = .18; /* highlight band: ink at low alpha */ ctx.beginPath(); ctx.ellipse(S.X(C[0]), S.Y(C[1]), R * S.sx, R * S.sy, 0, -A0, -(A0 - span), false); ctx.stroke(); } }));
    const lab = (a, t, r, c = 'muted', size = 12.5) => { const [x, y] = P(a, r); sc.add(T({ x, y, text: t, size, color: c })); };
    lab(A0, '0', 1.24); lab(A0 - span, '2³⁰', 1.27); lab(A0 - span * .5, 'memory', 1.38, 'green', 13);
    lab(A0 - span * K / 16, 'k−1 = 9', .82, 'fg-2', 12);
    lab(sc.narrow ? Math.PI * 1.5 : Math.PI * 1.25, 'never an address: exponents up to 2⁶⁴ − 2', sc.narrow ? 1.25 : 1.25, 'muted', 12.5);
    const f = K - 1 - e, ok = f >= 0;
    const [xe, ye] = P(angE(e)), [xf, yf] = ok ? P(angE(f)) : P(angW(-f));
    sc.add(Dot({ x: xe, y: ye, r: 9, color: 'blue' }));
    const [lxe, lye] = P(angE(e), 1.3); sc.add(T({ x: lxe, y: lye, text: 'x = ' + gp(e), fam: 'mono', size: 13, color: 'blue' }));
    sc.add(Dot({ x: xf, y: yf, r: 9, color: ok ? 'purple' : 'red' }));
    const [lxf, lyf] = ok ? P(angE(f), .72) : P(angW(-f), .7); sc.add(T({ x: lxf, y: lyf, text: ok ? 'y = ' + gp(f) : 'y = g^(2⁶⁴−1−' + (e - K + 1) + ')', fam: 'mono', size: 13, color: ok ? 'purple' : 'red' }));
    const Ex = nw ? [0, -1.62] : [1.55, .35];
    const ls = [`e + f = k − 1 = ${K - 1}`, `e = ${e}`, ok ? `f = ${f}: a real address` : `f = ${f} wraps to 2⁶⁴ − 1 − ${e - K + 1}`, ok ? 'all three instructions pass' : 'DEREF through y fails: reject'];
    ls.forEach((t, i) => sc.add(T({ x: Ex[0], y: Ex[1] - i * .26, text: t, fam: 'mono', size: 14, color: i === 3 ? (ok ? 'green' : 'red') : 'fg-2' })));
  });
  const out = readout(sc.fig);
  range($('#range-e'), v => { sc.rebuild({ e: v }); out.textContent = v < K ? `e = ${v} < k: accepted` : `e = ${v} ≥ k: rejected`; });
})();
/* ===== Figure 12: the run sorted into tables ===== */
(() => {
  if (!document.getElementById('fig-tables')) return;
  const COLS = [['pc', 'g²'], ['fp', 'g⁰'], ['oA', 'g³'], ['oB', 'g¹'], ['oC', 'g⁴'], ['vA₀', '3'], ['vA₁', '0'], ['vB₀', 'd'], ['vB₁', '0'], ['rA', 'g¹'], ['rB', 'g⁰'], ['rC', 'g⁰'], ['rbc', 'g⁰']];
  new Scene('#fig-tables', n => n ? { x: [0, 60], y: [0, 93], pad: 8 } : { x: [0, 100], y: [0, 62], pad: 14 }, sc => {
    const nw = sc.narrow;
    const names = ['XOR', 'MUL_NATIVE', 'SET_CONSTANT', 'DEREF', 'JUMP', 'KECCAK'];
    const tpos = nw ? names.map((_, i) => [10 + (i % 3) * 20, 70 - Math.floor(i / 3) * 13]) : names.map((_, i) => [9 + i * 16.4, 40]);
    const tw = nw ? 18.5 : 15.2, th = nw ? 10 : 12;
    names.forEach((t, i) => {
      sc.add(Box({ x: tpos[i][0], y: tpos[i][1], w: tw, h: th, fill: 'bg-2', stroke: 'rule', text: '' }));
      sc.add(T({ x: tpos[i][0], y: tpos[i][1] + th / 2 - 2, text: t, size: 11.5, fam: 'mono', color: i < 3 ? 'fg' : 'muted' }));
      if (i >= 3) sc.add(T({ x: tpos[i][0], y: tpos[i][1] - 1.5, text: 'no rows here', size: 11, color: 'muted' }));
    });
    const instr = [['g⁰ SET', 2], ['g¹ MUL', 1], ['g² XOR', 0]];
    const sy = nw ? 87 : 56;
    const chips = instr.map(([t, tab], k) => sc.add(Box({ x: (nw ? 12 : 20) + k * (nw ? 18 : 22), y: sy, w: nw ? 15 : 14, h: nw ? 4.6 : 5, text: t, size: 12.5, fam: 'mono', stroke: 'teal', tc: 'teal' })));
    sc.add(T({ x: nw ? 1 : 3, y: sy + (nw ? -4.5 : 0), text: nw ? '' : 'run:', size: 13, color: 'muted', align: 'left' }));
    // expanded XOR row
    const per = nw ? 7 : 13, cw = nw ? 8.2 : 7.1, ex0 = nw ? 1.5 : 3.8, ey = nw ? 34 : 19;
    const heads = [], vals = [];
    COLS.forEach(([h, v], i) => {
      const x = ex0 + (i % per) * cw + cw / 2, y = ey - Math.floor(i / per) * 13;
      const c = i < 2 ? 'teal' : i < 5 ? 'teal' : i < 9 ? 'blue' : 'purple';
      heads.push(sc.add(T({ x, y: y + 5.2, text: h, size: 12, fam: 'mono', color: c, opacity: 0 })));
      vals.push(sc.add(Box({ x, y, w: cw - .8, h: 6.5, text: v, size: 14, fam: 'mono', stroke: c, fill: c === 'purple' ? 'purple' : 'bg-3', opacity: 0 })));
    });
    const title = sc.add(T({ x: ex0, y: ey + 10, text: 'the XOR row, column by column', size: 13, align: 'left', color: 'fg-2', opacity: 0 }));
    const noE = sc.add(T({ x: nw ? 30 : 50, y: nw ? 12 : 6, text: 'no column holds the result e = 3 + d', size: 13.5, color: 'green', opacity: 0 }));
    sc.play('The run of Figure 8 executed three instructions, in this order.', [indicate(chips)], .8);
    instr.forEach(([t, tab], k) => sc.play(`${t.split(' ')[1]} becomes one row of the ${names[tab]} table.`, [to(chips[k], { x: tpos[tab][0], y: tpos[tab][1] - 1.5, w: tw - 2 })], .9));
    sc.play('The time order is gone: each table is a separate bag of rows. Unused instruction types have no executed rows.', [indicate(chips)], .8);
    sc.play('Open the XOR row. pc and fp say where it ran; oA, oB, oC are its operands.', [fadeIn(title), lagged([...heads.slice(0, 5), ...vals.slice(0, 5)].map(fadeIn), .2)], 1.1);
    sc.play('Then the two values it read, each two limbs: vA = 3 and vB = d.', [lagged([...heads.slice(5, 9), ...vals.slice(5, 9)].map(fadeIn), .2)], 1);
    sc.play('Then four counts: one per memory access and one for reading the instruction.', [lagged([...heads.slice(9), ...vals.slice(9)].map(fadeIn), .2)], 1);
    sc.play('The result e is not stored: the row writes 3 + d straight into the tuple it sends.', [fadeIn(noE)], .8);
  });
})();

/* ===== Figure 13: the flushes of the XOR row ===== */
(() => {
  if (!document.getElementById('fig-flush')) return;
  const F = [
    ['state', ['ST', ['g²', 'teal'], ['g⁰', 'teal']], ['ST', ['g³', 'teal'], ['g⁰', 'teal']], 'pc moves to g · pc'],
    ['bytecode', ['BC', 'g²', ['g⁰', 'purple'], 'XOR', 'g³', 'g¹', 'g⁴'], ['BC', 'g²', ['g¹', 'purple'], 'XOR', 'g³', 'g¹', 'g⁴'], 'the instruction at g²'],
    ['cell A', ['MEM', 'g³', ['g¹', 'purple'], ['3', 'blue'], '0'], ['MEM', 'g³', ['g²', 'purple'], ['3', 'blue'], '0'], 'second access to g³'],
    ['cell B', ['MEM', 'g¹', ['g⁰', 'purple'], ['d', 'blue'], '0'], ['MEM', 'g¹', ['g¹', 'purple'], ['d', 'blue'], '0'], 'first access to g¹'],
    ['cell C', ['MEM', 'g⁴', ['g⁰', 'purple'], ['3+d', 'green'], '0'], ['MEM', 'g⁴', ['g¹', 'purple'], ['3+d', 'green'], '0'], 'the result, computed in the tuple'],
  ];
  new Scene('#fig-flush', n => n ? { x: [0, 60], y: [0, 96], pad: 8 } : { x: [0, 100], y: [0, 56], pad: 14 }, sc => {
    const nw = sc.narrow, cw = nw ? 4.6 : 4.3;
    if (!nw) { sc.add(T({ x: 33, y: 53, text: 'pull', size: 14, color: 'orange' })); sc.add(T({ x: 72, y: 53, text: 'push', size: 14, color: 'green' })); }
    F.forEach(([lab, pull, push, note], i) => {
      const y = nw ? 89 - i * 18.2 : 45 - i * 9.6;
      const L = sc.add(T({ x: nw ? 1 : 2, y: nw ? y + 4.2 : y, text: lab + (nw ? '  · ' + note : ''), size: 13, align: 'left', color: 'fg-2', opacity: 0 }));
      const a = sc.add(Chip({ x: nw ? 30 : 33, y: nw ? y - 1.4 : y, fields: pull, kind: 'pull', cw, h: nw ? 4.4 : 5.2, opacity: 0 }));
      const b = sc.add(Chip({ x: nw ? 30 : 72, y: nw ? y - 7.4 : y, fields: push, kind: 'push', cw, h: nw ? 4.4 : 5.2, opacity: 0 }));
      const n = nw ? null : sc.add(T({ x: 72, y: y - 4.2, text: note, size: 11.5, color: 'muted', opacity: 0 }));
      const lines = ['State: pull the state the row ran in, push the state after it.', 'Bytecode: read the instruction at g², with its count. Pull count g⁰, push g¹.', 'Cell A: the value 3 at g³. This is the second access to g³, so it pulls count g¹ and pushes g².', 'Cell B: the value d at g¹, first access.', 'Cell C: the value 3 + d at g⁴. The row never stores it; the bus will only balance if some other tuple agrees that cell g⁴ holds 3 + d.'];
      sc.play(lines[i], [fadeIn([L, a, b, ...(n ? [n] : [])]), indicate(i === 4 ? [a, b] : [])], 1);
    });
  });
})();
/* ===== Figure 14: dominoes ===== */
(() => {
  if (!document.getElementById('fig-domino')) return;
  // A domino: left half = pull (orange), right half = push (green). half: 'both' | 'right' | 'left'
  const Dom = p => ({ half: 'both', hw: 10, h: 6, a: '', b: '', name: '', badA: 0, badB: 0, ...p, paint(ctx, s, S) {
    const draw = (x0, txt, col) => {
      // One ink: a pull half has the dot-grid fill, a push half the inverted fill; a half that lost its
      // partner (cheat) takes the dashed outline and loses its fill.
      const X0 = S.X(x0), Y0 = S.Y(s.y + s.h / 2), W = s.hw * S.sx - 2, H = s.h * S.sy, broken = col === 'red';
      ctx.fillStyle = broken ? paintColor('bg') : fillStyle(ctx, col); ctx.fillRect(X0, Y0, W, H);
      ctx.lineWidth = 1.5; ctx.strokeStyle = paintColor('fg'); ctx.setLineDash(broken ? INK.red?.dash ?? [] : []); ctx.strokeRect(X0, Y0, W, H); ctx.setLineDash([]);
      ctx.font = font(S, 13, 'mono'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(txt).width, tx = S.X(x0 + s.hw / 2) - 1, ty = S.Y(s.y);
      if (!broken && INK[col]?.fill === 'dots') { ctx.fillStyle = paintColor('bg'); ctx.fillRect(tx - tw / 2 - 3, ty - fpx(S, 13) / 2 - 2, tw + 6, fpx(S, 13) + 4); }
      ctx.fillStyle = !broken && INK[col]?.fill === 'inverted' ? onFill(col) : paintColor('fg');
      ctx.fillText(txt, tx, ty);
    };
    const bad = (c, k) => k > .5 ? 'red' : c;
    if (s.half !== 'right') draw(s.x, s.a, bad('orange', s.badA));
    if (s.half !== 'left') draw(s.x + (s.half === 'both' ? s.hw : 0), s.b, bad('green', s.badB));
    ctx.fillStyle = paintColor('muted'); ctx.font = font(S, 11.5); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(s.name, S.X(s.x + (s.half === 'both' ? 2 : 1) * s.hw) + 6, S.Y(s.y));
  } });
  new Scene('#fig-domino', n => n ? { x: [0, 60], y: [0, 69], pad: 8 } : { x: [0, 100], y: [0, 48], pad: 14 }, sc => {
    const nw = sc.narrow, hw = nw ? 9 : 10, dy = nw ? 9.5 : 9.6, x0 = nw ? 1 : 3, y0 = nw ? 64 : 44;
    const at = k => [x0 + k * hw - (k === 0 ? 0 : hw), y0 - k * dy];   // piece k: start (right half only) at k = 0
    const pieces = [
      sc.add(Dom({ half: 'right', b: 'g⁰, g⁰', name: 'start (boundary)', hw, x: at(0)[0], y: at(0)[1], opacity: 0 })),
      sc.add(Dom({ a: 'g⁰, g⁰', b: 'g¹, g⁰', name: 'SET row', hw, x: nw ? 34 : 66, y: nw ? 12 : 40 })),
      sc.add(Dom({ a: 'g¹, g⁰', b: 'g², g⁰', name: 'MUL row', hw, x: nw ? 4 : 72, y: nw ? 4 : 14 })),
      sc.add(Dom({ a: 'g², g⁰', b: 'g³, g⁰', name: 'XOR row', hw, x: nw ? 34 : 60, y: nw ? 24 : 27 })),
      sc.add(Dom({ half: 'left', a: 'g³, g⁰', name: 'end (boundary)', hw, x: at(4)[0] + hw, y: at(4)[1], opacity: 0 })),
    ];
    const links = [0, 1, 2, 3].map(k => sc.add(T({ x: at(k + 1)[0] + hw / 2 - 1, y: (at(k)[1] + at(k + 1)[1]) / 2, text: '=', size: 16, weight: 700, color: 'green', opacity: 0 })));
    sc.play('Each row is a domino: it pulls the state it ran in (left) and pushes the state it leaves (right). On the bus they arrive in no order.', [indicate(pieces.slice(1, 4))], 1);
    sc.play('The boundary pushes the start state (g⁰, g⁰) and pulls the final state (g³, g⁰).', [fadeIn([pieces[0], pieces[4]])], .9);
    sc.play('Balance means each pushed state is pulled once. The only way to pair them is a chain: start, SET, MUL, XOR, end.', [lagged([1, 2, 3].map(k => to(pieces[k], { x: at(k)[0], y: at(k)[1] })), .4)], 1.8);
    sc.play('Every tuple has a partner: the bus balances, and the chain is the run of Figure 8.', [lagged(links.map(fadeIn), .3)], 1);
    sc.play('Cheat: drop the MUL row. SET\'s push (g¹, g⁰) and XOR\'s pull (g¹, g⁰) lose their partners, and balance fails.', [to(pieces[2], { x: nw ? 34 : 72, y: nw ? 12 : 30, badA: 1, badB: 1, opacity: .4 }), fadeOut([links[1], links[2]]), to(pieces[1], { badB: 1 }), to(pieces[3], { badA: 1 })], 1.4);
  });
})();

/* ===== Figure 15: the counter ladder of cell g^2 ===== */
(() => {
  if (!document.getElementById('fig-ladder')) return;
  new Scene('#fig-ladder', n => n ? { x: [0, 60], y: [0, 87], pad: 8 } : { x: [0, 100], y: [0, 60], pad: 14 }, sc => {
    const nw = sc.narrow, cw = nw ? 3.5 : 4.4;
    const xPull = nw ? 15 : 30, xPush = nw ? 45 : 62, xBad = nw ? 30 : 89;
    const rows = nw ? [72, 58, 44] : [46, 33, 20];
    if (!nw) [['count g⁰', 0], ['count g¹', 1], ['count g²', 2]].forEach(([t, k]) => sc.add(T({ x: 3, y: rows[k], text: t, size: 13, color: 'purple', align: 'left' })));
    sc.add(T({ x: xPull, y: rows[0] + (nw ? 8 : 7.5), text: 'pulled', size: 14, color: 'orange' }));
    sc.add(T({ x: xPush, y: rows[0] + (nw ? 8 : 7.5), text: 'pushed', size: 14, color: 'green' }));
    const ch = (x, k, kind, who, v = '6', extra = {}) => {
      const c = sc.add(Chip({ x, y: rows[k] ?? k, fields: ['MEM', 'g²', [gp(k), 'purple'], [v, v === '6' ? 'blue' : 'red']], kind, cw, h: nw ? 4.4 : 5, opacity: 0, ...extra }));
      const l = sc.add(T({ x, y: (rows[k] ?? k) - (nw ? 4 : 4.3), text: who, size: 11.5, color: 'muted', opacity: 0 }));
      return [c, l];
    };
    const seed = ch(xPush, 0, 'push', 'seed (verifier)');
    const setPull = ch(xPull, 0, 'pull', 'SET, 1st access'), setPush = ch(xPush, 1, 'push', 'SET, 1st access');
    const mulPull = ch(xPull, 1, 'pull', 'MUL, 2nd access'), mulPush = ch(xPush, 2, 'push', 'MUL, 2nd access');
    const fin = ch(xPull, 2, 'pull', 'finalize, c = g²');
    const rung = (k, a, b) => sc.add(Arr({ x1: xPull + 2 * cw + .6, y1: rows[k] - .2, x2: xPush - 2 * cw - .6, y2: rows[k + 1] + .4, color: 'muted', draw: 0, head: true }));
    const r1 = rung(0), r2 = rung(1);
    const eqs = [0, 1, 2].map(k => sc.add(T({ x: (xPull + xPush) / 2, y: rows[k] + (nw ? 2.8 : 2.6), text: '= pair', size: 12, color: 'green', opacity: 0 })));
    const by = nw ? [20, 10] : [30, 17];
    const bad1 = sc.add(Chip({ x: xBad, y: by[0], fields: ['MEM', 'g²', ['g¹', 'purple'], ['7', 'red']], kind: 'pull', bad: true, cw, h: nw ? 4.4 : 5, opacity: 0 }));
    const bad2 = sc.add(Chip({ x: xBad, y: by[1], fields: ['MEM', 'g²', ['g²', 'purple'], ['7', 'red']], kind: 'push', bad: true, cw, h: nw ? 4.4 : 5, opacity: 0 }));
    const badL = sc.add(T({ x: xBad, y: by[0] + (nw ? 4.6 : 5), text: 'MUL lies: reads 7', size: 12.5, color: 'red', opacity: 0 }));
    const badNote = sc.add(T({ x: nw ? 30 : 50, y: nw ? 2.5 : 5, text: nw ? 'no seed, no finalize carry value 7' : 'nothing seeds or finalizes value 7: to balance, counts would need 2⁶⁴ − 1 steps', size: 12.5, color: 'red', opacity: 0 }));
    sc.play('Cell g² holds 6 and is accessed twice. The verifier\'s seed pushes it with count g⁰.', [fadeIn(seed), indicate(seed[0])], 1);
    sc.play('SET, the first access, pulls count g⁰ and pushes g¹. Its pull pairs with the seed.', [fadeIn([...setPull, ...setPush]), create(r1), fadeIn(eqs[0])], 1.1);
    sc.play('MUL, the second access, pulls g¹ and pushes g². Its pull pairs with SET\'s push.', [fadeIn([...mulPull, ...mulPush]), create(r2), fadeIn(eqs[1])], 1.1);
    sc.play('The finalization pulls the count the cell reached, g². Every tuple has a partner.', [fadeIn(fin), fadeIn(eqs[2]), indicate(fin[0])], 1);
    sc.play('Cheat: MUL claims the cell holds 7. Its tuples carry value 7, so they leave the honest ladder.', [to([...mulPull, ...mulPush], { opacity: .12 }), fadeOut([eqs[1], eqs[2], r2]), fadeIn([bad1, bad2, badL])], 1.3);
    sc.play('Now SET\'s push and the finalization have no partner, and the two 7-tuples have none either: the bus does not balance.', [to([setPush[0], fin[0]], { bad: true }), indicate([setPush[0], fin[0], bad1, bad2]), fadeIn(badNote)], 1.2);
  });
})();
/* ===== Figure 16: Schwartz-Zippel on a 16x16 grid ===== */
(() => {
  if (!document.getElementById('fig-sz')) return;
  const ev = (c, x) => c.reduce((acc, a) => G16.mul(acc, x) ^ a, 0);          // Horner, c = [lead..const]
  const polyFromRoots = (rs, lam) => { let c = [lam]; for (const r of rs) { const n = [...c, 0]; for (let i = 0; i < c.length; i++) n[i + 1] ^= G16.mul(c[i], r); c = n; } return c; };
  let seed = 2;
  const make = sd => {
    const R = mulberry32(sd), ri = () => Math.floor(R() * 16);
    const p = [1 + Math.floor(R() * 15), ri(), ri(), ri()];
    const nroots = [3, 2, 3, 1, 3, 0][sd % 6], roots = [];
    while (roots.length < nroots) { const r = ri(); if (!roots.includes(r)) roots.push(r); }
    const d = polyFromRoots(roots, 1 + Math.floor(R() * 15));
    const pad = [...Array(4 - d.length).fill(0), ...d];
    const q = p.map((a, i) => a ^ pad[i]);
    return { p, q };
  };
  const sc = new Scene('#fig-sz', n => n ? { x: [-2.2, 16.4], y: [-2.6, 16.6], pad: 8, controls: false } : { x: [-2, 25], y: [-2, 16.4], controls: false }, (sc, { sd = 2 }) => {
    const { p, q } = make(sd), nw = sc.narrow;
    sc.add(Shape({ paint(ctx, s, S) {
      ctx.strokeStyle = paintColor('grid'); ctx.lineWidth = 1;
      for (let i = 0; i <= 16; i++) { ctx.beginPath(); ctx.moveTo(S.X(i - .5), S.Y(-.5)); ctx.lineTo(S.X(i - .5), S.Y(15.5)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(S.X(-.5), S.Y(i - .5)); ctx.lineTo(S.X(15.5), S.Y(i - .5)); ctx.stroke(); }
      ctx.fillStyle = paintColor('muted'); ctx.font = font(S, 11, 'mono'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i < 16; i++) { ctx.fillText(hx(i), S.X(i), S.Y(-1.3)); ctx.fillText(hx(i), S.X(-1.3), S.Y(i)); }
      for (let x = 0; x < 16; x++) {
        const a = ev(p, x), b = ev(q, x);
        // One ink: p is a solid dot, q a hollow ring; a shared column gets a low-alpha band and a dashed ring.
        if (a === b) { ctx.strokeStyle = paintColor('fg'); ctx.lineWidth = 1.5; ctx.setLineDash(INK.yellow?.dash ?? []); ctx.beginPath(); ctx.arc(S.X(x), S.Y(a), 12, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = paintColor('fg'); ctx.globalAlpha = .07; ctx.fillRect(S.X(x - .5), S.Y(15.5), S.sx, 16 * S.sy); ctx.globalAlpha = 1; }
        ctx.fillStyle = paintColor('fg'); ctx.beginPath(); ctx.arc(S.X(x), S.Y(a), 5, 0, 7); ctx.fill();
        if (a !== b) { ctx.fillStyle = paintColor('bg'); ctx.strokeStyle = paintColor('fg'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(S.X(x), S.Y(b), 5.5, 0, 7); ctx.fill(); ctx.stroke(); }
      }
    } }));
    const fmt = c => c.map((a, i) => a ? `${hx(a)}${['x³', 'x²', 'x', ''][i]}` : '').filter(Boolean).join(' + ');
    const agree = [...Array(16).keys()].filter(x => ev(p, x) === ev(q, x)).length;
    if (!nw) {
      sc.add(T({ x: 17, y: 14, text: '● p(x) = ' + fmt(p), fam: 'mono', size: 14, color: 'blue', align: 'left' }));
      sc.add(T({ x: 17, y: 12.6, text: '○ q(x) = ' + fmt(q), fam: 'mono', size: 14, color: 'purple', align: 'left' }));
      sc.add(T({ x: 17, y: 10, text: `agree at ${agree} of 16 points`, size: 15, color: 'yellow', align: 'left' }));
      sc.add(T({ x: 17, y: 8.6, text: 'never more than 3 = the degree', size: 13, color: 'fg-2', align: 'left' }));
      sc.add(T({ x: 17, y: 4, text: 'horizontal: x\nvertical: value\ndashed ring: shared', size: 12, color: 'muted', align: 'left' }));
    } else sc.add(T({ x: 7.5, y: -2.3, text: `● p, ○ q agree at ${agree} of 16 x`, size: 13, color: 'yellow' }));
  });
  const out = readout(sc.fig);
  const show = () => { const { p, q } = make(seed); out.textContent = `agreements: ${[...Array(16).keys()].filter(x => ev(p, x) === ev(q, x)).length} / 16`; };
  $('#sz-new').onclick = () => { seed++; sc.rebuild({ sd: seed }); show(); };
  show();
})();

/* ===== Figure 17: multilinear extension on the square ===== */
(() => {
  if (!document.getElementById('fig-mle')) return;
  const F = { '00': 3, '10': 5, '01': 7, '11': 2 };        // key = x1 x2
  let r = [.3, .65];
  const sc = new Scene('#fig-mle', n => n ? { x: [-.35, 1.35], y: [-.95, 1.3], equal: true, pad: 10, controls: false } : { x: [-.5, 2.6], y: [-.25, 1.25], equal: true, controls: false }, sc => {
    const nw = sc.narrow;
    sc.add(Shape({ paint(ctx, s, S) {
      const [r1, r2] = r, X = S.X.bind(S), Y = S.Y.bind(S);
      // weight rectangles: corner (x1,x2) gets the rectangle opposite to it
      // One ink: the draft tinted each corner's rectangle in its own hue. Here each rectangle is labelled
      // with the corner it weighs (w₀₀ … w₁₁), and the largest weight's rectangle gets the dot-grid.
      const corners = [[0, 0], [1, 0], [0, 1], [1, 1]];
      const ws = corners.map(([a, b]) => (a ? r1 : 1 - r1) * (b ? r2 : 1 - r2)), big = ws.indexOf(Math.max(...ws));
      corners.forEach(([a, b], i) => {
        const x0 = a ? 0 : r1, x1 = a ? r1 : 1, y0 = b ? 0 : r2, y1 = b ? r2 : 1;
        if (i === big) { ctx.fillStyle = fillStyle(ctx, 'orange'); ctx.fillRect(X(x0), Y(y1), (x1 - x0) * S.sx, (y1 - y0) * S.sy); }
        const w = ws[i], t = `w${'₀₁'[a]}${'₀₁'[b]} ${w.toFixed(2)}`;
        ctx.font = font(S, 12.5, 'mono'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if ((x1 - x0) * S.sx > 64 && (y1 - y0) * S.sy > 22) {
          const tw = ctx.measureText(t).width, cx = X((x0 + x1) / 2), cy = Y((y0 + y1) / 2);
          ctx.fillStyle = paintColor('bg'); ctx.fillRect(cx - tw / 2 - 3, cy - 9, tw + 6, 18);
          ctx.fillStyle = paintColor('fg'); ctx.fillText(t, cx, cy);
        }
      });
      ctx.strokeStyle = paintColor('fg-2'); ctx.lineWidth = 1.5; ctx.strokeRect(X(0), Y(1), S.sx, S.sy);
      ctx.setLineDash([4, 4]); ctx.strokeStyle = paintColor('muted'); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(r1), Y(0)); ctx.lineTo(X(r1), Y(1)); ctx.moveTo(X(0), Y(r2)); ctx.lineTo(X(1), Y(r2)); ctx.stroke(); ctx.setLineDash([]);
      corners.forEach(([a, b], i) => {
        ctx.fillStyle = paintColor('fg'); ctx.beginPath(); ctx.arc(X(a), Y(b), 16, 0, 7); ctx.fill();
        ctx.fillStyle = paintColor('bg'); ctx.font = font(S, 15, 'mono', 600); ctx.fillText(F[`${a}${b}`], X(a), Y(b));
        ctx.fillStyle = paintColor('muted'); ctx.font = font(S, 11.5, 'mono'); ctx.fillText(`x=(${a},${b})`, X(a), Y(b) + (b ? -26 : 26));
      });
      // the challenge r: a dashed ring around a small dot
      ctx.fillStyle = paintColor('fg'); ctx.beginPath(); ctx.arc(X(r1), Y(r2), 3.5, 0, 7); ctx.fill();
      ctx.strokeStyle = paintColor('fg'); ctx.lineWidth = 1.5; ctx.setLineDash(INK.yellow?.dash ?? []); ctx.beginPath(); ctx.arc(X(r1), Y(r2), 11, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      const v = (1 - r1) * (1 - r2) * 3 + r1 * (1 - r2) * 5 + (1 - r1) * r2 * 7 + r1 * r2 * 2;
      const tx = nw ? .5 : 1.25, ty = nw ? -.45 : .85;
      ctx.textAlign = nw ? 'center' : 'left'; ctx.font = font(S, 14.5, 'mono'); ctx.fillStyle = paintColor('fg');
      const lines = [`r = (${r1.toFixed(2)}, ${r2.toFixed(2)})`, ...(nw ? [] : ['w₀₀ + w₁₀ + w₀₁ + w₁₁ = 1']), `f̃(r) = 3·${((1 - r1) * (1 - r2)).toFixed(2)} + 5·${(r1 * (1 - r2)).toFixed(2)}`, `     + 7·${((1 - r1) * r2).toFixed(2)} + 2·${(r1 * r2).toFixed(2)}`, `     = ${v.toFixed(3)}`];
      lines.forEach((t, i) => ctx.fillText(t, X(tx), Y(ty) + i * fpx(S, 14.5) * 1.5));
    } }));
  });
  sc.onPointer((x, y, type) => { if (type === 'down' || type === 'drag') { r = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))]; sc.render(); out(); } });
  const out = () => { readout(sc.fig).textContent = `weights sum to 1`; };
  out();
  // Keyboard: arrow keys move r when the canvas has focus.
  sc.canvas.tabIndex = 0;
  sc.canvas.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }[e.key];
    if (!d) return; e.preventDefault();
    r = [Math.max(0, Math.min(1, r[0] + d[0])), Math.max(0, Math.min(1, r[1] + d[1]))]; sc.render();
  });
})();

/* ===== Figure 18: sumcheck in F16 ===== */
(() => {
  if (!document.getElementById('fig-sumcheck')) return;
  new Scene('#fig-sumcheck', n => n ? { x: [0, 60], y: [0, 96], pad: 8 } : { x: [0, 100], y: [0, 62], pad: 14 }, sc => {
    const nw = sc.narrow;
    const tx = nw ? 4 : 3, ty = nw ? 89 : 55, rh = nw ? 5.4 : 5.2, cx = [0, 9, 17, 25].map(v => tx + v * (nw ? 1.15 : 1));
    const head = ['x₁x₂', 'f', 'g', 'f·g'].map((t, i) => sc.add(T({ x: cx[i] + 3, y: ty, text: t, fam: 'mono', size: 13, color: 'muted' })));
    const F = [3, 5, 7, 2], G = [4, 1, 6, 0xb], rows = ['00', '10', '01', '11'];
    const cells = rows.map((x, k) => [x, hx(F[k]), hx(G[k]), hx(G16.mul(F[k], G[k]))].map((t, i) => sc.add(T({ x: cx[i] + 3, y: ty - (k + 1) * rh, text: t, fam: 'mono', size: 15, color: i === 0 ? 'muted' : i === 3 ? 'fg-2' : 'blue' }))));
    const sumL = sc.add(T({ x: tx, y: ty - 5.2 * rh, text: 'S = c + 5 + 1 + 5 = d', fam: 'mono', size: 15, color: 'blue', align: 'left', opacity: 0 }));
    // folded tables
    const f1 = sc.add(T({ x: tx, y: ty - 6.6 * rh, text: 'after r₁ = 7:  f = (2, f)   g = (c, 3)', fam: 'mono', size: 13.5, color: 'fg-2', align: 'left', opacity: 0 }));
    const f2 = sc.add(T({ x: tx, y: ty - 7.6 * rh, text: 'after r₂ = b:  f̃ = 4      g̃ = f', fam: 'mono', size: 13.5, color: 'fg-2', align: 'left', opacity: 0 }));
    const lx = nw ? 4 : 47, ly = nw ? 42 : 55, lh = nw ? 4.6 : 5.6;
    const L = (k, t, c = 'fg') => sc.add(T({ x: lx, y: ly - k * lh, text: t, fam: 'mono', size: nw ? 12.5 : 14, color: c, align: 'left', opacity: 0 }));
    const l = [
      L(0, 'round 1   prover: h₁(Y) = d + c·Y + Y²', 'blue'),
      L(1, '          check h₁(0) + h₁(1) = d + 0 = d  ✓', 'green'),
      L(2, '          verifier: r₁ = 7 → claim h₁(7) = 9', 'yellow'),
      L(3.4, 'round 2   prover: h₂(Y) = b + e·Y + 7·Y²', 'blue'),
      L(4.4, '          check h₂(0) + h₂(1) = b + 2 = 9  ✓', 'green'),
      L(5.4, '          verifier: r₂ = b → claim h₂(b) = 9', 'yellow'),
      L(6.8, 'end       f̃(7, b) · g̃(7, b) = 4 · f = 9  ✓', 'green'),
    ];
    sc.play('Two columns f and g of four rows in F16, and their row-by-row product.', [indicate(cells.flat())], .9);
    sc.play('The prover claims the sum of f·g over the four rows: S = d (additions are XOR).', [fadeIn(sumL)], .9);
    sc.play('Round 1: the prover sends h₁(Y), the sum with the first variable free. Degree 2, because f·g has degree 2 in each variable.', [fadeIn(l[0])], 1);
    sc.play('The verifier checks h₁(0) + h₁(1) = S: the two halves of the table add up to the claim.', [fadeIn(l[1])], 1);
    sc.play('The verifier draws r₁ = 7. The claim becomes h₁(7) = 9, a sum over two rows of the folded table.', [fadeIn(l[2]), fadeIn(f1)], 1.1);
    sc.play('Round 2 repeats with the second variable: h₂, its check, and the challenge r₂ = b.', [lagged([fadeIn(l[3]), fadeIn(l[4]), fadeIn(l[5])], .5)], 1.4);
    sc.play('No variable is left. The verifier needs f̃(7, b) = 4 and g̃(7, b) = f, and 4 · f = 9 matches the last claim.', [fadeIn(f2), fadeIn(l[6]), indicate(l[6])], 1.1);
  });
})();
