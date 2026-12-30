import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ball, box, can, gold, melt, mesh, paint, pill, pipe, ring, sheet, spun, steel, V } from './kit';

/** The 24 things. Each must fit inside the outline of its pair in scripts/drapes.js. */
let seed = 3;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const both = [-1, 1];
const G = () => new THREE.Group();

const MAKE: Record<string, () => THREE.Group> = {
  throne() {
    const g = G(), a = gold(), v = paint('#b3123b', { roughness: 0.9 });
    g.add(box(0.62, 0.12, 0.56, a, 0, 0.36, 0, 0.03), box(0.52, 0.09, 0.48, v, 0, 0.45, 0.02, 0.04), box(0.6, 0.86, 0.1, a, 0, 0.85, -0.25, 0.05), box(0.44, 0.62, 0.06, v, 0, 0.82, -0.19, 0.04));
    for (const s of both) { g.add(box(0.08, 0.3, 0.5, a, s * 0.31, 0.54, 0, 0.03), ball(0.06, a, s * 0.31, 0.71, 0.24), ball(0.065, a, s * 0.3, 1.32, -0.25), ball(0.07, a, s * 0.14, 1.31, -0.25, 1, 1, 0.6)); for (const z of [-0.22, 0.22]) g.add(ball(0.05, a, s * 0.25, 0.05, z), can(0.03, 0.045, 0.3, a, s * 0.25, 0.18, z)); }
    g.add(ball(0.11, a, 0, 1.36, -0.25, 1, 1.1, 0.6), ball(0.045, '#19c3ff', 0, 1.36, -0.175));
    return g;
  },
  plastic() {
    const g = G(), a = '#f4f6f8'; g.add(box(0.54, 0.045, 0.5, a, 0, 0.44, 0, 0.02));
    for (const s of both) { for (const z of both) { const p = can(0.024, 0.026, 0.46, a, s * 0.27, 0.22, z * 0.22); p.rotation.z = s * 0.1; g.add(p); } g.add(pipe([V(s * 0.26, 0.44, 0.24), V(s * 0.3, 0.6, 0.25), V(s * 0.31, 0.68, 0.12), V(s * 0.29, 0.7, -0.12), V(s * 0.27, 0.72, -0.24)], 0.022, a)); }
    for (let i = 0; i < 5; i++) { const s = box(0.062, 0.44, 0.022, a, -0.19 + i * 0.095, 0.7, -0.26, 0.01); s.rotation.x = -0.12; g.add(s); }
    const t = box(0.56, 0.13, 0.03, a, 0, 0.95, -0.29, 0.014); t.rotation.x = -0.12; g.add(t);
    return g;
  },
  trophy() {
    const g = G(), a = gold(); g.add(spun([[0, 0.12], [0.17, 0.12], [0.17, 0.17], [0.07, 0.2], [0.045, 0.27], [0.08, 0.31], [0.2, 0.4], [0.27, 0.55], [0.285, 0.72], [0.26, 0.72], [0.23, 0.52], [0, 0.4]], a), box(0.36, 0.13, 0.36, '#3a2016', 0, 0.065, 0, 0.02));
    for (const s of both) g.add(pipe([V(s * 0.27, 0.64, 0), V(s * 0.41, 0.66, 0), V(s * 0.43, 0.52, 0), V(s * 0.33, 0.42, 0), V(s * 0.2, 0.4, 0)], 0.022, a));
    return g;
  },
  cooker() {
    const g = G(), a = steel(), b = '#20242b';
    g.add(can(0.27, 0.25, 0.42, a, 0, 0.24, 0), can(0.285, 0.285, 0.03, a, 0, 0.45, 0), ball(0.27, a, 0, 0.45, 0, 1, 0.35, 1), can(0.02, 0.02, 0.1, b, 0, 0.58, 0), ball(0.035, b, 0, 0.64, 0), box(0.24, 0.05, 0.07, b, 0.38, 0.42, 0, 0.02), box(0.12, 0.05, 0.1, b, -0.32, 0.42, 0, 0.02));
    return g;
  },
  clock() {
    const g = G(), w = '#6a3517', a = gold();
    g.add(box(0.5, 0.24, 0.36, w, 0, 0.12, 0, 0.02), box(0.36, 0.8, 0.26, w, 0, 0.62, 0, 0.02), box(0.5, 0.42, 0.36, w, 0, 1.2, 0, 0.03), box(0.24, 0.6, 0.02, '#1a1010', 0, 0.64, 0.132, 0.01));
    const f = can(0.165, 0.165, 0.02, '#fff8e6', 0, 1.2, 0.182, 32); f.rotation.x = Math.PI / 2; g.add(f, ring(0.17, 0.016, a, 0, 1.2, 0.19), box(0.012, 0.11, 0.01, '#111111', 0, 1.25, 0.196, 0.003), box(0.08, 0.012, 0.01, '#111111', 0.035, 1.2, 0.196, 0.003));
    g.add(ball(0.075, a, 0, 0.45, 0.15, 1, 1, 0.3), can(0.007, 0.007, 0.36, a, 0, 0.66, 0.15), ball(0.07, a, 0, 1.47, 0, 1, 1.2, 1)); for (const s of both) g.add(ball(0.04, a, s * 0.2, 1.42, 0));
    return g;
  },
  fridge() {
    const g = G(), a = '#8fc9c0', r = '#8a4a22';
    g.add(box(0.52, 1.38, 0.38, a, 0, 0.71, -0.01, 0.06), box(0.47, 0.86, 0.03, '#a5dad2', 0, 0.5, 0.19, 0.015), box(0.47, 0.38, 0.03, '#a5dad2', 0, 1.15, 0.19, 0.015));
    for (const y of [0.8, 1.05]) g.add(box(0.03, 0.18, 0.03, steel(), -0.18, y, 0.215, 0.012));
    for (let i = 0; i < 9; i++) g.add(ball(0.02 + rnd() * 0.025, r, rnd() * 0.42 - 0.21, 0.08 + rnd() * 0.4, 0.2, 1.3, 1, 0.25));
    g.add(box(0.1, 0.12, 0.006, '#ffe27a', 0.1, 1.15, 0.21, 0.002), box(0.09, 0.09, 0.006, '#ff86ad', 0.06, 0.72, 0.21, 0.002));
    return g;
  },
  tree() {
    const g = G(), glass = paint('#8ff0ff', { metalness: 0.2, roughness: 0.08 }), pink = paint('#ffc2ec', { metalness: 0.2, roughness: 0.08 });
    g.add(can(0.2, 0.24, 0.07, gold(), 0, 0.035, 0), can(0.03, 0.05, 0.9, '#d9f7ff', 0, 0.5, 0));
    for (let i = 0; i < 6; i++) { const n = 9 - i, r = 0.225 - i * 0.032, y = 0.2 + i * 0.13; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + i, c = mesh(new THREE.OctahedronGeometry(0.045), (k + i) % 3 ? glass : pink, Math.cos(a) * r, y, Math.sin(a) * r); c.scale.y = 1.7; g.add(c); } }
    const top = mesh(new THREE.OctahedronGeometry(0.06), gold(), 0, 1.0, 0); top.scale.y = 1.4; g.add(top);
    return g;
  },
  cone() {
    const g = G(), a = '#ff6a13', w = '#ffffff'; g.add(box(0.6, 0.05, 0.6, a, 0, 0.03, 0, 0.02));
    const c = (y: number, h: number, s: string) => { const r = (t: number) => 0.24 - (0.2 * t) / 0.9; g.add(can(r(y + h), r(y), h, s, 0, 0.05 + y + h / 2, 0, 28)); };
    c(0, 0.25, a); c(0.25, 0.16, w); c(0.41, 0.14, a); c(0.55, 0.13, w); c(0.68, 0.22, a);
    return g;
  },
  horse() {
    const g = G(), a = '#eef0f5', d = '#c9cfdc';
    g.add(box(0.5, 0.06, 0.84, d, 0, 0.03, 0, 0.01), ball(0.17, a, 0, 0.58, -0.05, 0.95, 0.95, 1.8));
    for (const s of both) for (const z of [-0.27, 0.17]) g.add(can(0.05, 0.028, 0.46, a, s * 0.1, 0.27, z), can(0.034, 0.045, 0.06, d, s * 0.1, 0.09, z));
    const n = can(0.07, 0.13, 0.42, a, 0, 0.83, 0.28); n.rotation.x = 0.55; const h = ball(0.085, a, 0, 1.04, 0.42, 0.85, 0.95, 1.1), m = can(0.05, 0.07, 0.17, a, 0, 0.98, 0.52); m.rotation.x = 1.9; g.add(n, h, m);
    for (const s of both) g.add(ball(0.03, a, s * 0.045, 1.14, 0.38, 0.6, 1.6, 0.6), ball(0.012, '#6b7488', s * 0.07, 1.06, 0.47));
    for (let i = 0; i < 8; i++) g.add(ball(0.045, d, 0, 1.1 - i * 0.05, 0.31 - i * 0.032, 0.55, 1, 1));
    g.add(pipe([V(0, 0.68, -0.33), V(0, 0.62, -0.42), V(0, 0.42, -0.42), V(0, 0.32, -0.38)], 0.035, d));
    return g;
  },
  goat() {
    const g = G(), a = '#f3ece0', d = '#4b3a33';
    for (let i = 0; i < 90; i++) { const u = rnd() * 6.28, b = Math.acos(2 * rnd() - 1); g.add(ball(0.065 + rnd() * 0.02, a, Math.sin(b) * Math.cos(u) * 0.18, 0.58 + Math.cos(b) * 0.18, -0.05 + Math.sin(b) * Math.sin(u) * 0.3)); }
    g.add(ball(0.2, a, 0, 0.58, -0.05, 0.95, 0.95, 1.55)); for (const s of both) for (const z of [-0.27, 0.17]) g.add(can(0.036, 0.03, 0.4, a, s * 0.11, 0.24, z), can(0.036, 0.042, 0.08, d, s * 0.11, 0.04, z));
    const n = can(0.08, 0.11, 0.32, a, 0, 0.82, 0.3); n.rotation.x = 0.5; g.add(n);
    const h = G(); h.position.set(0, 1, 0.42); h.rotation.y = 0.35; h.add(ball(0.105, a, 0, 0.02, 0, 0.9, 1, 1.05), ball(0.07, a, 0, -0.05, 0.12, 0.95, 0.8, 1.15), ball(0.02, '#e79aa0', 0, -0.035, 0.2, 1.3, 0.7, 0.6));
    for (const s of both) { h.add(ball(0.03, '#ffe27a', s * 0.07, 0.045, 0.066), box(0.028, 0.008, 0.008, '#111111', s * 0.075, 0.045, 0.096, 0.003)); const e = ball(0.045, a, s * 0.135, 0.03, -0.02, 1.5, 0.45, 0.7); e.rotation.z = -s * 0.35; h.add(e, pipe([V(s * 0.04, 0.1, -0.02), V(s * 0.06, 0.2, -0.05), V(s * 0.08, 0.24, -0.13)], 0.02, '#8b7355', 8, 7)); }
    const b = mesh(new THREE.ConeGeometry(0.035, 0.12, 10), a, 0, -0.15, 0.1); b.rotation.x = Math.PI; const note = box(0.1, 0.065, 0.004, '#8fd14f', 0.05, -0.055, 0.2, 0.001); note.rotation.set(0.3, 0.4, 0.5); h.add(b, note); g.add(h);
    return g;
  },
  violin() {
    const g = G(), w = '#a2481a', d = '#2a140a', f = (x: number, y: number, r: number, sy: number) => ball(r, w, x, y, 0, 1, sy, 0.32);
    g.add(can(0.19, 0.21, 0.05, d, 0, 0.025, 0), f(0, 0.32, 0.17, 1.05), f(0, 0.56, 0.135, 1.05), box(0.2, 0.18, 0.09, w, 0, 0.45, 0, 0.03), box(0.045, 0.62, 0.035, d, 0, 0.85, 0.035, 0.01), box(0.05, 0.15, 0.04, w, 0, 1.18, 0.01, 0.015), ball(0.035, w, 0, 1.26, 0.02), box(0.09, 0.02, 0.04, '#e6c9a0', 0, 0.38, 0.065, 0.005), box(0.05, 0.14, 0.03, d, 0, 0.27, 0.05, 0.01));
    for (let i = 0; i < 4; i++) g.add(box(0.003, 0.85, 0.003, '#f4f0e4', -0.012 + i * 0.008, 0.73, 0.075, 0.001)); for (const s of both) for (const y of [1.15, 1.21]) g.add(ball(0.016, d, s * 0.045, y, 0.01, 1.6, 0.8, 0.8));
    return g;
  },
  mop() {
    const g = G(); g.add(can(0.21, 0.165, 0.34, '#2f8fe0', 0, 0.17, 0), ring(0.21, 0.014, '#1d6cb3', 0, 0.34, 0), can(0.196, 0.196, 0.01, '#8b7a5a', 0, 0.3, 0)); g.children[1].rotation.x = Math.PI / 2;
    g.add(can(0.02, 0.02, 0.9, '#d9a066', 0, 0.82, 0), ball(0.028, '#d62f27', 0, 1.27, 0));
    for (let i = 0; i < 26; i++) { const a = i * 0.7, r = 0.05 + (i % 3) * 0.035; g.add(pipe([V(Math.cos(a) * 0.02, 0.62, Math.sin(a) * 0.02), V(Math.cos(a) * r * 1.2, 0.55, Math.sin(a) * r * 1.2), V(Math.cos(a) * r * 1.35, 0.4, Math.sin(a) * r * 1.35), V(Math.cos(a) * r * 1.3, 0.3, Math.sin(a) * r * 1.3)], 0.017, i % 4 ? '#eee7d6' : '#cfc4a8', 7, 5)); }
    return g;
  },
  egg() {
    const g = G(); g.add(ball(0.38, '#dfe8c8', 0, 0.5, 0, 1, 1.22, 1)); for (let i = 0; i < 34; i++) { const a = i * 2.4, y = -0.9 + (1.8 * i) / 33, r = Math.sqrt(1 - y * y); g.add(ball(0.03 + (i % 4) * 0.012, i % 2 ? '#6f8f4e' : '#8aa862', Math.cos(a) * r * 0.372, 0.5 + y * 0.455, Math.sin(a) * r * 0.372, 1, 1, 1)); }
    for (let i = 0; i < 26; i++) { const a = i * 0.5; g.add(pill(0.012, 0.22, i % 2 ? '#caa15a' : '#b48a44', Math.cos(a) * 0.3, 0.08 + (i % 3) * 0.02, Math.sin(a) * 0.3, 1.3, a)); }
    return g;
  },
  melon() {
    const g = G(); g.add(ball(0.39, '#2f7d3a', 0, 0.5, 0, 1, 1.18, 1)); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; g.add(mesh(sheet(4, 18, (u, v) => { const b = 0.12 + v * 2.9, w = a + (u - 0.5) * 0.34 + Math.sin(v * 24 + i) * 0.05; return V(Math.cos(w) * Math.sin(b) * 0.394, 0.5 + Math.cos(b) * 0.466, Math.sin(w) * Math.sin(b) * 0.394); }), '#a9d86e')); }
    g.add(pipe([V(0, 0.95, 0), V(0.02, 1.0, 0), V(0.06, 1.02, 0.02)], 0.018, '#6b7a3a', 6, 6));
    return g;
  },
  chest() {
    const g = G(), w = '#7a4320', a = gold(); g.add(box(0.88, 0.32, 0.52, w, 0, 0.16, 0, 0.02));
    const lid = can(0.26, 0.26, 0.88, w, 0, 0.32, 0, 24); lid.rotation.z = Math.PI / 2; lid.scale.x = 1; g.add(lid);
    for (const x of [-0.38, 0, 0.38]) { const r = ring(0.262, 0.018, a, x, 0.32, 0, Math.PI); r.rotation.y = Math.PI / 2; r.scale.z = 2; g.add(r, box(0.06, 0.32, 0.545, a, x, 0.16, 0, 0.008)); }
    g.add(box(0.15, 0.17, 0.05, a, 0, 0.3, 0.275, 0.02), ball(0.02, '#1a1010', 0, 0.31, 0.302, 1, 1.4, 0.4)); for (let i = 0; i < 12; i++) { const c = can(0.035, 0.035, 0.01, a, -0.36 + rnd() * 0.72, 0.012, 0.28 + rnd() * 0.08); c.rotation.z = rnd() * 0.4; g.add(c); }
    return g;
  },
  socks() {
    const g = G(), b = '#8a5a3c'; g.add(box(0.88, 0.5, 0.36, b, 0, 0.28, 0, 0.05)); for (const x of [-0.27, 0.27]) g.add(box(0.05, 0.52, 0.38, '#4b2c1a', x, 0.28, 0, 0.01), box(0.07, 0.05, 0.02, steel(), x, 0.36, 0.195, 0.008));
    g.add(pipe([V(-0.12, 0.52, 0), V(-0.1, 0.58, 0), V(0.1, 0.58, 0), V(0.12, 0.52, 0)], 0.018, '#4b2c1a', 8, 7), box(0.13, 0.09, 0.006, '#ffd84d', 0, 0.2, 0.185, 0.002));
    [['#e0412f', -0.4], ['#39c8ff', -0.12], ['#8fd14f', 0.13], ['#ff86ad', 0.4]].forEach(([c, x], i) => { const at = x as number; g.add(pill(0.04, 0.12, c as string, at, 0.52, 0.12, 0.5 - i * 0.3, 0.7), pill(0.038, 0.06, '#ffffff', at + 0.02, 0.45, 0.2, 0.3, 1.2)); });
    return g;
  },
  moonrock() {
    const g = G(), s = mergeVertices(new THREE.IcosahedronGeometry(0.46, 9).deleteAttribute('uv').deleteAttribute('normal')), p = s.attributes.position;
    const pits = [...Array(16)].map((_, i) => { const y = -0.2 + 1.15 * (i / 16), a = i * 2.4, r = Math.sqrt(Math.max(0, 1 - y * y)); return V(Math.cos(a) * r, y, Math.sin(a) * r).normalize(); }), v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let k = 0.46 + Math.sin(v.x * 5 + v.z * 3) * 0.015; for (const [n, q] of pits.entries()) { const d = v.distanceTo(q), w = 0.16 + (n % 3) * 0.06; if (d < w) k -= 0.05 * (1 - (d / w) ** 2); else if (d < w * 1.25) k += 0.01; } p.setXYZ(i, v.x * k, Math.max(0.01, v.y * k * 0.84 + 0.25), v.z * k); }
    s.computeVertexNormals(); g.add(mesh(s, '#aeb2bd'));
    return g;
  },
  beanbag() {
    const g = G(), a = '#e0632f'; g.add(mesh(sheet(40, 22, (u, v) => { const w = -u * Math.PI * 2, b = v * Math.PI, f = 1 + 0.03 * Math.cos(w * 6), y = Math.cos(b); return V(Math.cos(w) * Math.sin(b) ** 0.8 * 0.5 * f, Math.max(0.005, 0.28 + y * (y > 0 ? 0.36 : 0.28)), Math.sin(w) * Math.sin(b) ** 0.8 * 0.5 * f); }), a), ball(0.06, '#c24f20', 0, 0.63, 0, 1, 0.5, 1));
    for (let i = 0; i < 40; i++) { const w = 0.6 + rnd() * 1.4, r = 0.5 + rnd() * 0.09; g.add(ball(0.013, '#ffffff', Math.cos(w) * r, 0.013 + (rnd() < 0.2 ? 0.02 : 0), Math.sin(w) * r)); }
    return g;
  },
  crown() {
    const g = G(), a = gold(), v = '#8f1238'; g.add(box(0.7, 0.2, 0.7, '#5b2a86', 0, 0.12, 0, 0.09)); for (const x of both) for (const z of both) g.add(ball(0.04, a, x * 0.31, 0.12, z * 0.31));
    g.add(mesh(sheet(48, 1, (u, q) => { const w = -u * Math.PI * 2, r = 0.25 + q * 0.04; return V(Math.cos(w) * r, 0.24 + q * (0.17 + 0.13 * Math.abs(((u * 8) % 1) * 2 - 1)), Math.sin(w) * r); }), a), ring(0.255, 0.028, a, 0, 0.25, 0), ball(0.22, v, 0, 0.36, 0, 1, 0.85, 1)); g.children.at(-2)!.rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) { const w = (i / 8) * Math.PI * 2; g.add(ball(0.03, i % 2 ? '#19c3ff' : '#ff3b6b', Math.cos(w) * 0.285, 0.31, Math.sin(w) * 0.285), ball(0.026, a, Math.cos(w) * 0.293, 0.555, Math.sin(w) * 0.293)); }
    g.add(ball(0.05, a, 0, 0.6, 0), box(0.03, 0.14, 0.03, a, 0, 0.7, 0, 0.005), box(0.09, 0.03, 0.03, a, 0, 0.71, 0, 0.005));
    return g;
  },
  cake() {
    const g = G(), c = '#efe6cf', d = '#d9b48a'; const tier = (r: number, y: number, h: number) => { g.add(can(r, r, h, c, 0, y + h / 2, 0, 30)); for (let i = 0; i < 16; i++) { const w = (i / 16) * Math.PI * 2; g.add(ball(0.032, '#f8f2e2', Math.cos(w) * r, y + h, Math.sin(w) * r), pill(0.014, 0.05, d, Math.cos(w) * r, y + h - 0.05 - (i % 3) * 0.015, Math.sin(w) * r)); } };
    g.add(can(0.41, 0.41, 0.02, steel(), 0, 0.01, 0)); tier(0.36, 0.02, 0.24); tier(0.25, 0.28, 0.22); tier(0.14, 0.52, 0.16);
    for (const [x, k] of [[-0.035, '#1a1420'], [0.035, '#ffffff']] as const) g.add(can(0.018, 0.026, 0.07, k, x, 0.72, 0), ball(0.018, '#c98a5b', x, 0.77, 0));
    for (let i = 0; i < 14; i++) g.add(ball(0.009, '#1a1010', Math.cos(i * 1.9) * 0.37, 0.05 + (i % 5) * 0.045, Math.sin(i * 1.9) * 0.37, 1.7, 1, 1));
    return g;
  },
  statue() {
    const g = G(), a = paint('#8a6a3a', { metalness: 0.9, roughness: 0.45 }), k = '#5b6470'; g.add(box(0.4, 0.14, 0.4, k, 0, 0.07, 0, 0.02));
    for (const s of both) g.add(can(0.07, 0.055, 0.5, a, s * 0.075, 0.39, 0), ball(0.055, a, s * 0.08, 0.16, 0.03, 1, 0.6, 1.5)); g.add(can(0.16, 0.19, 0.5, a, 0, 0.88, 0), ball(0.16, a, 0, 1.12, 0, 1.15, 0.5, 0.8), ball(0.12, a, 0, 1.38, 0, 0.95, 1.15, 1), ball(0.022, a, 0, 1.37, 0.12));
    g.add(pipe([V(0.17, 1.12, 0), V(0.25, 0.95, 0.04), V(0.18, 0.82, 0.12)], 0.045, a, 10, 8), pipe([V(-0.17, 1.12, 0), V(-0.24, 0.98, 0.05), V(-0.08, 0.98, 0.15)], 0.045, a, 10, 8), pipe([V(-0.07, 1.33, 0.11), V(0, 1.345, 0.125), V(0.07, 1.33, 0.11)], 0.016, a, 8, 6));
    g.add(ball(0.04, '#9aa3b2', 0.02, 1.54, 0, 0.9, 0.9, 1.5), ball(0.024, '#6b7488', 0.02, 1.58, 0.055), ball(0.02, '#ffffff', -0.05, 1.5, 0.05, 1, 0.5, 1));
    return g;
  },
  dummy() {
    const g = G(), a = '#f0d9c4', j = '#b99a80'; g.add(can(0.17, 0.18, 0.03, steel(), 0, 0.015, 0), can(0.02, 0.02, 0.2, steel(), 0, 0.12, 0));
    for (const s of both) g.add(can(0.07, 0.05, 0.6, a, s * 0.075, 0.48, 0)); g.add(ball(0.15, a, 0, 0.78, 0, 1, 0.7, 0.75), can(0.15, 0.11, 0.3, a, 0, 0.98, 0), ball(0.15, a, 0, 1.12, 0, 1.2, 0.45, 0.75), can(0.045, 0.05, 0.12, a, 0, 1.22, 0), ball(0.115, a, 0, 1.39, 0, 0.9, 1.2, 0.95));
    g.add(ball(0.05, j, 0.19, 1.1, 0), pipe([V(0.2, 1.08, 0), V(0.24, 0.92, 0.02), V(0.2, 0.75, 0.08)], 0.038, a, 9, 7), ball(0.05, j, -0.19, 1.1, 0)); const loose = pill(0.036, 0.3, a, -0.27, 0.2, 0.12, 0.25); g.add(loose);
    for (const s of both) g.add(ball(0.014, '#1a1420', s * 0.04, 1.4, 0.1)); g.add(box(0.1, 0.13, 0.006, '#ffd84d', 0, 0.98, 0.14, 0.002));
    return g;
  },
  vase() {
    const g = G(), w = '#f4f7ff', b = '#1f55c4'; g.add(spun([[0, 0], [0.16, 0], [0.17, 0.05], [0.27, 0.25], [0.325, 0.48], [0.28, 0.7], [0.14, 0.86], [0.11, 0.95], [0.14, 1.03], [0.12, 1.03], [0.09, 0.95], [0, 0.9]], w));
    for (const [r, y] of [[0.176, 0.05], [0.142, 0.86], [0.143, 1.03], [0.3, 0.33], [0.3, 0.63]]) { const q = ring(r + 0.002, 0.009, b, 0, y, 0); q.rotation.x = Math.PI / 2; g.add(q); }
    const R = (y: number) => 0.332 - Math.abs(y - 0.48) * 0.16; g.add(pipe([...Array(26)].map((_, i) => { const a = 0.4 + i * 0.12, y = 0.48 + Math.sin(i * 0.9) * 0.065; return V(Math.cos(a) * R(y), y, Math.sin(a) * R(y)); }), 0.017, b, 70, 6));
    for (let i = 0; i < 12; i++) { const a = 0.6 + i * 0.24, y = 0.55 + Math.sin(i * 1.8) * 0.06; g.add(ball(0.017, b, Math.cos(a) * R(y), y, Math.sin(a) * R(y))); } g.add(ball(0.04, b, Math.cos(3.45) * 0.335, 0.5, Math.sin(3.45) * 0.335));
    return g;
  },
  hive() {
    const g = G(), rows = 9; for (let i = 0; i < rows; i++) { const y = 0.1 + i * 0.095, r = 0.32 * Math.sin(Math.PI * (0.22 + (0.72 * i) / rows)) ** 0.8; const q = ring(r - 0.03, 0.055, i % 2 ? '#d99a2b' : '#e8b04a', 0, y, 0); q.rotation.x = Math.PI / 2; g.add(q, can(r - 0.03, r - 0.03, 0.06, '#c98a22', 0, y, 0)); }
    g.add(ball(0.06, '#2a140a', 0, 0.32, 0.31, 1, 1, 0.4), can(0.03, 0.03, 0.16, '#6b4a2a', 0, 0.97, 0));
    for (let i = 0; i < 11; i++) { const a = i * 2.1, r = 0.36 + (i % 3) * 0.02, y = 0.25 + ((i * 0.37) % 0.7), b = G(); b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); b.rotation.y = a; b.add(ball(0.022, '#ffd21f', 0, 0, 0, 1, 1, 1.5), ball(0.023, '#1a1010', 0, 0, 0.008, 1, 1, 0.4), ball(0.018, '#ffffff', 0.014, 0.022, 0, 1, 0.3, 0.7), ball(0.018, '#ffffff', -0.014, 0.022, 0, 1, 0.3, 0.7)); g.add(b); }
    return g;
  },
};
const made = new Map<string, THREE.Group>();
export function thing(id: string) { let g = made.get(id); if (!g) made.set(id, g = melt(MAKE[id]())); return g.clone(); }
const glow = new THREE.MeshStandardMaterial({ color: '#05333a', emissive: '#1cf2d0', emissiveIntensity: 0.55, roughness: 0.35 });
/** How a thing looks through X-ray goggles. */
export function bones(id: string) { const g = thing(id); g.traverse((o) => { if (o instanceof THREE.Mesh) { o.material = glow; o.castShadow = false; } }); return g; }
