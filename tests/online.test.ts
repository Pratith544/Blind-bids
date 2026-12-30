import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error The relay is plain JavaScript.
import relay from '../api/ws.js';
import { Room, type RoomEvents } from '../src/net/room';
import { Local, Remote } from '../src/play/game';
import { cleanMe } from '../src/rules/cast';
import { PAIRS } from '../src/rules/things';

let address = '';
beforeAll(async () => { await new Promise<void>((done) => relay.listen(0, done)); address = `ws://127.0.0.1:${(relay.address() as AddressInfo).port}/api/ws`; });
afterAll(() => { relay.close(); });
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
async function until(what: string, done: () => boolean, most = 6000) { for (let t = 0; t < most; t += 20) { if (done()) return; await wait(20); } throw new Error(`Waited too long for: ${what}`); }

/** One player with everything the App has, but no screen. */
class Player {
  room!: Room; game: Local | Remote | null = null; raw: string[] = []; news: string[] = [];
  constructor(readonly name: string, hosting: boolean, code = '', readonly id = name.toLowerCase().repeat(8).slice(0, 8)) {
    const events: RoomEvents = {
      change() {}, start: () => { this.game = new Remote(this.room); }, told: (m) => { this.raw.push(JSON.stringify(m)); if (this.game instanceof Remote) this.game.told(m); },
      act: (p, m) => { if (this.game instanceof Local) this.game.act(p, m); }, left: (p) => { if (this.game instanceof Local) this.game.left(p); },
      seat: (who, me) => (this.game instanceof Local ? this.game.enter(who, me) : 0), benched: () => { this.game = null; }, inherit: (n) => { this.news.push(n); }, moved() {},
    };
    this.room = new Room(hosting, code, cleanMe({ name }), events, 'relay', address, { id });
  }
  begin() { this.game = new Local(this.room.players, this.room); this.room.begin(); }
  get host() { return (this.game as Local).match; }
  leave() { this.game?.close(); this.room.leave(); }
}
/** Runs the match on quickly, as if time went faster. */
function hurry(p: Player, done: () => boolean) { for (let i = 0; i < 60 * 30 * 20 && !done(); i++) { p.host.step(1 / 30); (p.game as unknown as { gather(): void }).gather(); } }

describe('a hall with friends', () => {
  it('lets guests bid, throw and slip him money, and keeps every secret', async () => {
    const a = new Player('Asha', true); await until('the hall', () => a.room.view().state === 'open');
    const b = new Player('Bala', false, a.room.code), c = new Player('Chitra', false, a.room.code);
    await until('both guests', () => a.room.view().people.length === 3);
    a.begin(); await until('the start', () => b.game?.seen != null && c.game?.seen != null);
    expect(b.game!.seen!.me).toBe(1); expect(b.game!.seen!.seats.slice(0, 3).map((s) => s.name)).toEqual(['Asha', 'Bala', 'Chitra']); expect(b.game!.seen!.seats.filter((s) => s.bot)).toHaveLength(4);

    hurry(a, () => a.host.seen(0).asking); await until('the question', () => b.game!.seen!.asking && c.game!.seen!.asking);
    a.game!.offer(10); b.game!.offer(177); c.game!.offer(176); await until('the offers', () => a.host.seen(1).offer === 177 && a.host.seen(2).offer === 176);
    hurry(a, () => a.host.phase === 'bid'); await until('the whispers', () => b.game!.seen!.whisper !== null && c.game!.seen!.whisper !== null);
    expect(b.game!.seen!.whisper).toMatchObject({ paid: 177 }); expect(c.game!.seen!.whisper).toBe('more');
    expect(c.raw.some((r) => r.includes('177'))).toBe(false);

    a.host.bid(0); const price = a.host.seen(1).next; await until('the price', () => b.game!.seen!.next === price && b.game!.seen!.canBid); b.game!.bid(price); await until('the bid', () => a.host.seen(0).leader === 1 || a.host.seen(0).price > price);
    const words = PAIRS.flatMap((p) => [p.good.name, p.bad.name]); for (const p of [b, c]) expect(p.raw.some((r) => words.some((w) => r.includes(w)))).toBe(false);

    hurry(a, () => a.host.phase === 'end'); await until('the leaderboard', () => b.game!.seen!.results != null); expect(b.game!.seen!.results).toEqual(a.host.seen(1).results);
    [c, b, a].forEach((p) => p.leave());
  }, 30_000);

  it('lets a guest peek, make a face and sell it on, and nobody else hears what it was', async () => {
    const a = new Player('Asif', true); await until('the hall', () => a.room.view().state === 'open');
    const b = new Player('Beena', false, a.room.code), c = new Player('Charu', false, a.room.code); await until('both guests', () => a.room.view().people.length === 3);
    a.begin(); await until('the start', () => b.game?.seen != null && c.game?.seen != null); hurry(a, () => a.host.phase === 'bid');
    const bots = (a.host as unknown as { seats: { bot: boolean; limit: number }[] }).seats, calm = () => { for (const s of bots) if (s.bot) s.limit = 0; };
    calm(); a.host.bid(1); hurry(a, () => a.host.phase === 'peek' && a.host.leader === 1); await until('the peek', () => b.game!.seen!.peek !== null && c.game!.seen!.phase === 'peek');
    const name = b.game!.seen!.peek!.thing.name, lot = b.game!.seen!.lot; expect(c.game!.seen!.peek).toBeNull();
    c.game!.show('laugh'); b.room.act({ what: 'show', face: 'grin' }); await wait(200); expect(a.host.seen(0).face).toBeNull();
    b.game!.show('cry'); await until('the face', () => a.host.seen(0).face === 'cry' && c.game!.seen!.face === 'cry');
    b.game!.resell(lot); await until('the sale', () => a.host.seen(1).selling); hurry(a, () => a.host.phase === 'clue'); await until('the lump to come back', () => c.game!.seen!.again != null);
    expect(c.game!.seen!.again).toMatchObject({ seller: 1, face: 'cry', name: null }); expect(b.game!.seen!.again!.name).toBe(name);
    expect(c.raw.some((r) => r.includes(name))).toBe(false);
    [c, b, a].forEach((p) => p.leave());
  }, 30_000);

  it('puts a bot in for someone who leaves, and gives the place back', async () => {
    const a = new Player('Anil', true); await until('the hall', () => a.room.view().state === 'open'); const b = new Player('Bina', false, a.room.code); await until('a guest', () => a.room.view().people.length === 2);
    a.begin(); await until('the start', () => b.game?.seen != null); hurry(a, () => a.host.phase === 'bid'); b.leave(); await until('the bot', () => a.host.seen(0).seats[1].bot);
    const again = new Player('Bina', false, a.room.code); await until('the place', () => again.game?.seen != null); expect(again.game!.seen!.me).toBe(1); expect(a.host.seen(0).seats[1].bot).toBe(false);
    const late = new Player('Dolly', false, a.room.code); await until('a late guest', () => late.game?.seen != null); expect(late.game!.seen!.seats[late.game!.seen!.me]).toMatchObject({ name: 'Dolly', bot: false });
    [late, again, a].forEach((p) => p.leave());
  }, 30_000);

  it('takes no nonsense from a guest', async () => {
    const a = new Player('Arun', true); await until('the hall', () => a.room.view().state === 'open'); const b = new Player('Bobby', false, a.room.code); await until('a guest', () => a.room.view().people.length === 2);
    a.begin(); await until('the start', () => b.game?.seen != null); hurry(a, () => a.host.phase === 'bid');
    for (const m of [{ what: 'toss', food: 'brick', to: 0 }, { what: 'toss', food: 'egg', to: 99 }, { what: 'toss', food: 'egg', to: 'me' }, { what: 'bid', price: -5 }, { what: 'bid' }, { what: 'offer', amount: '9' }, { what: 'constructor' }, {}]) b.room.act(m);
    await wait(300); a.game!.pump(); expect(a.host.seen(1).seats[1].purse).toBe(500); expect(a.host.seen(1).bowl).toEqual({ tomato: 2, egg: 2, pepper: 1, cake: 1 });
    [b, a].forEach((p) => p.leave());
  }, 30_000);

  it('tells the next guest that the hall is theirs when the host leaves', async () => {
    const a = new Player('Amit', true); await until('the hall', () => a.room.view().state === 'open'); const b = new Player('Bela', false, a.room.code); await until('the list', () => b.room.view().people.length === 2);
    a.leave(); await until('the news', () => b.news.length > 0); expect(b.news[0]).toContain('Amit left'); b.leave();
  }, 30_000);
});
