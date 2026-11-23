// Figure 2, signature sizes: client behaviour. See src/components/line/LineSizes.astro.
import { mount, fmt, linear, type Ctl } from '../line-runtime';
import { SIZES as S, dotAt, blockDotAt, sizesState } from './geometry';

const PROOF_COLS = 15; // the 209-dot proof as one block, 15 dots wide

const kibText = (bytes: number) => { const k = bytes / 1024; return k < 1 ? k.toFixed(1) : fmt(Math.round(k)); };

export function initSizes(el: HTMLElement) {
  const svg = el.querySelector<SVGSVGElement>('svg.lf-svg')!;
  const trays = [...svg.querySelectorAll<SVGGElement>('[data-tray]')].map((g) => ({ wall: g.querySelector<SVGPathElement>('.wall')!, td: g.querySelector<SVGGElement>('.td')! }));
  const labels = [...el.querySelectorAll<HTMLButtonElement>('[data-tray-label]')];
  const range = el.querySelector<HTMLInputElement>('[data-n]')!;
  const out = el.querySelector<HTMLOutputElement>('[data-n-out]')!;
  const agg = el.querySelector<HTMLButtonElement>('[data-agg]')!;
  let n = 1;
  let aggOn = false;
  let lit = [Infinity, Infinity, Infinity, Infinity]; // dots lit per tray (the autoplay sweep)
  let hover: number | null = null;
  let drawn = ['', '', '', ''];

  const state = () => sizesState(n, aggOn);
  const total = () => {
    const st = state();
    if (n === 1 && !aggOn) return `Per signature: ${st.map((s) => fmt(s.bytes)).join(' · ')} bytes`;
    return `${aggOn ? 'Aggregated' : 'Per block'}: ${st.map((s) => kibText(s.bytes)).join(' · ')} KiB`;
  };
  const one = (i: number) => {
    const s = state()[i];
    if (aggOn && s.id === 'bls') return 'BLS: one 96-byte aggregate';
    if (aggOn && s.id === 'xmss') return 'leanXMSS: one 209 KiB proof';
    if (!s.kib) return `${s.name}: ${fmt(s.bytes)} bytes`;
    return `${s.name}: ${kibText(s.bytes)} KiB for ${fmt(n)}`;
  };

  const draw = () => {
    state().forEach((s, i) => {
      const on = (k: number) => (hover === null ? k < lit[i] : hover === i);
      let html = '';
      for (let k = 0; k < s.shown; k++) {
        const [x, y] = s.block ? blockDotAt(i, k, PROOF_COLS) : dotAt(i, k);
        html += `<circle class="dt${on(k) ? ' on' : ''}" cx="${x}" cy="${y}" r="1.25"/>`;
      }
      if (html !== drawn[i]) { trays[i].td.innerHTML = html; drawn[i] = html; }
      trays[i].wall.classList.toggle('w2', s.full);
    });
    out.value = `${fmt(n)} · 1 dot = ${n > 1 || aggOn ? '1 KiB' : '8 bytes'}`;
    range.setAttribute('aria-valuetext', `${fmt(n)} signatures per block`);
  };

  let ctl: Ctl;
  const set = (nn: number, a: boolean) => {
    n = nn; aggOn = a;
    range.value = String(n);
    agg.setAttribute('aria-checked', String(a));
    lit = [Infinity, Infinity, Infinity, Infinity];
    ctl.say(total());
    draw();
  };

  ctl = mount(el, {
    still(c) { n = 1; aggOn = false; lit = [Infinity, Infinity, Infinity, Infinity]; c.say(total()); draw(); },
    async play(c) {
      n = 1; aggOn = false; range.value = '1'; agg.setAttribute('aria-checked', 'false');
      lit = [0, 0, 0, 0]; c.say(total()); draw();
      const st = state();
      for (let i = 0; i < 4; i++) {
        const cols = Math.ceil(st[i].shown / S.rows);
        if (!(await c.tween(Math.max(240, cols * 45), (t) => { lit[i] = Math.round(t * st[i].shown); draw(); }, linear))) return;
        lit[i] = Infinity;
      }
      draw();
    },
    final(c) { set(1, false); c.say(total()); },
  });

  // Hover or focus a tray (on the drawing or its name): its dots light and the readout gives its size.
  const preview = (i: number | null) => { hover = i; ctl.peek(i === null ? null : one(i)); draw(); };
  const trayAt = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * S.w;
    const i = Math.floor(x / (S.tray + S.gap));
    return i >= 0 && i < 4 && x - i * (S.tray + S.gap) <= S.tray ? i : null;
  };
  svg.addEventListener('pointermove', (e) => { const i = trayAt(e); if (i !== hover) preview(i); });
  svg.addEventListener('pointerleave', () => preview(null));
  labels.forEach((b, i) => {
    b.addEventListener('pointerenter', () => preview(i));
    b.addEventListener('pointerleave', () => preview(null));
    b.addEventListener('focus', () => preview(i));
    b.addEventListener('blur', () => preview(null));
    b.addEventListener('click', (e) => e.stopPropagation());
  });

  // The slider and the switch work at any time; using them stops an autoplay in progress.
  range.addEventListener('input', () => { ctl.interrupt(); set(Number(range.value), aggOn); });
  agg.addEventListener('click', (e) => { e.stopPropagation(); ctl.interrupt(); set(n, !aggOn); });
}
