import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Small tools for building things out of simple shapes, and for melting them into one mesh so that phones can keep up. */
export type Look = THREE.MeshStandardMaterial;
export type Skin = string | Look;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const paints = new Map<string, Look>();
export function paint(colour: string, more: THREE.MeshStandardMaterialParameters = {}): Look {
  const key = colour + JSON.stringify(more);
  let m = paints.get(key);
  if (!m) paints.set(key, m = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.7, ...more }));
  return m;
}
export const gold = () => paint('#f0b429', { metalness: 1, roughness: 0.24 });
export const steel = () => paint('#c3c9d2', { metalness: 1, roughness: 0.3 });
const look = (s: Skin) => (typeof s === 'string' ? paint(s) : s);

export function mesh(g: THREE.BufferGeometry, s: Skin, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(g, look(s)); m.position.set(x, y, z); return m; }
/** Smaller things get fewer triangles, because nobody can see the difference. */
let thrift = 1;
export function cheaper<T>(by: number, make: () => T): T { const was = thrift; thrift = by; try { return make(); } finally { thrift = was; } }
const parts = (r: number) => Math.max(5, Math.round((r < 0.02 ? 8 : r < 0.05 ? 12 : r < 0.12 ? 18 : 26) * thrift));
export function ball(r: number, s: Skin, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) { const n = parts(r), m = mesh(new THREE.SphereGeometry(r, n, Math.max(4, Math.round(n * 0.7))), s, x, y, z); m.scale.set(sx, sy, sz); return m; }
export const box = (w: number, h: number, d: number, s: Skin, x: number, y: number, z: number, r = 0.015) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), s, x, y, z);
export const can = (top: number, bottom: number, h: number, s: Skin, x: number, y: number, z: number, n = 0) => mesh(new THREE.CylinderGeometry(top, bottom, h, n || parts(Math.max(top, bottom)) + 4), s, x, y, z);
export function pill(r: number, l: number, s: Skin, x: number, y: number, z: number, rz = 0, rx = 0) { const m = mesh(new THREE.CapsuleGeometry(r, l, 3, Math.max(5, Math.round(9 * thrift))), s, x, y, z); m.rotation.set(rx, 0, rz); return m; }
export const pipe = (points: THREE.Vector3[], r: number, s: Skin, long = 16, round = 9) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), Math.max(4, Math.round(long * thrift)), r, Math.max(5, Math.round(round * thrift))), s);
export const ring = (r: number, t: number, s: Skin, x: number, y: number, z: number, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(r, t, 7, Math.max(8, Math.round(22 * thrift)), arc), s, x, y, z);
export const spun = (points: [number, number][], s: Skin, n = 32) => mesh(new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(...p)), n), s);
export const few = (n: number) => Math.max(3, Math.round(n * thrift));
export function sheet(nu: number, nv: number, f: (u: number, v: number) => THREE.Vector3) {
  const p: number[] = [], ix: number[] = [], uv: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p.push(q.x, q.y, q.z); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}

export function picture(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/** Writes as large as fits. */
export function fit(c: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, size: number, colour: string) {
  let s = size;
  do { c.font = `${s}px Chango, sans-serif`; s -= 4; } while (s > 10 && c.measureText(text).width > width);
  c.fillStyle = colour; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y);
}

const MATT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
const SHINY = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 1, side: THREE.DoubleSide });
/** For far away people and walls. */
export const PLAIN = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

/** Melts everything in a group into at most two meshes, one matt and one metal. Pictures and see-through parts stay as they are. */
export function melt(from: THREE.Object3D, cast = true): THREE.Group {
  from.updateMatrixWorld(true);
  const back = from.matrixWorld.clone().invert(), out = new THREE.Group(), matt: THREE.BufferGeometry[] = [], metal: THREE.BufferGeometry[] = [], m4 = new THREE.Matrix4();
  from.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    m4.multiplyMatrices(back, o.matrixWorld);
    const s = o.material as Look;
    if (Array.isArray(s) || !(s instanceof THREE.MeshStandardMaterial) || s.map || s.transparent || s.emissiveIntensity > 1) { const c = new THREE.Mesh(o.geometry, s); c.matrixAutoUpdate = false; c.matrix.copy(m4); c.matrixWorldNeedsUpdate = true; out.add(c); return; }
    const g = o.geometry.clone().applyMatrix4(m4) as THREE.BufferGeometry, count = g.attributes.position.count;
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && !(name === 'color' && s.vertexColors)) g.deleteAttribute(name);
    if (!g.index) g.setIndex([...Array(count).keys()]);
    if (m4.determinant() < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, a); } }
    // Something melted before already has its colours in its corners.
    if (!s.vertexColors) { const colour = new Float32Array(count * 3); for (let i = 0; i < count; i++) s.color.toArray(colour, i * 3); g.setAttribute('color', new THREE.BufferAttribute(colour, 3)); }
    (s.metalness > 0.4 ? metal : matt).push(g);
  });
  for (const [all, m] of [[matt, MATT], [metal, SHINY]] as const) if (all.length) { const q = new THREE.Mesh(mergeGeometries(all), m); q.castShadow = cast; q.receiveShadow = true; out.add(q); }
  return out;
}
