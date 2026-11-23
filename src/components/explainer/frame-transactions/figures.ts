// @ts-nocheck
// Frame transactions (EIP-8141): the page's eleven figures, ported from the author's draft.
// One ink. The draft's hues become line treatments, one per meaning, the same in prose, canvases and SVGs:
//   purple, check frame        → dashed outline
//   blue,   act frame          → solid outline
//   orange, signature          → dotted outline
//   green,  "may act" light    → inverted (solid) fill
//   yellow, fee / payer light  → dot-grid fill
// Success and failure, which the draft coloured green and red, are said in words and marks (✓, ✗),
// and in Figure 10 by filled (valid) versus empty (invalid) squares.
import { $, $$, css, ease, Scene, to, fadeIn, create, indicate, lagged, Line, Arrow, Rect, Text, Shape, setInk, DASH } from '../../../lib/explainer-runtime';
import { GAS, fmtN, Card, Lamp, Note, Link, Bar, svgFig, sv, svgOpen } from './shared';

setInk({
  purple: { dash: DASH.dashed },
  blue: { dash: DASH.solid },
  orange: { dash: DASH.dotted },
  green: { fill: 'inverted' },
  yellow: { fill: 'dots' },
});

/* ================= Figure 1: a transaction today ================= */
if (document.getElementById('fig-today')) {
  const opts = n => n ? { x: [0, 56], y: [8, 78], pad: 10 } : { x: [0, 100], y: [0, 38], pad: 14 };
  new Scene('#fig-today', opts, sc => {
    const n = sc.narrow;
    const T = n ? [2, 56, 52, 20] : [2, 9, 34, 21];
    const R = n ? [[2, 40, 52, 11], [2, 26, 52, 11], [2, 12, 52, 11]] : [[44, 27, 54, 9], [44, 15, 54, 9], [44, 3, 54, 9]];
    const tx = sc.add(Card({ x: T[0], y: T[1], w: T[2], h: T[3], color: 'muted', title: 'Alice’s transaction', lines: ['to: Bob', 'amount: 0.01 ETH', 'most Alice will pay in fees', 'signature (ECDSA)'], opacity: 0 }));
    const rules = [
      ['Rule 1 · check the signature with ECDSA', 'no other method is accepted', 'orange'],
      ['Rule 2 · take the fee from Alice', 'nobody else can pay it', 'yellow'],
      ['Rule 3 · do one action', 'Bob receives 0.01 ETH', 'blue']].map(([t, l, c], i) =>
      sc.add(Card({ x: R[i][0], y: R[i][1], w: R[i][2], h: R[i][3], color: c, title: t, lines: [l], opacity: 0 })));
    const links = R.map(r => sc.add(Link(n ? { x1: 28, y1: (r === R[0] ? T[1] : 0) - .3, x2: 28, y2: r[1] + r[3] + .5 } : { x1: T[0] + T[2] + .4, y1: T[1] + T[3] / 2, x2: r[0] - .6, y2: r[1] + r[3] / 2 })));
    if (n) { links[1].init.y1 = links[1].y1 = R[0][1] - .3; links[2].init.y1 = links[2].y1 = R[1][1] - .3; }
    sc.play('Alice’s transaction is one signed message: who receives, how much, the most she will pay in fees, and her signature.', [fadeIn(tx)], .9);
    sc.play('Rule 1: Ethereum checks the signature with ECDSA. Alice cannot choose another method.', [create(links[0]), fadeIn(rules[0]), indicate(rules[0])], 1);
    sc.play('Rule 2: Ethereum takes the fee from Alice. Nobody else can pay it.', [create(links[1]), fadeIn(rules[1]), indicate(rules[1])], 1);
    sc.play('Rule 3: Ethereum does exactly one action. Bob receives 0.01 ETH.', [create(links[2]), fadeIn(rules[2]), indicate(rules[2])], 1);
  });
}

/* ================= Figure 2: what the rules forbid ================= */
{
  const fig = document.getElementById('fig-wishes');
  if (fig) svgFig(fig, n => {
    const items = [['Use a quantum-safe signature', 'Rule 1: only ECDSA'], ['Let someone else pay the fee', 'Rule 2: the sender pays'], ['Allow + swap, all or nothing', 'Rule 3: one action each']];
    const W = n ? 360 : 900, cw = n ? 340 : 280, ch = 120, H = n ? 3 * (ch + 12) + 4 : ch + 16;
    let s = svgOpen(W, H, 'Three wishes and the rule that blocks each: a quantum-safe signature (rule 1), someone else paying (rule 2), two actions together (rule 3).');
    items.forEach(([want, rule], i) => {
      const x = n ? 10 : 10 + i * (cw + 15), y = n ? 6 + i * (ch + 12) : 8;
      s += sv.box(x, y, cw, ch) + sv.t(x + 16, y + 30, 'WANTED', { size: 11, c: 'muted', w: 500 }) + sv.t(x + 16, y + 54, want, { size: 14, c: 'fg', w: 600 });
      s += sv.t(x + 16, y + 88, '✗ BLOCKED BY', { size: 11, c: 'fg', w: 600 }) + sv.t(x + 16, y + 108, rule, { size: 13, c: 'fg' });
    });
    return s + '</svg>';
  });
}

/* ================= Figure 4: running Alice's transaction ================= */
if (document.getElementById('fig-run')) {
  const opts = n => n ? { x: [0, 56], y: [14, 100], pad: 10 } : { x: [0, 100], y: [0, 45.5], pad: 14 };
  new Scene('#fig-run', opts, sc => {
    const n = sc.narrow;
    const L = n ? { f0: [2, 86, 52, 11], f1: [2, 67, 52, 11], sig: [3, 82.4], lights: [2, 41, 52, 18], al: [2, 25, 25, 13], bob: [29, 25, 25, 13], v: [2, 19] }
                : { f0: [2, 33, 46, 9], f1: [52, 33, 46, 9], sig: [3, 28.5], lights: [2, 6, 46, 17], al: [52, 6, 22, 17], bob: [76, 6, 22, 17], v: [2, 2.2] };
    const C = (k, o) => sc.add(Card({ x: L[k][0], y: L[k][1], w: L[k][2], h: L[k][3], ...o, opacity: 0 }));
    const f0 = C('f0', { color: 'purple', title: 'Frame 0 · check', lines: ['calls Alice’s account: approve?'] });
    const f1 = C('f1', { color: 'blue', title: 'Frame 1 · act as Alice', lines: ['send 0.01 ETH to Bob'] });
    const sig = sc.add(Text({ x: L.sig[0], y: L.sig[1], align: 'left', size: n ? 12 : 13, weight: 600, color: 'fg', text: 'built-in check: Alice’s ECDSA signature ✓', opacity: 0 }));
    const box = C('lights', { color: 'muted', title: 'the two lights', fillA: .04 });
    const l1 = sc.add(Lamp({ x: L.lights[0] + 3, y: L.lights[1] + L.lights[3] * .5, color: 'green', name: 'may act as Alice', val: 'off', opacity: 0 }));
    const l2 = sc.add(Lamp({ x: L.lights[0] + 3, y: L.lights[1] + L.lights[3] * .2, color: 'yellow', name: 'fee payer', val: 'nobody', opacity: 0 }));
    const al = C('al', { color: 'muted', title: 'Alice', fillA: .05 });
    const bob = C('bob', { color: 'muted', title: 'Bob', fillA: .05 });
    const bal = (k, t) => sc.add(Text({ x: L[k][0] + 1.6, y: L[k][1] + L[k][3] * .38, align: 'left', size: n ? 13 : 14, font: 'mono', color: 'fg', text: t, opacity: 0 }));
    const sub = (k, t) => sc.add(Text({ x: L[k][0] + 1.6, y: L[k][1] + L[k][3] * .15, align: 'left', size: 11, color: 'muted', text: t, opacity: 0 }));
    const aB = bal('al', '1.00 ETH'), aS = sub('al', ' '), bB = bal('bob', '0 ETH');
    const verdict = sc.add(Note({ x: L.v[0], y: L.v[1], size: 14, weight: 600, color: 'fg', maxW: n ? 52 : 96, text: 'Last frame done, payer light on: the transaction is valid.', opacity: 0 }));
    sc.play('Alice’s transaction has two frames. Both lights start off.', [lagged([fadeIn(f0), fadeIn(f1)], .4), fadeIn([box, l1, l2, al, bob, aB, aS, bB])], 1.1);
    sc.play('Frame 0 is a check: Ethereum calls Alice’s account and waits for an answer.', [indicate(f0), to(f0, { fillA: .32 })], .9);
    sc.play('Alice’s account has no code, so the built-in check runs. Her ECDSA signature is valid.', [fadeIn(sig), indicate(sig)], 1);
    sc.play('The check calls APPROVE. The first light turns on: later frames may act as Alice.', [to(l1, { on: 1, val: 'on' }), indicate(l1)], 1);
    sc.play('The same APPROVE makes Alice the fee payer. The largest possible fee is set aside from her balance.', [to(l2, { on: 1, val: 'Alice' }), indicate(l2), to(aS, { text: 'max fee set aside' }), to(f0, { fillA: .13 })], 1.1);
    sc.play('Frame 1 acts as Alice, which Rule A allows now: Bob receives 0.01 ETH.', [indicate(f1), to(f1, { fillA: .32 }), to(aB, { text: '0.99 ETH' }), to(bB, { text: '0.01 ETH' })], 1.1);
    sc.play('The last frame is done and the payer light is on (Rule B), so the transaction is valid. Alice pays the fee for the work done; the rest of what was set aside comes back.', [to(f1, { fillA: .13 }), to(aS, { text: 'minus the fee used' }), fadeIn(verdict), indicate(verdict)], 1.2);
  });
}

/* ================= Figure 5: three ways to go wrong ================= */
{
  const fig = document.getElementById('fig-fail');
  if (fig) svgFig(fig, n => {
    const cases = [
      ['(a) Nobody becomes the payer', [['check', 'purple', 'approves acting only', '✓'], ['act', 'blue', 'sends to Bob', '✓']], [1, 0], '✗ payer light off at the end: invalid'],
      ['(b) Acting before any check', [['act', 'blue', 'sends to Bob', '✗'], ['check', 'purple', 'never reached', '']], [0, 0], '✗ first light off: invalid'],
      ['(c) Alice’s action fails', [['check', 'purple', 'approves both', '✓'], ['act', 'blue', 'Bob’s code refuses', '✗']], [1, 1], '✓ still valid: undone, fee paid']];
    const W = n ? 360 : 900, pw = n ? 340 : 286, ph = 214, H = n ? 3 * (ph + 12) + 4 : ph + 16;
    let s = svgOpen(W, H, 'Three failure cases: nobody pays (invalid), acting before the check (invalid), the action itself fails (valid, changes undone, fee paid).');
    cases.forEach(([title, frames, lights, verdict], i) => {
      const x = n ? 10 : 10 + i * (pw + 11), y = n ? 6 + i * (ph + 12) : 8;
      s += sv.box(x, y, pw, ph) + sv.t(x + 14, y + 28, title, { c: 'fg', w: 600, size: 13 });
      frames.forEach(([k, c, sub, mark], j) => {
        const fx = x + 14, fy = y + 44 + j * 52, fw = pw - 28, op = mark ? '' : 'opacity=".4"';
        s += sv.card(fx, fy, fw, 44, c, op) + `<g ${op}>` + sv.t(fx + 12, fy + 19, `frame ${j} · ${k}`, { c: 'fg', w: 600, size: 13 }) + sv.t(fx + 12, fy + 36, sub, { size: 12 }) + '</g>';
        if (mark) s += sv.t(fx + fw - 12, fy + 28, mark, { c: 'fg', w: 700, size: 17, a: 'end' });
      });
      s += sv.lamp(x + 24, y + 160, lights[0], 'green') + sv.t(x + 38, y + 164, 'act as Alice', { size: 12 });
      s += sv.lamp(x + 164, y + 160, lights[1], 'yellow') + sv.t(x + 178, y + 164, 'payer', { size: 12 });
      s += sv.t(x + 14, y + 196, verdict, { c: 'fg', w: 600, size: 12 });
    });
    return s + '</svg>';
  });
}

/* ================= Figure 7: built-in check vs own code ================= */
{
  const fig = document.getElementById('fig-codes');
  if (fig) svgFig(fig, n => {
    const W = n ? 360 : 900, pw = n ? 340 : 430, ph = 190, H = n ? 2 * (ph + 12) + 4 : ph + 16;
    const cols = [['Account without code (Alice today)', 'built-in check', ['verify an ECDSA signature', 'by the account']],
                  ['Smart-contract account', 'its own code', ['verify any signature method,', 'e.g. a quantum-safe one']]];
    let s = svgOpen(W, H, 'Two accounts: one without code uses the built-in ECDSA check, one with code runs its own check; both end with APPROVE.');
    cols.forEach(([title, who, lines], i) => {
      const x = n ? 10 : 10 + i * (pw + 20), y = n ? 6 + i * (ph + 12) : 8;
      s += sv.box(x, y, pw, ph) + sv.t(x + 16, y + 30, title, { c: 'fg', w: 600, size: n ? 12 : 13 });
      s += sv.card(x + 16, y + 46, pw - 32, 82, 'purple') + sv.t(x + 30, y + 72, 'check frame runs: ' + who, { c: 'fg', w: 600, size: n ? 12 : 13 });
      lines.forEach((l, k) => { s += sv.t(x + 30, y + 96 + k * 20, l, { size: 12 }); });
      s += sv.arrow(x + pw / 2, y + 132, x + pw / 2, y + 150) + sv.t(x + pw / 2, y + 176, 'then APPROVE', { c: 'fg', w: 600, size: 14, a: 'middle' });
    });
    return s + '</svg>';
  });
}

/* ================= Figure 8: a sponsor pays ================= */
if (document.getElementById('fig-sponsor')) {
  const opts = n => n ? { x: [0, 56], y: [16, 100], pad: 10 } : { x: [0, 100], y: [13, 44], pad: 14 };
  new Scene('#fig-sponsor', opts, sc => {
    const n = sc.narrow;
    const spec = [['purple', 'Frame 0 · check', 'Alice approves acting'], ['purple', 'Frame 1 · check', 'sponsor approves paying'], ['blue', 'Frame 2 · act as Alice', 'pay sponsor 5 USDC'], ['blue', 'Frame 3 · act as Alice', 'Alice’s own action']];
    const pos = i => n ? [2, 86 - i * 13, 52, 11] : [1 + i * 24.75, 30, 23.5, 9];
    const f = spec.map(([c, t, l], i) => { const p = pos(i); return sc.add(Card({ x: p[0], y: p[1], w: p[2], h: p[3], color: c, title: t, lines: [l], opacity: 0 })); });
    const ly = n ? 38 : 24;
    const l1 = sc.add(Lamp({ x: 3, y: ly, color: 'green', name: 'may act as Alice', val: 'off', opacity: 0 }));
    const l2 = sc.add(Lamp({ x: 3, y: ly - 6, color: 'yellow', name: 'fee payer', val: 'nobody', opacity: 0 }));
    const look = sc.add(Arrow(n ? { x1: 53, y1: 78.5, x2: 53, y2: 71.5, color: 'fg', width: 1, draw: 0 } : { x1: 37, y1: 40.6, x2: 61.5, y2: 40.6, color: 'fg', width: 1, draw: 0 }));
    const lookT = sc.add(Text(n ? { x: 51, y: 75, align: 'right', text: 'reads frame 2', size: 11, color: 'fg', opacity: 0 } : { x: 49.3, y: 42.4, text: 'the sponsor reads frame 2', size: 11, color: 'fg', opacity: 0 }));
    const usdc = sc.add(Note({ x: n ? 2 : 48, y: n ? 22 : 24, text: '', size: 13, color: 'fg', maxW: n ? 52 : 50, opacity: 0 }));
    sc.play('Four frames: two checks, then two actions as Alice. Both lights start off.', [lagged(f.map(fadeIn), .25), fadeIn([l1, l2])], 1.2);
    sc.play('Frame 0 asks Alice’s account. It approves acting as Alice, but not paying.', [indicate(f[0]), to(l1, { on: 1, val: 'on' })], 1);
    sc.play('Frame 1 asks the sponsor. Its code reads frame 2 and sees that Alice will pay it 5 USDC.', [indicate(f[1]), create(look), fadeIn(lookT)], 1.1);
    sc.play('Satisfied, the sponsor calls APPROVE as the payer. The fee is set aside from the sponsor’s ETH.', [to(l2, { on: 1, val: 'sponsor' }), indicate(l2)], 1);
    sc.play('Frame 2 acts as Alice: she pays the sponsor 5 USDC.', [indicate(f[2]), fadeIn(usdc), to(usdc, { text: 'Alice: −5 USDC · sponsor: +5 USDC' })], 1);
    sc.play('Frame 3 is Alice’s own action. The sponsor paid the fee in ETH; Alice never needed any.', [indicate(f[3]), to(usdc, { text: 'Alice: −5 USDC · sponsor: +5 USDC, −fee in ETH' })], 1.1);
  });
}

/* ================= Figure 9: an all-or-nothing batch ================= */
if (document.getElementById('fig-batch')) {
  const opts = n => n ? { x: [0, 56], y: [18, 92], pad: 10 } : { x: [0, 100], y: [8, 39], pad: 14 };
  const sc = new Scene('#fig-batch', opts, (sc, { out = 'swap' }) => {
    const n = sc.narrow;
    const F = n ? [[2, 77, 52, 11], [2, 59, 52, 11], [2, 45, 52, 11]] : [[2, 25, 28, 8], [36, 25, 29, 8], [69, 25, 29, 8]];
    const f = [
      sc.add(Card({ x: F[0][0], y: F[0][1], w: F[0][2], h: F[0][3], color: 'purple', title: 'Frame 0 · check', lines: ['Alice approves both lights'], opacity: 0 })),
      sc.add(Card({ x: F[1][0], y: F[1][1], w: F[1][2], h: F[1][3], color: 'blue', title: 'Frame 1 · allow', lines: ['exchange may take 1000 USDC'], opacity: 0 })),
      sc.add(Card({ x: F[2][0], y: F[2][1], w: F[2][2], h: F[2][3], color: 'blue', title: 'Frame 2 · swap', lines: ['1000 USDC for ETH'], opacity: 0 }))];
    const br = n ? { x: .8, y: 43.4, w: 54.4, h: 28.6 } : { x: 34.6, y: 23.4, w: 64.8, h: 11.2 };
    const brace = sc.add(Rect({ ...br, color: 'muted', width: 1, opacity: 0 }));
    const bl = sc.add(Text({ x: n ? 54 : 98.5, y: n ? 74.3 : 36.6, align: 'right', size: 11, weight: 600, color: 'fg', text: 'linked: all or nothing', opacity: 0 }));
    const sy = n ? 32 : 17;
    const state = sc.add(Text({ x: 2, y: sy, align: 'left', size: n ? 12 : 14, color: 'fg', text: 'Exchange may take from Alice: 0 USDC', opacity: 0 }));
    const res = sc.add(Note({ x: 2, y: sy - (n ? 9 : 6), size: 14, weight: 600, color: 'fg', text: '', maxW: n ? 52 : 96, opacity: 0 }));
    sc.play('Frame 1 carries the link flag, so frames 1 and 2 form one batch: all or nothing.', [lagged(f.map(fadeIn), .3), fadeIn(state), create(brace), fadeIn(bl)], 1.2);
    sc.play('Frame 0: Alice approves acting and paying.', [indicate(f[0])], .8);
    sc.play('Frame 1 runs: the exchange may now take 1000 USDC from Alice.', [indicate(f[1]), to(state, { text: 'Exchange may take from Alice: 1000 USDC' })], 1);
    if (out === 'swap') {
      sc.play('Frame 2 runs the swap, and the swap fails.', [indicate(f[2]), to(f[2], { mark: '✗ fails' })], 1);
      sc.play('The batch is undone: the permission from frame 1 is removed too.', [to(state, { text: 'Exchange may take from Alice: 0 USDC' }), to(f[1], { mark: 'undone' }), to(bl, { text: 'linked: both undone' }), indicate([state, brace])], 1.2);
      sc.play('Alice is back where she started, minus the fee. Nothing is left for the exchange to use later.', [fadeIn(res), to(res, { text: 'Result: no swap, no leftover permission.' })], 1);
    } else {
      sc.play('Frame 2 swaps 1000 USDC for ETH, using the permission.', [indicate(f[2]), to(f[2], { mark: '✓' }), to(state, { text: 'Exchange may take from Alice: 0 USDC (used)' })], 1);
      sc.play('Both frames succeeded, so both changes stay.', [fadeIn(res), to(res, { text: 'Result: swap done.' })], .9);
    }
  });
  $$('[data-o]', sc.fig).forEach(b => b.onclick = () => { $$('[data-o]', sc.fig).forEach(x => x.setAttribute('aria-pressed', String(x === b))); sc.rebuild({ out: b.dataset.o }); });
}

/* ================= Figure 6: gas for Alice's transaction ================= */
if (document.getElementById('fig-gas')) {
  const opts = n => n ? { x: [-2, 36], y: [20, 98], pad: 10 } : { x: [-14, 39], y: [0, 48], pad: 14 };
  new Scene('#fig-gas', opts, sc => {
    const n = sc.narrow, k = 1000, sx = v => v / k;
    const rowY = n ? [80, 56, 32] : [36, 24, 12], bh = n ? 7 : 5.5;
    const lab = (y, t) => sc.add(Text(n ? { x: 0, y: y + bh + 9.5, align: 'left', text: t, size: 12, weight: 600, color: 'fg', opacity: 0 } : { x: -1, y: y + bh / 2, align: 'right', text: t, size: 12, weight: 600, color: 'fg', opacity: 0 }));
    const labs = [lab(rowY[0], 'fixed cost'), lab(rowY[1], 'reserved'), lab(rowY[2], 'charged')];
    const parts = [['12,000 base', GAS.base], ['950 frames', GAS.frames], ['1,040 sig bytes', GAS.sigData], ['2,800 secp256k1', GAS.sigVer], ['6,000 value', GAS.value]];
    let acc = 0; const segs = [];
    parts.forEach(([t, v], i) => {
      segs.push(sc.add(Bar({ x: sx(acc), y: rowY[0], w: sx(v), h: bh, fill: 'bg', opacity: 0 })));
      const lv = [-1, 1, -1, 2, -1][i], dy = lv < 0 ? -(n ? 2.6 : 2) : bh + (lv === 1 ? (n ? 2.6 : 2) : (n ? 5.6 : 4.3));
      segs.push(sc.add(Text({ x: sx(acc + v / 2), y: rowY[0] + dy, text: t.split(' ')[0], size: 11, font: 'mono', color: 'fg', opacity: 0 })));
      acc += v;
    });
    const tot = sc.add(Text({ x: sx(GAS.intrinsic) + .6, y: rowY[0] + bh / 2, align: 'left', text: `= ${fmtN(GAS.intrinsic)}`, size: 12, font: 'mono', color: 'fg', opacity: 0 }));
    const r2a = sc.add(Bar({ x: 0, y: rowY[1], w: sx(GAS.intrinsic), h: bh, fill: 'bg', opacity: 0 }));
    const r2b = sc.add(Bar({ x: sx(GAS.intrinsic), y: rowY[1], w: sx(GAS.limits), h: bh, fill: 'band', opacity: 0 }));
    const r2t = sc.add(Text({ x: n ? sx(GAS.standard) : sx(GAS.intrinsic + GAS.limits / 2), align: n ? 'right' : 'center', y: rowY[1] - (n ? 2.6 : 2.2), text: 'frame budgets 5,000 + 5,000', size: 11, color: 'fg', opacity: 0 }));
    const r2n = sc.add(Text({ x: n ? sx(GAS.standard) : sx(GAS.standard) + .6, y: n ? rowY[1] + bh + 2.4 : rowY[1] + bh / 2, align: n ? 'right' : 'left', text: `= ${fmtN(GAS.standard)}`, size: 12, font: 'mono', color: 'fg', opacity: 0 }));
    const r3a = sc.add(Bar({ x: 0, y: rowY[2], w: sx(GAS.intrinsic), h: bh, fill: 'bg', opacity: 0 }));
    const r3b = sc.add(Bar({ x: sx(GAS.intrinsic), y: rowY[2], w: sx(2700), h: bh, fill: 'band', opacity: 0 }));
    const r3t = sc.add(Text({ x: sx(GAS.intrinsic) + (n ? 2.7 : -.3), y: rowY[2] - (n ? 2.6 : 2.2), align: 'right', text: 'frames used 100 + 2,600', size: 11, color: 'fg', opacity: 0 }));
    const floorL = sc.add(Line({ x1: sx(GAS.floor), y1: rowY[2] - (n ? 4 : 3.6), x2: sx(GAS.floor), y2: rowY[2] + bh + (n ? 3 : 2), color: 'fg', width: 1.5, dash: [], draw: 0 }));
    const floorT = sc.add(Text({ x: sx(GAS.floor) + (n ? -.5 : .5), y: rowY[2] - (n ? 6 : 2.2), align: n ? 'right' : 'left', text: `minimum ${fmtN(GAS.floor)}`, size: 11.5, font: 'mono', color: 'fg', weight: 600, opacity: 0 }));
    const r3c = sc.add(Bar({ x: sx(GAS.before), y: rowY[2], w: sx(GAS.floor - GAS.before), h: bh, fill: 'yellow', opacity: 0 }));
    const r3n = sc.add(Text({ x: n ? sx(GAS.floor) - 1 : sx(GAS.floor) + 3.8, y: n ? rowY[2] + bh + 2.4 : rowY[2] + bh / 2, align: n ? 'right' : 'left', text: `= ${fmtN(GAS.gasUsed)}`, size: 12, font: 'mono', color: 'fg', opacity: 0 }));
    sc.play('The fixed cost starts at 12,000 gas.', [fadeIn([labs[0], segs[0], segs[1]])], .9);
    sc.play('Each frame adds 475: 2 × 475 = 950.', [fadeIn([segs[2], segs[3]])], .8);
    sc.play('The 65 signature bytes cost 16 gas each: 1,040.', [fadeIn([segs[4], segs[5]])], .9);
    sc.play('Checking one ECDSA signature costs 2,800.', [fadeIn([segs[6], segs[7]])], .8);
    sc.play(`Frame 1 sends ETH to Bob: 6,000. Fixed cost = ${fmtN(GAS.intrinsic)}.`, [fadeIn([segs[8], segs[9]]), fadeIn(tot)], .9);
    sc.play(`Add both frames’ budgets: ${fmtN(GAS.standard)} gas is reserved when the payer light turns on.`, [fadeIn([labs[1], r2a, r2b, r2t, r2n])], 1);
    sc.play(`Frame 0 used 100 and frame 1 used 2,600 (first access to Bob): ${fmtN(GAS.before)} used in total.`, [fadeIn([labs[2], r3a, r3b, r3t])], 1);
    sc.play(`The minimum charge, 64 gas per byte carried, is ${fmtN(GAS.floor)}. It is larger, so Alice is charged ${fmtN(GAS.gasUsed)}.`, [create(floorL), fadeIn(floorT), fadeIn(r3c), fadeIn(r3n), indicate(r3c)], 1.2);
  });
}

/* ================= Figure 10: mass invalidation ================= */
if (document.getElementById('fig-attack')) {
  const opts = n => n ? { x: [0, 56], y: [0, 64], pad: 10 } : { x: [0, 100], y: [0, 40], pad: 14 };
  new Scene('#fig-attack', opts, sc => {
    const n = sc.narrow, cols = 40, rows = 25;
    const G = n ? { x: 2, y: 22, w: 52, h: 38 } : { x: 2, y: 3, w: 56, h: 33 };
    // a valid waiting transaction is a filled square; an invalid one is an empty outline
    sc.add(Shape({ on: 0, bad: 0, opacity: 1, paint(ctx, s, S) {
      const cw = G.w / cols, ch = G.h / rows, total = cols * rows, pw = cw * S.sx - 2, ph = ch * S.sy - 2;
      ctx.fillStyle = css('text'); ctx.strokeStyle = css('text'); ctx.lineWidth = 1;
      for (let k = 0; k < total; k++) {
        if (k >= s.on * total) break;
        const r = Math.floor(k / cols), c = k % cols;
        const x = Math.round(S.X(G.x + c * cw)) + 1, y = Math.round(S.Y(G.y + G.h - r * ch)) + 1;
        if ((k + 1) <= s.bad * total) ctx.strokeRect(x + .5, y + .5, Math.max(1, pw - 1), Math.max(1, ph - 1));
        else ctx.fillRect(x, y, pw, ph);
      }
    } }));
    const grid = sc.objs.at(-1);
    const tx = n ? 2 : 63;
    const cap = sc.add(Text({ x: tx, y: n ? 16 : 34, align: 'left', size: 13, weight: 600, color: 'fg', text: '1,000 waiting transactions', opacity: 0 }));
    const xval = sc.add(Text({ x: tx, y: n ? 10.5 : 26, align: 'left', size: 14, font: 'mono', weight: 600, color: 'fg', text: 'shared value X = 0', opacity: 0 }));
    const st = sc.add(Note({ x: tx, y: n ? 5 : 19, size: 13, color: 'fg', maxW: n ? 52 : 36, text: 'every check passes: all valid, nodes keep them', opacity: 0 }));
    sc.play('The attacker sends 1,000 transactions. Each check frame approves only if a shared value X equals 0.', [to(grid, { on: 1 }, { on: 0 }), fadeIn(cap)], 1.6, ease.linear);
    sc.play('X is 0, so every check passes. Nodes ran 1,000 checks and keep all 1,000 transactions.', [fadeIn([xval, st])], .9);
    sc.play('The attacker sends one more transaction, which sets X to 1.', [to(xval, { text: 'shared value X = 1' }), indicate(xval)], 1);
    sc.play('Every waiting check now fails: all 1,000 transactions are invalid and none will pay a fee.', [to(grid, { bad: 1 }, { bad: 0 }), to(st, { text: 'every check fails: all invalid, no fees paid' })], 1.6, ease.linear);
  });
}

/* ================= Figure 11: the four accepted layouts ================= */
{
  const fig = document.getElementById('fig-prefix');
  if (fig) svgFig(fig, n => {
    const SET = ['set up account', 'mode 0', null], BOTH = ['sender’s check', 'both lights', 'purple'], ACT = ['sender’s check', 'first light', 'purple'], PAY = ['sponsor’s check', 'payer light', 'purple'];
    const rows = [['1 · pays itself', [BOTH]], ['2 · new account, pays itself', [SET, BOTH]], ['3 · sponsor pays', [ACT, PAY]], ['4 · new account, sponsor pays', [SET, ACT, PAY]]];
    const W = n ? 360 : 900, cw = n ? 100 : 150, ch = 50, gap = n ? 8 : 14, x0 = n ? 10 : 250, rh = n ? 92 : 68, H = rows.length * rh + 12;
    let s = svgOpen(W, H, 'The four accepted validation prefix layouts: sender check for both lights; set-up then sender check; sender check then sponsor check; set-up, sender check, sponsor check. Any frames may follow.');
    rows.forEach(([label, chips], r) => {
      const y = 8 + r * rh, cy = n ? y + 26 : y + 6;
      s += sv.t(10, n ? y + 16 : y + 36, label, { c: 'fg', w: 600, size: n ? 12 : 13 });
      let x = x0;
      chips.forEach(([t1, t2, c]) => {
        s += (c ? sv.card(x, cy, cw, ch, c) : sv.box(x, cy, cw, ch))
          + sv.t(x + cw / 2, cy + 21, t1, { c: 'fg', w: 600, size: n ? 10 : 12.5, a: 'middle' }) + sv.t(x + cw / 2, cy + 39, t2, { size: n ? 10 : 12, a: 'middle' });
        x += cw + gap;
      });
      // the payer light turns on here: a dot-filled bar
      s += `<rect x="${x - gap / 2 - 3}" y="${cy - 5}" width="6" height="${ch + 10}" class="dots"/>`;
      const room = W - 10 - (x + 4);
      if (room > 70) s += sv.box(x + 4, cy, Math.min(room, 190), ch) + sv.t(x + 4 + Math.min(room, 190) / 2, cy + 30, 'any frames', { c: 'muted', size: 12, a: 'middle' });
    });
    return s + '</svg>';
  });
}
