// Figure 3, one-time keys: client behaviour. See src/components/line/LineKeys.astro.
import { mount, linear, type Ctl } from '../line-runtime';
import { leafPath } from './geometry';
import { partial, type P } from './path';

type Leaf = 'unused' | 'signed' | 'refused';
const IDLE = 'Eight one-time keys under one account';

const full = (pts: P[]) => partial(pts, 1);

export function initKeys(el: HTMLElement) {
  const svg = el.querySelector<SVGSVGElement>('svg.lf-svg')!;
  const hov = svg.querySelector<SVGPathElement>('.hov')!;
  const sig = svg.querySelector<SVGPathElement>('.sig')!;
  const circles = [...svg.querySelectorAll<SVGCircleElement>('[data-leaf]')];
  const btns = [...el.querySelectorAll<HTMLButtonElement>('[data-key]')];
  const leaves: Leaf[] = Array(8).fill('unused');

  const paint = () => circles.forEach((c, i) => c.setAttribute('class', `leaf ${leaves[i] === 'refused' ? 'hollow' : leaves[i] === 'signed' ? 'dt on' : 'dt'}`));
  const label = (i: number) => btns[i].setAttribute('aria-label', `Key ${i + 1} of 8${leaves[i] === 'unused' ? '' : ', used'}`);

  let ctl: Ctl;
  const reset = (c: Ctl) => { leaves.fill('unused'); sig.setAttribute('d', ''); hov.setAttribute('d', ''); paint(); btns.forEach((_, i) => label(i)); c.say(IDLE); };
  /** Sign with leaf i, or refuse if it has signed before. Draws the path in over ms. */
  const use = async (c: Ctl, i: number, ms: number) => {
    if (leaves[i] !== 'unused') {
      leaves[i] = 'refused'; sig.setAttribute('d', ''); paint(); label(i);
      c.say(`Key ${i + 1} already used. One-time keys cannot sign twice.`);
      return true;
    }
    leaves[i] = 'signed'; paint(); label(i);
    c.say(`Signed with key ${i + 1} of 8`);
    const pts = leafPath(i);
    return c.tween(ms, (t) => sig.setAttribute('d', partial(pts, t)), linear);
  };

  ctl = mount(el, {
    still(c) { reset(c); leaves[0] = 'refused'; leaves[1] = 'signed'; paint(); btns.forEach((_, i) => label(i)); c.say('Key 1 already used. One-time keys cannot sign twice.'); },
    async play(c) {
      reset(c);
      if (!(await c.wait(300))) return;
      if (!(await use(c, 0, 600))) return;
      if (!(await c.wait(700))) return;
      if (!(await use(c, 1, 600))) return;
      if (!(await c.wait(900))) return;
      await use(c, 0, 0);
    },
    final(c) { reset(c); use(c, 0, 0); use(c, 1, 0); use(c, 0, 0); },
  });

  // Hover or focus a leaf: its path to the account shows in the secondary colour.
  const preview = (i: number | null) => {
    hov.setAttribute('d', i === null ? '' : full(leafPath(i)));
    ctl.peek(i === null ? null : `Key ${i + 1} of 8${leaves[i] === 'unused' ? '' : ', used'}`);
  };
  btns.forEach((b, i) => {
    b.addEventListener('pointerenter', () => preview(i));
    b.addEventListener('pointerleave', () => { if (document.activeElement !== b) preview(null); });
    b.addEventListener('focus', () => preview(i));
    b.addEventListener('blur', () => preview(null));
    b.addEventListener('click', (e) => { e.stopPropagation(); ctl.interrupt(); preview(null); use(ctl, i, 400); });
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault(); e.stopPropagation();
      btns[(i + d + 8) % 8].focus();
    });
  });
  el.querySelector('[data-reset]')!.addEventListener('click', (e) => { e.stopPropagation(); ctl.interrupt(); reset(ctl); });
}
