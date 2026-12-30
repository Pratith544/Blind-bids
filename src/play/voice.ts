import { quiet } from './sound';

/** Mr Gavelwala talks with the voice that is built into the phone or computer. Without one, he waves his gavel in silence. */
const box = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
let until = 0, best: SpeechSynthesisVoice | null = null;
function choose() {
  const all = box?.getVoices() ?? [], score = (v: SpeechSynthesisVoice) => (/en[-_]IN/i.test(v.lang) ? 4 : /en[-_]GB/i.test(v.lang) ? 2 : /^en/i.test(v.lang) ? 1 : -9) + (/\b(male|ravi|rishi|prabhat|hemant|daniel|george)\b/i.test(v.name) ? 2 : 0) + (v.localService ? 0.5 : 0);
  best = [...all].sort((a, b) => score(b) - score(a))[0] ?? null; if (best && score(best) < 0) best = null;
}
if (box) { choose(); box.addEventListener?.('voiceschanged', choose); }

/** An iPhone lets a page speak only if it first does so in a tap. This says nothing, very quietly. */
export function warmUp() { if (!box) return; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; try { box.speak(u); } catch { /* No voice then. */ } }
export function hush() { until = 0; box?.cancel(); }
/** Whatever he was saying, this matters more. */
export function say(text: string, much = 1) {
  if (!box || quiet || document.hidden || !best) return;
  box.cancel();
  const u = new SpeechSynthesisUtterance(text); u.voice = best; u.lang = best.lang; u.rate = 1.08 + much * 0.12; u.pitch = 0.75 + much * 0.2; u.volume = 1;
  const mine = until = performance.now() + 400 + text.length * 62; u.onend = u.onerror = () => { if (until === mine) until = 0; };
  // Some phones forget a sentence that comes in the same moment as the silence before it.
  setTimeout(() => { if (until === mine) box.speak(u); }, 45);
}
/** Whether he is talking right now, for his mouth. */
export const talking = () => performance.now() < until;
