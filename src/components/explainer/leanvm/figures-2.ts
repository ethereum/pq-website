// @ts-nocheck
/* =====================================================================================================
   leanVM figures, sections 8–15 (Figures 19–40). The page's ink is set once in figures-1.ts; this
   module follows its mapping and never calls setInk:
     blue = prover's data: solid line, plain fill      yellow = verifier's challenge: dashed, plain
     teal = public: dotted line                        purple = hint / pending: dotted over the dot-grid
     green = push / accepted: solid, inverted fill     orange = pull: solid, dot-grid fill
     red = cheat / error: dashed, inverted fill
   Outlined boxes keep a plain fill and carry their meaning in the outline. A filled mark (a 1-bit, an
   active cell, a bar) is drawn in the solid ink ('fg') or the secondary ink ('muted'), with text on it
   in the background color. Highlight bands are the ink at low alpha with a dashed edge (the challenge).
   ===================================================================================================== */
import { $, $$, css, range, ease, paintColor, fillStyle, INK, DASH, Scene, to, fadeIn, fadeOut, create, indicate, lagged, Shape, Line, Rect } from '../../../lib/explainer-runtime';
import { G16, hx, font, Box, T, Arr, SUP, hitBoxes } from './shared';

// The live readout line under a canvas, as in figures-1.ts.
const readout = fig => {
  let el = fig.querySelector('.readout');
  if (!el) {
    el = document.createElement('p'); el.className = 'readout'; el.setAttribute('aria-live', 'polite');
    el.style.cssText = "margin:8px 0 0;font-family:'JetBrains Mono', 'Courier New', monospace;font-size:12px;letter-spacing:.04em;color:var(--text-secondary);font-variant-numeric:tabular-nums";
    fig.querySelector('.ex-stage').appendChild(el);
  }
  return el;
};
// A highlight band (the draft's translucent challenge wash): ink at low alpha, with a dashed edge.
const band = (ctx, x, y, w, h) => {
  ctx.save();
  ctx.fillStyle = paintColor('fg'); ctx.globalAlpha *= .07; ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.save(); ctx.strokeStyle = paintColor('fg'); ctx.lineWidth = 1; ctx.setLineDash(DASH.dashed); ctx.strokeRect(x, y, w, h); ctx.restore();
};
const has = id => !!document.getElementById(id);

/* ===== Figure 19: product check over F16 ===== */
(() => {
  if (!has('fig-prod')) return;
  let cheat = true;
  const push = [3, 6, 9];
  const sc = new Scene('#fig-prod', n => n ? { x: [0, 60], y: [0, 72], pad: 8, controls: false } : { x: [0, 100], y: [0, 50], controls: false }, sc => {
    const nw = sc.narrow, pull = cheat ? [3, 6, 0xa] : [9, 3, 6];
    const P = b => push.reduce((a, t) => G16.mul(a, b ^ t), 1), Q = b => pull.reduce((a, t) => G16.mul(a, b ^ t), 1);
    sc.add(T({ x: nw ? 2 : 4, y: nw ? 68 : 46, text: 'pushed fingerprints', size: 13, color: 'green', align: 'left' }));
    push.forEach((t, i) => sc.add(Box({ x: (nw ? 6 : 8) + i * 7, y: nw ? 62 : 40, w: 6, h: 5, text: hx(t), size: 16, stroke: 'green' })));
    sc.add(T({ x: nw ? 32 : 34, y: nw ? 68 : 46, text: 'pulled fingerprints', size: 13, color: 'orange', align: 'left' }));
    pull.forEach((t, i) => sc.add(Box({ x: (nw ? 36 : 38) + i * 7, y: nw ? 62 : 40, w: 6, h: 5, text: hx(t), size: 16, stroke: cheat && t === 0xa ? 'red' : 'orange', lw: cheat && t === 0xa ? 3 : 1.5 })));
    if (!nw) sc.add(T({ x: 64, y: 40, text: cheat ? 'one tuple changed: 9 → a' : 'same multiset, other order', size: 13.5, color: cheat ? 'red' : 'green', align: 'left' }));
    const per = nw ? 8 : 16, gx = nw ? 3 : 4, gw = nw ? 6.8 : 5.8, gy = nw ? 46 : 24;
    sc.add(T({ x: gx, y: gy + 7, text: 'β =', size: 12.5, color: 'yellow', align: 'left' }));
    let agree = 0;
    for (let b = 0; b < 16; b++) {
      const x = gx + (b % per) * gw + gw / 2, y = gy - Math.floor(b / per) * 20, eq = P(b) === Q(b);
      if (eq) agree++;
      sc.add(T({ x, y: y + 4.2, text: hx(b), fam: 'mono', size: 13, color: 'yellow' }));
      // agreeing cell: solid outline; disagreeing cell: dashed outline (error), muted values
      sc.add(Box({ x, y: y - 2, w: gw - .7, h: 9.5, text: `${hx(P(b))}\n${hx(Q(b))}`, size: 13.5, fill: 'bg', stroke: eq ? 'green' : 'red', tc: eq ? 'fg' : 'muted' }));
    }
    sc.add(T({ x: nw ? 30 : 50, y: nw ? 3 : 6, text: `the two products agree at ${agree} of the 16 values of β`, size: 14, color: agree === 16 ? 'green' : 'red' }));
  });
  const out = readout(sc.fig);
  const upd = () => { sc.rebuild({}); $('#prod-cheat').setAttribute('aria-pressed', cheat); $('#prod-honest').setAttribute('aria-pressed', !cheat); out.textContent = 'top: pushed product · bottom: pulled product · dashed cell: the products differ'; };
  $('#prod-cheat').onclick = () => { cheat = true; upd(); };
  $('#prod-honest').onclick = () => { cheat = false; upd(); };
  upd();
})();

/* ===== Figure 20: GKR walks down the product tree ===== */
(() => {
  if (!has('fig-gkr')) return;
  const layers = [[3, 7, 2, 9, 5, 0xe, 4, 0xb]];
  while (layers.at(-1).length > 1) { const L = layers.at(-1); layers.push(L.filter((_, i) => i % 2 === 0).map((v, i) => G16.mul(v, L[2 * i + 1]))); }
  new Scene('#fig-gkr', n => n ? { x: [0, 60], y: [0, 69], pad: 8 } : { x: [0, 100], y: [0, 50], pad: 14 }, sc => {
    const nw = sc.narrow, W = nw ? 56 : 62, x0 = nw ? 2 : 3, ys = nw ? [30, 42, 54, 64] : [8, 20, 32, 44];
    const nodes = layers.map((L, i) => L.map((v, k) => {
      const x = x0 + (k + .5) * W / L.length;
      return sc.add(Box({ x, y: ys[i], w: 5.6, h: nw ? 5 : 5.6, text: hx(v), size: 15, stroke: i === 0 ? 'blue' : 'rule', opacity: 0, tag: 'L' + i }));
    }));
    const edges = [];
    for (let i = 1; i < layers.length; i++) layers[i].forEach((_, k) => [0, 1].forEach(c => {
      const a = nodes[i][k], b = nodes[i - 1][2 * k + c];
      edges.push([i, sc.add(Line({ x1: a.x, y1: a.y - 2.9, x2: b.x, y2: b.y + 2.9, color: 'rule', width: 1.5, draw: 0 }))]);
    }));
    const lab = (i, t) => sc.add(T({ x: nw ? 30 : 68, y: nw ? ys[i] - (i === 0 ? 8 : 0) : ys[i], text: t, size: 12.5, color: 'muted', align: nw ? 'center' : 'left', opacity: 0 }));
    const labs = [lab(0, nw ? '' : 'layer 0: leaves β − π(t)'), lab(1, nw ? '' : 'layer 1'), lab(2, nw ? '' : 'layer 2'), lab(3, nw ? '' : 'layer 3: root R = f')];
    // the current claim: a band over one layer (ink at low alpha, dashed edge: a challenge point)
    const bandO = sc.add(Shape({ y: ys[3], opacity: 0, paint(ctx, s, S) { band(ctx, S.X(x0 - 1), S.Y(s.y + 4), (W + 2) * S.sx, 8 * S.sy); } }));
    const claims = ['claim: the root is R = f', 'claim: Ṽ₂ at a random point', 'claim: Ṽ₁ at a random point', 'claim: Ṽ₀(ζ), on the leaves'];
    const C = claims.map((t, i) => sc.add(T({ x: nw ? 30 : 68, y: nw ? 20 - i * 4.5 : ys[3 - i] - 4.4, text: t, size: 13, color: 'yellow', align: nw ? 'center' : 'left', opacity: 0 })));
    sc.play('Eight leaves, one per tuple: the values β − π(t), here in F16.', [lagged(nodes[0].map(fadeIn), .2), fadeIn(labs[0])], 1);
    for (let i = 1; i < layers.length; i++) sc.play(i === 3 ? 'The root is the product of all leaves: R = f.' : `Layer ${i}: each node is the product of its two children.`, [create(edges.filter(e => e[0] === i).map(e => e[1])), lagged(nodes[i].map(fadeIn), .2), fadeIn(labs[i])], 1);
    sc.play('Now the check runs top-down. The prover claims the root value R.', [fadeIn(bandO), fadeIn(C[0]), indicate(nodes[3])], .9);
    sc.play('One sumcheck turns the claim on layer 3 into one claim on layer 2, at a random point.', [to(bandO, { y: ys[2] }), fadeIn(C[1])], 1.1);
    sc.play('The same step again: a claim on layer 1.', [to(bandO, { y: ys[1] }), fadeIn(C[2])], 1);
    sc.play('And again: the walk ends with one claim on the leaves, Ṽ₀ at a random point ζ. The leaves come from the tables (Figure 21).', [to(bandO, { y: ys[0] }), fadeIn(C[3])], 1.1);
  });
})();

/* ===== Figure 21: the push-side leaves of the running example ===== */
(() => {
  if (!has('fig-leaves')) return;
  // public blocks: dotted outline; blocks from the prover's tables: solid; padding: thin, marked 1
  const blocks = [['memory seed', 8, 'teal'], ['bytecode seed', 4, 'teal'], ['start', 1, 'teal'], ['XOR row', 5, 'blue'], ['MUL row', 5, 'blue'], ['SET row', 3, 'blue'], ['padding: 1', 6, 'muted']];
  const notes = ['The memory seed: 8 leaves, one per cell, from the committed memory columns.', 'The bytecode seed: 4 leaves, one per instruction, from the public program.', 'The start state (g⁰, g⁰): one public leaf.', 'The XOR row\'s five pushes: state, bytecode, three memory cells. Tables come in opcode order.', 'The MUL row\'s five pushes.', 'The SET row\'s three pushes: state, bytecode, one cell.', 'Six 1s pad the stack to 32 = 2⁵ leaves. A 1 changes no product.'];
  new Scene('#fig-leaves', n => n ? { x: [0, 60], y: [0, 63], pad: 8 } : { x: [0, 100], y: [0, 42], pad: 14 }, sc => {
    const nw = sc.narrow, per = 32, cw = nw ? 1.62 : 2.85, x0 = nw ? 1.2 : 2, y0 = nw ? 46 : 26, rowGap = nw ? 22 : 0;
    let k = 0;
    blocks.forEach(([name, n, c], bi) => {
      const cells = [];
      for (let j = 0; j < n; j++, k++) {
        const x = x0 + (k % per) * cw + cw / 2 + bi * .7 - (nw && k >= per ? 3.5 : 0), y = y0 - Math.floor(k / per) * rowGap;
        cells.push(sc.add(Box({ x, y, w: cw - .5, h: nw ? 7 : 8, text: c === 'muted' && !nw ? '1' : '', size: 12, fill: 'bg', stroke: c, lw: c === 'muted' ? 1 : 1.5, tc: 'muted', opacity: 0 })));
      }
      const mid = k - n / 2, mx = x0 + bi * .7 - (nw && k > per ? 3.5 : 0) + (Math.floor(mid) % per) * cw + (mid % 1 ? cw : cw / 2), my = y0 - Math.floor((k - 1) / per) * rowGap;
      const lb = sc.add(T({ x: mx, y: my + (bi % 2 ? -8.5 : 8.5) * (nw ? .85 : 1) + (nw ? (bi % 2 ? -3.5 * ((bi >> 1) % 2) : 3.5 * ((bi >> 1) % 2)) : 0), text: nw ? `${name.split(':')[0]}` : `${name}${c === 'muted' ? '' : ' · ' + n}`, size: nw ? 11 : 12, color: c === 'muted' ? 'muted' : 'fg', opacity: 0 }));
      sc.play(notes[bi], [lagged(cells.map(o => to(o, { opacity: 1 })), .5), fadeIn(lb)], .9);
    });
  });
})();

/* ===== Figure 22: padding cannot forge a tuple ===== */
(() => {
  if (!has('fig-pad')) return;
  new Scene('#fig-pad', n => n ? { x: [0, 60], y: [0, 66], pad: 8 } : { x: [0, 100], y: [0, 44], pad: 14 }, sc => {
    const nw = sc.narrow, fw = nw ? 9.4 : 11, h = nw ? 5 : 6;
    const rowsY = nw ? [52, 30] : [33, 17];
    const sides = [['push', 'green', ['β − π₁', 'β − π₂', 'β − π₃'], ['1 − π(Δ)', '1']], ['pull', 'orange', ['β − π₁', 'β − π₂', 'β − π₃'], ['1', '1 − π(Δ′)']]];
    const objs = sides.map(([name, c, real, pad], s) => {
      const y = rowsY[s], x0 = nw ? 6 : 14;
      const L = sc.add(T({ x: nw ? 1 : 2, y: y + (nw ? 6 : 0), text: name, size: 14, color: c, align: 'left', opacity: 0 }));
      const R = real.map((t, i) => sc.add(Box({ x: x0 + i * (fw + 1) + fw / 2, y, w: fw, h, text: t, size: 13, stroke: c, opacity: 0 })));
      const Pd = pad.map((t, i) => sc.add(Box({ x: x0 + (nw ? i : 3 + i) * (fw + 1) + fw / 2 + (nw ? 0 : 2), y: nw ? y - h - 2 : y, w: fw, h, text: t, size: 13, stroke: 'muted', lw: 1, tc: 'muted', opacity: 0 })));
      return { L, R, Pd };
    });
    const ex = nw ? 30 : 89;
    const note1 = sc.add(T({ x: ex, y: nw ? 12 : 31, text: 'factors with β\n(dashed): the real tuples', size: 13, color: 'yellow', opacity: 0 }));
    const note2 = sc.add(T({ x: ex, y: nw ? 5 : 19, text: 'factors without β:\npadding, honest or not', size: 13, color: 'muted', opacity: 0 }));
    const concl = sc.add(T({ x: nw ? 30 : 50, y: nw ? 18 : 5, text: nw ? 'equal products ⇒ the β-factors match' : 'equal products ⇒ the factors containing β match ⇒ the real tuples balance', size: 14, color: 'green', opacity: 0 }));
    sc.play('Each side\'s product, factor by factor: one factor per leaf.', [fadeIn(objs.flatMap(o => [o.L, ...o.R, ...o.Pd]))], 1);
    sc.play('Real tuples give factors β − π(t): each one is a root in β.', [to(objs.flatMap(o => o.R), { stroke: 'yellow' }), fadeIn(note1)], 1);
    sc.play('Padding leaves are 1 if honest and 1 − π(Δ) if not. Either way, β has cancelled out of them.', [indicate(objs.flatMap(o => o.Pd)), fadeIn(note2)], 1);
    sc.play('Two equal polynomials in β have the same roots in β. So the real tuples on both sides are the same multiset: padding can neither add nor hide one.', [fadeIn(concl)], 1.2);
  });
})();

/* ===== Figure 23: back-loaded batched sumcheck ===== */
(() => {
  if (!has('fig-back')) return;
  const tabs = [['XOR', 8], ['MUL', 7], ['SET', 6], ['DEREF', 6], ['JUMP', 5], ['KECCAK', 4]];
  new Scene('#fig-back', n => n ? { x: [0, 60], y: [0, 60], pad: 8 } : { x: [0, 100], y: [0, 42], pad: 14 }, sc => {
    const nw = sc.narrow, x0 = nw ? 14 : 16, cw = nw ? 5.4 : 8.5, rh = nw ? 6.6 : 5, y0 = nw ? 46 : 32;
    for (let r = 0; r < 8; r++) sc.add(T({ x: x0 + r * cw + cw / 2, y: y0 + rh * .9, text: (nw ? '' : 'round ') + (r + 1), size: 11, color: 'muted' }));
    const bars = tabs.map(([name, tau], i) => {
      const y = y0 - i * rh;
      sc.add(T({ x: x0 - 1.5, y, text: `${name} 2${SUP[tau]}`, size: 12.5, fam: 'mono', align: 'right', color: 'fg-2' }));
      // a table's variables: outlined (prover's data) until its round comes, then filled
      return [...Array(tau)].map((_, j) => sc.add(Box({ x: x0 + (8 - tau + j) * cw + cw / 2, y, w: cw - .6, h: rh - 1.4, fill: 'bg', stroke: 'blue', text: '', opacity: .35 })));
    });
    const sweep = sc.add(Shape({ k: 0, paint(ctx, s, S) { if (s.k <= 0) return; band(ctx, S.X(x0), S.Y(y0 + rh * .5), s.k * cw * S.sx, (6 * rh) * S.sy); } }));
    const endL = sc.add(T({ x: nw ? 30 : 50, y: nw ? 4 : 2.5, text: 'end: one value per column, at a prefix of the same random point', size: 13.5, color: 'green', opacity: 0 }));
    for (let r = 0; r < 8; r++) {
      const joining = tabs.filter(([, tau]) => 8 - tau === r).map(([n]) => n);
      const lbl = r === 0 ? 'Round 1 removes the top variable. Only XOR, the largest table, uses it.' : joining.length ? `Round ${r + 1}: ${joining.join(' and ')} join${joining.length > 1 ? '' : 's'}, with exactly ${8 - r} variables left.` : `Round ${r + 1}: every table takes part; one more variable is fixed to a random value.`;
      sc.play(lbl, [to(sweep, { k: r + 1 }), ...bars.map(b => b[r - (8 - b.length)] ? to(b.slice(0, r - (8 - b.length) + 1), { opacity: 1, fill: 'muted' }) : [])].flat(), .7);
    }
    sc.play('After the last round the verifier holds one value per column of every table.', [fadeIn(endL)], .8);
  });
})();

/* ===== Figure 24: stacking ===== */
(() => {
  if (!has('fig-stack')) return;
  // Six columns told apart by their labels; alternate columns are filled so neighbors stay distinct.
  const cols = [['P₁', 8], ['P₂', 8], ['P₃', 4], ['P₄', 2], ['P₅', 2], ['P₆', 1]];
  new Scene('#fig-stack', n => n ? { x: [0, 60], y: [0, 60], pad: 8 } : { x: [0, 100], y: [0, 40], pad: 14 }, sc => {
    const nw = sc.narrow, ch = nw ? 3.2 : 2.9, cw = nw ? 3.5 : 2.95;
    const per = nw ? 16 : 32, sx0 = nw ? 2 : 3, sy = nw ? 20 : 9;
    let off = 0; const groups = [];
    cols.forEach(([name, n], i) => {
      const gx = (nw ? 4 : 8) + i * (nw ? 9.5 : 14), gy = nw ? 56 : 36;
      const cells = [];
      for (let j = 0; j < n; j++) {
        const k = off + j, tx = sx0 + (k % per) * cw + cw / 2, ty = sy - Math.floor(k / per) * (nw ? 9 : 0);
        cells.push([sc.add(Box({ x: gx, y: gy - j * ch, w: nw ? 4 : 5, h: ch - .5, fill: i % 2 ? 'bg' : 'muted', stroke: 'fg', lw: 1 })), tx, ty]);
      }
      const lab = sc.add(T({ x: gx, y: gy + 2.6, text: `${name} · ${n}`, size: 12, color: 'fg' }));
      const lab2 = sc.add(T({ x: sx0 + ((off + n / 2) % per) * cw, y: sy - Math.floor(off / per) * (nw ? 9 : 0) + (i % 2 ? -3.4 : 3.4), text: n > 1 ? `${name} @ ${off}` : name, size: 11.5, color: 'fg', opacity: 0 }));
      groups.push({ cells, lab, lab2, off, n }); off += n;
    });
    const zeros = []; for (let k = off; k < 32; k++) zeros.push(sc.add(Box({ x: sx0 + (k % per) * cw + cw / 2, y: sy - Math.floor(k / per) * (nw ? 9 : 0), w: cw - .4, h: ch - .5, text: '0', size: 11, fill: 'bg', stroke: 'rule', tc: 'muted', opacity: 0 })));
    const qlab = sc.add(T({ x: sx0, y: sy + (nw ? 7 : 7.4), text: 'q: 25 values, then zeros up to 2⁵ = 32', size: 13, color: 'fg-2', align: 'left', opacity: 0 }));
    sc.play('Six columns of heights 8, 8, 4, 2, 2 and 1, already sorted largest first.', [indicate(groups.map(g => g.lab))], .9);
    groups.forEach((g, i) => sc.play(i === 0 ? 'Lay them end to end: P₁ fills positions 0 to 7.' : i === 2 ? 'P₃ starts at 16, a multiple of its height 4: its position is fixed by the top bits of the index.' : i === 5 ? 'The last column, of height 1, sits at 24.' : `${cols[i][0]} starts at ${g.off}.`, [lagged(g.cells.map(([o, tx, ty]) => to(o, { x: tx, y: ty, w: cw - .4 })), .3), fadeIn(g.lab2), fadeIn(qlab)], .8));
    sc.play('Zeros pad the vector to 32 values. The prover commits to this one vector.', [lagged(zeros.map(fadeIn), .3)], .8);
  });
})();

/* ===== Figure 25: Reed-Solomon distance ===== */
(() => {
  if (!has('fig-rs')) return;
  const B = [[1, 1, 1, 1, 1, 1, 1, 1], [0, 1, 2, 3, 4, 5, 6, 7], [0, 0, 1, 1, 6, 6, 7, 7], [0, 0, 2, 3, 0xb, 0xd, 1, 6]];
  const enc = m => [...Array(8).keys()].map(x => m.reduce((a, c, j) => a ^ G16.mul(c, B[j][x]), 0));
  const M0 = [1, 2, 3, 4]; let m = [...M0];
  const sc = new Scene('#fig-rs', n => n ? { x: [0, 60], y: [0, 60], pad: 8, controls: false } : { x: [0, 100], y: [0, 42], controls: false }, sc => {
    const nw = sc.narrow, base = enc(M0), cur = enc(m);
    sc.add(T({ x: nw ? 2 : 4, y: nw ? 54 : 37, text: 'message: coefficients on the novel basis', size: 13, color: 'fg-2', align: 'left' }));
    m.forEach((v, i) => sc.add(Box({ x: (nw ? 10 : 30) + i * (nw ? 10 : 8), y: nw ? 47 : 30, w: nw ? 8 : 6.5, h: 6, text: hx(v), size: 17, stroke: v !== M0[i] ? 'red' : 'blue', lw: v !== M0[i] ? 3 : 1.5 })));
    sc.add(T({ x: nw ? 2 : 4, y: nw ? 35 : 20, text: 'codeword: values at the points 0 … 7', size: 13, color: 'fg-2', align: 'left' }));
    let ch = 0;
    cur.forEach((v, x) => {
      const diff = v !== base[x]; if (diff) ch++;
      const X = (nw ? 5.5 : 22) + x * (nw ? 7 : 8);
      sc.add(T({ x: X, y: nw ? 31 : 16.5, text: hx(x), size: 11.5, color: 'muted', fam: 'mono' }));
      sc.add(Box({ x: X, y: nw ? 25 : 10.5, w: nw ? 6 : 6.5, h: 6, text: hx(v), size: 17, stroke: diff ? 'red' : 'green', lw: diff ? 3 : 1.5 }));
    });
    sc.add(T({ x: nw ? 30 : 50, y: nw ? 13 : 3, text: ch ? `${ch} of 8 symbols changed (always at least 5)` : 'the honest codeword', size: 14, color: ch ? 'red' : 'green' }));
  });
  const out = readout(sc.fig);
  $$('[data-rs]', sc.fig).forEach(b => b.onclick = () => { const i = +b.dataset.rs; if (i < 0) m = [...M0]; else m[i] = (m[i] + 5) % 16; sc.rebuild({}); out.textContent = `message (${m.map(hx).join(', ')}) · changed symbols have a dashed double outline`; });
  out.textContent = 'message (1, 2, 3, 4)';
})();

/* ===== Figure 26: the additive NTT ===== */
(() => {
  if (!has('fig-ntt')) return;
  const st0 = [1, 2, 3, 4, 1, 2, 3, 4], st1 = [1, 2, 2, 6, 0xb, 9, 8, 0xd], st2 = [1, 3, 0xe, 8, 9, 0, 0, 0xd];
  new Scene('#fig-ntt', n => n ? { x: [0, 60], y: [0, 72], pad: 8 } : { x: [0, 100], y: [0, 50], pad: 14 }, sc => {
    const nw = sc.narrow, cw = nw ? 7 : 9, x0 = nw ? 2 : 22, ys = nw ? [62, 38, 14] : [43, 25, 7];
    const X = i => x0 + i * cw + cw / 2;
    const row = (vals, y, c, op = 0) => vals.map((v, i) => sc.add(Box({ x: X(i), y, w: cw - 1.4, h: nw ? 5.5 : 6, text: hx(v), size: 16, stroke: c, opacity: op })));
    if (!nw) [['tiled coefficients', 0], ['after stage 1', 1], ['evaluations', 2]].forEach(([t, k]) => sc.add(T({ x: 3, y: ys[k], text: t, size: 12.5, color: 'muted', align: 'left' })));
    const r0 = row(st0, ys[0], 'blue', 1), r1 = row(st1, ys[1], 'fg-2'), r2 = row(st2, ys[2], 'green');
    const fly = (y1, y2, pairs, tw) => pairs.map(([u, v], k) => [
      sc.add(Line({ x1: X(u), y1: y1 - 3.3, x2: X(u), y2: y2 + 3.3, color: 'muted', width: 1.3, draw: 0 })),
      sc.add(Line({ x1: X(v), y1: y1 - 3.3, x2: X(u), y2: y2 + 3.3, color: 'muted', width: 1.3, draw: 0 })),
      sc.add(Line({ x1: X(u), y1: y1 - 3.3, x2: X(v), y2: y2 + 3.3, color: 'muted', width: 1.3, draw: 0 })),
      sc.add(Line({ x1: X(v), y1: y1 - 3.3, x2: X(v), y2: y2 + 3.3, color: 'muted', width: 1.3, draw: 0 })),
      sc.add(T({ x: (X(u) + X(v)) / 2, y: (y1 + y2) / 2, text: 't=' + hx(tw[k]), size: 11.5, fam: 'mono', color: 'fg', plate: true, opacity: 0 })),
    ]);
    const s1 = fly(ys[0], ys[1], [[0, 2], [1, 3], [4, 6], [5, 7]], [0, 0, 6, 6]);
    const s2 = fly(ys[1], ys[2], [[0, 1], [2, 3], [4, 5], [6, 7]], [0, 2, 4, 6]);
    sc.play('Copy the four coefficients (1, 2, 3, 4) twice: one slot per evaluation point 0 to 7.', [indicate(r0)], .9);
    sc.play('Stage 1: butterflies between slots two apart. Twiddle 0 for slots 0-3, and 6 = Ŵ₁(4) for slots 4-7.', [create(s1.flatMap(b => b.slice(0, 4))), fadeIn(s1.map(b => b[4]))], 1.2);
    sc.play('Each butterfly sends (u, v) to (u + t·v, u + t·v + v). Example: slots 4 and 6 give 1 + 6·3 = b and b + 3 = 8.', [lagged(r1.map(fadeIn), .2)], 1.2);
    sc.play('Stage 2: butterflies between neighbors, with twiddles 0, 2, 4, 6 = the points 0, 2, 4, 6 themselves.', [create(s2.flatMap(b => b.slice(0, 4))), fadeIn(s2.map(b => b[4]))], 1.2);
    sc.play('The result is the codeword 1 3 e 8 9 0 0 d, the same as evaluating the polynomial at each point directly.', [lagged(r2.map(fadeIn), .2), indicate(r2)], 1.2);
  });
})();

/* ===== Figure 27: Merkle tree over columns ===== */
(() => {
  if (!has('fig-merkle')) return;
  new Scene('#fig-merkle', n => n ? { x: [0, 60], y: [0, 72], pad: 8 } : { x: [0, 100], y: [0, 50], pad: 14 }, sc => {
    const nw = sc.narrow, cw = nw ? 6.8 : 7.2, x0 = nw ? 3 : 26, my = nw ? 66 : 46, rh = nw ? 4 : 3.6;
    const X = i => x0 + i * cw + cw / 2;
    const grid = [];
    for (let l = 0; l < 4; l++) for (let p = 0; p < 8; p++) grid.push(sc.add(Box({ x: X(p), y: my - l * rh, w: cw - 1, h: rh - .6, fill: 'bg', stroke: 'blue', lw: 1, opacity: .45 + .1 * l, tag: 'c' + p })));
    if (!nw) for (let l = 0; l < 4; l++) sc.add(T({ x: x0 - 2, y: my - l * rh, text: `lane ${l}`, size: 11.5, color: 'muted', align: 'right' }));
    const ly = nw ? 44 : 27;
    // hashes are public: dotted outline
    const leaves = [...Array(8)].map((_, p) => sc.add(Box({ x: X(p), y: ly, w: cw - 1.4, h: nw ? 4.6 : 5, text: 'H', size: 13, fam: 'sans', stroke: 'teal', opacity: 0 })));
    const lines = [...Array(8)].map((_, p) => sc.add(Line({ x1: X(p), y1: my - 3 * rh - rh / 2, x2: X(p), y2: ly + 2.6, color: 'rule', width: 1.2, draw: 0 })));
    const lvl = (n, y) => [...Array(n)].map((_, k) => { const span = 8 / n; return sc.add(Box({ x: x0 + (k + .5) * span * cw, y, w: cw - 1.4, h: nw ? 4.6 : 5, text: 'H', size: 13, fam: 'sans', stroke: 'teal', opacity: 0 })); });
    const ys = nw ? [34, 24, 14] : [19, 11, 3];
    const L1 = lvl(4, ys[0]), L2 = lvl(2, ys[1]), root = lvl(1, ys[2]);
    const edges = [[leaves, L1], [L1, L2], [L2, root]].flatMap(([lo, hi]) => hi.flatMap((h, k) => [0, 1].map(c => sc.add(Line({ x1: h.x, y1: h.y + 2.5, x2: lo[2 * k + c].x, y2: lo[2 * k + c].y - 2.5, color: 'rule', width: 1.2, draw: 0 })))));
    const rootL = sc.add(T({ x: root[0].x + cw, y: ys[2], text: 'root = commitment', size: 13, color: 'teal', align: 'left', opacity: 0 }));
    const pick = grid.filter((_, i) => i % 8 === 5);
    sc.play('Four encoded lanes, stacked as a matrix with one column per evaluation point.', [indicate(grid)], .8);
    sc.play('Hash each column into one leaf: the leaf of position p covers the value of every lane at p.', [create(lines), lagged(leaves.map(fadeIn), .2)], 1.1);
    sc.play('Hash pairs of nodes up to a single root. The 32-byte root is the commitment.', [create(edges), lagged([...L1, ...L2, ...root].map(fadeIn), .2), fadeIn(rootL)], 1.3);
    // the queried column and its leaf: dashed (the verifier's choice); the siblings sent: filled
    sc.play('To open position 5, the prover sends column 5 and the three siblings on its path: leaf 4, the node over 6-7, the node over 0-3.', [to(pick, { opacity: 1, stroke: 'yellow', lw: 1.5 }), to(leaves[5], { stroke: 'yellow', lw: 3 }), to([leaves[4], L1[3], L2[0]], { fill: 'muted', lw: 3 })], 1.3);
    sc.play('The verifier rehashes the path and compares with the root: any changed value would change the root.', [to([L1[2], L2[1], root[0]], { stroke: 'green', lw: 3 }), indicate(root)], 1.1);
  });
})();

/* ===== Figure 28: folding lanes ===== */
(() => {
  if (!has('fig-fold')) return;
  new Scene('#fig-fold', n => n ? { x: [0, 60], y: [0, 75], pad: 8 } : { x: [0, 100], y: [0, 52], pad: 14 }, sc => {
    const nw = sc.narrow, cw = nw ? 5.6 : 5.4, x0 = nw ? 2 : 4, y0 = nw ? 68 : 44, rh = nw ? 4.6 : 4.4;
    const X = p => x0 + p * cw + cw / 2;
    const lanes = [0, 1, 2, 3].map(l => [...Array(8)].map((_, p) => sc.add(Box({ x: X(p), y: y0 - l * rh, w: cw - .8, h: rh - .8, fill: 'bg', stroke: 'blue', opacity: 1 }))));
    const lab = [0, 1, 2, 3].map(l => sc.add(T({ x: X(8) - cw / 2 + 1, y: y0 - l * rh, text: l < 2 ? `F${'₀₁'[l]}` : `G${'₀₁'[l - 2]}`, size: 12, fam: 'mono', color: 'muted', align: 'left' })));
    const ch1 = sc.add(T({ x: nw ? 45 : 72, y: nw ? 46 : 44, text: 'challenge (a₁, b₁)', size: 13.5, color: 'yellow', opacity: 0 }));
    const ch2 = sc.add(T({ x: nw ? 45 : 72, y: nw ? 42 : 38, text: 'challenge (a₂, b₂)', size: 13.5, color: 'yellow', opacity: 0 }));
    // the new commitment: filled cells
    const newL = [...Array(4)].map((_, p) => sc.add(Box({ x: (nw ? 19 : 64) + p * cw + cw / 2, y: nw ? 34 : 24, w: cw - .8, h: rh - .8, fill: 'fg', stroke: 'fg', opacity: 0 })));
    const newT = sc.add(T({ x: nw ? 30 : 64, y: (nw ? 34 - rh : 24 + rh), text: 'new commitment, smaller domain', size: 12, color: 'fg', align: nw ? 'center' : 'left', opacity: 0 }));
    const qbox = sc.add(Box({ x: X(5), y: y0 - 1.5 * rh, w: cw + .4, h: 4 * rh + .6, fill: null, stroke: 'yellow', lw: 3, opacity: 0 }));
    const qcol = [0, 1, 2, 3].map(l => sc.add(Box({ x: X(5), y: y0 - l * rh, w: cw - .8, h: rh - .8, fill: 'muted', stroke: 'yellow', opacity: 0 })));
    const qarr = sc.add(Arr({ x1: X(5) + cw / 2 + .6, y1: y0 - 1.5 * rh, x2: newL[1].x - cw / 2 - .4, y2: newL[1].y + .5, color: 'yellow', draw: 0, bend: .12 }));
    const qtxt = sc.add(T({ x: nw ? 30 : 50, y: nw ? 12 : 8, text: nw ? 'query 5: fold the opened column,\ncompare with the new commitment ✓' : 'query at position 5: the verifier folds the opened column itself and compares with the new commitment ✓', size: 13, color: 'fg', opacity: 0 }));
    const fold = (from, into) => from.flatMap((row, l) => row.map((c, p) => to(c, { y: into[l][p].y, opacity: 0 })));
    sc.play('Four lanes, each a codeword over 8 positions. The first two form F, the last two G.', [indicate(lanes.flat())], .9);
    sc.play('The verifier sends (a₁, b₁). Lane by lane, G + (a₁ + b₁X)·F: four lanes become two.', [fadeIn(ch1), ...fold([lanes[2], lanes[3]], [lanes[0], lanes[1]]), to(lab.slice(2), { opacity: 0 }), to(lanes[0].concat(lanes[1]), { lw: 3 })], 1.3);
    sc.play('Another challenge (a₂, b₂) folds the two into one lane.', [fadeIn(ch2), ...fold([lanes[1]], [lanes[0]]), to(lab.slice(1, 2), { opacity: 0 }), to(lanes[0], { fill: 'muted' })], 1.2);
    sc.play('The prover commits to the folded data, re-encoded on a domain half as large.', [lagged(newL.map(o => to(o, { opacity: 1 })), .3), fadeIn(newT)], 1);
    sc.play('Query: the verifier opens column 5 of the original matrix with its Merkle path, folds its four values with both challenges, and checks the result against the new commitment.', [to(lanes[0], { opacity: .2 }), lagged(qcol.map(o => to(o, { opacity: 1 })), .3), fadeIn(qbox), create(qarr), fadeIn(qtxt), indicate(newL[1])], 1.4);
  });
})();

/* ===== Figure 29: repairing lines in F16^2 ===== */
(() => {
  if (!has('fig-lines')) return;
  const C = [0x3, 0x9, 0xc, 0x5, 0xe, 0x1];        // prover's target ratios e_G(x)/e_F(x), distinct
  const sc = new Scene('#fig-lines', n => n ? { x: [-1.6, 16.2], y: [-6.5, 16.6], pad: 8, controls: false } : { x: [-1.6, 29], y: [-1.6, 16.4], controls: false }, (sc, { m = 4 }) => {
    const nw = sc.narrow;
    const hits = (a, b) => [...Array(m).keys()].filter(i => (a ^ G16.mul(i + 1, b)) === C[i]);
    let one = 0, two = 0;
    // One ink: a cell on one bad position's line is outlined and carries that position's number;
    // a crossing (one challenge repairs two) is a solid block with a dashed outline (error).
    sc.add(Shape({ paint(ctx, s, S) {
      ctx.font = font(S, 9.5, 'mono'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) {
        const h = hits(a, b), x = S.X(a - .45), y = S.Y(b + .45), w = .9 * S.sx, hh = .9 * S.sy;
        if (h.length >= 2) {
          ctx.fillStyle = fillStyle(ctx, 'red'); ctx.fillRect(x, y, w, hh);
          ctx.strokeStyle = paintColor('fg'); ctx.lineWidth = 1; ctx.setLineDash(INK.red?.dash ?? []); ctx.strokeRect(x - 1.5, y - 1.5, w + 3, hh + 3); ctx.setLineDash([]);
        } else if (h.length === 1) {
          ctx.strokeStyle = paintColor('fg'); ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w - 1, hh - 1);
          if (w >= 11) { ctx.fillStyle = paintColor('fg'); ctx.fillText(String(h[0] + 1), x + w / 2, y + hh / 2 + .5); }
        } else {
          ctx.fillStyle = paintColor('rule'); ctx.fillRect(x + w / 2 - 1, y + hh / 2 - 1, 2, 2);
        }
      }
      ctx.strokeStyle = paintColor('fg-2'); ctx.lineWidth = 1.5; ctx.setLineDash(DASH.dashed); ctx.strokeRect(S.X(-.5), S.Y(.5), 16 * S.sx, S.sy); ctx.setLineDash([]);
      ctx.fillStyle = paintColor('muted'); ctx.font = font(S, 11, 'mono');
      for (let i = 0; i < 16; i += 3) { ctx.fillText(hx(i), S.X(i), S.Y(-1)); ctx.fillText(hx(i), S.X(-1.1), S.Y(i)); }
      ctx.fillText('a →', S.X(13.5), S.Y(-1)); ctx.fillText('b ↑', S.X(-.6), S.Y(16.1));
    } }));
    for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { const h = hits(a, b).length; if (h >= 1) one++; if (h >= 2) two++; }
    const scalar = [...Array(16).keys()].filter(a => hits(a, 0).length >= 1).length;
    const lx = nw ? 0 : 17.5, ly = nw ? -3 : 14;
    const ls = [`${m} bad positions = ${m} lines`, `line challenges repairing ≥ 1: ${one} / 256`, `repairing ≥ 2 (crossings): ${two} / 256`, `scalar fold, row b = 0: ${scalar} / 16 repair one`];
    ls.forEach((t, i) => sc.add(T({ x: lx, y: nw ? ly - i * 1.05 : ly - i * 1.5, text: t, size: nw ? 12.5 : 14, color: i === 2 ? 'red' : 'fg-2', align: 'left', fam: 'mono' })));
    if (!nw) {
      sc.add(T({ x: lx, y: 6.5, text: 'dashed row: the scalar fold', size: 12.5, color: 'muted', align: 'left' }));
      sc.add(T({ x: lx, y: 5, text: 'numbered cell: repairs that position', size: 12.5, color: 'muted', align: 'left' }));
      sc.add(T({ x: lx, y: 3.5, text: 'solid cell: one challenge repairs two', size: 12.5, color: 'red', align: 'left' }));
    }
  });
  const out = readout(sc.fig);
  range($('#lines-m'), v => { sc.rebuild({ m: v }); out.textContent = `at most C(${v}, 2) = ${v * (v - 1) / 2} crossings`; });
})();

/* ===== Figure 30: the levels of a real opening ===== */
(() => {
  if (!has('fig-levels')) return;
  const sup = n => String(n).split('').map(c => SUP[c]).join('');
  const L = [[25, 6, 218, 1, 20], [19, 4, 55, 4, 19], [15, 4, 32, 7, 18], [11, 4, 23, 10, 17], [7, 4, 19, 13, 16]];
  new Scene('#fig-levels', n => n ? { x: [0, 60], y: [0, 66], pad: 8 } : { x: [0, 100], y: [0, 42], pad: 14 }, sc => {
    const nw = sc.narrow, sx = nw ? 1.6 : 1.9, x0 = nw ? 14 : 15, rh = nw ? 9.6 : 6.8, y0 = nw ? 58 : 37;
    if (!nw) { sc.add(T({ x: x0, y: y0 + 4.2, text: 'variables (bar; folds dashed) · folds · queries · domain', size: 12, color: 'muted', align: 'left' })); }
    L.forEach(([v, f, q, rho, dom], i) => {
      const y = y0 - i * rh;
      const lab = sc.add(T({ x: x0 - 2, y, text: `level ${i}`, size: 12.5, color: 'fg-2', align: 'right', opacity: 0 }));
      const bar = sc.add(Rect({ x: x0, y: y - 1.6, w: (v - f) * sx, h: 3.2, fill: 'muted', color: 'fg', width: 1, opacity: 0 }));
      const fbar = sc.add(Rect({ x: x0 + (v - f) * sx, y: y - 1.6, w: f * sx, h: 3.2, fill: 'bg', color: 'yellow', width: 1.5, opacity: 0 }));
      const txt = sc.add(T({ x: nw ? x0 : x0 + v * sx + 1.5, y: nw ? y - 3.6 : y, text: nw ? `2${sup(v)} · fold ${f} · ${q} q` : `2${sup(v)} values · fold ${f} · ${q} queries · domain 2${sup(dom)}`, size: 12.5, color: 'fg', align: 'left', fam: 'mono', opacity: 0 }));
      sc.play(i === 0 ? 'Level 0: 2²⁵ committed values at rate 1/2. Six folds (dashed) remove 6 variables; 218 queries check them.' : `Level ${i}: ${v} variables left, ${f} folds, ${q} queries.`, [fadeIn([lab, bar, fbar, txt])], .9);
    });
    const fin = sc.add(T({ x: x0, y: y0 - 5 * rh + (nw ? 1 : 0), text: sc.narrow ? 'final: 3 variables, sent in clear' : 'final: 3 variables left, the polynomial is sent in clear (8 + 4 coefficients)', size: 12.5, color: 'green', align: 'left', opacity: 0 }));
    sc.play('Three variables remain: the prover sends the last polynomial in clear, and a short sumcheck finishes the claim.', [fadeIn(fin)], .9);
  });
})();

/* ===== Figure 31: chi on one row ===== */
(() => {
  if (!has('fig-chi')) return;
  const b = [1, 0, 1, 1, 0], out = b.map((v, j) => v ^ ((1 ^ b[(j + 1) % 5]) & b[(j + 2) % 5]));
  new Scene('#fig-chi', n => n ? { x: [0, 60], y: [0, 69], pad: 8 } : { x: [0, 100], y: [0, 46], pad: 14 }, sc => {
    const nw = sc.narrow, gx = nw ? 30 : 18, gy = nw ? 56 : 24, gs = nw ? 4 : 5.4;
    const grid = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) grid.push(sc.add(Box({ x: gx + (c - 2) * gs, y: gy + (2 - r) * gs, w: gs - .6, h: gs - .6, fill: 'bg', stroke: 'blue', lw: 1, opacity: .4 })));
    sc.add(T({ x: gx, y: gy + 3 * gs + 2, text: '25 lanes × 64 bits', size: 12.5, color: 'muted' }));
    const rx = nw ? 10 : 42, ry = nw ? 30 : 32, cw = 9;
    const X = j => rx + j * cw;
    const inB = b.map((v, j) => sc.add(Box({ x: X(j), y: ry, w: cw - 1.5, h: 6, text: String(v), size: 17, stroke: 'blue', opacity: 0 })));
    const inL = [0, 1, 2, 3, 4].map(j => sc.add(T({ x: X(j), y: ry + 5, text: 'b' + '₀₁₂₃₄'[j], size: 12, fam: 'mono', color: 'muted', opacity: 0 })));
    const outB = out.map((v, j) => sc.add(Box({ x: X(j), y: ry - (nw ? 16 : 18), w: cw - 1.5, h: 6, text: String(v), size: 17, stroke: 'fg', lw: 3, opacity: 0 })));
    const outL = [0, 1, 2, 3, 4].map(j => sc.add(T({ x: X(j), y: ry - (nw ? 21 : 23), text: "a′" + '₀₁₂₃₄'[j], size: 12, fam: 'mono', color: 'muted', opacity: 0 })));
    const eqs = out.map((v, j) => sc.add(T({ x: nw ? 30 : 70, y: ry - (nw ? 8 : 9), text: `a′${'₀₁₂₃₄'[j]} = ${b[j]} + (1 + ${b[(j + 1) % 5]})·${b[(j + 2) % 5]} = ${v}`, size: 14, fam: 'mono', color: 'fg', opacity: 0 })));
    // the bit itself: solid; its two right neighbors: dotted
    const arrows = out.map((_, j) => [j, (j + 1) % 5, (j + 2) % 5].map(k => sc.add(Line({ x1: X(k), y1: ry - 3.3, x2: X(j), y2: ry - (nw ? 16 : 18) + 3.3, color: 'fg', dash: k === j ? null : DASH.dotted, width: 1.5, draw: 0 }))));
    sc.play('The state: 25 lanes of 64 bits in a 5 × 5 grid. χ acts on each row of five bits separately.', [indicate(grid.slice(10, 15))], .9);
    sc.play('Take one row: b = 1 0 1 1 0.', [fadeIn([...inB, ...inL]), to(grid.slice(10, 15), { opacity: 1 })], .8);
    out.forEach((v, j) => sc.play(`a′${'₀₁₂₃₄'[j]} = b${'₀₁₂₃₄'[j]} + (1 + b${'₀₁₂₃₄'[(j + 1) % 5]})·b${'₀₁₂₃₄'[(j + 2) % 5]} = ${b[j]} + (1 + ${b[(j + 1) % 5]})·${b[(j + 2) % 5]} = ${v}.`, [create(arrows[j]), fadeIn([outB[j], outL[j]]), ...(j ? [fadeOut(eqs[j - 1]), to(arrows[j - 1], { opacity: .15 })] : []), fadeIn(eqs[j])], .9));
    sc.play('The new row is 0 0 1 0 0. Each output bit used one AND: degree 2.', [fadeOut(eqs[4]), to(arrows[4], { opacity: .15 }), indicate(outB)], .8);
  });
})();

/* ===== Figure 32: KECCAK cell layouts ===== */
(() => {
  if (!has('fig-kcells')) return;
  let odd = 0;
  const lanesOf = (c, o) => c >= 9 ? [2 * c - 1, 2 * c] : o ? (c === 0 ? [null, 0] : [2 * c - 1, 2 * c]) : (c === 8 ? [16, null] : [2 * c, 2 * c + 1]);
  const sc = new Scene('#fig-kcells', n => n ? { x: [0, 60], y: [0, 57], pad: 8, controls: false } : { x: [0, 100], y: [0, 36], controls: false }, sc => {
    const nw = sc.narrow, per = nw ? 7 : 13, cw = nw ? 8.2 : 7.4, x0 = nw ? 1.5 : 2, y0 = nw ? 44 : 22, lh = 5.2;
    for (let c = 0; c < 13; c++) {
      const x = x0 + (c % per) * cw + cw / 2, y = y0 - Math.floor(c / per) * (nw ? 22 : 0);
      sc.add(T({ x, y: y + lh + 2.6, text: 'cell ' + c, size: 11.5, color: 'muted' }));
      // rate lanes: solid outline; capacity lanes: dotted outline; the free limb: dot-grid, marked "free"
      lanesOf(c, odd).forEach((ln, k) => {
        const free = ln === null, col = free ? 'rule' : ln >= 17 ? 'teal' : 'blue';
        sc.add(Box({ x, y: y + (k ? -lh / 2 : lh / 2), w: cw - 1, h: lh - .6, text: free ? 'free' : String(ln), size: 13, stroke: col, lw: free ? 1 : 1.5, fill: 'bg', tc: free ? 'muted' : 'fg' }));
      });
    }
    sc.add(T({ x: nw ? 30 : 50, y: nw ? 5 : 6, text: odd ? 'odd layout: lane 0 in the high limb of cell 0, rate ends with cell 8 whole' : 'even layout: rate lanes 0-16 fill cells 0-7 and the low limb of cell 8', size: 13, color: 'fg-2' }));
    if (!nw) sc.add(T({ x: 2, y: y0 + lh + 6.5, text: 'low limb on top, high limb below · rate solid, capacity dotted', size: 11.5, color: 'muted', align: 'left' }));
  });
  const setLayout = o => { odd = o; $('#kc-even').setAttribute('aria-pressed', !o); $('#kc-odd').setAttribute('aria-pressed', !!o); sc.rebuild({}); };
  $('#kc-even').onclick = () => setLayout(0); $('#kc-odd').onclick = () => setLayout(1);
})();

/* ===== Figure 33: two ANDs from one product ===== */
(() => {
  if (!has('fig-rmfe')) return;
  let u = [1, 1], v = [0, 1];
  const line = w => [w[0], w[0] ^ w[1]];            // coefficients c0 + c1 X
  const pstr = c => [c[0] ? '1' : '', c[1] ? 'X' : '', c[2] ? 'X²' : ''].filter(Boolean).join(' + ') || '0';
  const sc = new Scene('#fig-rmfe', n => n ? { x: [0, 60], y: [0, 63], pad: 8, controls: false } : { x: [0, 100], y: [0, 42], controls: false }, sc => {
    const nw = sc.narrow, bx = 12, cw = 6.5;
    const hu = line(u), hv = line(v), p = [hu[0] & hv[0], (hu[0] & hv[1]) ^ (hu[1] & hv[0]), hu[1] & hv[1]];
    const ev = x => p[0] ^ (x & p[1]) ^ (x & p[2]);
    const rowY = nw ? [55, 45] : [34, 24];
    // a 1-bit is a solid square, a 0-bit an outlined one
    [['u', u, hu], ['v', v, hv]].forEach(([nm, bits, h], k) => {
      sc.add(T({ x: 3, y: rowY[k], text: nm + ' =', size: 15, fam: 'mono', color: 'fg', align: 'left' }));
      bits.forEach((bt, i) => sc.add(Box({ x: bx + i * cw, y: rowY[k], w: cw - 1, h: 6, text: String(bt), size: 16, stroke: 'fg', fill: bt ? 'fg' : 'bg', tc: bt ? 'bg' : 'fg' })));
      sc.add(T({ x: bx + 2 * cw, y: rowY[k], text: `→  h${nm}(X) = ${pstr(h)}`, size: 14, fam: 'mono', color: 'fg-2', align: 'left' }));
    });
    const py = nw ? 32 : 13, px = 3;
    sc.add(T({ x: px, y: py, text: `hu · hv = ${pstr(p)}`, size: 15, fam: 'mono', color: 'fg', align: 'left' }));
    sc.add(T({ x: nw ? px : 50, y: nw ? py - 8 : py, text: `value at 0: ${ev(0)} = ${u[0]} AND ${v[0]}`, size: 15, fam: 'mono', color: 'green', align: 'left' }));
    sc.add(T({ x: nw ? px : 50, y: nw ? py - 14 : py - 6, text: `value at 1: ${ev(1)} = ${u[1]} AND ${v[1]}`, size: 15, fam: 'mono', color: 'green', align: 'left' }));
  });
  sc.canvas.style.cursor = 'pointer';
  hitBoxes(sc, () => { const nw = sc.narrow, rowY = nw ? [55, 45] : [34, 24]; return [0, 1].flatMap(k => [0, 1].map(i => ({ x: 12 + i * 6.5, y: rowY[k], w: 6, h: 6, id: [k, i] }))); }, ([k, i]) => { (k ? v : u)[i] ^= 1; sc.rebuild({}); });
})();

/* ===== Figure 34: Keccak GKR layers ===== */
(() => {
  if (!has('fig-kgkr')) return;
  new Scene('#fig-kgkr', n => n ? { x: [0, 60], y: [0, 66], pad: 8 } : { x: [0, 100], y: [0, 44], pad: 14 }, sc => {
    const nw = sc.narrow, x0 = nw ? 4 : 6, w = nw ? 2.1 : 3.45, y = nw ? 40 : 24, h = nw ? 14 : 12;
    const X = r => x0 + (r - .5) * w;                 // round r occupies [x0 + (r-1) w, x0 + r w]
    const rounds = [...Array(24)].map((_, i) => sc.add(Box({ x: X(i + 1), y, w: w - .4, h, fill: 'bg', stroke: 'rule', lw: 1, text: '' })));
    const mark = (r, t) => sc.add(T({ x: x0 + r * w, y: y + h / 2 + 3, text: t, size: 12, color: 'fg' }));
    mark(0, 'input'); mark(12, 'middle'); mark(24, 'output');
    // committed states (prover's data): solid ticks; the output claim from the table: dashed
    const ticks = [0, 12, 24].map(r => sc.add(Line({ x1: x0 + r * w, y1: y - h / 2 - 1, x2: x0 + r * w, y2: y + h / 2 + 1, color: r === 24 ? 'yellow' : 'blue', width: 1.5 })));
    // a claim at a random point: a dashed ring
    const ring = (r0) => sc.add(Shape({ r: r0, opacity: 0, paint(ctx, s, S) {
      const cx = S.X(x0 + s.r * w), cy = S.Y(y - h / 2 - 3);
      ctx.fillStyle = paintColor('bg'); ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fill();
      ctx.strokeStyle = paintColor('fg'); ctx.lineWidth = 1.5; ctx.setLineDash([3, 2.5]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = paintColor('fg'); ctx.beginPath(); ctx.arc(cx, cy, 2, 0, 7); ctx.fill();
    } }));
    const c1 = ring(24), c2 = ring(12);
    const lab = (t, yy, c = 'fg-2') => sc.add(T({ x: nw ? 30 : 50, y: yy, text: t, size: 13.5, color: c, opacity: 0 }));
    const t1 = lab('the table sumcheck leaves a claim on the output lanes', nw ? 20 : 10, 'fg');
    const t2 = lab('the prover also claims the middle state, at the same random point', nw ? 15 : 6, 'fg');
    const t3 = lab('12 layers later: claims on the committed input and middle states', nw ? 8 : 2, 'green');
    sc.play('Keccak-f is 24 rounds. Without help, GKR would walk back through all 24.', [indicate(rounds)], .9);
    sc.play('The proof starts from the claim the table sumcheck left on the output lanes.', [fadeIn(c1), fadeIn(t1)], .9);
    sc.play('The state after round 12 is committed too. The prover states its value at the same random point.', [fadeIn(c2), fadeIn(t2)], 1);
    sc.play('Both claims walk down together, one layer per round, sharing every challenge.', [to(c1, { r: 12 }), to(c2, { r: 0 }), lagged(rounds.map(o => to(o, { fill: 'muted', opacity: .6 })).reverse(), .2)], 2.2, ease.linear);
    sc.play('After 12 layers: one claim on the committed input, one on the committed middle state. Half the depth for one extra committed state.', [fadeIn(t3), indicate(ticks.slice(0, 2))], 1);
  });
})();

/* ===== Figure 35: ring switching ===== */
(() => {
  if (!has('fig-ring')) return;
  new Scene('#fig-ring', n => n ? { x: [0, 60], y: [0, 60], pad: 8 } : { x: [0, 100], y: [0, 40], pad: 14 }, sc => {
    const nw = sc.narrow, n8 = 8, cw = nw ? 3 : 3.2, x0 = nw ? 3 : 5, y0 = nw ? 50 : 30;
    // bits: a 1 is a solid cell, a 0 an outlined one
    const slices = [...Array(n8)].map((_, z) => [...Array(6)].map((_, r) => sc.add(Box({ x: x0 + z * cw, y: y0 - r * 3.4, w: cw - .6, h: 2.8, fill: (z * 7 + r * 3) % 5 < 2 ? 'fg' : 'bg', stroke: 'blue', lw: 1, opacity: 1 }))));
    sc.add(T({ x: x0 + 3.5 * cw, y: y0 + 3.6, text: 'bit slices Q₀ … Q₆₃', size: 12, color: 'fg' }));
    const packed = [...Array(6)].map((_, r) => sc.add(Box({ x: nw ? 44 : 38, y: y0 - r * 3.4, w: nw ? 12 : 9, h: 2.8, fill: 'bg', stroke: 'blue', opacity: 0 })));
    const pl = sc.add(T({ x: nw ? 44 : 38, y: y0 + 3.6, text: 'Q̂ ∈ 𝕂, committed', size: 12, color: 'fg', opacity: 0 }));
    const claims = [...Array(n8)].map((_, z) => sc.add(T({ x: x0 + z * cw, y: nw ? 26 : 6, text: 's' + (z < 7 ? '₀₁₂₃₄₅₆'[z] : '…'), size: 12.5, fam: 'mono', color: 'fg', opacity: 0 })));
    const phi = sc.add(Box({ x: nw ? 30 : 60, y: 14, w: nw ? 22 : 15, h: 7, text: 'random Φ', size: 14, fam: 'sans', stroke: 'yellow', opacity: 0 }));
    const one = sc.add(Box({ x: nw ? 30 : 86, y: nw ? 3 : 14, w: nw ? 40 : 22, h: 7, text: nw ? 'one weighted claim on Q̂' : 'one weighted\nclaim on Q̂', size: 13, fam: 'sans', stroke: 'green', lw: 3, opacity: 0 }));
    const a1 = sc.add(Arr({ x1: x0 + 7 * cw + 2, y1: nw ? 24 : 7, x2: nw ? 30 : 52, y2: nw ? 17.5 : 13, color: 'yellow', draw: 0 }));
    const a2 = sc.add(Arr({ x1: nw ? 30 : 67.5, y1: nw ? 10.5 : 14, x2: nw ? 30 : 75, y2: nw ? 6.5 : 14, color: 'fg', draw: 0 }));
    sc.play('The Keccak proof ends with one claim per bit position: Q_z(r) = s_z, for z = 0 … 63.', [lagged(claims.map(fadeIn), .2)], 1);
    sc.play('But the commitment holds the bits packed: one 64-bit word per row, Q̂ = Σ Q_z·x^z.', [lagged(slices.map(col => col.map(o => to(o, { x: nw ? 44 : 38, w: nw ? 12 : 9, opacity: .25 }))), .15), lagged(packed.map(fadeIn), .2), fadeIn(pl)], 1.6);
    sc.play('The verifier draws a random XOR-respecting map Φ and computes the target Σ x^z·Φ(s_z) from the 64 claims.', [fadeIn(phi), create(a1)], 1);
    sc.play('What is left is one weighted claim on Q̂, with weights Φ(eq(r, u)): it joins the opening of Section 10.', [fadeIn(one), create(a2), indicate(one)], 1);
  });
})();

/* ===== Figure 36: the duplex sponge ===== */
(() => {
  if (!has('fig-sponge')) return;
  new Scene('#fig-sponge', n => n ? { x: [0, 60], y: [0, 66], pad: 8 } : { x: [0, 100], y: [0, 44], pad: 14 }, sc => {
    const nw = sc.narrow, gs = nw ? 7.6 : 7.2, gx = nw ? 14 : 6, gy = nw ? 60 : 38;
    const pos = l => [gx + (l % 5) * gs, gy - Math.floor(l / 5) * gs];
    // rate lanes: solid outline; capacity lanes: dotted outline
    const lanes = [...Array(25)].map((_, l) => { const [x, y] = pos(l); return sc.add(Box({ x, y, w: gs - .8, h: gs - .8, text: String(l), size: 11.5, fam: 'mono', fill: 'bg', stroke: l < 16 ? 'blue' : 'teal', tc: 'muted' })); });
    const put = (l, t, c) => { const [x, y] = pos(l); return sc.add(T({ x, y: y - 1.6, text: t, size: 12, fam: 'mono', color: c, opacity: 0 })); };
    const tx = nw ? 30 : 46, ty = nw ? 27 : 38;
    const say = (k, t, c = 'fg-2') => sc.add(T({ x: tx, y: ty - k * (nw ? 4.3 : 5.6), text: t, size: 13.5, color: c, align: nw ? 'center' : 'left', opacity: 0 }));
    const s0 = say(0, nw ? 'rate 0-15 solid · capacity 16-24 dotted' : 'rate: lanes 0-15 (solid) · capacity: lanes 16-24 (dotted, 576 bits)', 'fg-2');
    const iv = [0, 1, 2, 3].map(l => put(l, 'IV', 'fg')), pi = [4, 5, 6, 7].map(l => put(l, 'in', 'fg'));
    const s1 = say(1, nw ? 'seed: IV, then the public input' : 'seed: IV = H("leanvm-v1" ‖ bytecode), then the public input', 'fg');
    const sc1 = ['c₀', 'c₁', '0', '1'].map((t, i) => put(i, t, 'fg')), sc2 = ['d₀', 'd₁', '0', '1'].map((t, i) => put(4 + i, t, 'fg'));
    const s2 = say(2, nw ? 'scalars: [limb 0, limb 1, 0, tag]' : 'two prover scalars wait: [limb 0, limb 1, 0, tag 1] each', 'fg');
    const s3 = say(3, nw ? 'permute: Keccak-f' : 'permute: Keccak-f mixes all 1600 bits', 'fg-2');
    const ch = [0, 1].map(l => put(l, l ? 'r₁' : 'r₀', 'fg'));
    const s4 = say(4, nw ? 'challenge r = r₀ + r₁·y' : 'challenge r = r₀ + r₁·y: lanes 0 and 1 of the output', 'fg');
    const gr = put(2, 'z…z', 'fg');
    const s5 = say(5, nw ? 'grinding: lane 2 gets b zero bits' : 'grinding: a nonce makes the low b bits of lane 2 zero', 'fg');
    // the challenge lanes 0 and 1, and the grinding lane 2: dashed (the verifier's challenge)
    const chMark = [0, 1].map(l => { const [x, y] = pos(l); return sc.add(Box({ x, y, w: gs - .2, h: gs - .2, fill: null, stroke: 'yellow', lw: 3, opacity: 0 })); });
    const grMark = (() => { const [x, y] = pos(2); return sc.add(Box({ x, y, w: gs - .2, h: gs - .2, fill: null, stroke: 'yellow', lw: 3, opacity: 0 })); })();
    const scramble = () => lanes.map((o, l) => to(o, { fill: l % 3 ? 'bg' : 'muted' }));
    const unscramble = () => lanes.map(o => to(o, { fill: 'bg' }));
    sc.play('The state: 25 lanes of 64 bits. The rate takes data in and gives challenges out; the capacity is never read.', [fadeIn(s0), indicate(lanes.slice(16))], 1);
    sc.play('Seed: the IV, which hashes the version tag and the bytecode, then the public input. The statement is bound first.', [fadeIn([...iv, ...pi, s1])], 1);
    sc.play('Permute, then absorb: each prover scalar of 𝔼 takes four lanes, its two limbs, a zero and a tag.', [fadeOut([...iv, ...pi]), fadeIn([...sc1, ...sc2, s2])], 1.1);
    sc.play('Keccak-f mixes the whole state.', [fadeOut([...sc1, ...sc2]), ...scramble(), fadeIn(s3)], 1);
    sc.play('The challenge is read from lanes 0 and 1. It depends on everything absorbed so far.', [...unscramble(), fadeIn([...ch, ...chMark, s4])], 1);
    sc.play('Before a challenge that needs grinding, the prover absorbs a nonce chosen so that the next output has b zero bits in lane 2.', [fadeIn([gr, grMark, s5]), indicate(lanes[2])], 1.1);
  });
})();

/* ===== Figure 37: the soundness budget ===== */
(() => {
  if (!has('fig-budget')) return;
  const e2 = n => '2' + String(n).split('').map(c => SUP[c] ?? (c === '.' ? '·' : c)).join('');
  const R = [
    ['sumcheck round (degree 3)', -126.4, 0],
    ['Keccak layer point (degree 46)', -122.5, 3],
    ['bus fingerprint, 2²⁴ leaves', -104, 21],
    ['opening: fold (a, b)', -118, 7],
    ['opening: batching λ', -112, 13],
    ['opening: out-of-domain point', -110, 15],
    ['opening: query positions', -108, 17],
    ['LeanDA challenge λ', -115, 10],
  ];
  new Scene('#fig-budget', n => n ? { x: [0, 60], y: [0, 75], pad: 8 } : { x: [0, 100], y: [0, 50], pad: 14 }, sc => {
    const nw = sc.narrow, x0 = nw ? 2 : 36, W = nw ? 55 : 60, rh = nw ? 8 : 5.2, y0 = nw ? 66 : 43;
    const X = e => x0 + (-e - 90) / 40 * W;            // axis from 2^-90 to 2^-130
    sc.add(Shape({ paint(ctx, s, S) {
      ctx.strokeStyle = paintColor('rule'); ctx.lineWidth = 1; ctx.fillStyle = paintColor('muted'); ctx.font = font(S, 11, 'mono'); ctx.textAlign = 'center';
      for (let e = -90; e >= -130; e -= 10) { ctx.beginPath(); ctx.moveTo(S.X(X(e)), S.Y(y0 + 2.5)); ctx.lineTo(S.X(X(e)), S.Y(y0 - R.length * rh)); ctx.stroke(); ctx.fillText('2' + String(e).split('').map(c => SUP[c]).join(''), S.X(X(e)), S.Y(y0 + 4)); }
      // the target 2^-125: a thick ink line
      ctx.strokeStyle = paintColor('fg'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(S.X(X(-125)), S.Y(y0 + 2.5)); ctx.lineTo(S.X(X(-125)), S.Y(y0 - R.length * rh)); ctx.stroke();
      ctx.fillStyle = paintColor('fg'); ctx.textAlign = 'right'; ctx.fillText('target 2⁻¹²⁵', S.X(X(-125)) - 4, S.Y(y0 + 1.4));
    } }));
    R.forEach(([name, raw, g], i) => {
      const y = y0 - (i + .5) * rh;
      sc.add(T({ x: nw ? 2 : x0 - 1.5, y: nw ? y + 2.6 : y, text: name, size: 12, color: 'fg-2', align: nw ? 'left' : 'right' }));
      const by = nw ? y - 1.2 : y;
      // error before grinding: a solid secondary-ink bar; bits of proof of work: a dashed outline
      const a = sc.add(Rect({ x: x0, y: by - 1.2, w: 0, h: 2.4, fill: 'muted', width: 0 }));
      const b = sc.add(Rect({ x: X(raw), y: by - 1.2, w: 0, h: 2.4, fill: 'bg', color: 'yellow', width: 1.5 }));
      sc.play(g ? `${name}: error ${e2(raw)} before grinding; ${g} bits of proof of work bring it to ${e2(+(raw - g).toFixed(1))}.` : `${name}: error 3/2¹²⁸ ≈ ${e2(raw)}, already below the target, so no grinding.`, [to(a, { w: X(raw) - x0 }), to(b, { w: X(raw - g) - X(raw) })], .7);
    });
  });
})();

/* ===== Figure 38: the whole protocol ===== */
(() => {
  if (!has('fig-protocol')) return;
  const P = [
    ['Setup: both sides seed the transcript with the IV (version tag and bytecode) and the public input.', [['both', 'transcript ← IV, public input', '§12']]],
    ['The prover announces the sizes (memory, six row counts, rate) and commits to the stacked vector.', [['P', 'sizes, Merkle root', '§9']]],
    ['Out-of-domain sample right after the commitment: a random point and the stack\'s value there.', [['V', 'z₀'], ['P', 'q̃(z₀)', '§10']]],
    ['Bus: after a grind, the fingerprint weights α and the multiset challenge β.', [['P', 'nonce'], ['V', 'α₀…α₁₅, β', '§8']]],
    ['The prover sends the bus root R and the count root, and GKR walks the three trees down to the leaves.', [['P', 'R, R_c'], ['both', 'GKR layers (3 trees)', '§8']]],
    ['Boundary blocks: committed values of the seeds and finalizations, and a short sumcheck for the program\'s share.', [['P', 'boundary values, S'], ['both', 'bytecode sumcheck', '§6']]],
    ['Table sumcheck: one batching challenge ξ, the rounds, then one value per column.', [['V', 'ξ'], ['both', 'table sumcheck'], ['P', 'column values', '§8']]],
    ['Public input: one challenge r_m, and a claim on the memory that costs the prover nothing.', [['V', 'r_m', '§8']]],
    ['Keccak: the first claim\'s challenges, the middle-state value, 12 GKR layers, then the 64 bit slices.', [['V', 'r_seg, r_lane'], ['P', 'middle-state claim'], ['both', '12 layers, openings'], ['P', 's₀ … s₆₃', '§11']]],
    ['One message carries the ring-switching map and the batching λ of the whole claim pool.', [['V', 'Φ (16), λ', '§11']]],
    ['The opening: per level, folds, a new commitment, an out-of-domain value, queries with Merkle paths; finally the last polynomial in clear.', [['both', 'folds, roots, queries, paths', '§10'], ['P', 'final polynomial']]],
    ['The verifier accepts if every check passed: caps, one root for both bus sides, nonzero counts, every sumcheck, Keccak, the opening.', [['acc', 'accept']]],
  ];
  new Scene('#fig-protocol', n => n ? { x: [0, 60], y: [0, 132], pad: 8 } : { x: [0, 100], y: [0, 86], pad: 14 }, sc => {
    const nw = sc.narrow, xp = nw ? 6 : 18, xv = nw ? 54 : 82, top = nw ? 126 : 82, total = P.reduce((a, [, m]) => a + m.length, 0), dy = (top - 4) / (total + 1);
    sc.add(T({ x: xp, y: top + 2.5, text: 'prover', size: 14, color: 'fg' })); sc.add(T({ x: xv, y: top + 2.5, text: 'verifier', size: 14, color: 'fg' }));
    sc.add(Line({ x1: xp, y1: top, x2: xp, y2: 2, color: 'rule', width: 1.5 })); sc.add(Line({ x1: xv, y1: top, x2: xv, y2: 2, color: 'rule', width: 1.5 }));
    let k = 0;
    P.forEach(([label, msgs]) => {
      const objs = msgs.map(([dir, txt, sec]) => {
        const y = top - (++k) * dy, mid = (xp + xv) / 2;
        const t = sc.add(T({ x: mid, y: y + (nw ? 1.5 : 1.3), text: txt + (sec ? (nw ? '' : '   ' + sec) : ''), size: nw ? 11.5 : 12.5, color: dir === 'both' ? 'fg-2' : 'fg', opacity: 0 }));
        // prover's data: a solid arrow; a challenge: a dashed arrow; a back-and-forth exchange: a pair of thin arrows
        if (dir === 'both') return [t, sc.add(Arr({ x1: xp + 1, y1: y - .05, x2: xv - 1, y2: y - .05, color: 'fg-2', width: 1, draw: 0 })), sc.add(Arr({ x1: xv - 1, y1: y - .75, x2: xp + 1, y2: y - .75, color: 'fg-2', width: 1, draw: 0 }))];
        if (dir === 'acc') return [t, sc.add(Box({ x: xv, y: y - .3, w: nw ? 12 : 10, h: nw ? 3.2 : 3, text: '✓', size: 14, fill: 'green', stroke: 'green', opacity: 0 }))];
        return [t, sc.add(Arr({ x1: dir === 'P' ? xp + 1 : xv - 1, y1: y - .3, x2: dir === 'P' ? xv - 1 : xp + 1, y2: y - .3, color: dir === 'P' ? 'blue' : 'yellow', width: 1.5, draw: 0 }))];
      }).flat();
      sc.play(label, objs.map(o => 'x1' in o ? create(o) : fadeIn(o)).flat(), .9);
    });
  });
})();

/* ===== Figure 39: recursive aggregation ===== */
(() => {
  if (!has('fig-rec')) return;
  new Scene('#fig-rec', n => n ? { x: [0, 60], y: [0, 81], pad: 8 } : { x: [0, 100], y: [0, 56], pad: 14 }, sc => {
    const nw = sc.narrow, ly = nw ? 14 : 10, my = nw ? 40 : 28, ry = nw ? 64 : 46;
    const lx = nw ? [8, 22, 38, 52] : [12, 34, 66, 88], mx = nw ? [15, 45] : [23, 77], rx = nw ? 30 : 50;
    // raw signatures: small solid squares (as in Figure 1); proofs: outlined boxes
    const sigs = lx.map(x => [...Array(5)].map((_, k) => sc.add(Box({ x: x - 4 + k * 2, y: ly - (nw ? 7 : 6.5), w: 1.6, h: 2.6, fill: 'fg', stroke: 'fg', lw: 1, opacity: .85 }))));
    const leaf = lx.map((x, i) => sc.add(Box({ x, y: ly, w: nw ? 12 : 14, h: nw ? 5 : 5.5, text: `proof ${i + 1}`, size: 12.5, fam: 'sans', stroke: 'fg', opacity: 0 })));
    const mid = mx.map((x, i) => sc.add(Box({ x, y: my, w: nw ? 13 : 16, h: nw ? 5 : 5.5, text: `proof ${i ? '3+4' : '1+2'}`, size: 12.5, fam: 'sans', stroke: 'fg', opacity: 0 })));
    const root = sc.add(Box({ x: rx, y: ry, w: nw ? 16 : 18, h: nw ? 5 : 5.5, text: 'root proof', size: 13, fam: 'sans', stroke: 'fg', lw: 3, opacity: 0 }));
    const e1 = lx.map((x, i) => sc.add(Line({ x1: x, y1: ly + 2.8, x2: mx[i >> 1], y2: my - 2.8, color: 'rule', width: 1.5, draw: 0 })));
    const e2 = mx.map(x => sc.add(Line({ x1: x, y1: my + 2.8, x2: rx, y2: ry - 2.8, color: 'rule', width: 1.5, draw: 0 })));
    // the pending evaluation P̃ (a prover-supplied claim, checked later): dotted outline over the dot-grid
    const tag = (x, y) => sc.add(Box({ x: x + (nw ? 0 : 10.5), y: y + (nw ? 4.6 : 0), w: 4, h: 3, text: 'P̃', size: 12, fill: 'purple', stroke: 'purple', opacity: 0 }));
    const tl = lx.map(x => tag(x, ly)), tm = mx.map(x => tag(x, my)), tr = tag(rx, ry);
    const nat = sc.add(Box({ x: rx, y: ry + (nw ? 9 : 7.5), w: 46, h: 4.5, text: nw ? 'native verifier: evaluates P̃' : 'native verifier: checks the proof and evaluates P̃ once', size: 12, fam: 'sans', fill: 'bg', stroke: 'yellow', opacity: 0 }));
    const lab = sc.add(T({ x: nw ? 30 : 50, y: nw ? 27 : 28, text: 'P̃ = one pending evaluation of the bytecode polynomial', size: 12.5, color: 'fg', opacity: 0 }));
    sc.play('Four provers each check raw signatures inside leanVM and publish a proof of their claims.', [lagged(leaf.map(fadeIn), .3), indicate(sigs.flat())], 1.1);
    sc.play('Each proof also carries one pending evaluation claim P̃, which no one has checked yet.', [fadeIn([...tl, lab])], .9);
    sc.play('A node runs the leanVM verifier inside leanVM on two children and publishes the union of their claims.', [create(e1), lagged(mid.map(fadeIn), .4)], 1.1);
    sc.play('It merges its children\'s pending claims and its own new ones into one, with a short sumcheck, and passes it up.', [to(tl, { opacity: .25 }), fadeIn(tm)], 1);
    sc.play('The root does the same: one proof, about 270 KiB, covers all four leaves.', [create(e2), fadeIn(root), to(tm, { opacity: .25 }), fadeIn(tr)], 1);
    sc.play('The final verifier, outside the VM, checks the root proof and evaluates the one pending claim natively.', [fadeIn(nat), indicate(tr)], 1);
  });
})();

/* ===== Figure 40: the self-dual membership test ===== */
(() => {
  if (!has('fig-da')) return;
  const w = [3, 6, 9, 0xc], v = [1, 6, 0xf, 8], wb = [3, 6, 0xd, 0xc];
  new Scene('#fig-da', n => n ? { x: [0, 60], y: [0, 66], pad: 8 } : { x: [0, 100], y: [0, 46], pad: 14 }, sc => {
    const nw = sc.narrow, cw = 9, x0 = nw ? 17 : 26, ys = nw ? [56, 44, 32, 14] : [40, 32, 24, 12];
    const X = i => x0 + i * cw;
    sc.add(T({ x: x0 + 1.5 * cw, y: ys[0] + (nw ? 9 : 5), text: 'points 0 1 2 3', size: 12, color: 'muted' }));
    const row = (vals, y, c, name, op = 0, lw = 1.5) => [sc.add(T({ x: nw ? x0 - 4.5 : x0 - 6, y: nw ? y + 4.6 : y, text: name, size: nw ? 12 : 13, fam: 'mono', color: 'fg', align: nw ? 'left' : 'right', opacity: op })), ...vals.map((a, i) => sc.add(Box({ x: X(i), y, w: cw - 1.4, h: 5.5, text: hx(a), size: 16, stroke: c, lw: c === 'red' && a !== w[i] ? 3 : lw, opacity: op })))];
    const rw = row(w, ys[0], 'blue', 'w = 3 + 5X', 1);
    const rv = row(v, ys[1], 'yellow', 'v = 1 + 7X');
    const prods = w.map((a, i) => G16.mul(a, v[i])), prodsB = wb.map((a, i) => G16.mul(a, v[i]));
    const rp = row(prods, ys[2], 'rule', 'w · v');
    const sum = sc.add(T({ x: nw ? 30 : X(4) + 2, y: nw ? ys[2] - 5.5 : ys[2], text: `sum = ${hx(prods.reduce((a, b) => a ^ b, 0))}  ✓`, size: 15, fam: 'mono', color: 'green', align: nw ? 'center' : 'left', opacity: 0 }));
    const rb = row(wb, ys[3], 'red', "w′");
    const sumB = sc.add(T({ x: nw ? 30 : X(4) + 2, y: nw ? ys[3] - 5.5 : ys[3], text: `w′·v sums to ${hx(prodsB.reduce((a, b) => a ^ b, 0))}  ✗`, size: 15, fam: 'mono', color: 'red', align: nw ? 'center' : 'left', opacity: 0 }));
    sc.play('A row w of four symbols: the values of the line 3 + 5X at the points 0 to 3, so a codeword at rate 1/2.', [indicate(rw.slice(1))], .9);
    sc.play('The verifier\'s random λ = 7 defines the test vector v, the values of 1 + 7X: also a codeword.', [fadeIn(rv)], .9);
    sc.play('Multiply position by position and add: the sum is 0. Two codewords of this self-dual code are always orthogonal.', [fadeIn(rp), fadeIn(sum)], 1.1);
    sc.play('Change one symbol of w (9 → d): the row is no longer a codeword, and its sum against v is 9, not 0.', [fadeIn(rb), fadeIn(sumB), indicate(rb[3])], 1.1);
  });
})();
