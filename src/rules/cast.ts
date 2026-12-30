/** The six bots, in the order they sit, going round from your right. `nerve` is how far they go compared with what they think it is worth. `temper` is how much they throw. */
export type Style = { nerve: number; temper: number; bribes: number; late?: boolean };
export type Bidder = { id: string; name: string; sign: string; colour: string; style: Style };

export const BOTS: Bidder[] = [
  { id: 'dev', name: 'Discount Dev', sign: 'CHAI CAPITAL', colour: '#0a74e0', style: { nerve: 0.6, temper: 1, bribes: 0.05 } },
  { id: 'linda', name: 'Soggy Linda', sign: 'IMPULSE LTD', colour: '#008a63', style: { nerve: 1.15, temper: 1.2, bribes: 0.15 } },
  { id: 'uncle', name: 'Uncle Invoice', sign: 'NO REFUNDS PVT', colour: '#e06a00', style: { nerve: 0.7, temper: 0.6, bribes: 0.25 } },
  { id: 'steve', name: 'Silent Steve', sign: 'LAST MINUTE INC', colour: '#1d4a86', style: { nerve: 0.95, temper: 0.5, bribes: 0.1, late: true } },
  { id: 'rita', name: 'Refund Rita', sign: 'REGRET & CO', colour: '#7b2ff7', style: { nerve: 0.8, temper: 1.8, bribes: 0.1 } },
  { id: 'mo', name: 'Moneybag Mo', sign: 'OVERBID BROS', colour: '#d42a80', style: { nerve: 1.45, temper: 0.8, bribes: 0.35 } },
];
export const YOU = { colour: '#d62f27', name: 'You', sign: 'POOR CHOICES' };
