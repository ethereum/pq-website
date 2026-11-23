// Figure 4, is my account exposed: client behaviour. See src/components/line/LineExposure.astro.
import { mount, NS, linear, svgPoint, type Ctl } from '../line-runtime';
import { EXPO as E } from './geometry';
import { partial, pointOn, type P } from './path';

const OFF = 'Public key: not on the chain';
const ON = 'Public key: on the chain';
const STAGGER = 110, TRAVEL = 700, WIRE = 500;

export function initExposure(el: HTMLElement) {
  const svg = el.querySelector<SVGSVGElement>('svg.lf-svg')!;
  const wire = svg.querySelector<SVGPathElement>('.wire')!;
  const key = [...svg.querySelectorAll<SVGCircleElement>('.key circle')];
  const copies = [...svg.querySelectorAll<SVGCircleElement>('.copies circle')];
  const after = svg.querySelector<SVGGElement>('.after')!;
  const travel = svg.querySelector<SVGGElement>('.travel')!;
  const sw = el.querySelector<HTMLButtonElement>('[data-toggle]')!;
  const A = E.account;
  let on = true;
  let bright = false;

  // Each dot's route: up out of the key row to the account's top edge, along it to the line, along the
  // line to the newest block, and into its place there.
  const routes: P[][] = key.map((_, k) => {
    const kx = E.key.x + k * E.key.pitch;
    const cx = E.copy.x + (k % E.copy.cols) * E.copy.pitch, cy = E.copy.y + Math.floor(k / E.copy.cols) * E.copy.pitch;
    const [w0, , , w3] = E.wire;
    return [[kx, E.key.y], [kx, A.y], [w0[0], A.y], ...E.wire.slice(1), [cx, w3[1]], [cx, cy]];
  });
  const travelers = key.map(() => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', '2'); c.setAttribute('class', 'dt on'); c.style.display = 'none'; travel.append(c); return c; });

  /** progress: -1 off; 0..1 the copy in flight (wire first, then the dots); 1 all copied. */
  const draw = (progress: number) => {
    const total = WIRE + STAGGER * (key.length - 1) + TRAVEL;
    const time = progress * total;
    wire.setAttribute('d', progress < 0 ? '' : partial(E.wire, Math.min(1, time / WIRE)));
    key.forEach((c, k) => {
      const local = progress < 0 ? -1 : (time - WIRE - k * STAGGER) / TRAVEL;
      const moving = local > 0 && local < 1;
      travelers[k].style.display = moving ? '' : 'none';
      if (moving) { const [x, y] = pointOn(routes[k], local); travelers[k].setAttribute('cx', String(x)); travelers[k].setAttribute('cy', String(y)); }
      copies[k].style.display = local >= 1 ? '' : 'none';
      // A key dot lights once it has been sent (or while the account is hovered).
      c.setAttribute('class', `dt${bright || local > 0 ? ' on' : ''}`);
    });
  };
  const setSwitch = (v: boolean) => { on = v; sw.setAttribute('aria-checked', String(v)); };

  let ctl: Ctl;
  let shown = 1;
  const turnOn = async (c: Ctl) => {
    setSwitch(true); c.say(ON);
    const total = WIRE + STAGGER * (key.length - 1) + TRAVEL;
    return c.tween(total, (t) => { shown = t; draw(t); }, linear);
  };
  const turnOff = (c: Ctl) => { setSwitch(false); c.say(OFF); shown = -1; draw(-1); };

  ctl = mount(el, {
    still(c) { setSwitch(true); c.say(ON); after.style.display = ''; shown = 1; draw(1); },
    async play(c) {
      after.style.display = 'none';
      turnOff(c);
      if (!(await c.wait(500))) return;
      await turnOn(c);
    },
    final(c) { after.style.display = 'none'; setSwitch(true); c.say(ON); shown = 1; draw(1); },
  });

  // Hover the account (or focus the figure): the key dots brighten.
  const preview = (v: boolean) => { if (v === bright) return; bright = v; draw(shown); };
  svg.addEventListener('pointermove', (e) => {
    const [x, y] = svgPoint(svg, e.clientX, e.clientY);
    preview(x >= A.x && x <= A.x + A.w && y >= A.y && y <= A.y + A.h);
  });
  svg.addEventListener('pointerleave', () => preview(false));
  el.addEventListener('focus', () => preview(true));
  el.addEventListener('blur', () => preview(false));

  // The switch works at any time.
  sw.addEventListener('click', (e) => {
    e.stopPropagation(); ctl.interrupt(); after.style.display = 'none';
    if (on) turnOff(ctl); else turnOn(ctl);
  });
}
