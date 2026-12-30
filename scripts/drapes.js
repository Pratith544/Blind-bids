/*
 * Drops a cloth over each shape and saves how it lands, in src/view/drapes.json. Doing this while playing would freeze a phone,
 * so it is done once, here: npm run drapes. A shape is described only by its outline, which both twins must fit inside.
 */
import { writeFileSync } from 'node:fs';

const N = 48, DEEP = 0.45, ROUND = 0.7;
const box = (p, x, y, z, w, h, d, r = 0.03) => {
  const q = [Math.abs(p[0] - x) - w / 2 + r, Math.abs(p[1] - y) - h / 2 + r, Math.abs(p[2] - z) - d / 2 + r];
  return Math.hypot(...q.map((k) => Math.max(k, 0))) + Math.min(Math.max(...q), 0) - r;
};
const ball = (p, x, y, z, r, sy = 1) => (Math.hypot(p[0] - x, (p[1] - y) / sy, p[2] - z) - r) * Math.min(1, sy);
const can = (p, low, high, r) => { const a = Math.hypot(p[0], p[2]) - r, b = Math.max(low - p[1], p[1] - high); return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
const SHAPES = {
  throne: { size: 3.0, f: (p) => Math.min(box(p, 0, 0.3, 0, 0.72, 0.6, 0.6), box(p, 0, 0.68, -0.25, 0.64, 1.3, 0.14, 0.05), ball(p, 0, 1.36, -0.25, 0.12), ball(p, 0.3, 1.32, -0.25, 0.08), ball(p, -0.3, 1.32, -0.25, 0.08)) },
  pot: { size: 2.8, f: (p) => Math.min(can(p, 0, 0.5, 0.29), box(p, 0, 0.45, 0, 0.98, 0.16, 0.12), ball(p, 0, 0.66, 0, 0.13), can(p, 0, 0.72, 0.1)) },
  tall: { size: 3.3, f: (p) => Math.min(box(p, 0, 0.7, 0, 0.54, 1.44, 0.42), ball(p, 0, 1.46, 0, 0.09)) },
  cone: { size: 3.0, f: (p) => Math.min(box(p, 0, 0.03, 0, 0.62, 0.06, 0.62), Math.max(Math.hypot(p[0], p[2]) - (0.27 - (0.2 * p[1]) / 1.0), p[1] - 1.05)) },
  beast: { size: 2.9, at: 0.2, f: (p) => Math.min(box(p, 0, 0.5, -0.05, 0.46, 0.55, 0.76, 0.15), ball(p, 0, 0.85, 0.32, 0.14), ball(p, 0.03, 1.02, 0.46, 0.18), ball(p, 0.02, 1.2, 0.36, 0.1)) },
  thin: { size: 2.9, f: (p) => Math.min(can(p, 0, 0.42, 0.22), can(p, 0, 1.3, 0.09), ball(p, 0, 0.5, 0, 0.2)) },
  egg: { size: 2.9, f: (p) => ball(p, 0, 0.5, 0, 0.42, 1.22) },
  chest: { size: 2.8, f: (p) => box(p, 0, 0.3, 0, 0.96, 0.62, 0.6, 0.08) },
  dome: { size: 2.7, f: (p) => ball(p, 0, 0.22, 0, 0.56, 0.85) },
  tiers: { size: 2.8, f: (p) => Math.min(can(p, 0, 0.32, 0.42), can(p, 0, 0.58, 0.31), can(p, 0, 0.82, 0.16)) },
  figure: { size: 3.4, f: (p) => Math.min(can(p, 0, 1.2, 0.2), box(p, 0, 1.1, 0, 0.56, 0.2, 0.26, 0.08), ball(p, 0, 1.42, 0, 0.16)) },
  vase: { size: 2.9, f: (p) => Math.min(ball(p, 0, 0.5, 0, 0.35, 1.25), can(p, 0, 1.06, 0.15)) },
};

let seed = 5;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function drape({ size, f: shape, at = 0 }, turn = 0.3) {
  const L = size / (N - 1), P = new Float32Array(N * N * 3), O = new Float32Array(N * N * 3), W = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = (j * N + i) * 3, x = (i / (N - 1) - 0.5) * size, z = (j / (N - 1) - 0.5) * size;
    P[k] = x * Math.cos(turn) - z * Math.sin(turn); P[k + 1] = 1.75 + rnd() * 0.01; P[k + 2] = x * Math.sin(turn) + z * Math.cos(turn) + at;
  }
  O.set(P);
  const f = (p) => Math.min(shape(p), Math.max(Math.hypot(p[0], p[2]) - ROUND, p[1], -p[1] - DEEP));
  const ties = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * N + i;
    if (i < N - 1) ties.push([a, a + 1, L, 1]);
    if (j < N - 1) ties.push([a, a + N, L, 1]);
    if (i < N - 1 && j < N - 1) ties.push([a, a + N + 1, L * Math.SQRT2, 1], [a + 1, a + N, L * Math.SQRT2, 1]);
    if (i < N - 2) ties.push([a, a + 2, L * 2, 0.25]);
    if (j < N - 2) ties.push([a, a + 2 * N, L * 2, 0.25]);
  }
  const push = () => {
    for (let k = 0; k < P.length; k += 3) {
      const p = [P[k], P[k + 1], P[k + 2]], d = f(p);
      if (d < 0.02) {
        const e = 0.004, n = [0, 1, 2].map((c) => { const q = [...p], r = [...p]; q[c] += e; r[c] -= e; return f(q) - f(r); }), m = Math.hypot(...n) || 1;
        if (n[1] / m > 0.45 && W[k / 3] > 0.01) W[k / 3] = 0.04;
        for (let c = 0; c < 3; c++) { P[k + c] += (n[c] / m) * (0.02 - d); O[k + c] = P[k + c]; }
      }
      if (P[k + 1] < -DEEP + 0.015) { P[k + 1] = -DEEP + 0.015; O[k] += (P[k] - O[k]) * 0.6; O[k + 2] += (P[k + 2] - O[k + 2]) * 0.6; }
    }
  };
  // The cloth is held at the highest point and let down slowly, so it cannot slide off.
  const held = [], tops = [];
  let top = -9;
  for (let k = 0; k < P.length; k += 3) { let y = 1.8; while (y > -0.05 && shape([P[k], y, P[k + 2]]) > 0.02) y -= 0.01; tops.push(y); top = Math.max(top, y); }
  tops.forEach((y, i) => { if (y > top - 0.09) held.push([i, P[i * 3], y, P[i * 3 + 2]]); });
  for (let s = 0; s < 620; s++) {
    W.fill(1);
    for (const [i, x, y, z] of held) { const g = Math.min(1, s / 200), k = i * 3; P[k] = O[k] = x; P[k + 1] = O[k + 1] = 1.75 + (y - 1.75) * g; P[k + 2] = O[k + 2] = z; W[i] = 1e-5; }
    for (let k = 0; k < P.length; k++) { const v = (P[k] - O[k]) * 0.965; O[k] = P[k]; P[k] += v - (k % 3 === 1 ? 0.0013 : 0); }
    for (let t = 0; t < 24; t++) {
      for (let z = 0; z < ties.length; z++) {
        const [a, b, l, w] = ties[t & 1 ? ties.length - 1 - z : z], i = a * 3, j = b * 3;
        const dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const q = ((d - l) / d) * w, qa = (q * W[a]) / (W[a] + W[b]), qb = q - qa;
        P[i] += dx * qa; P[i + 1] += dy * qa; P[i + 2] += dz * qa; P[j] -= dx * qb; P[j + 1] -= dy * qb; P[j + 2] -= dz * qb;
      }
      if (t % 3 === 2) push();
    }
    push();
  }
  return P;
}
const out = { size: N, deep: DEEP, shapes: {} };
for (const [name, shape] of Object.entries(SHAPES)) {
  const P = drape(shape), packed = Int16Array.from(P, (v) => Math.round(Math.max(-3.2, Math.min(3.2, v)) * 10000));
  out.shapes[name] = Buffer.from(packed.buffer).toString('base64');
  console.log(name, 'done');
}
writeFileSync(new URL('../src/view/drapes.json', import.meta.url), JSON.stringify(out));
