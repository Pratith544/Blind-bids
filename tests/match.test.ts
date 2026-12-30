import { describe, expect, it } from 'vitest';
import { cleanMe, LOOKS, seatAll, type Bidder } from '../src/rules/cast';
import { HOST, Match, type News } from '../src/rules/match';
import { RULES } from '../src/rules/numbers';
import { PAIRS } from '../src/rules/things';

const you: Bidder = { id: 'you', name: 'You', sign: 'POOR CHOICES', colour: '#d62f27', style: { nerve: 0, temper: 0, bribes: 0 } };
const table = () => seatAll([cleanMe({ name: 'You' })], RULES.seats);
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
        const fines = RULES.purse - r.purse - r.bribes - r.bought.reduce((s, b) => s + b.paid, 0) - r.sold.reduce((s, b) => s + b.paid - b.got, 0);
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
});

describe('slipping him money', () => {
  const quiet = [0, 1, 2, 3].map((i) => ({ who: { ...you, id: `p${i}` }, bot: false }));
  /** A match that has come to a lot in which he asks, with the number of lots before it. */
  const asked = (seed: number) => { const m = new Match(seed, quiet); until(m, (x) => x.seen(0).asking); return m; };
  it('happens in some lots only, and not always in the same ones', () => {
    const all = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) { const lots = new Set<number>(); play(seed, (m) => { if (m.seen(0).asking) lots.add(m.lot); }); expect(lots.size).toBeGreaterThanOrEqual(RULES.asks.least); expect(lots.size).toBeLessThanOrEqual(RULES.asks.most); all.add([...lots].join()); }
    expect(all.size).toBeGreaterThan(15);
  });
  it('takes only the highest offer, and tells only that person the truth', () => {
    for (let seed = 1; seed < 30; seed++) {
      const m = asked(seed); expect(m.offer(0, 21)).toBe(true); expect(m.offer(1, 47)).toBe(true); expect(m.offer(2, 46)).toBe(true); expect(m.offer(1, 90)).toBe(false);
      until(m, (x) => x.phase === 'bid');
      expect(m.seen(0).seats.map((s) => s.purse)).toEqual([500, 453, 500, 500]);
      expect(m.seen(0).whisper).toBe('more'); expect(m.seen(2).whisper).toBe('more'); expect(m.seen(3).whisper).toBeNull();
      const told = m.seen(1).whisper; if (told === null || told === 'more') throw new Error('The highest offer heard nothing.'); expect(told.paid).toBe(47);
      expect(m.news(0).filter((n) => n.what === 'whisper')).toEqual([{ what: 'whisper', only: 0, told: null }]);
      const lot = m.lot; m.bid(3); until(m, (x) => x.phase === 'end');
      const got = m.seen(0).results!.find((r) => r.seat === 3)!.bought.find((b) => b.lot === lot)!, pair = PAIRS.find((p) => p.shape === got.shape)!;
      expect(got.thing.id === pair.good.id).toBe(told.high);
    }
  });
  it('does not say who offered how much', () => { const m = asked(4); m.offer(0, 33); expect(JSON.stringify([m.seen(1), m.news(1)])).not.toContain('33'); });
  it('refuses strange amounts', () => { const m = asked(2); for (const n of [-5, 1, 2.5, 501, NaN, Infinity]) expect(m.offer(0, n)).toBe(false); expect(m.offer(0, 500)).toBe(true); });
  it('goes to the first of two equal offers', () => { const m = asked(6); m.offer(2, 40); m.offer(1, 40); until(m, (x) => x.phase === 'bid'); expect(m.seen(2).whisper).not.toBe('more'); expect(m.seen(1).whisper).toBe('more'); });
  it('waits for nobody once everyone has decided', () => { const m = asked(8); for (let i = 0; i < 4; i++) m.offer(i, 0); for (let i = 0; i < 60; i++) m.step(DT); expect(m.phase).toBe('bid'); expect(m.seen(0).whisper).toBeNull(); });
});

describe('friends', () => {
  it('get a body and a name of their own', () => {
    for (let n = 1; n <= 7; n++) for (const look of LOOKS) { const all = seatAll([...Array(n)].map(() => cleanMe({ name: 'Sam', look })), 7); expect(all).toHaveLength(7); expect(new Set(all.map((a) => a.who.id)).size).toBe(7); expect(new Set(all.map((a) => a.who.name)).size).toBe(7); expect(all.filter((a) => !a.bot)).toHaveLength(n); }
  });
  it('leave a bot behind, and get their own things back', () => {
    const m = new Match(3, seatAll([cleanMe({ name: 'A' }), cleanMe({ name: 'B' })], 7).map((c, i) => ({ ...c, person: ['a', 'b'][i] ?? '' })));
    until(m, (x) => x.phase === 'bid'); m.leave(1); expect(m.seen(0).seats[1]).toMatchObject({ name: 'B', bot: true });
    expect(m.enter('c', cleanMe({ name: 'C' }))).toBe(2); expect(m.enter('b', cleanMe({ name: 'B' }))).toBe(1); expect(m.seen(1).seats[1]).toMatchObject({ name: 'B', bot: false });
  });
  it('never pay more than the price they saw', () => { const m = new Match(5, table()); until(m, (x) => x.phase === 'bid' && x.leader !== null && x.leader !== 0); const seen = m.seen(0).next; m.clear(); expect(m.bid(0, seen - 10)).toBe(false); expect(m.news(0)).toContainEqual({ what: 'late', only: 0 }); expect(m.news(1).some((n) => n.what === 'late')).toBe(false); expect(m.bid(0, seen)).toBe(true); });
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

describe('the peek', () => {
  const four = [0, 1, 2, 3].map((i) => ({ who: { ...you, id: `p${i}` }, bot: false }));
  /** Seat 1 has just bought something and is looking at it. */
  const looking = (seed: number) => { const m = new Match(seed, four); until(m, (x) => x.phase === 'bid'); m.bid(1); until(m, (x) => x.phase === 'sold'); expect(m.seen(1).mine).toEqual([]); until(m, (x) => x.phase === 'peek'); return m; };
  it('shows the thing to the buyer and to nobody else', () => {
    const m = looking(3), name = m.seen(1).peek!.thing.name; expect(m.seen(1).mine[0].name).toBe(name); m.show(1, 'cry');
    for (const i of [0, 2, 3]) { expect(m.seen(i).peek).toBeNull(); expect(JSON.stringify([m.seen(i), m.news(i)])).not.toContain(name); }
    expect(m.seen(0).face).toBe('cry');
  });
  it('lets only the buyer make a face, and only one', () => { const m = looking(4); expect(m.show(0, 'laugh')).toBe(false); expect(m.show(1, 'grin' as never)).toBe(false); expect(m.show(1, 'laugh')).toBe(true); expect(m.show(1, 'cry')).toBe(false); });
  it('goes on with a blank face when someone cannot decide', () => { const m = looking(5); until(m, (x) => x.phase !== 'peek', 30 * 12); expect(m.seen(1).mine[0].face).toBe('blank'); });
  it('does not happen when nobody bought the lump', () => { const m = new Match(6, four); until(m, (x) => x.phase === 'sold'); until(m, (x) => x.phase !== 'sold'); expect(m.phase).toBe('roll'); });

  it('comes before selling it on: the buyer pays the seller, and everyone sees the old face but not the thing', () => {
    const m = looking(7), name = m.seen(1).peek!.thing.name, first = m.seen(1).mine[0]; m.show(1, 'laugh');
    expect(m.resell(1, 99)).toBe(false); expect(m.resell(0, 1)).toBe(false); expect(m.resell(1, first.lot)).toBe(true); expect(m.resell(1, first.lot)).toBe(false);
    until(m, (x) => x.phase === 'clue'); expect(m.lot).toBe(1); expect(m.seen(0).again).toEqual({ seller: 1, lot: 1, paid: first.paid, face: 'laugh', place: 0, name: null }); expect(m.seen(1).again!.name).toBe(name); expect(m.seen(0).clue).not.toBe(''); expect(m.seen(0).asking).toBe(false);
    for (const i of [0, 2, 3]) expect(JSON.stringify([m.seen(i), m.news(i)])).not.toContain(name);
    until(m, (x) => x.phase === 'bid'); expect(m.bid(1)).toBe(false); m.bid(0); m.bid(2); until(m, (x) => x.phase === 'peek');
    expect(m.seen(2).peek!.thing.name).toBe(name); expect(m.seen(0).seats.map((s) => s.purse)).toEqual([500, 500 - first.paid + 30, 470, 500]); expect(m.seen(1).mine).toEqual([]); expect(m.seen(1).canSell).toBe(false);
    until(m, (x) => x.phase === 'roll'); expect(m.lot).toBe(2); expect(m.seen(0).again).toBeNull();
    until(m, (x) => x.phase === 'end', 60 * 30 * 20); const r = m.seen(0).results!; expect(r.find((x) => x.seat === 1)!.sold[0]).toMatchObject({ got: 30, to: 2, paid: first.paid, face: 'laugh' });
  });
  it('gives it back when nobody wants it', () => { const m = looking(8); m.show(1, 'cry'); m.resell(1, 1); until(m, (x) => x.phase === 'bid'); until(m, (x) => x.phase === 'roll' && x.lot === 2); expect(m.seen(1).mine).toHaveLength(1); expect(m.seen(1).seats[1].purse).toBe(480); });
  it('still sells something on after the last lot', () => {
    const m = new Match(9, four); until(m, (x) => x.lot === RULES.lots && x.phase === 'bid'); m.bid(3); until(m, (x) => x.phase === 'peek'); expect(m.resell(3, RULES.lots)).toBe(true);
    until(m, (x) => x.phase === 'bid'); expect(m.seen(0).again?.seller).toBe(3); until(m, (x) => x.phase === 'end');
  });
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
  it('leave a person time to reach for them before any bot does', () => {
    for (let seed = 1; seed < 60; seed++) {
      const m = new Match(seed, table()); until(m, (x) => x.phase === 'goggles');
      for (let t = 0; t < 4.3; t += DT) m.step(DT);
      expect(m.seen(0).flying).toBe(true); expect(m.grab(0)).toBe(true); expect(m.seen(0).goggles).toBe(1);
    }
  });
});
