import { cleanMe, LOOKS, type Me } from '../rules/cast';

/** Your name, your table sign and the body you chose, kept in this browser. */
const KEY = 'blind-bids-me';
const NAMES = ['Lucky', 'Broke', 'Fancy', 'Sneaky', 'Hasty', 'Royal'], ENDS = ['Bidder', 'Paddle', 'Wallet', 'Guest', 'Purse'];
const pick = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];
export function load(): Me {
  try { const m = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Me> | null; if (m) return { ...cleanMe(m), name: String(m.name ?? '').slice(0, 14) }; } catch { /* A private window. */ }
  return { name: `${pick(NAMES)} ${pick(ENDS)}`, sign: 'POOR CHOICES', look: LOOKS[0] };
}
export function save(me: Me) { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* It is only forgotten. */ } }
