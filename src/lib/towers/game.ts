// Q-Day: the game's shell. It brings the dialog in src/components/arcade/TowersGame.astro to
// life: the board on a canvas, the tray, the "How to play" card, the result, and the pointer and
// keyboard. The rules are in sim.ts, the drawing in draw.ts, and the sound and the ending are Relock's
// (src/lib/relock/sound.ts, finale.ts); this file joins them: it steps the sim, hands its events to
// the drawing and the sound, and turns presses into the sim's one verb.
// All copy is in the dialog's HTML or its data-t-* attributes, so the translated pages carry it.
import { TUNE, KINDS, TOOLS, layoutFor, type Tool } from './tune';
import { createSim, awake, type Ev, type Sim, type Tower } from './sim';
import { createView } from './draw';
import { createFinale, type Finale } from '../relock/finale';
import { createSound } from '../relock/sound';

/** Opens the game. True when its dialog opened: not when it is open already, or there is no canvas to draw on. */
export function openTowers(el: HTMLDialogElement): boolean {
  if (el.open) return false;
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => el.querySelector<T>(sel) as T;
  const canvas = $<HTMLCanvasElement>('.rt-canvas'), tray = $('.rt-hud'), end = $('.rt-end'), help = $<HTMLDialogElement>('.rt-help'), up = $('.rt-up');
  const howBtn = $('[data-how]'), sndBtn = $('[data-sound]'), closeBtn = $('[data-close]'), goBtn = $('[data-go]'), againBtn = $('[data-again]');
  const haveEl = $('[data-have]'), oldEl = $('[data-old]'), clockEl = $('[data-clock]');
  const tools = [...el.querySelectorAll<HTMLButtonElement>('.rt-tool')], hardBtn = tools.find((b) => b.dataset.tool === 'hard') as HTMLButtonElement;
  const steps = [...help.querySelectorAll<HTMLCanvasElement>('.rt-steps canvas')], guides = [...help.querySelectorAll<HTMLCanvasElement>('.rt-rows canvas')];
  if (!canvas.getContext('2d')) return false;

  /** A line of copy from the dialog's data-t-* attributes, with its numbers filled in. */
  const say = (key: string, vars: Record<string, string | number> = {}) => (el.dataset[key] ?? '').replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  /** The same, into an element, with the number in bold. */
  const put = (node: HTMLElement, key: string, n?: number, vars: Record<string, string | number> = {}) => {
    const [a, b] = say(key, { ...vars, n: '\u0000' }).split('\u0000');
    node.textContent = a;
    if (b !== undefined && n !== undefined) { const s = document.createElement('b'); s.textContent = String(n); node.append(s, b); }
  };
  const names = [say('tAccounts'), say('tValidators'), say('tData')];

  const calmQ = matchMedia('(prefers-reduced-motion: reduce)'), calm = () => calmQ.matches;
  const snd = createSound();
  const view = createView(canvas, { names, calm });
  const off = new AbortController(), opt = { signal: off.signal };
  let sim: Sim, finale: Finale | null = null, shown = false, W = 0, H = 0;
  let note = '', noteT = 0, shownHud = '', waited = true;

  const live = () => sim.mode === 'play' || sim.mode === 'storm';
  const syncTools = () => { for (const b of tools) b.setAttribute('aria-pressed', String(b.dataset.tool === sim.tool)); };
  const syncSound = () => sndBtn.setAttribute('aria-pressed', String(!snd.mute));
  const nudge = (k: Tool) => { const b = tools.find((q) => q.dataset.tool === k); if (!b) return; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); };
  const feet = () => view.setFoot(tray.offsetHeight, end.offsetHeight);

  function reset() {
    sim = createSim({ layout: layoutFor(H > W * 1.05), random: Math.random });
    finale = null; shown = false; note = ''; noteT = 0; shownHud = ''; waited = true; held = null; finger = -1;
    end.classList.remove('on', 'lost'); end.style.bottom = ''; tray.classList.remove('off'); up.classList.remove('fresh');
    // The first platform is in place before anything is asked of the player.
    for (let i = 0; i < 70; i++) sim.step(1 / 60);
    sim.events.length = 0; sim.idle = 0;
    feet(); view.bind(sim); syncTools(); hud();
  }

  /** The tray: blocks in hand, what is left to do (or why a press was refused), and the clock. */
  function hud() {
    const n = Math.floor(sim.blocks), left = sim.oldLeft(), s = sim.mode === 'storm' ? 0 : Math.ceil(TUNE.qday - sim.clock);
    const poor = tools.map((b) => sim.blocks < TUNE.cost[b.dataset.tool as Tool]);
    const next = sim.stage < 2 && !left && sim.mode === 'play' ? Math.max(1, Math.ceil(TUNE.stageAt[sim.stage + 1] - sim.clock)) : 0;
    // Harden waits for the first new lock, then fills in and pulses.
    const wait = !sim.canUpgrade();
    if (wait !== waited) {
      if (!wait && sim.started) { up.classList.add('fresh'); setTimeout(() => up.classList.remove('fresh'), 1500); }
      waited = wait; up.classList.toggle('wait', wait); hardBtn.setAttribute('aria-disabled', String(wait));
    }
    const key = [n, left, s, next, sim.mode, noteT > 0 ? note : '', poor].join();
    if (key === shownHud) return;
    shownHud = key;
    put(haveEl, n === 1 ? 'tBlock' : 'tBlocks', n);
    oldEl.classList.toggle('say', noteT > 0);
    if (noteT > 0) oldEl.textContent = note;
    else if (left) put(oldEl, left === 1 ? 'tLeftOne' : 'tLeft', left);
    else if (next) put(oldEl, 'tNext', next, { layer: names[sim.stage + 1] });
    else oldEl.textContent = say('tAllDone');
    if (sim.mode === 'storm') clockEl.textContent = say('tHere'); else put(clockEl, 'tClock', s);
    tools.forEach((b, i) => b.classList.toggle('poor', poor[i]));
  }

  function result() {
    const won = sim.how === 'won', n = sim.left;
    $('[data-end-title]').textContent = won ? say('tWon') : sim.how === 'old' ? say(n === 1 ? 'tLostOldOne' : 'tLostOld', { n }) : say('tLostCore');
    end.classList.toggle('lost', !won);
  }

  /** What the sim said: to the ear and the tray here, to the eye in the view. */
  function handle(ev: Ev) {
    switch (ev.e) {
      case 'place': snd.press(2); snd.step(KINDS.indexOf(ev.kind) * 2 + 2); snd.buzz(12); break;
      case 'harden': snd.batch(3); snd.buzz(12); break;
      case 'refuse':
        snd.no(); noteT = 1.8;
        note = ev.why === 'poor' ? say(ev.need === 1 ? 'tNoPoorOne' : 'tNoPoor', { n: ev.need }) : say({ first: 'tNoFirst', newOnly: 'tNoNewOnly', isNew: 'tNoIsNew', isHard: 'tNoIsHard' }[ev.why]);
        if (ev.why === 'poor' || ev.why === 'first') nudge(ev.tool);
        break;
      case 'scatter': snd.scatter(); snd.buzz(8); break;
      case 'shot': if (ev.t.state === 1 && ev.t.type !== 'press') snd.shot(); break;
      case 'stamp': snd.stamp(); break;
      case 'ray': snd.shot(); break;
      case 'atom': snd.atom(); break;
      case 'squad': snd.squad(); break;
      case 'bite': snd.bite(); break;
      case 'stopped': snd.bounce(); break;
      case 'pop': if (!ev.quiet) snd.pop(); break;
      case 'break': snd.brk(); snd.buzz(35); break;
      case 'hurt': snd.brk(); snd.buzz(45); break;
      case 'block': snd.beat(); break;
      case 'layer': snd.layer(ev.k); break;
      case 'dock': snd.press(0); break;
      case 'qday': snd.qday(); break;
      case 'won':
        result(); tray.classList.add('off');
        finale = createFinale(view, sim, sim.towers.flatMap((t) => [t, t, t, t]), calm);
        end.style.bottom = `${finale.layout(end.offsetHeight)}px`; snd.win();
        break;
      case 'lost': result(); tray.classList.add('off'); snd.lose(); snd.buzz(90); break;
      default: break;
    }
    view.on(ev);
  }
  const drain = () => { if (sim.events.length) { const list = sim.events.splice(0); for (const ev of list) handle(ev); } };
  const pick = (k: Tool) => { snd.wake(); if (sim.setTool(k)) { syncTools(); snd.step(1); } drain(); };
  const use = (t: Tower | null) => { sim.use(t); drain(); };

  // ---- Pointer: one pick from the tray, then one tap on the board. A tap counts on release, on the
  // lock it started on. One finger plays; others are ignored. ---------------------------------------
  let finger = -1, held: Tower | null = null;
  const at = (e: PointerEvent): [number, number] => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button || finger !== -1) return;
    e.preventDefault(); canvas.focus({ preventScroll: true }); finger = e.pointerId; view.setFocus(null); snd.wake();
    if (sim.mode === 'won') { finale?.tap(); return; }
    held = view.towerAt(...at(e)); view.setHover(held);
  }, opt);
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.pointerId === finger) view.setHover(view.towerAt(...at(e))); }, opt);
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== finger) return;
    finger = -1;
    const t = view.towerAt(...at(e));
    if (held && t === held) use(t);
    held = null;
    if (e.pointerType !== 'mouse') view.setHover(null);
  }, opt);
  canvas.addEventListener('pointercancel', (e) => { if (e.pointerId === finger) { finger = -1; held = null; view.setHover(null); } }, opt);
  canvas.addEventListener('pointerleave', () => view.setHover(null), opt);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), opt);

  // ---- Keyboard: 1 to 3 pick a new lock and 4 the upgrade; the arrows move between locks, and space
  // or Enter uses the tool. ----------------------------------------------------------------------------
  const KEYS: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
  el.addEventListener('keydown', (e) => {
    if (help.open || e.ctrlKey || e.metaKey || e.altKey) return;
    const n = '1234'.indexOf(e.key);
    if (n >= 0 && e.key) { pick(TOOLS[n]); return; }
    if (document.activeElement !== canvas) return;
    const d = KEYS[e.key], first = () => sim.towers.find(awake) ?? null;
    if (d) {
      e.preventDefault();
      const f = view.focus();
      view.setFocus(f ? view.next(f, d[0], d[1]) ?? f : first());
    } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault(); snd.wake();
      if (sim.mode === 'won') finale?.tap(); else if (view.focus()) use(view.focus()); else view.setFocus(first());
    }
  }, opt);

  // ---- Buttons and the card -------------------------------------------------------------------------
  let helpT = 0;
  function openHelp() { if (help.open) return; finger = -1; held = null; helpT = 0; goBtn.textContent = say(sim.started && live() ? 'tResume' : 'tStart'); help.showModal(); help.scrollTop = 0; }
  for (const b of tools) b.addEventListener('click', () => pick(b.dataset.tool as Tool), opt);
  howBtn.addEventListener('click', openHelp, opt);
  goBtn.addEventListener('click', () => { snd.wake(); help.close(); }, opt);
  help.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); snd.wake(); help.close(); } }, opt);
  help.addEventListener('close', () => { sim.idle = 0; canvas.focus({ preventScroll: true }); }, opt);
  sndBtn.addEventListener('click', () => { snd.mute = !snd.mute; snd.wake(); syncSound(); if (!snd.mute) snd.step(3); }, opt);
  againBtn.addEventListener('click', () => { reset(); snd.layer(0); canvas.focus({ preventScroll: true }); }, opt);
  closeBtn.addEventListener('click', () => el.close(), opt);

  // ---- The loop -------------------------------------------------------------------------------------
  let raf = 0, prev = 0;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (document.hidden || !W) { prev = now; return; }
    const dt = Math.min(0.05, (now - prev) / 1000 || 0);
    prev = now;
    if (!help.open) { // the card pauses the run
      const n = Math.max(1, Math.ceil(dt / 0.017));
      for (let i = 0; i < n; i++) { sim.step(dt / n); drain(); }
      noteT -= dt;
      if (sim.mode === 'won') finale?.step(dt);
      view.tick(dt);
      if (!shown && !live() && sim.end > (sim.mode === 'won' ? 4.4 : 1.2)) { shown = true; end.classList.add('on'); if (sim.mode === 'lost') { feet(); view.fit(); } }
      hud();
    }
    view.render(dt, finale ? finale.draw : undefined);
    if (help.open) { helpT += dt; view.pictures(steps, guides, helpT); }
  }
  const icons = () => view.icons(tools.map((b) => ({ c: b.querySelector('canvas') as HTMLCanvasElement, tool: b.dataset.tool as Tool })));
  const sized = new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect(), was = H > W * 1.05, first = !W;
    W = Math.max(240, r.width); H = Math.max(240, r.height);
    view.resize(W, H, Math.min(devicePixelRatio || 1, 2));
    // A run in progress keeps its board when the screen turns; one not yet started takes the new one.
    if (first || ((H > W * 1.05) !== was && !sim.started)) reset();
    else { feet(); view.fit(true); if (sim.mode === 'won' && finale) end.style.bottom = `${finale.layout(end.offsetHeight)}px`; }
    icons();
    if (first) { openHelp(); raf = requestAnimationFrame(frame); }
  });
  addEventListener('themechange', () => { view.theme(); icons(); finale?.layout(); }, opt);
  el.addEventListener('close', () => {
    cancelAnimationFrame(raf); sized.disconnect(); off.abort(); snd.close();
    if (help.open) help.close();
  }, { once: true });
  syncSound();
  el.showModal();
  sized.observe(canvas);
  return true;
}
