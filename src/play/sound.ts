import type { Food } from '../rules/numbers';

/** Every sound is made on the spot from tones and noise, so there are no sound files to load. */
let ctx: AudioContext | null = null, out: GainNode | null = null, hiss: AudioBuffer | null = null;
export let quiet = false;
export function setQuiet(on: boolean) { quiet = on; if (out) out.gain.value = on ? 0 : 0.5; }
/** Browsers allow sound only after a tap, so this is called from one. */
export function wake() {
  try {
    if (!ctx) {
      ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = quiet ? 0 : 0.5; out.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void ctx.resume();
  } catch { /* No sound then. The game does not need it. */ }
}
function tone(from: number, to: number, long: number, loud: number, type: OscillatorType = 'sine', wait = 0) {
  if (!ctx || !out) return; const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + long);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(out); o.start(t); o.stop(t + long + 0.02);
}
function noise(from: number, to: number, long: number, loud: number, q = 1, wait = 0) {
  if (!ctx || !out || !hiss) return; const t = ctx.currentTime + wait, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + long * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + long); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + long + 0.02);
}
export const sound = {
  bid(mine: boolean) { tone(mine ? 620 : 440, mine ? 930 : 520, 0.12, mine ? 0.3 : 0.12, 'triangle'); },
  knock(last: boolean) { noise(900, 300, 0.07, 0.9, 2); tone(210, 90, 0.12, 0.7, 'square'); if (last) { noise(900, 300, 0.07, 0.9, 2, 0.16); tone(190, 80, 0.16, 0.7, 'square', 0.16); noise(500, 900, 1.3, 0.28, 0.6, 0.3); } },
  thud() { tone(110, 38, 0.35, 0.9); noise(300, 120, 0.25, 0.4); },
  toss() { noise(500, 1900, 0.3, 0.25, 3); },
  incoming() { tone(1400, 420, 0.8, 0.14, 'sine'); noise(1200, 500, 0.8, 0.18, 4); },
  splat(kind: Food) { if (kind === 'pepper') { noise(3000, 1500, 0.35, 0.4); return; } noise(700, 180, 0.22, 1, 1.2); tone(260, 60, 0.18, 0.5); if (kind === 'egg') noise(2600, 1800, 0.06, 0.5, 4); },
  cough() { for (const w of [0, 0.24]) { noise(620, 380, 0.16, 0.7, 1.6, w); tone(170, 110, 0.13, 0.35, 'sawtooth', w); } },
  coin() { tone(1250, 1250, 0.07, 0.16, 'square'); tone(1680, 1680, 0.18, 0.16, 'square', 0.07); },
  whisper() { for (const w of [0, 0.15, 0.33, 0.45]) noise(3200, 2600, 0.12, 0.16, 3, w); },
  goggles() { tone(500, 1500, 0.35, 0.2, 'triangle'); tone(1500, 700, 0.4, 0.14, 'triangle', 0.35); },
  crowd(glad: boolean) { noise(glad ? 700 : 500, glad ? 1300 : 260, 1.2, 0.35, 0.5); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i === 3 ? 0.6 : 0.16, 0.25, 'square', i * 0.15)); },
};
