/** Your name and your table sign, kept in this browser. */
export type Me = { name: string; sign: string };
const KEY = 'blind-bids-me';
export function load(): Me { try { const m = JSON.parse(localStorage.getItem(KEY) ?? '') as Me; return { name: String(m.name).slice(0, 14), sign: String(m.sign).slice(0, 16) }; } catch { return { name: '', sign: 'POOR CHOICES' }; } }
export function save(me: Me) { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* It is only forgotten. */ } }
