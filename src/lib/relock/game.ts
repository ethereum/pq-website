// Relock: the game's shell (opened from the arcade, src/pages/arcade.astro). A dialog that covers the page, with the board on a canvas, the "How to
// play" card, the result, and the pointer and keyboard. The rules are in sim.ts, the drawing in
// draw.ts and finale.ts, the sound in sound.ts; this file joins them: it steps the sim, hands its
// events to the drawing and the sound, and turns presses into the sim's one verb.
// All copy comes from src/lib/ui-text.ts (the page global pqUi), so the translated pages carry it.
import type { UiKey } from '../ui-text';
import { icon } from '../icons';
import { TUNE, layoutFor } from './tune';
import { createSim, type Cell, type Ev, type Sim } from './sim';
import { createView, type Pt } from './draw';
import { createFinale, type Finale } from './finale';
import { createSound } from './sound';
import { gameTop } from '../game-top';

let dialog: HTMLDialogElement | null = null;

/** Opens the game. True when its dialog opened: not when it is open already, or there is no canvas to draw on. */
export function openRelock(): boolean {
  if (dialog) return false;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: UiKey): HTMLElementTagNameMap[K] => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = pqUi(text); return n; };
  const button = (cls: string, text?: UiKey) => { const b = make('button', `pq-btn ${cls}`, text); b.type = 'button'; return b; };
  const el = make('dialog', 'rl');
  dialog = el;
  el.setAttribute('aria-label', pqUi('rlTitle'));

  // The buttons sit in the corners, clear of the machine in the middle: the card, the sound and Close at
  // the top, and the two that turn the board at the foot, under the thumbs.
  const turns = [-1, 1].map((dir) => { const b = button(`quiet rl-turn${dir > 0 ? ' rl-turn-right' : ''}`); b.innerHTML = icon(dir < 0 ? 'rotate-counterclockwise' : 'rotate-clockwise'); b.setAttribute('aria-label', pqUi(dir < 0 ? 'rlTurnLeft' : 'rlTurnRight'));
    // Its key, for those with a keyboard (a key's name, not copy: it is the same in every language).
    const key = make('kbd', 'rl-key'); key.textContent = dir < 0 ? 'Q' : 'E'; key.setAttribute('aria-hidden', 'true');
    if (dir < 0) b.append(key); else b.prepend(key);
    return b; });
  const turnBox = make('div', 'rl-turns');
  turnBox.append(...turns);

  const canvas = make('canvas', 'rl-canvas font-mono text-mono-label');
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', pqUi('rlBoard'));

  // The result: a line, a second under it for a win, and Play again, with the way to the arcade beside it for a win (as Q-Day has it).
  const end = make('div', 'rl-end');
  end.setAttribute('aria-live', 'polite');
  const endTitle = make('p', 'rl-end-title font-serif text-h3'), endNote = make('p', 'rl-end-note'), againBtn = button('accent', 'rlAgain');
  const endRow = make('div', 'rl-end-row'), arcadeLink = make('a', 'pq-btn rl-end-arcade', 'arcade');
  arcadeLink.href = pqPath('/arcade/');
  endRow.append(againBtn, arcadeLink);
  end.append(endTitle, endNote, endRow);

  // The card: what to do, in four pictures made from the game's own pieces.
  const help = make('dialog', 'rl-help');
  help.setAttribute('aria-labelledby', 'rl-help-title');
  const helpTitle = make('h2', 'font-serif text-h3', 'rlHow');
  helpTitle.id = 'rl-help-title';
  // The card opens at its top: focus goes to its title, not to Start at its foot (Enter still starts).
  helpTitle.tabIndex = -1; helpTitle.autofocus = true;
  const steps = make('ol', 'rl-steps');
  const pics = (['1', '2', '3', '4'] as const).map((n) => {
    const li = make('li'), pic = make('canvas'), words = make('div', 'text-small');
    pic.setAttribute('aria-hidden', 'true');
    words.append(make('strong', '', `rlStep${n}`), make('span', '', `rlStep${n}Text`));
    li.append(pic, words); steps.append(li);
    return pic;
  });
  const footP = make('p', 'rl-foot text-small'), keysP = make('p', 'rl-foot rl-keys text-small', 'rlFootKeys'), goBtn = button('accent', 'rlStart');
  footP.textContent = pqUi('rlFoot', { broken: TUNE.broken });
  help.append(helpTitle, make('p', 'text-small', 'rlLead'), steps, footP, keysP, goBtn);

  el.append(canvas, turnBox, end, help);
  document.body.append(el);
  if (!canvas.getContext('2d')) { el.remove(); dialog = null; return false; }

  const calmQ = matchMedia('(prefers-reduced-motion: reduce)'), calm = () => calmQ.matches;
  const snd = createSound();
  // The row across the top, as every game has it: How to play, the theme, the sound and Close.
  const { top, how: howBtn, close: closeBtn } = gameTop(snd);
  canvas.after(top);
  const view = createView(canvas, { names: [pqUi('rlAccounts'), pqUi('rlValidators'), pqUi('rlData')], calm });
  let sim: Sim, finale: Finale | null = null, shown = false, beat = 0;
  let W = 0, H = 0;

  function reset() {
    sim = createSim({ layout: layoutFor(H > W * 1.05), random: Math.random });
    finale = null; shown = false; beat = 0; ptr = null; active = -1;
    end.classList.remove('on', 'lost'); end.style.bottom = ''; turnBox.hidden = false;
    // The first platform is in place before anything is asked of the player.
    for (let i = 0; i < 80; i++) sim.step(1 / 60);
    sim.events.length = 0; sim.idle = 0;
    view.setFoot(0); view.bind(sim);
  }

  function result() {
    const won = sim.how === 'won';
    endTitle.textContent = pqUi(won ? 'rlWon' : 'rlLostBroken');
    endNote.textContent = won ? pqUi('rlWonSub') : '';
    end.classList.toggle('lost', !won);
  }

  /** What the sim said: to the ear here, to the eye in the view. */
  function handle(ev: Ev) {
    switch (ev.e) {
      case 'step': snd.step(ev.n ?? 0); snd.buzz(6); break;
      case 'undo': snd.undo(); break;
      case 'refuse': snd.no(); break;
      case 'press': if (ev.was !== 1) snd.press(ev.i); break;
      case 'batch': snd.buzz(ev.big ? 26 : 12); if (ev.big) snd.batch(ev.n); break;
      case 'snap': snd.snap(); if (!sim.line) { ptr = null; view.setHead(null); } break; // (a released line can snap too, with a drag still in hand)
      case 'atom': snd.atom(); break;
      case 'land': if (ev.bounced) snd.bounce(); break;
      case 'squad': snd.squad(); break;
      case 'bite': snd.bite(); break;
      case 'scatter': snd.scatter(); break;
      case 'break': snd.brk(); snd.buzz(40); break;
      case 'layer': snd.layer(ev.k); break;
      case 'dock': snd.press(0); break;
      case 'won': turnBox.hidden = true; result(); finale = createFinale(view, sim, sim.cells.filter((c) => !c.core), calm); end.style.bottom = `${finale.layout(end.offsetHeight)}px`; snd.win(); break;
      case 'lost': turnBox.hidden = true; result(); view.setFoot(end.offsetHeight + 24); snd.qday(); snd.lose(); snd.buzz(90); break;
      default: break;
    }
    view.on(ev);
  }
  const drain = () => { if (sim.events.length) { const list = sim.events.splice(0); for (const ev of list) handle(ev); } };

  // ---- Pointer: one finger, one line ----------------------------------------------------------------
  let ptr: Pt | null = null, active = -1;
  const at = (e: PointerEvent): Pt => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button || active !== -1) return; // a second finger does nothing
    e.preventDefault(); canvas.focus({ preventScroll: true }); snd.wake(); view.setFocus(null);
    const [x, y] = at(e);
    if (sim.mode === 'won') { finale?.tap(); return; }
    if (sim.startLine(view.cellAt(x, y, 0.95))) { active = e.pointerId; ptr = [x, y]; view.setHead(ptr); try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } }
    drain();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== active) return;
    for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      if (!sim.line || !ptr) break;
      const [x, y] = at(q), n = Math.max(1, Math.ceil(Math.hypot(x - ptr[0], y - ptr[1]) / (view.scale() * 0.22)));
      for (let i = 1; i <= n && sim.line; i++) { const c = view.cellAt(ptr[0] + ((x - ptr[0]) * i) / n, ptr[1] + ((y - ptr[1]) * i) / n, 0.47); if (c) sim.extend(c); }
      ptr = [x, y]; view.setHead(sim.line ? ptr : null);
    }
    drain();
  });
  const lift = (e: PointerEvent, keep: boolean) => { if (e.pointerId !== active) return; active = -1; ptr = null; view.setHead(null); if (keep) sim.endLine(); else sim.snapLine(); drain(); };
  canvas.addEventListener('pointerup', (e) => lift(e, true));
  canvas.addEventListener('pointercancel', (e) => lift(e, false));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---- Keyboard -------------------------------------------------------------------------------------
  function turn(dir: number) { if (sim.line || sim.mode === 'won') return; view.turn(dir); snd.wake(); snd.turn(); }
  const KEYS: Record<string, Pt> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
  el.addEventListener('keydown', (e) => {
    if (help.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { if (sim.line) { e.preventDefault(); sim.snapLine(); drain(); } return; }
    if (e.target instanceof HTMLButtonElement) return;
    const d = KEYS[e.key];
    if (d) {
      e.preventDefault();
      const [wx, wy] = view.board(d[0], d[1]), f: Cell = view.focus() ?? sim.core;
      const n = f.near.map((c) => [c, ((c.x - f.x) * wx + (c.y - f.y) * wy) / Math.hypot(c.x - f.x, c.y - f.y)] as const).filter((a) => a[1] > 0.6).sort((a, b) => b[1] - a[1])[0];
      if (n) { view.setFocus(n[0]); if (sim.line) sim.extend(n[0]); }
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault(); if (e.repeat) return; snd.wake();
      if (sim.mode === 'won') { finale?.tap(); return; }
      if (!view.focus()) view.setFocus(sim.core);
      if (sim.line) sim.endLine(); else sim.startLine(view.focus());
    } else if (e.code === 'KeyQ') turn(-1);
    else if (e.code === 'KeyE') turn(1);
    drain();
  });

  // ---- Buttons and the card -------------------------------------------------------------------------
  let helpT = 0;
  function openHelp() { if (help.open) return; sim.snapLine(); drain(); helpT = 0; goBtn.textContent = pqUi(sim.started && sim.mode === 'play' ? 'rlResume' : 'rlStart'); help.showModal(); help.scrollTop = 0; }
  howBtn.addEventListener('click', openHelp);
  goBtn.addEventListener('click', () => { snd.wake(); help.close(); });
  help.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); snd.wake(); help.close(); } });
  help.addEventListener('close', () => { sim.idle = 0; canvas.focus({ preventScroll: true }); });
  turns.forEach((b, i) => b.addEventListener('click', () => { turn(i ? 1 : -1); canvas.focus({ preventScroll: true }); }));
  againBtn.addEventListener('click', () => { reset(); snd.layer(0); canvas.focus({ preventScroll: true }); });
  closeBtn.addEventListener('click', () => el.close());

  // ---- The loop -------------------------------------------------------------------------------------
  let raf = 0, prev = 0;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (document.hidden || !W) { prev = now; return; }
    const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now;
    if (!help.open) { // the card pauses the run
      const n = Math.max(1, Math.ceil(dt / 0.017));
      for (let i = 0; i < n; i++) { sim.step(dt / n); drain(); }
      if (sim.started && sim.mode === 'play' && Math.floor(sim.T / 1.6) !== beat) { beat = Math.floor(sim.T / 1.6); snd.beat(); }
      if (sim.mode === 'won') finale?.step(dt);
      view.tick(dt);
      if (!shown && (sim.mode === 'won' || sim.mode === 'lost') && sim.end > (sim.mode === 'won' ? 4.4 : 1.2)) { shown = true; end.classList.add('on'); }
    }
    view.render(dt, finale ? finale.draw : undefined);
    if (help.open) { helpT += dt; view.pictures(pics, helpT); }
  }
  const sized = new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect(), was = H > W * 1.05, first = !W;
    W = Math.max(240, r.width); H = Math.max(240, r.height);
    view.resize(W, H, Math.min(devicePixelRatio || 1, 2));
    // A run in progress keeps its board when the screen turns; one not yet started takes the new one.
    if (first || ((H > W * 1.05) !== was && !sim.started)) reset();
    else if (sim.mode === 'won' && finale) end.style.bottom = `${finale.layout(end.offsetHeight)}px`;
    if (first) { openHelp(); raf = requestAnimationFrame(frame); }
  });
  const onTheme = () => { view.theme(); finale?.layout(); };
  addEventListener('themechange', onTheme);
  el.addEventListener('close', () => {
    cancelAnimationFrame(raf); sized.disconnect(); removeEventListener('themechange', onTheme);
    snd.close(); el.remove(); dialog = null;
  });
  el.showModal();
  sized.observe(canvas);
  return true;
}
