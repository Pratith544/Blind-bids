import { describe, expect, it } from 'vitest';
import { BOTS, YOU, type Bidder } from '../src/rules/cast';
import { HOST, Match, type News } from '../src/rules/match';
import { RULES } from '../src/rules/numbers';
import { PAIRS } from '../src/rules/things';

const you: Bidder = { id: 'you', ...YOU, style: { nerve: 0, temper: 0, bribes: 0 } };
const table = (youAreBot = false) => [{ who: you, bot: youAreBot }, ...BOTS.map((who) => ({ who, bot: true }))];
const DT = 1 / 30;
function until(match: Match, done: (m: Match) => boolean, most = 60 * 30 * 20) { for (let i = 0; i < most && !done(match); i++) match.step(DT); expect(done(match)).toBe(true); }
function play(seed: number, each?: (m: Match) => void) { const m = new Match(seed, table()); for (let i = 0; i < 60 * 30 * 20 && m.phase !== 'end'; i++) { m.step(DT); each?.(m); } expect(m.phase).toBe('end'); return m; }

describe('a match', () => {
  it('always finishes, and nobody spends more than they have', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const results = play(seed).seen(0).results!;
      expect(results).toHaveLength(7);
      for (const r of results) {
        expect(r.purse).toBeGreaterThanOrEqual(0);
        const fines = RULES.purse - r.purse - r.bribes - r.bought.reduce((s, b) => s + b.paid, 0);
        expect(fines).toBe(0);
        expect(r.total).toBe(r.purse + r.bought.reduce((s, b) => s + b.worth, 0));
      }
      expect(results.map((r) => r.total)).toEqual(results.map((r) => r.total).sort((a, b) => b - a));
    }
  });
  it('is the same again with the same seed', () => { expect(play(7).seen(0).results).toEqual(play(7).seen(0).results); });
  it('takes 5 to 11 minutes', () => {
    for (let seed = 1; seed <= 20; seed++) { let t = 0; play(seed, () => { t += DT; }); expect(t / 60).toBeGreaterThan(5); expect(t / 60).toBeLessThan(11); }
  });
});

describe('secrets', () => {
  const words = PAIRS.flatMap((p) => [p.good.name, p.bad.name]);
  it('never tells anyone what is under the cloth before the end', () => {
    for (let seed = 1; seed <= 15; seed++) play(seed, (m) => {
      if (m.phase === 'end') return;
      const told = JSON.stringify([m.seen(0), m.news(0)]);
      if (words.some((w) => told.includes(w))) throw new Error('A secret got out: ' + told);
      m.clear();
    });
  });
  it('keeps a whisper for the one who paid', () => {
    const m = new Match(3, table()); until(m, (x) => x.phase === 'clue'); expect(m.offer(0, 30)).toBe(true); expect(m.offer(0, 40)).toBe(false);
    until(m, (x) => x.phase === 'bid');
    expect(m.news(0).some((n) => n.what === 'whisper')).toBe(true);
    expect(m.news(1).some((n) => n.what === 'whisper' && n.only === 0)).toBe(false);
    expect(m.seen(1).whisper).toBeNull();
  });
  it('tells the truth to the highest bribe and a lie to the others', () => {
    const quiet = [0, 1, 2].map((i) => ({ who: { ...you, id: `p${i}` }, bot: false }));
    for (let seed = 1; seed < 30; seed++) {
      const m = new Match(seed, quiet); until(m, (x) => x.phase === 'clue'); m.offer(0, 20); m.offer(1, 40);
      until(m, (x) => x.phase === 'bid'); const low = m.seen(0).whisper!, top = m.seen(1).whisper!;
      expect(low.high).toBe(!top.high); expect(m.seen(2).whisper).toBeNull();
      m.bid(2); until(m, (x) => x.phase === 'end');
      const lot = m.seen(0).results!.find((r) => r.seat === 2)!.bought[0], pair = PAIRS.find((p) => p.shape === lot.shape)!;
      expect(lot.thing.id === pair.good.id).toBe(top.high);
    }
  });
});

describe('food', () => {
  const three = [0, 1, 2].map((i) => ({ who: { ...you, id: `p${i}` }, bot: false }));
  const bidding = () => { const m = new Match(5, three); until(m, (x) => x.phase === 'bid'); return m; };
  const fly = (m: Match) => { m.clear(); for (let i = 0; i < 60; i++) m.step(DT); return m.news(0); };
  it('makes the leader lose the bid, and the one before leads again', () => {
    const m = bidding(); m.bid(0); m.bid(1); m.bid(0); expect(m.price).toBe(40);
    expect(m.toss(0, 'egg', 1)).toBe(false); // the leader has a paddle in that hand
    expect(m.toss(2, 'tomato', 0)).toBe(true);
    const hit = fly(m).find((n): n is Extract<News, { what: 'hit' }> => n.what === 'hit')!;
    expect(hit.lost).toBe(true); expect(m.leader).toBe(1); expect(m.price).toBe(30); expect(m.bid(0)).toBe(false);
  });
  it('can cost each player a bid only once per lot', () => {
    const m = bidding(); m.bid(1); m.bid(0); m.toss(2, 'tomato', 0); fly(m); for (let i = 0; i < 65; i++) m.step(DT);
    if (m.phase === 'bid') { expect(m.bid(0)).toBe(true); m.toss(2, 'tomato', 0); for (let i = 0; i < 32; i++) m.step(DT); expect(m.leader).toBe(0); }
  });
  it('misses someone who ducks in time', () => {
    const m = bidding(); m.bid(0); m.toss(2, 'tomato', 0); for (let i = 0; i < 12; i++) m.step(DT); expect(m.duck(0)).toBe(true); expect(m.duck(0)).toBe(false);
    expect(fly(m).some((n) => n.what === 'dodge')).toBe(true); expect(m.leader).toBe(0);
  });
  it('gets you a fine for hitting Mr Gavelwala', () => { const m = bidding(); m.toss(2, 'egg', HOST); fly(m); expect(m.seen(2).seats[2].purse).toBe(RULES.purse - RULES.fine); });
});

describe('goggles', () => {
  it('go to whoever grabs them first, and show the thing only to them', () => {
    const three = [0, 1, 2].map((i) => ({ who: { ...you, id: `p${i}` }, bot: false }));
    const m = new Match(9, three); until(m, (x) => x.phase === 'goggles'); expect(m.grab(1)).toBe(false);
    for (let i = 0; i < 45; i++) m.step(DT); expect(m.grab(1)).toBe(true); expect(m.grab(2)).toBe(false);
    until(m, (x) => x.phase === 'bid'); expect(m.look(2)).toBe(false); expect(m.look(1)).toBe(true);
    expect(m.seen(1).thing).not.toBeNull(); expect(m.seen(0).thing).toBeNull(); expect(m.seen(0).seats[1].looking).toBe(true);
    for (let i = 0; i < 100; i++) m.step(DT); expect(m.seen(1).thing).toBeNull();
  });
});
