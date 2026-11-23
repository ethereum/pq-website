// Isometric figures: hover or focus explodes the figure; Tab to it, arrow keys step through its
// states, Escape reassembles. Other parts of the page select a state with the iso-state event.
type S = { label: string; move: Record<string, [number, number]>; lit: string[]; hide: string[]; draw: Record<string, number>; ms: number };
type Data = { rest: S; preview?: S; play: S[]; named: Record<string, S> };

export function initFigures() {
  document.querySelectorAll<HTMLElement>('.iso-fig[data-fig]').forEach((fig) => {
    if (fig.dataset.ready) return;
    fig.dataset.ready = '1';
    const data: Data = JSON.parse(fig.dataset.fig!);
    const parts = [...fig.querySelectorAll<SVGGElement>('.iso-part')];
    const readout = fig.querySelector('.iso-readout');
    const states = [data.rest, ...data.play];
    let i = 0;
    let keyed = false;
    const apply = (s: S) => {
      parts.forEach((p) => {
        const id = p.dataset.part!;
        const m = s.move[id];
        p.style.transform = m ? `translate(${m[0]}px, ${m[1]}px)` : '';
        p.style.opacity = s.hide.includes(id) ? '0' : '';
        p.classList.toggle('lit', s.lit.includes(id));
      });
      if (readout) readout.textContent = s.label;
    };
    const show = (n: number) => { i = Math.max(0, Math.min(states.length - 1, n)); apply(states[i]); };
    fig.addEventListener('pointerenter', () => { if (!keyed && i === 0) apply(data.preview ?? states[1] ?? data.rest); });
    fig.addEventListener('pointerleave', () => { if (!keyed) show(0); });
    fig.addEventListener('focus', () => { if (i === 0) apply(data.preview ?? states[1] ?? data.rest); });
    fig.addEventListener('blur', () => { keyed = false; show(0); });
    fig.addEventListener('keydown', (e) => {
      const k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowDown') { keyed = true; show(i + 1); e.preventDefault(); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp') { keyed = true; show(i - 1); e.preventDefault(); }
      else if (k === 'Escape') { keyed = true; show(0); }
    });
    fig.addEventListener('click', () => { keyed = true; show((i + 1) % states.length); });
    fig.addEventListener('iso-state', (e) => {
      const name = (e as CustomEvent<string | null>).detail;
      keyed = !!name;
      if (name && data.named[name]) apply(data.named[name]);
      else show(0);
    });
  });
}
