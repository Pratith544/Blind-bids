import type { Face } from '../rules/match';
import type { Food } from '../rules/numbers';
import { babble } from './babble';

/** Every sound is made on the spot from tones and noise, so there are no sound files to load. */
let ctx: AudioContext | null = null, out: GainNode | null = null, hiss: AudioBuffer | null = null;
/** The crowd: a loop that is always there and only changes in loudness and brightness. */
let hum: { gain: GainNode; tone: BiquadFilterNode } | null = null, roll: GainNode | null = null;
export let quiet = false;
export function setQuiet(on: boolean) { quiet = on; if (out) out.gain.value = on ? 0 : 0.5; }
/** Browsers allow sound only after a tap, so this is called from one. */
export function wake() {
  try {
    if (!ctx) {
      ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = quiet ? 0 : 0.5; out.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const c = ctx, o = out;
      // Making the crowd takes a moment, so let the tap that started this finish first.
      setTimeout(() => {
        const talk = babble(22050, 7), b = c.createBuffer(1, talk.length, 22050), s = c.createBufferSource(), tone = c.createBiquadFilter(), gain = c.createGain();
        b.getChannelData(0).set(talk); s.buffer = b; s.loop = true; tone.type = 'lowpass'; tone.frequency.value = 900; gain.gain.value = 0; s.connect(tone).connect(gain).connect(o); s.start(); hum = { gain, tone };
      }, 30);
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
/** Many throats at once, all sliding from one note to another. */
function choir(from: number, top: number, to: number, long: number, loud: number, mouth: number, wait = 0) {
  if (!ctx || !out) return; const t = ctx.currentTime + wait, f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(mouth * 0.7, t); f.frequency.linearRampToValueAtTime(mouth, t + long * 0.3);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + long * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + long); f.connect(g).connect(out);
  for (let i = 0; i < 9; i++) { const o = ctx.createOscillator(), by = (i % 2 ? 1 : 1.9) * (0.94 + Math.random() * 0.12), late = Math.random() * 0.07; o.type = 'sawtooth'; o.frequency.setValueAtTime(from * by, t); o.frequency.linearRampToValueAtTime(top * by, t + long * 0.35 + late); o.frequency.linearRampToValueAtTime(to * by, t + long); o.connect(f); o.start(t + late); o.stop(t + long + 0.05); }
}
export const sound = {
  /** How loud the hall is. 0 is waiting, 1 is a price nobody can believe. */
  room(tension: number) { if (!ctx || !hum) return; hum.gain.gain.setTargetAtTime(0.1 + tension * 0.42, ctx.currentTime, 0.5); hum.tone.frequency.setTargetAtTime(700 + tension * 2300, ctx.currentTime, 0.5); },
  silence() { if (ctx && hum) hum.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.15); sound.drums(false); },
  ooh() { choir(150, 205, 140, 1.1, 0.3, 520); },
  gasp() { noise(700, 2600, 0.4, 0.4, 0.8); choir(210, 270, 260, 0.35, 0.24, 1100, 0.05); },
  cheer() { choir(190, 260, 215, 1.5, 0.3, 1050); noise(1100, 1900, 1.5, 0.2, 0.5); for (let i = 0; i < 26; i++) noise(1500 + Math.random() * 1200, 1100, 0.03, 0.3, 2, 0.1 + Math.random() * 1.5); },
  /** Getting faster and louder until the hammer falls, or until someone bids. */
  drums(on: boolean, long = 2) {
    if (!ctx || !out || !hiss) return; const now = ctx.currentTime;
    if (roll) { roll.gain.cancelScheduledValues(now); roll.gain.setTargetAtTime(0, now, 0.03); roll = null; }
    if (!on) return;
    const g = roll = ctx.createGain(); g.gain.setValueAtTime(0.6, now); g.gain.linearRampToValueAtTime(3.6, now + long); g.gain.setTargetAtTime(0, now + long + 0.1, 0.04); g.connect(out);
    for (let t = 0, i = 0; t < long; t += 0.062 - 0.022 * (t / long), i++) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), e = ctx.createGain(), at = now + t; s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = i % 2 ? 330 : 270; f.Q.value = 0.9;
      e.gain.setValueAtTime(0.75 + Math.random() * 0.25, at); e.gain.exponentialRampToValueAtTime(0.001, at + 0.07); s.connect(f).connect(e).connect(g); s.start(at, Math.random() * 0.8, 0.08);
    }
  },
  /** Laughing, a sad trombone, or crickets. */
  face(face: Face) {
    if (face === 'laugh') for (let i = 0; i < 6; i++) choir(330 - i * 14, 300 - i * 14, 235 - i * 10, 0.15, 0.4, 950, i * 0.17);
    if (face === 'cry') [311, 294, 277, 247].forEach((f, i) => { tone(f, i === 3 ? f * 0.86 : f * 0.985, i === 3 ? 0.95 : 0.27, 0.2, 'sawtooth', i * 0.3); });
    if (face === 'blank') for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) tone(4300, 4200, 0.035, 0.07, 'sine', i * 0.55 + k * 0.05);
  },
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
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i === 3 ? 0.6 : 0.16, 0.25, 'square', i * 0.15)); },
};
