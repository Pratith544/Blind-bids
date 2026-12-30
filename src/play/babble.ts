/**
 * A room full of people talking, made from nothing: a dozen voices that each say random syllables.
 * A voice is a buzz sent through two filters, and where those filters sit is what makes an "ah" or an "ee".
 */
export function babble(rate: number, seconds: number, voices = 13) {
  const n = Math.floor(rate * seconds), out = new Float32Array(n), rnd = Math.random;
  for (let v = 0; v < voices; v++) {
    const pitch = 95 + rnd() * 135, loud = 0.5 + rnd() * 0.5; let i = Math.floor(rnd() * rate * 0.6), phase = 0;
    while (i < n) {
      const long = Math.floor(rate * (0.1 + rnd() * 0.17)), end = Math.min(n, i + long), f1 = 300 + rnd() * 480, f2 = 900 + rnd() * 1300, f0 = pitch * (0.88 + rnd() * 0.3);
      let a1 = 0, a2 = 0, b1 = 0, b2 = 0; const w1 = 2 * Math.cos((2 * Math.PI * f1) / rate), w2 = 2 * Math.cos((2 * Math.PI * f2) / rate), r1 = Math.exp((-Math.PI * 90) / rate), r2 = Math.exp((-Math.PI * 130) / rate);
      for (let k = i; k < end; k++) {
        phase += f0 / rate; let x = 0; if (phase >= 1) { phase -= 1; x = 1; }
        const y = x + w1 * r1 * a1 - r1 * r1 * a2; a2 = a1; a1 = y; const z = x + w2 * r2 * b1 - r2 * r2 * b2; b2 = b1; b1 = z;
        out[k] += (y * 0.7 + z * 0.35) * Math.sin((Math.PI * (k - i)) / long) * loud;
      }
      // Now and then they listen for a moment.
      i = end + Math.floor(rate * (rnd() < 0.2 ? 0.25 + rnd() * 0.8 : rnd() * 0.05));
    }
  }
  // The end runs into the beginning, so that nobody hears it start again.
  const seam = Math.floor(rate * 0.25); for (let k = 0; k < seam; k++) { const m = k / seam; out[k] = out[k] * m + out[n - seam + k] * (1 - m); }
  const all = out.subarray(0, n - seam); let sum = 0; for (const x of all) sum += x * x; const level = 0.16 / Math.sqrt(sum / all.length); for (let k = 0; k < all.length; k++) all[k] *= level;
  return all;
}
