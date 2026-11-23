// Figure 1, the line never breaks: client behaviour. See src/components/line/LineChain.astro.
import { mount, svgX, type Ctl } from '../line-runtime';
import { CHAIN as C } from './geometry';

const README = 'The chain keeps running while its cryptography changes.';

export function initChain(el: HTMLElement) {
  const svg = el.querySelector<SVGSVGElement>('svg.lf-svg')!;
  const units = [...svg.querySelectorAll<SVGGElement>('.u')].map((g) => ({ g, blk: g.querySelector<SVGRectElement>('.blk')!, bd: g.querySelector<SVGGElement>('.bd')!, dots: g.dataset.dots === '1' }));
  const mk = svg.querySelector<SVGGElement>('[data-part="marker"]')!;
  const after = svg.querySelector<SVGGElement>('.after')!;
  const hit = el.querySelector<HTMLElement>('.lf-marker')!;
  const span = C.units * C.pitch;
  let offset = 0; // leftward travel, in units
  let m = C.m0;
  let moving = false;
  let lifted = false;

  const draw = () => {
    units.forEach((u, k) => {
      const x = ((((k * C.pitch - offset) % span) + span) % span) - C.pitch;
      u.g.setAttribute('transform', `translate(${x.toFixed(2)} 0)`);
      const dots = x + C.block / 2 > m;
      if (dots !== u.dots) { u.dots = dots; u.blk.style.display = dots ? 'none' : ''; u.bd.style.display = dots ? '' : 'none'; }
    });
    const [h, l] = mk.children as unknown as [SVGRectElement, SVGLineElement];
    h.setAttribute('x', String(m - 4));
    l.setAttribute('x1', String(m)); l.setAttribute('x2', String(m));
    mk.querySelectorAll('.ln').forEach((n) => n.classList.toggle('w2', lifted));
    hit.style.left = `calc(${(m / C.w) * 100}% - 16px)`;
    hit.setAttribute('aria-valuenow', String(Math.round(((m - C.min) / (C.max - C.min)) * 100)));
    hit.setAttribute('aria-valuetext', `Switch point, ${Math.round(((m - C.min) / (C.max - C.min)) * 100)}% along the chain`);
  };
  const afterimages = (on: boolean) => { after.style.display = on ? '' : 'none'; };

  let ctl: Ctl;
  const lift = (on: boolean) => { lifted = on; ctl.peek(on ? 'Switch point' : null); draw(); };
  const setM = (x: number) => { m = Math.max(C.min, Math.min(C.max, Math.round(x / 4) * 4)); afterimages(false); moving = true; draw(); };

  ctl = mount(el, {
    still() { m = C.m0; afterimages(true); draw(); },
    async play(c) {
      afterimages(false); moving = true; c.say(README);
      const from = C.w + 16;
      await c.tween(1800, (t) => { m = Math.round(from + (C.m0 - from) * t); draw(); });
    },
    final(c) { m = C.m0; afterimages(false); c.say(README); draw(); },
  });
  ctl.loop((dt) => { if (moving) { offset += (C.speed * dt) / 1000; draw(); } });

  // The marker: drag it, or focus it and use the arrow keys. Hover and focus lift it to 2px.
  let dragging = false;
  hit.addEventListener('pointerenter', () => lift(true));
  hit.addEventListener('pointerleave', () => { if (!dragging) lift(false); });
  hit.addEventListener('focus', () => lift(true));
  hit.addEventListener('blur', () => lift(false));
  hit.addEventListener('pointerdown', (e) => { dragging = true; hit.setPointerCapture(e.pointerId); ctl.interrupt(); setM(svgX(svg, e.clientX)); e.preventDefault(); });
  hit.addEventListener('pointermove', (e) => { if (dragging) setM(svgX(svg, e.clientX)); });
  const end = (e: PointerEvent) => { dragging = false; if (hit.hasPointerCapture(e.pointerId)) hit.releasePointerCapture(e.pointerId); if (!hit.matches(':hover, :focus-visible')) lift(false); };
  hit.addEventListener('pointerup', end);
  hit.addEventListener('pointercancel', end);
  hit.addEventListener('click', (e) => e.stopPropagation());
  hit.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 40 : 8;
    const k = e.key;
    let x: number | undefined;
    if (k === 'ArrowLeft' || k === 'ArrowDown') x = m - step;
    else if (k === 'ArrowRight' || k === 'ArrowUp') x = m + step;
    else if (k === 'Home') x = C.min;
    else if (k === 'End') x = C.max;
    if (x === undefined) return;
    e.preventDefault(); e.stopPropagation();
    ctl.interrupt(); setM(x);
  });
}
