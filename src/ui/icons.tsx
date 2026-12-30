import type { Face } from '../rules/match';
import type { Food } from '../rules/numbers';
const INK = '#170b3b';
const FOOD: Record<Food, React.ReactNode> = {
  tomato: <><circle cx="24" cy="27" r="17" fill="#e02a1d" /><path d="M24 6v7M24 13l-10-3 6 8 4-3 4 3 6-8z" fill="#2f8a3a" /></>,
  egg: <path d="M24 6c9 0 15 13 15 22a15 15 0 0 1-30 0C9 19 15 6 24 6z" fill="#fff1dc" />,
  pepper: <><path d="M16 15h16l3 27H13z" fill="#e7ecf2" /><path d="M15.500 25h17l1.600 15H14z" fill="#4b3a33" stroke="none" /><path d="M16 15a8 9 0 0 1 16 0z" fill="#9aa4b2" /></>,
  cake: <><path d="M6 28h36v12H6z" fill="#f7c98a" /><path d="M6 28c0-9 8-7 10-12 3-6 13-6 16 0 2 5 10 3 10 12z" fill="#fff" /><circle cx="24" cy="9" r="5" fill="#d8152a" /></>,
};
export const FoodIcon = ({ kind }: { kind: Food }) => <svg viewBox="0 0 48 48" aria-hidden="true" stroke={INK} strokeWidth="3" strokeLinejoin="round">{FOOD[kind]}</svg>;
const FACE: Record<Face, React.ReactNode> = {
  laugh: <><path d="m12 20 6-3-6-3M36 14l-6 3 6 3" fill="none" /><path d="M12 26h24a12 12 0 0 1-24 0z" fill="#7a1322" /><path d="M14 27h20v4H14z" fill="#fff" stroke="none" /></>,
  cry: <><path d="M11 19q4 4 8 0M29 19q4 4 8 0M16 38q8-9 16 0" fill="none" /><path d="M12 24c-5 8-5 12-1 12s4-5 1-12zM36 24c5 8 5 12 1 12s-4-5-1-12z" fill="#39c8ff" strokeWidth="2" /></>,
  blank: <><circle cx="16" cy="19" r="2.500" fill={INK} /><circle cx="32" cy="19" r="2.500" fill={INK} /><path d="M15 33h18" fill="none" /></>,
};
export const FaceIcon = ({ kind }: { kind: Face }) => <svg className="face" viewBox="0 0 48 48" aria-hidden="true" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="24" cy="25" r="20" fill="#ffd84d" />{FACE[kind]}</svg>;
export const Tag = () => <svg viewBox="0 0 48 34" aria-hidden="true" stroke={INK} strokeWidth="3" strokeLinejoin="round"><path d="M3 17 16 4h28v26H16z" fill="#ff8fc0" /><circle cx="16" cy="17" r="3.500" fill="#fff" /><path d="M25 12h11M25 17h11M29 12c7 0 7 9-3 9l8 6" fill="none" strokeWidth="2.500" /></svg>;
export const Goggles = () => <svg viewBox="0 0 48 30" aria-hidden="true" stroke={INK} strokeWidth="3" strokeLinejoin="round"><path d="M2 12h44v6H2z" fill="#d62f27" /><circle cx="14" cy="15" r="11" fill="#19e3ff" /><circle cx="34" cy="15" r="11" fill="#19e3ff" /></svg>;
export const Arrow = ({ left }: { left?: boolean }) => <svg className="arrow" viewBox="0 0 34 26" aria-hidden="true" style={left ? { transform: 'scaleX(-1)' } : undefined}><path d="M2 9h16V2l14 11-14 11v-7H2z" fill="#c9241b" stroke={INK} strokeWidth="3" strokeLinejoin="round" /></svg>;
export const Speaker = ({ off }: { off: boolean }) => <svg viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11v6h5l7 5V6l-7 5z" fill={INK} />{off ? <path d="m20 11 5 6m0-6-5 6" /> : <path d="M20 10q3 4 0 8M23 7q6 7 0 14" />}</svg>;
export const Turn = ({ off }: { off: boolean }) => <svg viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><rect x="9.500" y="5" width="9" height="18" rx="2.500" fill={off ? '#fff' : '#7fdcff'} />{off ? <path d="M4 24 24 4" /> : <path d="m5 10-3.500 4L5 18M23 10l3.500 4-3.500 4" />}</svg>;
export const Cross = () => <svg viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round"><path d="m7 7 14 14M21 7 7 21" /></svg>;

/** What a hit leaves on your own screen. `left` goes from 1 to 0 as you wipe it. */
export function Mess({ kind, left }: { kind: Food; left: number }) {
  const c = { tomato: ['#c91f16', '#e2382b'], egg: ['#fff6dc', '#ffb51c'], pepper: ['#4b3a33', '#4b3a33'], cake: ['#fff5f7', '#ffd6e2'] }[kind];
  if (kind === 'pepper') return <svg className="mess" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ opacity: Math.min(1, left * 1.6) }}><g fill={c[0]}>{DOTS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g></svg>;
  const full = kind === 'cake', blobs = full ? CAKE : HALF;
  return <svg className="mess" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ opacity: Math.min(1, left * 2) }}>
    {blobs.map(([x, y, r], i) => { const k = Math.max(0, Math.min(1, left * 1.5 - (i % 5) * 0.1)); return <g key={i}>{[-0.45, 0.1, 0.5].map((o, j) => <rect key={j} x={x + o * r - r * 0.07} y={y} width={r * 0.14} height={(r * (1.35 + j * 0.16) + (1 - left) * 24) * k} rx={r * 0.07} fill={c[0]} />)}<path d={SPLASH} fill={c[0]} transform={`translate(${x} ${y + (1 - left) * 12}) rotate(${i * 47}) scale(${(r * k) / 10})`} />{i < 3 && <path d={SPLASH} fill={c[1]} transform={`translate(${x - r * 0.05} ${y - r * 0.06 + (1 - left) * 12}) rotate(${i * 47 + 20}) scale(${(r * k * 0.66) / 10})`} />}{kind === 'tomato' && i < 2 && SEEDS.map((a) => <ellipse key={a} cx={x + Math.cos(a) * r * 0.55} cy={y + Math.sin(a) * r * 0.5 + (1 - left) * 12} rx={r * 0.025 * k} ry={r * 0.045 * k} fill="#ffd98a" />)}</g>; })}
  </svg>;
}
const HALF = [[36, 44, 19], [66, 60, 12], [24, 68, 10], [72, 26, 7], [54, 80, 6]], CAKE = [[50, 50, 34], [24, 34, 20], [76, 36, 20], [28, 74, 20], [74, 74, 21], [50, 18, 15], [8, 56, 14], [92, 56, 14]];
const SEEDS = [0.3, 1.1, 1.9, 2.8, 3.6, 4.4, 5.3];
const DOTS = [...Array(90)].map((_, i) => [(i * 37.7) % 100, (i * 61.3 + 7) % 100, 0.5 + (i % 5) * 0.28]);
const SPLASH = (() => { let d = ''; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = i % 2 ? 11.5 + ((i * 7) % 5) * 0.6 : 8.7, n = ((i + 1) / 26) * Math.PI * 2, q = (i + 1) % 2 ? 11.5 + (((i + 1) * 7) % 5) * 0.6 : 8.7, x = Math.cos(a) * r, y = Math.sin(a) * r, mx = (x + Math.cos(n) * q) / 2, my = (y + Math.sin(n) * q) / 2; d += i ? `Q${x.toFixed(1)} ${y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}` : `M${mx.toFixed(1)} ${my.toFixed(1)}`; } return d + 'Z'; })();
