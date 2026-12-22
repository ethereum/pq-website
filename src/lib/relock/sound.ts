// Relock: a small synth, nothing to download. It starts with the first press (browsers allow no
// sound before one), and its on/off choice is remembered.
const KEY = 'pq-relock-mute';

export function createSound() {
  let ac: AudioContext | null = null, out: AudioNode | null = null, nb: AudioBuffer | null = null, mute = false;
  try { mute = localStorage.getItem(KEY) === '1'; } catch { /* private mode: sound stays on for this page */ }
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], hz = (n: number) => 293.66 * 2 ** (n / 12);
  const tone = (f: number, d: number, g: number, type: OscillatorType = 'triangle', to = f, at = 0) => {
    if (!ac || !out || mute) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(a).connect(out); o.start(t); o.stop(t + d + 0.02);
  };
  const noise = (d: number, g: number, f: number, at = 0) => {
    if (!ac || !out || mute) return;
    const t = ac.currentTime + at, s = ac.createBufferSource(), a = ac.createGain(), q = ac.createBiquadFilter();
    if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
    s.buffer = nb; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 0.8; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(q).connect(a).connect(out); s.start(t); s.stop(t + d);
  };
  const chord = (ns: number[], d: number, g: number, gap = 0.05) => ns.forEach((n, i) => tone(hz(n), d, g, 'triangle', hz(n), i * gap));
  return {
    get mute() { return mute; },
    set mute(v: boolean) { mute = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* as above */ } },
    wake() {
      if (!ac) {
        try {
          ac = new AudioContext();
          const comp = ac.createDynamicsCompressor(), m = ac.createGain();
          m.gain.value = 0.5; comp.connect(m).connect(ac.destination); out = comp;
        } catch { ac = null; }
      }
      if (ac?.state === 'suspended') ac.resume().catch(() => {});
    },
    close() { ac?.close().catch(() => {}); ac = null; },
    buzz(ms: number) { try { if (!mute) navigator.vibrate?.(ms); } catch { /* no vibration here */ } },
    step: (n: number) => tone(hz(scale[Math.min(n, 10)]), 0.22, 0.22),
    undo: () => tone(hz(-5), 0.1, 0.12),
    no: () => tone(110, 0.09, 0.16, 'square', 90),
    press: (i: number) => { tone(120, 0.12, 0.3, 'sine', 55); noise(0.05, 0.16, 900 + i * 120); },
    batch: (n: number) => { tone(82, 0.4, 0.5, 'sine', 38); chord([0, 7, 12, 16].map((x) => x + (n > 5 ? 5 : 0)), 0.7, 0.13); },
    layer: (k: number) => chord([0, 4, 7, 12].map((n) => n + [0, 5, 7][k]), 0.9, 0.14, 0.08),
    snap: () => { tone(420, 0.16, 0.2, 'sawtooth', 120); noise(0.1, 0.16, 2400); },
    atom: () => { tone(740, 0.9, 0.035, 'sine', 690); tone(751, 0.9, 0.035, 'sine', 702); },
    bounce: () => { tone(hz(19), 0.35, 0.13, 'sine', hz(24)); tone(hz(12), 0.3, 0.07); },
    squad: () => { for (let i = 0; i < 4; i++) tone(1300, 0.03, 0.05, 'square', 1200, i * 0.07); },
    bite: () => { for (let i = 0; i < 3; i++) noise(0.03, 0.13, 2600, i * 0.06); },
    scatter: () => { for (let i = 0; i < 4; i++) tone(500 + i * 190, 0.06, 0.08, 'square', 600 + i * 190, i * 0.035); },
    brk: () => { noise(0.28, 0.4, 700); tone(170, 0.35, 0.3, 'sawtooth', 45); },
    beat: () => tone(62, 0.13, 0.13, 'sine', 45),
    turn: () => { noise(0.12, 0.08, 500); tone(hz(-12), 0.18, 0.1, 'sine', hz(-7)); },
    qday: () => { tone(55, 1.6, 0.5, 'sawtooth', 30); noise(0.5, 0.3, 300); },
    lose: () => { tone(220, 1.2, 0.2, 'triangle', 55); tone(233, 1.2, 0.16, 'triangle', 58); },
    win: () => chord([0, 4, 7, 12, 16, 19, 24], 1.1, 0.13, 0.11),
    shot: () => tone(hz(24 + Math.random() * 3), 0.05, 0.035, 'triangle', hz(17)),
    stamp: () => { tone(95, 0.16, 0.22, 'sine', 45); noise(0.05, 0.1, 700); },
    pop: () => tone(640, 0.06, 0.06, 'square', 980),
    click: () => { tone(70, 0.35, 0.6, 'sine', 36); noise(0.06, 0.4, 1800); chord([0, 7, 12, 16, 24], 1.8, 0.12, 0.03); },
    ping: () => tone(hz(24), 0.3, 0.08, 'sine', hz(26)),
  };
}
export type Sound = ReturnType<typeof createSound>;
