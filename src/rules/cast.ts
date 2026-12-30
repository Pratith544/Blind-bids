/** The six bots, in the order they sit, going round from your right. `nerve` is how far they go compared with what they think it is worth. `temper` is how much they throw.
 * `bribes` is how often they offer something when Mr Gavelwala asks.
 *
 * `tell` is the face they nearly always make after a peek, and whoever plays often can learn it: the truth, a lie, or the same face every time. */
export type Tell = 'true' | 'lie' | 'laugh' | 'cry' | 'blank';
export type Style = { nerve: number; temper: number; bribes: number; late?: boolean; tell?: Tell };
export type Bidder = { id: string; name: string; sign: string; colour: string; style: Style };

export const BOTS: Bidder[] = [
  { id: 'dev', name: 'Discount Dev', sign: 'CHAI CAPITAL', colour: '#0a74e0', style: { nerve: 0.6, temper: 1, bribes: 0.35, tell: 'lie' } },
  { id: 'linda', name: 'Soggy Linda', sign: 'IMPULSE LTD', colour: '#008a63', style: { nerve: 1.15, temper: 1.2, bribes: 0.6, tell: 'cry' } },
  { id: 'uncle', name: 'Uncle Invoice', sign: 'NO REFUNDS PVT', colour: '#e06a00', style: { nerve: 0.7, temper: 0.6, bribes: 0.7, tell: 'true' } },
  { id: 'steve', name: 'Silent Steve', sign: 'LAST MINUTE INC', colour: '#1d4a86', style: { nerve: 0.95, temper: 0.5, bribes: 0.5, late: true, tell: 'blank' } },
  { id: 'rita', name: 'Refund Rita', sign: 'REGRET & CO', colour: '#7b2ff7', style: { nerve: 0.8, temper: 1.8, bribes: 0.45, tell: 'true' } },
  { id: 'mo', name: 'Moneybag Mo', sign: 'OVERBID BROS', colour: '#d42a80', style: { nerve: 1.45, temper: 0.8, bribes: 0.85, tell: 'laugh' } },
];
/** Sits in only when friends have taken so many bodies that the six above are not enough. */
const SPARE: Bidder = { id: 'you', name: 'Borrowed Bunty', sign: 'EMI EMPIRE', colour: '#d62f27', style: { nerve: 0.85, temper: 1, bribes: 0.5 } };

/** A person at a table. `look` is whose body they have, and the body decides the colour. */
export type Me = { name: string; sign: string; look: string };
export const LOOKS = ['you', ...BOTS.map((b) => b.id)];
export const colourOf = (look: string) => [...BOTS, SPARE].find((b) => b.id === look)?.colour ?? SPARE.colour;
const CALM: Style = { nerve: 0.85, temper: 0.8, bribes: 0.5 };

/** Names come from other people's computers, so keep them short and on one line. */
export function clean(text: unknown, most: number) {
  const one = String(text ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  return [...one].slice(0, most).join('').trim();
}
export const cleanMe = (m: Partial<Record<keyof Me, unknown>> | null | undefined): Me => ({
  name: clean(m?.name, 14) || 'Guest', sign: clean(m?.sign, 16).toUpperCase() || 'POOR CHOICES', look: LOOKS.includes(String(m?.look)) ? String(m!.look) : 'you',
});

/** The people first, each with a body and a name of their own, and then bots until every table is taken. */
export function seatAll(people: Me[], seats: number): { who: Bidder; bot: boolean }[] {
  const used = new Set<string>(), names = new Set<string>(), all: { who: Bidder; bot: boolean }[] = [];
  for (const p of people.slice(0, seats)) {
    const look = used.has(p.look) ? LOOKS.find((l) => !used.has(l))! : p.look; used.add(look);
    let name = p.name; for (let n = 2; names.has(name); n++) name = `${p.name} ${n}`; names.add(name);
    all.push({ who: { id: look, name, sign: p.sign, colour: colourOf(look), style: CALM }, bot: false });
  }
  for (const b of [...BOTS, SPARE]) if (all.length < seats && !used.has(b.id)) { used.add(b.id); all.push({ who: b, bot: true }); }
  return all;
}
