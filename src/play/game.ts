import { seatAll, type Me } from '../rules/cast';
import { FACES, HOST, Match, type Face, type News, type Seen } from '../rules/match';
import { FOODS, RULES, type Food } from '../rules/numbers';
import type { Room } from '../net/room';

/** What the screen talks to. It is the same whether the match runs here or on the computer of a friend. */
export interface Game {
  /** What you may know right now, or null until the host has said something. */
  readonly seen: Seen | null;
  /** Lets time pass. Call it as often as you like. */
  pump(): void;
  /** What has happened since the last time you asked. */
  take(): News[];
  bid(price: number): void;
  offer(amount: number): void;
  toss(food: Food, to: number | null): void;
  duck(): void;
  grab(): void;
  look(): void;
  show(face: Face): void;
  resell(lot: number): void;
  close(): void;
}

const STEP = 1 / 30;
/** How often guests hear how things are, in seconds. When something happens, they hear it at once. */
const OFTEN = 0.15;
/** Every message repeats what happened in the last moments, in case one got lost while a connection changed. */
const REPEAT = 2500;

/** The match itself, for playing alone and for the host of a hall. */
export class Local implements Game {
  readonly match: Match;
  private queue: News[] = [];
  private last = performance.now();
  private owed = 0;
  private logs = new Map<number, { n: number; at: number; news: News }[]>();
  private n = 0;
  private told = 0;
  private clock?: ReturnType<typeof setInterval>;

  constructor(people: { id: string; me: Me }[], private room: Room | null = null) {
    const cast = seatAll(people.map((p) => p.me), RULES.seats);
    this.match = new Match(crypto.getRandomValues(new Uint32Array(1))[0] % 2 ** 31, cast.map((c, i) => ({ ...c, person: people[i]?.id ?? '' })));
    // A host who looks at another app must not stop the auction for everyone.
    if (room) this.clock = setInterval(() => this.pump(), 250);
  }
  get seen() { return this.match.seen(0); }

  pump() {
    const now = performance.now(); this.owed += Math.min(this.room ? 3 : 0.1, (now - this.last) / 1000); this.last = now;
    let fresh = false;
    while (this.owed >= STEP) { this.owed -= STEP; this.match.step(STEP); fresh = this.gather() || fresh; }
    if (this.room && (fresh || now - this.told > OFTEN * 1000)) this.tellGuests(now);
  }
  private gather() {
    this.queue.push(...this.match.news(0)); let any = false;
    if (this.room) { const at = performance.now(); for (const place of this.room.places) { const news = this.match.news(place); if (!news.length) continue; any = true; const log = this.logs.get(place) ?? []; this.logs.set(place, log); for (const x of news) log.push({ n: ++this.n, at, news: x }); } }
    this.match.clear();
    return any;
  }
  private tellGuests(now: number) {
    this.told = now;
    for (const place of this.room!.places) { const log = (this.logs.get(place) ?? []).filter((x) => now - x.at < REPEAT); this.logs.set(place, log); this.room!.tell(place, { seen: this.match.seen(place), news: log.map((x) => [x.n, x.news]) }); }
  }
  take() { return this.queue.splice(0); }

  bid(price: number) { this.match.bid(0, price); }
  offer(amount: number) { this.match.offer(0, amount); }
  toss(food: Food, to: number | null) { this.match.toss(0, food, to); }
  duck() { this.match.duck(0); }
  grab() { this.match.grab(0); }
  look() { this.match.look(0); }
  show(face: Face) { this.match.show(0, face); }
  resell(lot: number) { this.match.resell(0, lot); }
  close() { clearInterval(this.clock); }

  /** Host: a guest wants something. It comes from another computer, so nothing in it can be taken for granted. */
  act(place: number, m: Record<string, unknown>) {
    if (m.what === 'bid' && typeof m.price === 'number') this.match.bid(place, m.price);
    if (m.what === 'offer' && typeof m.amount === 'number') this.match.offer(place, m.amount);
    if (m.what === 'toss' && FOODS.includes(m.food as Food)) { const to = m.to; if (to === null || to === HOST || (Number.isInteger(to) && (to as number) >= 0 && (to as number) < RULES.seats)) this.match.toss(place, m.food as Food, to as number | null); }
    if (m.what === 'duck') this.match.duck(place);
    if (m.what === 'grab') this.match.grab(place);
    if (m.what === 'look') this.match.look(place);
    if (m.what === 'show' && FACES.includes(m.face as Face)) this.match.show(place, m.face as Face);
    if (m.what === 'resell' && typeof m.lot === 'number') this.match.resell(place, m.lot);
  }
  /** Host: someone left, or someone came in while the match was on. */
  left(place: number) { this.match.leave(place); this.logs.delete(place); }
  enter(id: string, me: Me) { const seat = this.match.enter(id, me); this.logs.delete(seat); return Math.max(0, seat); }
}

/** A match that runs on the computer of the host. */
export class Remote implements Game {
  seen: Seen | null = null;
  private queue: News[] = [];
  private heard = -1;
  private last = performance.now();
  constructor(private room: Room) {}

  /** Something came from the host. */
  told(m: Record<string, unknown>) {
    const seen = m.seen as Seen | undefined, news = m.news as [number, News][] | undefined;
    if (!seen || typeof seen !== 'object' || !Array.isArray(seen.seats) || seen.seats.length !== RULES.seats || !Array.isArray(news) || !Number.isInteger(seen.me)) return;
    const first = this.seen === null; this.seen = seen;
    for (const [n, x] of news) { if (n <= this.heard) continue; this.heard = n; if (!first && x && typeof x === 'object') this.queue.push(x); }
  }
  /** Between two messages, the clocks run on here, so that nothing moves in jumps. */
  pump() {
    const now = performance.now(), dt = Math.min(1, (now - this.last) / 1000), s = this.seen; this.last = now; if (!s) return;
    const down = (v: number) => Math.max(0, v - dt); this.seen = { ...s, left: down(s.left), cough: down(s.cough), dizzy: down(s.dizzy), rest: down(s.rest), looking: down(s.looking) };
  }
  take() { return this.queue.splice(0); }
  bid(price: number) { this.room.act({ what: 'bid', price }); }
  offer(amount: number) { this.room.act({ what: 'offer', amount }); if (this.seen) this.seen = { ...this.seen, offer: amount }; }
  toss(food: Food, to: number | null) { this.room.act({ what: 'toss', food, to }); }
  duck() { this.room.act({ what: 'duck' }); }
  grab() { this.room.act({ what: 'grab' }); }
  look() { this.room.act({ what: 'look' }); }
  show(face: Face) { this.room.act({ what: 'show', face }); if (this.seen) this.seen = { ...this.seen, face }; }
  resell(lot: number) { this.room.act({ what: 'resell', lot }); if (this.seen) this.seen = { ...this.seen, canSell: false, selling: true }; }
  close() { /* The room stays open for the next match. */ }
}
