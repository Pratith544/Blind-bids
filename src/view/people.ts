import * as THREE from 'three';
import type { Food } from '../rules/numbers';
import { ball, box, can, cheaper, few, fit, gold, melt, mesh, paint, picture, pill, pipe, ring, sheet, V, type Skin } from './kit';

/** People are made of parts that are swapped, like a puppet: a body, a head, a few mouths, a few eyes and an arm for every pose. */
export type Style = {
  skin: string; hair: string; coat: string; lapel?: string; shirt: string; tie: string | null; bow?: boolean; pocket?: string;
  outfit: 'suit' | 'saree' | 'kurta'; drape?: string; trim?: string; cuff?: string | false; sleeve?: string; fat?: number; chub?: boolean;
  cut: 'short' | 'quiff' | 'part' | 'curly' | 'bun' | 'bob' | 'bald'; tache?: 'big' | 'brush'; beard?: boolean; glasses?: string; monocle?: boolean; earring?: boolean; bindi?: boolean; iris?: string;
};
const PLAIN_STYLE: Style = { skin: '#c98a5b', hair: '#1c1412', coat: '#27324f', shirt: '#ffffff', tie: '#d62f27', outfit: 'suit', cut: 'short' };
export const STYLES: Record<string, Partial<Style>> = {
  you: { coat: '#2d3a63' },
  rita: { skin: '#a9683f', outfit: 'saree', coat: '#0e8f83', drape: '#14b8a6', cuff: false, sleeve: '#a9683f', cut: 'bun', earring: true, bindi: true, glasses: '#7a1020' },
  dev: { coat: '#e8b04a', tie: '#1c5bb8', cut: 'curly', tache: 'brush', lapel: '#b9822a' },
  linda: { skin: '#f0c3a2', hair: '#c4551f', coat: '#d64582', tie: null, cut: 'bob', iris: '#2f7d5b', earring: true },
  mo: { skin: '#7a4a2c', fat: 1.28, chub: true, coat: '#5b2a86', tie: '#f3b52c', cut: 'bald', hair: '#15100e', tache: 'big', pocket: '#f3b52c' },
  uncle: { skin: '#b9774a', hair: '#dfe3e8', outfit: 'kurta', coat: '#f5efe2', trim: '#d8a93a', cuff: false, cut: 'part', beard: true, glasses: '#222222', fat: 1.12 },
  steve: { skin: '#eab893', hair: '#3a2418', coat: '#33415c', shirt: '#cfe3ff', tie: '#8fd14f', cut: 'quiff', iris: '#3a6ea5' },
  host: { skin: '#b9774a', hair: '#1b1512', coat: '#14131f', lapel: '#2c2a40', bow: true, cut: 'part', tache: 'big', monocle: true },
};
export const bodyOf = (look: string): Style => ({ ...PLAIN_STYLE, ...STYLES[look] });
export type Mouth = 'smile' | 'laugh' | 'open' | 'worry' | 'grit';
export type Eyes = 'plain' | 'wide' | 'shut';
export type Pose = 'rest' | 'up' | 'cheer' | 'throw' | 'chin' | 'face' | 'point' | 'gavel' | 'beg' | 'cross';

let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const shade = (c: string, by: number) => '#' + new THREE.Color(c).multiplyScalar(by).getHexString();
const RINGS = [[0.4, 0.2, 0.15], [0.55, 0.215, 0.16], [0.75, 0.225, 0.165], [0.92, 0.25, 0.16], [1.02, 0.25, 0.145], [1.08, 0.205, 0.125], [1.13, 0.12, 0.095], [1.16, 0.07, 0.07]];
function girth(y: number) {
  let i = 0; while (i < RINGS.length - 2 && y > RINGS[i + 1][0]) i++;
  const a = RINGS[i], b = RINGS[i + 1]; let t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); t = (t * t * (3 - 2 * t) + t) * 0.5;
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function torso(o: Style) {
  const g = new THREE.Group(), f = o.fat ?? 1, deep = f > 1 ? f * 1.08 : f;
  g.add(mesh(sheet(few(26), few(16), (u, v) => { const y = 0.4 + 0.76 * v, [w, d] = girth(y), a = -u * Math.PI * 2; return V(Math.cos(a) * w * f, y, Math.sin(a) * d * deep); }), o.coat));
  // Cloth laid over the front of the body, between two edges.
  const patch = (low: number, high: number, l: (v: number) => number, r: (v: number) => number, s: Skin, lift: number, nv = 10) => g.add(mesh(sheet(few(5), few(nv), (u, v) => {
    const y = low + (high - low) * v, [w0, d0] = girth(y), w = w0 * f, d = d0 * deep, x = Math.max(-w * 0.99, Math.min(w * 0.99, l(v) + (r(v) - l(v)) * u));
    return V(x * (1 + lift), y, d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) + lift);
  }), s));
  const button = (x: number, y: number, s: Skin) => { const [w, d] = girth(y); g.add(ball(0.012, s, x, y, d * deep * Math.sqrt(1 - (x / (w * f)) ** 2) + 0.012, 1, 1, 0.6)); };
  if (o.outfit === 'saree') {
    patch(0.4, 1.1, () => -0.24 * f, (v) => 0.02 + 0.2 * f * v, o.drape!, 0.012);
    patch(0.4, 1.1, (v) => -0.015 + 0.2 * f * v, (v) => 0.025 + 0.2 * f * v, '#f3b52c', 0.016);
    for (let i = 0; i < 4; i++) patch(0.4, 1.1, (v) => -0.2 * f + i * 0.05 + 0.2 * f * v, (v) => -0.194 * f + i * 0.05 + 0.2 * f * v, shade(o.drape!, 0.8), 0.014);
  } else if (o.outfit === 'kurta') {
    patch(0.6, 1.12, () => -0.022, () => 0.022, o.trim ?? '#ffffff', 0.008);
    for (let i = 0; i < 4; i++) button(0, 0.72 + i * 0.1, gold());
    g.add(can(0.082, 0.09, 0.05, o.coat, 0, 1.155, 0));
  } else {
    const open = (v: number) => 0.012 + 0.078 * v, bulge = (v: number) => 0.062 * Math.sin(Math.PI * Math.min(1, v * 1.02 + 0.02));
    patch(0.68, 1.13, (v) => -open(v), open, o.shirt, 0.005);
    if (o.tie && !o.bow) { patch(0.68, 1.1, (v) => -0.024 + 0.008 * v, (v) => 0.024 - 0.008 * v, o.tie, 0.012); g.add(box(0.05, 0.045, 0.03, o.tie, 0, 1.09, 0.114 * deep)); }
    const lapel = o.lapel ?? shade(o.coat, 0.72);
    patch(0.68, 1.12, (v) => -open(v) - bulge(v), (v) => -open(v) + 0.002, lapel, 0.013);
    patch(0.68, 1.12, (v) => open(v) - 0.002, (v) => open(v) + bulge(v), lapel, 0.013);
    for (let i = 0; i < 2; i++) button(0.012, 0.62 - i * 0.1, '#1a1420');
    if (o.pocket) patch(0.9, 0.95, () => 0.12, () => 0.19, o.pocket, 0.012, 3);
    for (const s of [-1, 1]) { const c = box(0.06, 0.03, 0.045, o.shirt, s * 0.045, 1.135, 0.075 * deep, 0.008); c.rotation.set(0.5, s * 0.5, -s * 0.5); g.add(c); }
    if (o.bow && o.tie) { for (const s of [-1, 1]) { const b = mesh(new THREE.ConeGeometry(0.042, 0.075, 12), o.tie, s * 0.04, 1.1, 0.128 * deep); b.rotation.z = (s * Math.PI) / 2; b.scale.z = 0.55; g.add(b); } g.add(ball(0.018, o.tie, 0, 1.1, 0.134 * deep)); }
  }
  for (const s of [-1, 1]) g.add(ball(0.074 * Math.sqrt(f), o.sleeve ?? o.coat, s * 0.225 * f, 1.005, 0));
  g.add(can(0.066, 0.078, 0.14, o.skin, 0, 1.17, 0));
  return g;
}

/** How far out the face is at a point, so that things can be stuck on it. */
const face = (x: number, y: number) => Math.sqrt(Math.max(0, 1 - (x / 0.124) ** 2 - ((y - 0.13) / 0.156) ** 2)) * 0.133;
function skull(o: Style) {
  const h = new THREE.Group(), r = 0.13, skin = paint(o.skin), hair = paint(o.hair);
  const g = new THREE.SphereGeometry(r, few(28), few(22)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = Math.max(0, -y / r);
    x *= 1 - 0.2 * t + (o.chub ? 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.1)) : 0); z *= 1 - 0.08 * t; y *= 1.2; if (y < -0.08 && z > 0.02) z += 0.012;
    p.setXYZ(i, x * 0.95, y + 0.13, z * 1.02);
  }
  g.computeVertexNormals(); h.add(mesh(g, skin));
  for (const s of [-1, 1]) h.add(ball(0.034, skin, s * 0.124, 0.125, -0.005, 0.45, 1, 0.75));
  h.add(ball(0.026, shade(o.skin, 0.86), 0, 0.098, 0.142, 1, 0.95, 1.05), pill(0.0145, 0.045, skin, 0, 0.13, 0.131, 0, -0.2));
  const cap = (k: number, front: number, side: number, back: number) => h.add(mesh(sheet(few(34), few(11), (u, v) => {
    const a = u * Math.PI * 2, c = Math.cos(a), b = v * Math.PI * (c > 0 ? side + (front - side) * c ** 1.5 : side + (back - side) * (-c) ** 0.8), e = 1 + (k - 1) * (v > 0.93 ? ((1 - v) / 0.07) * 0.7 + 0.3 : 1);
    return V(Math.sin(a) * Math.sin(b) * r * 0.96 * e, 0.13 + Math.cos(b) * r * 1.2 * e, Math.cos(a) * Math.sin(b) * r * 1.03 * e);
  }), hair));
  if (o.cut !== 'bald') cap(1.13, o.cut === 'bun' ? 0.27 : 0.29, 0.5, 0.72);
  if (['short', 'quiff', 'part'].includes(o.cut)) for (const s of [-1, 1]) h.add(ball(0.03, hair, s * 0.118, 0.175, 0.012, 0.5, 1.5, 1));
  if (o.cut === 'quiff') for (let i = 0; i < 9; i++) { const a = (i - 4) / 4; h.add(ball(0.036, hair, a * 0.082, 0.283 - Math.abs(a) * 0.026, 0.075, 1, 1.25, 1.25)); }
  if (o.cut === 'part') for (let i = 0; i < 8; i++) { const a = i / 7; h.add(ball(0.034, hair, -0.06 + a * 0.15, 0.29 - a * a * 0.07, 0.066 - a * 0.012, 1.3, 0.75, 1.1)); }
  if (o.cut === 'curly') for (let i = 0, curls = few(95); i < curls; i++) { const a = rnd() * 6.283, b = Math.acos(1 - rnd() * 1.12), x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a); if (z > 0.35 && y < 0.5) continue; h.add(ball((curls < 80 ? 0.048 : 0.034) + rnd() * 0.012, hair, x * 0.142, 0.14 + y * 0.172, z * 0.142 - 0.012)); }
  if (o.cut === 'bun') h.add(ball(0.066, hair, 0, 0.325, -0.05, 1, 0.95, 1), ring(0.05, 0.012, '#f3b52c', 0, 0.292, -0.042));
  if (o.cut === 'bob') { for (let i = 0; i < 13; i++) { const a = Math.PI * (1.06 + (0.88 * i) / 12); h.add(pill(0.036, 0.09, hair, Math.cos(a) * 0.129, 0.105, Math.sin(a) * 0.105 - 0.004)); } for (const s of [-1, 1]) h.add(pill(0.026, 0.07, hair, s * 0.13, 0.1, 0.02)); }
  if (o.cut === 'bald') for (let i = 0; i < 17; i++) { const a = Math.PI * (0.97 + (1.06 * i) / 16); h.add(ball(0.03, hair, Math.cos(a) * 0.122, 0.125, Math.sin(a) * 0.118, 1, 1.35, 1)); }
  if (o.tache === 'big') { for (const s of [-1, 1]) h.add(pipe([V(0, 0.069, 0.148), V(s * 0.03, 0.066, 0.147), V(s * 0.062, 0.052, 0.128), V(s * 0.083, 0.066, 0.112), V(s * 0.086, 0.086, 0.11)], 0.0125, hair, 12, 7)); h.add(ball(0.02, hair, 0, 0.069, 0.142, 1.8, 0.75, 0.7)); }
  if (o.tache === 'brush') h.add(pill(0.0135, 0.056, hair, 0, 0.068, 0.142, Math.PI / 2));
  if (o.beard) for (let i = 0; i < few(38); i++) { const a = Math.PI * (0.02 + 0.96 * rnd()), d = rnd(); h.add(ball(0.026, hair, Math.cos(a) * (0.106 - 0.035 * d), 0.052 - d * 0.078, Math.sin(a) * 0.108 + 0.006)); }
  if (o.glasses) { const m = paint(o.glasses); for (const s of [-1, 1]) h.add(ring(0.039, 0.0055, m, s * 0.05, 0.15, 0.15), box(0.004, 0.006, 0.14, m, s * 0.106, 0.155, 0.08, 0.001)); h.add(pill(0.004, 0.014, m, 0, 0.155, 0.153, Math.PI / 2)); }
  if (o.monocle) h.add(ring(0.038, 0.005, gold(), 0.05, 0.152, 0.15));
  if (o.earring) for (const s of [-1, 1]) h.add(ball(0.013, gold(), s * 0.13, 0.082, 0.004));
  if (o.bindi) h.add(ball(0.0065, '#c4152b', 0, 0.198, 0.13, 1, 1, 0.4));
  return h;
}
function eyes(o: Style, kind: Eyes, brow: number) {
  const g = new THREE.Group(), wide = kind === 'wide' ? 1.22 : 1;
  for (const s of [-1, 1]) {
    const x = s * 0.049, y = 0.152, z = 0.113;
    if (kind === 'shut') g.add(ring(0.022, 0.005, '#2a1712', x, y - 0.008, z + 0.018, Math.PI));
    else {
      g.add(ball(0.0285 * wide, '#ffffff', x, y, z, 1, 1.08, 0.8), ball(0.0145, o.iris ?? '#4a2a16', x, y, z + 0.0155 * wide, 1, 1, 0.62), ball(0.0085, '#120a08', x, y, z + 0.0225 * wide, 1, 1, 0.45), ball(0.0036, '#ffffff', x + 0.005, y + 0.006, z + 0.027 * wide));
      if (wide === 1) { const lid = mesh(new THREE.SphereGeometry(0.031, 14, 6, 0, 6.3, 0, Math.PI * 0.33), o.skin, x, y, z); lid.scale.z = 0.86; lid.rotation.x = 0.22; g.add(lid); }
    }
    const b = pill(0.0085, 0.044, o.hair, x, y + 0.05 + (wide > 1 ? 0.012 : 0), z + 0.017, Math.PI / 2 + s * brow); b.scale.z = 0.7; g.add(b);
  }
  return g;
}
function mouth(o: Style, kind: Mouth) {
  const g = new THREE.Group(), z = 0.127, y = 0.043, lip = shade(o.skin, 0.62);
  if (kind === 'open' || kind === 'laugh') { const L = kind === 'laugh'; g.add(ball(0.036, '#5a0f1c', 0, y, z - 0.012, L ? 1.25 : 0.85, L ? 0.78 : 1.05, 0.6), box(L ? 0.062 : 0.042, 0.012, 0.012, '#ffffff', 0, y + (L ? 0.017 : 0.026), z + 0.004, 0.005), ball(0.02, '#e2647a', 0, y - 0.016, z - 0.001, 1.1, 0.5, 0.6)); }
  else if (kind === 'grit') { g.add(box(0.07, 0.026, 0.016, lip, 0, y, z, 0.008), box(0.062, 0.018, 0.018, '#ffffff', 0, y, z + 0.002, 0.005)); for (let i = -2; i <= 2; i++) g.add(box(0.0016, 0.018, 0.001, '#9a8a86', i * 0.012, y, z + 0.012, 0.0004)); }
  else { const sad = kind === 'worry', a = ring(0.036, 0.0062, lip, 0, sad ? y - 0.03 : y + 0.026, z - 0.006, Math.PI * 0.8); a.rotation.z = sad ? Math.PI * 0.1 : Math.PI * 1.1; g.add(a); }
  return g;
}

export function hand(skin: Skin, fist: boolean) {
  const g = new THREE.Group(); g.add(ball(0.05, skin, 0, 0.02, 0, 0.95, 1.05, 0.7));
  for (let i = 0; i < 4; i++) { const x = -0.033 + i * 0.022; g.add(fist ? pill(0.0135, 0.03, skin, x, 0.045, 0.033, 0, 1.2) : pill(0.0125, 0.055, skin, x * 1.15, 0.1, 0, -x * 3)); }
  g.add(pill(0.0145, 0.035, skin, 0.052, 0.03, 0.022, -0.7, 0.3));
  return g;
}
/** For each pose: where the elbow and the wrist are. `s` is -1 for the right arm and 1 for the left. */
const POSES: Record<Pose, (s: number, f: number) => [THREE.Vector3, THREE.Vector3]> = {
  rest: (s, f) => [V(s * 0.33 * f, 0.78, 0.12), V(s * 0.15, 0.8, 0.36)], cross: (s, f) => [V(s * 0.33 * f, 0.78, 0.16), V(-s * 0.06, 0.86, 0.27)],
  up: (s, f) => [V(s * 0.4 * f, 0.92, 0.12), V(s * 0.36 * f, 1.24, 0.2)], cheer: (s, f) => [V(s * 0.44 * f, 1.08, 0.04), V(s * 0.42 * f, 1.44, 0.08)],
  throw: (s, f) => [V(s * 0.46 * f, 1.12, -0.06), V(s * 0.44 * f, 1.4, -0.12)], chin: (s, f) => [V(s * 0.3 * f, 0.8, 0.24), V(s * 0.1, 1.1, 0.23)],
  face: (s, f) => [V(s * 0.36 * f, 0.9, 0.22), V(s * 0.16, 1.24, 0.24)], point: (s, f) => [V(s * 0.32 * f, 0.95, 0.24), V(s * 0.2, 1.08, 0.5)],
  gavel: (s, f) => [V(s * 0.42 * f, 1.02, 0.1), V(s * 0.34 * f, 1.36, 0.22)], beg: (s, f) => [V(s * 0.34 * f, 0.8, 0.2), V(s * 0.1, 0.93, 0.5)],
};
const OPEN: Pose[] = ['beg', 'face', 'cheer', 'point'];
function arm(o: Style, s: number, pose: Pose) {
  const g = new THREE.Group(), f = o.fat ?? 1, shoulder = V(s * 0.225 * f, 1.01, 0), [elbow, wrist] = POSES[pose](s, f);
  g.add(pipe([shoulder.clone().add(V(-s * 0.03, 0, 0)), shoulder.clone().lerp(elbow, 0.5).add(V(s * 0.025, 0, -0.01)), elbow, elbow.clone().lerp(wrist, 0.55), wrist], 0.06 * Math.sqrt(f), o.sleeve ?? o.coat));
  const along = wrist.clone().sub(elbow).normalize(), turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), along);
  if (o.cuff !== false) { const c = can(0.066, 0.066, 0.03, o.cuff ?? '#ffffff', 0, 0, 0); c.position.copy(wrist).addScaledVector(along, 0.012); c.quaternion.copy(turn); g.add(c); }
  const h = hand(o.skin, !OPEN.includes(pose)); h.scale.set(-s * 1.12, 1.12, 1.12); h.position.copy(wrist).addScaledVector(along, 0.045); h.quaternion.copy(turn); g.add(h);
  return { group: melt(g), grip: wrist.clone().addScaledVector(along, 0.09) };
}

export function paddle(colour: string, text: string) {
  const g = new THREE.Group(), side = new THREE.MeshStandardMaterial({ roughness: 0.5, map: picture(256, 256, (c) => {
    c.fillStyle = colour; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.lineWidth = 12; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.stroke(); fit(c, text, 128, 138, 150, 120, '#ffffff');
  }) });
  g.add(can(0.014, 0.018, 0.22, '#8a5a2b', 0, 0.05, 0));
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.018, 32), [paint(colour), side, side]); disc.position.y = 0.28; disc.rotation.set(Math.PI / 2, Math.PI / 2, 0, 'XYZ'); disc.castShadow = true; g.add(disc);
  return g;
}
export function gavel() {
  const k = new THREE.Group(); k.add(can(0.011, 0.013, 0.3, '#7a4520', 0, 0.06, 0));
  const head = can(0.045, 0.045, 0.13, '#5e3114', 0, 0.22, 0); head.rotation.x = Math.PI / 2; k.add(head);
  for (const z of [-0.05, 0.05]) { const b = can(0.048, 0.048, 0.012, gold(), 0, 0.22, z); b.rotation.x = Math.PI / 2; k.add(b); }
  return melt(k);
}

const pantry: Partial<Record<Food, THREE.Group>> = {};
export function food(kind: Food): THREE.Group {
  const ready = pantry[kind] ??= melt((() => {
    const g = new THREE.Group();
    if (kind === 'tomato') { g.add(ball(0.058, paint('#e02a1d'), 0, 0, 0, 1.08, 0.92, 1.08)); for (let i = 0; i < 5; i++) { const a = i * 1.257, l = mesh(new THREE.ConeGeometry(0.01, 0.05, 6), '#2f8a3a', Math.cos(a) * 0.02, 0.053, Math.sin(a) * 0.02); l.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); g.add(l); } g.add(can(0.004, 0.005, 0.03, '#2f8a3a', 0, 0.065, 0)); }
    if (kind === 'egg') g.add(ball(0.045, '#f5e3cc', 0, 0, 0, 1, 1.28, 1));
    if (kind === 'pepper') g.add(can(0.034, 0.04, 0.12, '#e9eef2', 0, 0, 0), can(0.0355, 0.0405, 0.07, '#4b3a33', 0, -0.02, 0), can(0.036, 0.036, 0.03, steel_(), 0, 0.072, 0));
    if (kind === 'cake') { g.add(can(0.1, 0.1, 0.012, '#eceff3', 0, -0.035, 0), can(0.082, 0.085, 0.07, '#f7d9a8', 0, 0, 0)); for (let i = 0; i < 9; i++) g.add(ball(0.03, '#fff5f7', Math.cos(i * 0.698) * 0.058, 0.04, Math.sin(i * 0.698) * 0.058)); g.add(ball(0.036, '#fff5f7', 0, 0.055, 0), ball(0.017, '#d8152a', 0, 0.092, 0)); }
    return g;
  })());
  return ready.clone();
}
const steel_ = () => paint('#c9ced6', { metalness: 1, roughness: 0.25 });

/** What is left on a face after a hit. */
function mess(kind: Food) {
  const g = new THREE.Group(), egg = kind === 'egg', c = egg || kind === 'cake' ? (egg ? '#fff6dc' : '#fff5f7') : kind === 'pepper' ? '#4b3a33' : '#d8261c';
  const n = kind === 'pepper' ? 40 : kind === 'cake' ? 34 : 26, top = egg ? 0.235 : 0.13;
  for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = rnd() ** 0.7 * (kind === 'cake' ? 0.11 : 0.085), x = Math.cos(a) * d + (kind === 'cake' ? 0 : 0.02), y = top + Math.sin(a) * d * 0.95; g.add(ball(kind === 'pepper' ? 0.006 + rnd() * 0.006 : 0.018 + rnd() * 0.016, c, x, y, face(x, y) + 0.006, 1, 1, 0.55)); }
  if (kind !== 'pepper') for (let i = 0; i < 4; i++) { const x = -0.05 + i * 0.04, l = 0.03 + rnd() * 0.05, y = egg ? 0.17 : 0.07; g.add(pill(0.009, l, c, x, y - l / 2, face(x, y) + 0.004)); }
  if (egg) g.add(ball(0.036, '#ffb51c', 0.03, 0.262, 0.092, 1, 1, 0.7));
  if (kind === 'tomato') for (let i = 0; i < 9; i++) { const x = -0.04 + rnd() * 0.12, y = 0.1 + rnd() * 0.09; g.add(ball(0.005, '#ffd98a', x, y, face(x, y) + 0.026, 1, 1.5, 0.6)); }
  return melt(g);
}
function goggles() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) { const c = can(0.046, 0.05, 0.05, '#39424e', s * 0.052, 0.152, 0.15); c.rotation.x = Math.PI / 2; g.add(c); g.add(mesh(new THREE.CircleGeometry(0.038, 20), new THREE.MeshStandardMaterial({ color: '#00aaff', emissive: '#19e3ff', emissiveIntensity: 1.6 }), s * 0.052, 0.152, 0.178)); }
  const b = ring(0.139, 0.012, '#d62f27', 0, 0.16, -0.004); b.rotation.x = Math.PI / 2; g.add(b);
  return melt(g);
}
export const flyingGoggles = () => { const g = goggles(); for (const c of g.children) c.position.set(0, -0.15, -0.06); const w = new THREE.Group(); w.add(g); return w; };

export class Person {
  readonly group = new THREE.Group();
  readonly head = new THREE.Group();
  private style: Style;
  private bits = new Map<string, THREE.Object3D>();
  private grips = new Map<string, THREE.Vector3>();
  private now: Record<string, string> = {};
  private held: { left?: THREE.Object3D; right?: THREE.Object3D } = {};
  private legs?: THREE.Group;
  /** Where the head wants to look, sideways and up, and how much it is shaking. */
  want = { yaw: 0, pitch: 0 };
  shake = 0;
  private lean = 0;
  private mood = Math.random() * 9;

  constructor(name: string) {
    this.style = bodyOf(name);
    this.group.add(melt(torso(this.style)), this.head);
    this.head.position.set(0, 1.205, 0.012); this.head.scale.setScalar(1.22); this.head.add(melt(skull(this.style)));
    this.mouth('smile'); this.eyes('plain'); this.right('rest'); this.left('rest');
  }
  private swap(slot: string, name: string, make: () => THREE.Object3D, to: THREE.Object3D) {
    if (this.now[slot] === name) return;
    const old = this.bits.get(`${slot}-${this.now[slot]}`); if (old) old.visible = false;
    const key = `${slot}-${name}`; let next = this.bits.get(key);
    if (!next) { next = make(); this.bits.set(key, next); to.add(next); }
    next.visible = true; this.now[slot] = name;
  }
  mouth(kind: Mouth) { this.swap('mouth', kind, () => melt(mouth(this.style, kind), false), this.head); }
  eyes(kind: Eyes, brow = 0) { this.swap('eyes', `${kind}${brow}`, () => melt(eyes(this.style, kind, brow), false), this.head); }
  private limb(side: 'left' | 'right', pose: Pose) {
    this.swap(side, pose, () => { const a = arm(this.style, side === 'left' ? 1 : -1, pose); this.grips.set(`${side}-${pose}`, a.grip); return a.group; }, this.group);
    const h = this.held[side]; if (h) h.position.copy(this.grips.get(`${side}-${pose}`)!);
  }
  left(pose: Pose) { this.limb('left', pose); }
  right(pose: Pose) { this.limb('right', pose); }
  /** Puts something in a hand, or takes it away. */
  hold(side: 'left' | 'right', thing: THREE.Object3D | null) {
    const old = this.held[side]; if (old) this.group.remove(old);
    this.held[side] = thing ?? undefined;
    if (thing) { this.group.add(thing); thing.position.copy(this.grips.get(`${side}-${this.now[side]}`)!); }
  }
  splat(kind: Food | null) { if (!kind) { const old = this.bits.get(`mess-${this.now.mess}`); if (old) old.visible = false; delete this.now.mess; } else this.swap('mess', kind, () => mess(kind), this.head); }
  goggles(on: boolean) { if (on) this.swap('goggles', 'on', goggles, this.head); const g = this.bits.get('goggles-on'); if (g) g.visible = on; if (!on) delete this.now.goggles; }
  /** Out of the chair and on two legs. */
  stand(on: boolean) {
    if (on && !this.legs) {
      const g = new THREE.Group(), o = this.style, f = o.fat ?? 1, c = shade(o.coat, 0.7);
      if (o.outfit === 'saree') g.add(can(0.215, 0.26, 0.84, o.drape!, 0, 0, 0));
      else { g.add(ball(0.215 * f, c, 0, 0.42, 0, 1, 0.55, 0.76)); for (const s of [-1, 1]) g.add(can(0.098 * Math.sqrt(f), 0.075, 0.8, c, s * 0.1 * f, 0.01, 0), ball(0.085, '#1a1420', s * 0.1 * f, -0.39, 0.05, 0.8, 0.6, 1.5)); }
      this.legs = melt(g); this.group.add(this.legs);
    }
    if (this.legs) this.legs.visible = on;
  }
  duck(amount: number) { this.lean = amount; }
  move(dt: number, t: number) {
    const k = 1 - Math.exp(-dt * 9);
    this.head.rotation.y += (this.want.yaw - this.head.rotation.y) * k; this.head.rotation.x += (this.want.pitch - this.head.rotation.x) * k;
    this.shake = Math.max(0, this.shake - dt * 1.6);
    this.head.rotation.z = Math.sin(t * 38) * 0.22 * this.shake + Math.sin(t * 1.3 + this.mood) * 0.03;
    this.group.position.y += (-this.lean * 0.62 - this.group.position.y) * (1 - Math.exp(-dt * 16));
    this.group.scale.y = 1 + Math.sin(t * 2.1 + this.mood) * 0.006;
  }
}

/** A cheap person for the crowd, all in one mesh. */
export function fan(style: Partial<Style>, m: Mouth, left: Pose, right: Pose) {
  return cheaper(0.42, () => {
    const o: Style = { ...PLAIN_STYLE, outfit: 'kurta', trim: '#ffffff', cuff: false, tie: null, ...style }, g = new THREE.Group(), h = new THREE.Group();
    h.position.set(0, 1.205, 0.012); h.scale.setScalar(1.22); h.add(skull(o), mouth(o, m), eyes(o, 'plain', 0));
    g.add(torso(o), h, arm(o, 1, left).group, arm(o, -1, right).group);
    return g;
  });
}
