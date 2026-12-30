/** Plays thousands of matches with bots only and says who wins. Run it after changing a number: npm run balance */
import { BOTS } from '../src/rules/cast';
import { Match } from '../src/rules/match';

const games = Number(process.argv[2] ?? 1500);
const say = (name: string, value: string) => console.log(name.padEnd(34), value);
for (const [label, nerve] of [['never bids', 0], ['careful', 0.6], ['steady', 0.9], ['brave', 1.2], ['reckless', 1.7]] as const) {
  const wins = Array(7).fill(0); let lots = 0, paid = 0, loss = 0, time = 0, hits = 0, lost = 0, unsold = 0;
  for (let g = 0; g < games; g++) {
    const m = new Match(g * 7919 + 13, [{ who: { id: 'you', name: 'You', sign: '', colour: '', style: { nerve, temper: 1, bribes: 0.5 } }, bot: true }, ...BOTS.map((who) => ({ who, bot: true }))]);
    while (m.phase !== 'end') { m.step(1 / 20); time += 1 / 20; for (const n of m.news(0)) { if (n.what === 'hit') { hits++; if (n.lost) lost++; } if (n.what === 'sold' && n.seat === null) unsold++; } m.clear(); }
    const r = m.seen(0).results!; wins[r[0].seat]++;
    for (const s of r) for (const b of s.bought) { lots++; paid += b.paid; if (b.worth < b.paid) loss++; }
  }
  say(`You play ${label}`, `you win ${(wins[0] / games * 100).toFixed(1)}%  bots ${BOTS.map((b, i) => `${b.id} ${(wins[i + 1] / games * 100).toFixed(0)}%`).join(', ')}`);
  say('', `average price ${(paid / lots).toFixed(0)}, bad buys ${(loss / lots * 100).toFixed(0)}%, unsold ${(unsold / games).toFixed(1)} a match, hits ${(hits / games).toFixed(1)}, lost bids ${(lost / games).toFixed(1)}, ${(time / games / 60).toFixed(1)} minutes`);
}
