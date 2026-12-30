import * as THREE from 'three';
import { ball, box, can, fit, gold, melt, mesh, paint, picture, PLAIN, ring, sheet, V } from './kit';
import drapes from './drapes.json';
import { fan, food } from './people';

export function sign(colour: string, text: string) {
  return picture(768, 192, (c, w, h) => { c.fillStyle = colour; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28); fit(c, text, w / 2, h / 2 + 5, w - 90, 96, '#ffffff'); });
}
export const TABLE = { width: 1.62, deep: 0.66 };
export function table(colour: string, text: string, bowl = true) {
  const g = new THREE.Group(), flat = new THREE.Group();
  flat.add(box(1.62, 0.06, 0.66, '#4a2b1c', 0, 0.73, 0, 0.02), box(1.56, 0.7, 0.05, colour, 0, 0.36, 0.3, 0.01), box(0.56, 0.9, 0.09, '#1c1b2b', 0, 0.75, -0.85, 0.05));
  for (const s of [-1, 1]) flat.add(box(0.05, 0.7, 0.6, colour, s * 0.76, 0.36, 0, 0.01));
  if (bowl) {
    flat.add(can(0.032, 0.032, 0.16, '#bfe7ff', 0.62, 0.84, 0.05), can(0.016, 0.03, 0.04, '#bfe7ff', 0.62, 0.94, 0.05), can(0.017, 0.017, 0.022, '#1e6fd9', 0.62, 0.97, 0.05), box(0.2, 0.006, 0.27, '#ffffff', 0.33, 0.765, 0.08, 0.002), can(0.16, 0.12, 0.05, '#c98a3a', -0.58, 0.785, 0.08));
    (['tomato', 'egg', 'tomato', 'tomato', 'egg'] as const).forEach((k, i) => { const f = food(k); f.position.set(-0.58 + Math.cos(i * 1.4) * 0.07, 0.83 + (i > 3 ? 0.05 : 0), 0.08 + Math.sin(i * 1.4) * 0.07); f.rotation.z = i; flat.add(f); });
  }
  g.add(melt(flat));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.34), new THREE.MeshStandardMaterial({ map: sign(colour, text), roughness: 0.5 })); s.position.set(0, 0.42, 0.328); g.add(s);
  return g;
}

/** The big screen behind the stage. It is drawn again only when something on it changes. */
export class Screen {
  private canvas = document.createElement('canvas');
  private texture: THREE.CanvasTexture;
  private last = '';
  readonly mesh: THREE.Mesh;
  constructor() {
    this.canvas.width = 1024; this.canvas.height = 512;
    this.texture = new THREE.CanvasTexture(this.canvas); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 3.4), new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false, fog: false }));
  }
  show(o: { top?: string; big?: string; bar?: string; colour?: string; count?: number; face?: 'laugh' | 'cry' | 'blank' }) {
    const key = JSON.stringify(o); if (key === this.last) return; this.last = key;
    const c = this.canvas.getContext('2d')!; c.fillStyle = '#140a3a'; c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 14; i++) { const a = Math.PI + (i * Math.PI) / 14, b = a + Math.PI / 14; c.fillStyle = i % 2 ? '#1d0f52' : '#26136b'; c.beginPath(); c.moveTo(512, 550); c.lineTo(512 + Math.cos(a) * 850, 550 + Math.sin(a) * 850); c.lineTo(512 + Math.cos(b) * 850, 550 + Math.sin(b) * 850); c.fill(); }
    if (o.top) fit(c, o.top, 512, 60, 900, 42, '#7fe3ff');
    if (o.big) fit(c, o.big, 512, 165, 940, 135, '#ffd84d');
    if (o.bar && !o.face) { c.fillStyle = o.colour ?? '#d62f27'; c.fillRect(150, 252, 724, 66); fit(c, o.bar, 512, 288, 680, 44, '#ffffff'); }
    if (o.count !== undefined) for (let i = 0; i < 3; i++) { c.fillStyle = i < o.count ? '#ffd84d' : '#4a3a92'; c.beginPath(); c.arc(442 + i * 70, 366, 20, 0, 7); c.fill(); }
    if (o.face) {
      const x = 512, y = 215, r = 118, dot = (px: number, py: number, s: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(px, py, s, 0, 7); c.fill(); };
      dot(x, y, r, '#170b3b'); dot(x, y, r - 9, '#ffd84d'); c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#170b3b';
      const line = (...p: number[]) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(x + p[i], y + p[i + 1]); c.stroke(); }, bow = (px: number, py: number, s: number, up: boolean) => { c.beginPath(); c.arc(x + px, y + py, s, up ? Math.PI * 1.15 : Math.PI * 0.15, up ? Math.PI * 1.85 : Math.PI * 0.85); c.stroke(); };
      if (o.face === 'laugh') { line(-66, -45, -30, -28, -66, -11); line(66, -45, 30, -28, 66, -11); c.fillStyle = '#7a1322'; c.beginPath(); c.arc(x, y + 14, 62, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ffffff'; c.fillRect(x - 50, y + 21, 100, 15); }
      if (o.face === 'cry') { bow(-44, -40, 24, false); bow(44, -40, 24, false); bow(0, 92, 46, true); for (const s of [-1, 1]) { c.fillStyle = '#39c8ff'; c.beginPath(); c.ellipse(x + s * 62, y + 26, 17, 34, s * -0.12, 0, 7); c.fill(); } }
      if (o.face === 'blank') { dot(x - 40, y - 24, 12, '#170b3b'); dot(x + 40, y - 24, 12, '#170b3b'); line(-44, 44, 44, 44); }
      if (o.bar) { c.fillStyle = o.colour ?? '#d62f27'; c.fillRect(150, 356, 724, 66); fit(c, o.bar, 512, 392, 680, 44, '#ffffff'); }
    }
    this.texture.needsUpdate = true;
  }
}

export function stand(high = 0.45, r = 0.6) { const g = new THREE.Group(); g.add(can(r, r + 0.03, high, '#f7f3ff', 0, high / 2, 0, 40), can(r + 0.05, r + 0.05, 0.05, gold(), 0, high - 0.03, 0, 40), can(r + 0.1, r + 0.12, 0.08, gold(), 0, 0.04, 0, 40)); return melt(g); }

const CLOTHS = [['#c2185b', '#ffc22e'], ['#0f7f8c', '#ffd84d'], ['#d9540b', '#ffe9a8'], ['#5b2a9d', '#ff8fc0']];
const weaves = new Map<number, THREE.Material>();
export function weave(n: number) {
  const i = n % CLOTHS.length; let m = weaves.get(i);
  if (!m) {
    const [a, b] = CLOTHS[i];
    weaves.set(i, m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75, map: picture(1024, 1024, (c) => {
      c.fillStyle = a; c.fillRect(0, 0, 1024, 1024); const dot = (x: number, y: number, r: number, k: string) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = 64 + i * 128, y = 64 + j * 128; for (let k = 0; k < 12; k++) dot(x + Math.cos(k * 0.5236) * 38, y + Math.sin(k * 0.5236) * 38, 5.2, '#fff3d0'); for (let k = 0; k < 6; k++) dot(x + Math.cos(k * 1.047) * 20, y + Math.sin(k * 1.047) * 20, 5, b); dot(x, y, 7, '#ffffff'); dot(x + 64, y + 64, 8, b); }
      c.strokeStyle = b; c.lineWidth = 34; c.strokeRect(17, 17, 990, 990); c.strokeStyle = '#fff3d0'; c.lineWidth = 7; c.strokeRect(46, 46, 932, 932);
    }) }));
  }
  return m;
}
export const THIN = new THREE.MeshStandardMaterial({ color: '#58e6ff', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, emissive: '#0d6c86', emissiveIntensity: 0.6 });
const draped = new Map<string, THREE.BufferGeometry>();
export function cloth(shape: string, colour: number) {
  let g = draped.get(shape);
  if (!g) {
    const bytes = Uint8Array.from(atob((drapes.shapes as Record<string, string>)[shape]), (c) => c.charCodeAt(0)), packed = new Int16Array(bytes.buffer), N = drapes.size, uv: number[] = [], ix: number[] = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { uv.push(i / (N - 1), j / (N - 1)); if (i < N - 1 && j < N - 1) { const a = j * N + i; ix.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); } }
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(packed, (v) => v / 10000), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    draped.set(shape, g);
  }
  const m = new THREE.Mesh(g, weave(colour)); m.castShadow = m.receiveShadow = true;
  return m;
}

/** The crowd behind the tables. Eight different people, repeated, in a few draws. */
export class Crowd {
  readonly group = new THREE.Group();
  private kinds: { m: THREE.InstancedMesh; at: { x: number; y: number; z: number; turn: number; beat: number }[] }[] = [];
  private cheer = 0;
  private o = new THREE.Object3D();
  constructor() {
    const looks = [
      { skin: '#7a4a2c', coat: '#e0412f', cut: 'short' }, { skin: '#c98a5b', coat: '#0a84ff', cut: 'curly', hair: '#17110f' }, { skin: '#eab893', coat: '#ffb51c', cut: 'bob', hair: '#6b3a1c' }, { skin: '#a9683f', coat: '#14b8a6', cut: 'bun' },
      { skin: '#c98a5b', coat: '#d64582', cut: 'part', hair: '#c9ccd3' }, { skin: '#7a4a2c', coat: '#eef1f6', cut: 'quiff' }, { skin: '#eab893', coat: '#7b2ff7', cut: 'short', hair: '#2c1c14' }, { skin: '#a9683f', coat: '#8fd14f', cut: 'curly', hair: '#c9ccd3' },
    ] as const;
    const arms = [['rest', 'cheer'], ['rest', 'rest'], ['cheer', 'cheer'], ['rest', 'rest'], ['rest', 'up'], ['cheer', 'rest'], ['rest', 'rest'], ['up', 'rest']] as const, spots: { x: number; y: number; z: number; turn: number; beat: number }[][] = looks.map(() => []);
    let n = 0; for (let row = 0; row < 2; row++) for (let i = 0; i < 24; i++) { const a = ((-128 + (i * 256) / 23) * Math.PI) / 180, r = 5.9 + row * 1.05, x = Math.sin(a) * r, z = Math.cos(a) * r; spots[(n++ * 5 + row * 3) % 8].push({ x, y: 0.05 + row * 0.32, z, turn: Math.atan2(-x, -z), beat: (i * 1.7 + row) % 6.28 }); }
    const seats = new THREE.Group();
    looks.forEach((l, k) => {
      const one = melt(fan(l, (['smile', 'laugh', 'open'] as const)[k % 3], arms[k][0], arms[k][1])).children[0] as THREE.Mesh, m = new THREE.InstancedMesh(one.geometry, PLAIN, spots[k].length);
      m.frustumCulled = false; this.kinds.push({ m, at: spots[k] }); this.group.add(m); for (const s of spots[k]) seats.add(box(0.5, 0.5, 0.5, '#1c1142', s.x, s.y + 0.1, s.z));
    });
    const all = melt(seats, false); (all.children[0] as THREE.Mesh).material = PLAIN; this.group.add(all);
    this.move(0, 0);
  }
  excite(much: number) { this.cheer = Math.max(this.cheer, much); }
  move(dt: number, t: number) {
    this.cheer = Math.max(0, this.cheer - dt * 0.6);
    for (const { m, at } of this.kinds) {
      at.forEach((s, i) => { this.o.position.set(s.x, s.y + Math.abs(Math.sin(t * 7 + s.beat)) * 0.16 * this.cheer + Math.sin(t * 1.4 + s.beat) * 0.008, s.z); this.o.rotation.set(0, s.turn + Math.sin(t * 0.6 + s.beat) * 0.12, Math.sin(t * 6 + s.beat) * 0.06 * this.cheer); this.o.updateMatrix(); m.setMatrixAt(i, this.o.matrix); });
      m.instanceMatrix.needsUpdate = true;
    }
  }
}

export function room() {
  const S = new THREE.Group(), flat = new THREE.Group();
  const carpet = picture(1024, 1024, (c) => {
    c.fillStyle = '#24156a'; c.fillRect(0, 0, 1024, 1024); for (let i = 9; i > 0; i--) { c.beginPath(); c.arc(512, 512, i * 56, 0, 7); c.fillStyle = i % 2 ? '#2c1a80' : '#3a2399'; c.fill(); }
    c.strokeStyle = '#ffc22e'; c.lineWidth = 4.5; for (const r of [107, 113, 385]) { c.beginPath(); c.arc(512, 512, r, 0, 7); c.stroke(); } c.fillStyle = '#ffc22e'; for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; c.beginPath(); c.arc(512 + Math.cos(a) * 140, 512 + Math.sin(a) * 140, 4.5, 0, 7); c.fill(); }
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(17, 17), new THREE.MeshStandardMaterial({ map: carpet, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  const under = mesh(new THREE.CircleGeometry(16, 40), '#1b0f55', 0, -0.02, 0); under.rotation.x = -Math.PI / 2; flat.add(under);
  flat.add(mesh(sheet(600, 1, (u, v) => { const a = u * Math.PI * 2, r = 10 + 0.13 * Math.sin(a * 120); return V(Math.sin(a) * r, v * 7, Math.cos(a) * r); }), '#4a1f8f'));
  flat.add(mesh(new THREE.CylinderGeometry(6.35, 6.35, 0.32, 60, 1, true), '#2a1470', 0, 0.16, 0));
  const top = mesh(new THREE.CircleGeometry(16, 30), '#080518', 0, 6.6, 0); top.rotation.x = Math.PI / 2; flat.add(top);
  const glow = [new THREE.MeshBasicMaterial({ color: '#ff4fa3' }), new THREE.MeshBasicMaterial({ color: '#39c8ff' })];
  for (let i = 0; i < 18; i++) { const a = (i * Math.PI) / 9 + 0.17, c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.6, 6), glow[i % 2]); c.position.set(Math.sin(a) * 9.6, 2.9, Math.cos(a) * 9.6); S.add(c); }
  for (const r of [3.4, 6.4]) {
    const t = ring(r, 0.07, '#2b2f3d', 0, 5.3, 0); t.rotation.x = Math.PI / 2; flat.add(t);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + 0.2, x = Math.sin(a) * r, z = Math.cos(a) * r; flat.add(can(0.1, 0.15, 0.26, '#1a1d28', x, 5.08, z)); const l = new THREE.Mesh(new THREE.CircleGeometry(0.14, 14), new THREE.MeshBasicMaterial({ color: ['#fff1c9', '#ffd1ec', '#c9f1ff'][i % 3], side: 2 })); l.position.set(x, 4.945, z); l.rotation.x = Math.PI / 2; S.add(l); }
  }
  const walls = melt(flat, false); (walls.children[0] as THREE.Mesh).material = PLAIN; S.add(walls);
  const stage = new THREE.Group(); stage.add(box(9, 0.34, 4.2, '#d6336c', 0, 0.17, -6.1, 0.02), box(9.1, 0.05, 4.3, '#c98a3a', 0, 0.33, -6.1, 0.02), box(7.1, 3.7, 0.2, '#0d0b18', 0, 3.3, -7.43, 0.04)); S.add(melt(stage, false));
  return S;
}
export function podium() {
  const g = new THREE.Group(), flat = new THREE.Group(); flat.add(box(0.8, 1, 0.42, '#5e3114', 0, 0.5, 0.36, 0.03), box(0.9, 0.06, 0.5, gold(), 0, 1, 0.36, 0.02)); g.add(melt(flat));
  const t = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.2), new THREE.MeshStandardMaterial({ map: sign('#d62f27', 'SOLD-ISH') })); t.position.set(0, 0.68, 0.575); g.add(t);
  return g;
}
export { ball, paint };
