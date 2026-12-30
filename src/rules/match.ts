import type { Bidder } from './cast';
import { Chance } from './chance';
import { FOODS, RULES, type Food } from './numbers';
import { PAIRS, type Pair, type Thing } from './things';

export type Phase = 'intro' | 'roll' | 'clue' | 'bid' | 'sold' | 'goggles' | 'end';
export type Bought = { thing: Thing; worth: number; paid: number; shape: string; lot: number };
/** Mr Gavelwala can be hit too, and he does not like it. */
export const HOST = -1;

/** What happened. An event with `only` is a secret for that seat, and nobody else may be told. */
export type News =
  | { what: 'phase'; phase: Phase; lot: number }
  | { what: 'bid'; seat: number; price: number }
  | { what: 'count'; count: number }
  | { what: 'sold'; seat: number | null; price: number }
  | { what: 'bribe'; seat: number }
  | { what: 'whisper'; only: number; high: boolean; about: number }
  | { what: 'throw'; from: number; to: number | null; food: Food; flight: number; key: number }
  | { what: 'hit'; from: number; to: number; food: Food; lost: boolean; key: number }
  | { what: 'dodge'; from: number; to: number; food: Food; key: number }
  | { what: 'fine'; seat: number }
  | { what: 'duck'; seat: number }
  | { what: 'caught'; seat: number | null }
  | { what: 'look'; seat: number }
  | { what: 'refill' };

type Seat = {
  who: Bidder; bot: boolean; purse: number; bought: Bought[]; bowl: Record<Food, number>;
  cough: number; dizzy: number; duck: number; rest: number; goggles: number; looking: number; knocked: boolean;
  bribe: number; clue: string; whisper: { high: boolean; about: number } | null;
  /** Only for bots: the most they will pay, and how long until they do something. */
  limit: number; wait: number; belief: number; tail: boolean;
};
type Lot = { pair: Pair; good: boolean; thing: Thing; worth: number; twin: number };
type Flying = { from: number; to: number | null; food: Food; left: number; key: number };

/** What one player is allowed to know. The screen is drawn from this and from nothing else. */
export type Seen = {
  me: number; phase: Phase; left: number; lot: number; lots: number; shape: string;
  price: number; next: number; leader: number | null; count: number;
  seats: { name: string; sign: string; colour: string; bot: boolean; purse: number; coughing: boolean; ducking: boolean; looking: boolean; goggles: boolean; items: number }[];
  clue: string; bribe: number; whisper: { high: boolean; about: number } | null;
  bowl: Record<Food, number>; cough: number; dizzy: number; rest: number; goggles: number; looking: number; ducking: boolean; knocked: boolean;
  canBid: boolean; canThrow: boolean; canDuck: boolean; canLook: boolean; flying: boolean;
  /** Only while your goggles are working. */
  thing: Thing | null;
  /** Only after the last lot. */
  results: { seat: number; worth: number; purse: number; total: number; bought: Bought[]; bribes: number }[] | null;
};

const fresh = (): Record<Food, number> => ({ ...RULES.bowl });

/**
 * One match. It knows every secret, so it runs only on the host. Everything a player sees comes out of `seen` and `news`,
 * which leave out what that player has not earned.
 */
export class Match {
  phase: Phase = 'intro';
  lot = 0;
  price = 0;
  leader: number | null = null;
  count = 0;
  private left: number = RULES.time.intro;
  private lots: Lot[] = [];
  private seats: Seat[];
  private bids: { seat: number; price: number }[] = [];
  private quiet = 0;
  private bidding = 0;
  private air: Flying[] = [];
  private key = 0;
  private inbox: News[] = [];
  private grabs: { seat: number; at: number }[] = [];
  private taken = false;
  private paidBribes: number[];
  private chance: Chance;

  constructor(seed: number, people: { who: Bidder; bot: boolean }[]) {
    const chance = this.chance = new Chance(seed);
    this.seats = people.map(({ who, bot }) => ({
      who, bot, purse: RULES.purse, bought: [], bowl: fresh(), cough: 0, dizzy: 0, duck: 0, rest: 0, goggles: 0, looking: 0, knocked: false,
      bribe: 0, clue: '', whisper: null, limit: 0, wait: 0, belief: 0.5, tail: false,
    }));
    this.paidBribes = people.map(() => 0);
    this.lots = chance.shuffle(PAIRS).slice(0, RULES.lots).map((pair) => {
      const good = chance.is(0.5), move = (worth: number) => Math.round(worth * chance.between(1 - RULES.wobble, 1 + RULES.wobble) / 5) * 5;
      const [thing, other] = good ? [pair.good, pair.bad] : [pair.bad, pair.good];
      return { pair, good, thing, worth: move(thing.worth), twin: move(other.worth) };
    });
  }

  // ---- what players may do ----

  bid(seat: number) {
    const s = this.seats[seat];
    if (!this.mayBid(seat)) return false;
    this.price = this.next(); this.leader = seat; this.count = 0; this.quiet = 0;
    this.bids.push({ seat, price: this.price });
    this.tell({ what: 'bid', seat, price: this.price });
    // Someone who has just looked through goggles and still bids makes the others wonder.
    if (s.tail) for (const [i, o] of this.seats.entries()) if (o.bot && i !== seat) o.limit = Math.min(o.purse, o.limit * 1.06);
    return true;
  }

  offer(seat: number, amount: number) {
    const s = this.seats[seat];
    if (this.phase !== 'clue' || s.bribe || !(RULES.bribes as readonly number[]).includes(amount) || amount > s.purse) return false;
    s.bribe = amount; s.purse -= amount; this.paidBribes[seat] += amount;
    this.tell({ what: 'bribe', seat });
    return true;
  }

  /** `to` is a seat, HOST, or null for a throw at nobody. */
  toss(seat: number, food: Food, to: number | null) {
    const s = this.seats[seat];
    if (!this.mayThrow(seat) || s.bowl[food] < 1 || to === seat) return false;
    s.bowl[food]--;
    const flight = RULES.food[food].flight, key = ++this.key;
    this.air.push({ from: seat, to, food, left: flight, key });
    this.tell({ what: 'throw', from: seat, to, food, flight, key });
    const target = to === null || to === HOST ? null : this.seats[to];
    // A bot sees it coming now and then. A cake is slow, so it is easier to dodge.
    if (target?.bot && target.rest <= 0 && this.chance.is(food === 'cake' ? 0.5 : 0.25)) target.duck = flight + 0.2;
    if (target?.bot && target.duck > 0) { target.rest = RULES.duck.rest; this.tell({ what: 'duck', seat: to! }); }
    return true;
  }

  duck(seat: number) {
    const s = this.seats[seat];
    if (s.rest > 0 || s.duck > 0) return false;
    s.duck = RULES.duck.lasts; s.rest = RULES.duck.lasts + RULES.duck.rest;
    this.tell({ what: 'duck', seat });
    return true;
  }

  grab(seat: number) {
    if (this.phase !== 'goggles' || this.taken) return false;
    const at = RULES.time.goggles - this.left;
    if (at < RULES.grab.from || at > RULES.grab.to) return false;
    this.taken = true; this.seats[seat].goggles++;
    this.tell({ what: 'caught', seat });
    return true;
  }

  look(seat: number) {
    const s = this.seats[seat];
    if (!this.mayLook(seat)) return false;
    s.goggles--; s.looking = RULES.look; s.tail = true;
    this.tell({ what: 'look', seat });
    return true;
  }

  // ---- time ----

  step(dt: number) {
    if (this.phase === 'end') return;
    this.left -= dt;
    for (const s of this.seats) {
      s.cough = Math.max(0, s.cough - dt); s.dizzy = Math.max(0, s.dizzy - dt); s.duck = Math.max(0, s.duck - dt);
      s.rest = Math.max(0, s.rest - dt); s.looking = Math.max(0, s.looking - dt);
    }
    for (const f of [...this.air]) { f.left -= dt; if (f.left <= 0) { this.air.splice(this.air.indexOf(f), 1); this.land(f); } }
    if (this.phase === 'bid') { this.hammer(dt); if (this.phase === 'bid') this.bots(dt); return; }
    if (this.phase === 'goggles' && !this.taken) {
      const at = RULES.time.goggles - this.left, first = this.grabs.find((g) => at >= g.at);
      if (first) this.grab(first.seat);
      else if (at > RULES.grab.to) { this.taken = true; this.tell({ what: 'caught', seat: null }); }
    }
    if (this.left <= 0) this.turn();
  }

  private turn() {
    if (this.phase === 'intro') return this.start(1);
    if (this.phase === 'roll') { this.clues(); return this.go('clue', RULES.time.clue); }
    if (this.phase === 'clue') { this.whispers(); return this.go('bid', 0); }
    if (this.phase === 'sold') {
      if (this.lot === RULES.refill) { for (const s of this.seats) s.bowl = fresh(); this.tell({ what: 'refill' }); }
      if (this.lot >= RULES.lots) return this.go('end', 0);
      if ((RULES.trips as readonly number[]).includes(this.lot)) {
        this.taken = false;
        this.grabs = this.chance.shuffle([...this.seats.keys()].filter((i) => this.seats[i].bot)).slice(0, 3).map((seat) => ({ seat, at: this.chance.between(2.3, 5.4) })).sort((a, b) => a.at - b.at);
        return this.go('goggles', RULES.time.goggles);
      }
    }
    this.start(this.lot + 1);
  }

  private go(phase: Phase, left: number) { this.phase = phase; this.left = left; this.tell({ what: 'phase', phase, lot: this.lot }); }

  private start(lot: number) {
    this.lot = lot; this.price = 0; this.leader = null; this.count = 0; this.bids = []; this.quiet = 0; this.bidding = 0;
    for (const s of this.seats) { s.knocked = false; s.bribe = 0; s.clue = ''; s.whisper = null; s.tail = false; }
    this.go('roll', RULES.time.roll);
  }

  private clues() {
    const { pair, good } = this.now(), chance = this.chance;
    const bags = [chance.shuffle(pair.good.clues), chance.shuffle(pair.bad.clues)];
    let g = 0, b = 0;
    for (const s of chance.shuffle(this.seats)) {
      const honest = chance.is(RULES.honest), hint = honest === good;
      s.clue = hint ? bags[0][g++ % bags[0].length] : bags[1][b++ % bags[1].length];
      s.belief = hint ? RULES.honest : 1 - RULES.honest;
      if (s.bot && s.purse > 150 && chance.is(s.who.style.bribes)) this.offerLater(this.seats.indexOf(s));
    }
  }

  private late: { seat: number; amount: number }[] = [];
  private offerLater(seat: number) { this.late.push({ seat, amount: this.chance.pick(RULES.bribes) }); }

  private whispers() {
    for (const { seat, amount } of this.late.splice(0)) this.offer(seat, amount);
    const { good, worth, twin } = this.now(), top = Math.max(...this.seats.map((s) => s.bribe));
    if (top > 0) {
      const best = this.chance.pick([...this.seats.keys()].filter((i) => this.seats[i].bribe === top));
      for (const [i, s] of this.seats.entries()) {
        if (!s.bribe) continue;
        const truth = i === best, high = truth === good, about = truth ? worth : twin;
        s.whisper = { high, about: high ? Math.floor(about / 50) * 50 : Math.max(50, Math.ceil(about / 50) * 50) };
        s.belief = 0.8 * (high ? 1 : 0) + 0.2 * s.belief;
        this.tell({ what: 'whisper', only: i, ...s.whisper });
      }
    }
    const { pair } = this.now();
    for (const s of this.seats) {
      if (!s.bot) continue;
      if (s.goggles > 0 && this.chance.is(0.45)) { s.goggles--; s.tail = true; s.belief = good ? 1 : 0; this.tell({ what: 'look', seat: this.seats.indexOf(s) }); s.looking = RULES.look; }
      const guess = s.belief * pair.good.worth + (1 - s.belief) * pair.bad.worth;
      s.limit = Math.min(s.purse, Math.max(0, guess * s.who.style.nerve * this.chance.between(0.85, 1.15)));
      s.wait = this.chance.between(0.5, 2.4);
    }
  }

  private hammer(dt: number) {
    this.bidding += dt; this.quiet += dt;
    if (this.leader === null) { if (this.quiet > RULES.hammer.nobody) this.sell(); return; }
    const each = this.bidding > RULES.hammer.patience ? RULES.hammer.quick : RULES.hammer.slow, count = Math.floor(this.quiet / each);
    if (count > this.count) { this.count = count; if (count >= 3) this.sell(); else this.tell({ what: 'count', count }); }
  }

  private sell() {
    const { thing, worth, pair } = this.now(), seat = this.leader;
    if (seat !== null) { const s = this.seats[seat]; s.purse -= this.price; s.bought.push({ thing, worth, paid: this.price, shape: pair.shape, lot: this.lot }); }
    this.count = 3;
    this.tell({ what: 'sold', seat, price: this.price });
    this.go('sold', RULES.time.sold);
  }

  private land({ from, to, food, key }: Flying) {
    if (to === null) return;
    if (to === HOST) { const s = this.seats[from], fine = Math.min(RULES.fine, s.purse); if (this.leader !== from) s.purse -= fine; this.tell({ what: 'hit', from, to, food, lost: false, key }); this.tell({ what: 'fine', seat: from }); return; }
    const s = this.seats[to];
    if (s.duck > 0) return this.tell({ what: 'dodge', from, to, food, key });
    s.cough = Math.max(s.cough, RULES.food[food].cough);
    if (food === 'egg') s.dizzy = RULES.dizzy;
    if (food === 'pepper') for (const i of [to - 1, to + 1]) { const o = this.seats[(i + this.seats.length) % this.seats.length]; if (o !== this.seats[from]) o.cough = Math.max(o.cough, 1.5); }
    // The leader drops the paddle, and whoever bid before them leads again. That can happen to each player once a lot.
    const lost = this.phase === 'bid' && this.leader === to && !s.knocked;
    if (lost) {
      s.knocked = true;
      this.bids = this.bids.filter((b) => b.seat !== to);
      const last = this.bids[this.bids.length - 1];
      this.leader = last?.seat ?? null; this.price = last?.price ?? 0; this.count = 0; this.quiet = 0;
      if (s.bot) s.wait = Math.max(s.wait, s.cough + this.chance.between(0.2, 1.5));
    }
    this.tell({ what: 'hit', from, to, food, lost, key });
  }

  private bots(dt: number) {
    for (const [i, s] of this.seats.entries()) {
      if (!s.bot) continue;
      s.wait -= dt;
      const leader = this.leader === null ? null : this.seats[this.leader];
      // Now and then a bot throws something, nearly always at the leader.
      if (leader && leader !== s && !leader.knocked && this.price > 40 && this.air.length === 0 && this.chance.is(0.035 * s.who.style.temper * dt)) {
        const foods = FOODS.filter((f) => s.bowl[f] > 0);
        if (foods.length) this.toss(i, this.chance.pick(foods), this.leader);
      }
      if (s.wait > 0 || this.leader === i || this.next() > s.limit) continue;
      if (s.who.style.late && this.count < 1 && this.leader !== null) continue;
      this.bid(i);
      for (const o of this.seats) if (o.bot) o.wait = Math.max(o.wait, this.chance.between(0.35, 1.5));
    }
  }

  // ---- what players may know ----

  /** Everything that happened since the last time, for one player. Call it once per player before `clear`. */
  news(seat: number) { return this.inbox.filter((n) => !('only' in n) || n.only === seat); }
  clear() { this.inbox = []; }

  seen(me: number): Seen {
    const s = this.seats[me], lot = this.lot > 0 ? this.now() : null;
    return {
      me, phase: this.phase, left: Math.max(0, this.left), lot: this.lot, lots: RULES.lots, shape: lot?.pair.shape ?? '',
      price: this.price, next: this.next(), leader: this.leader, count: this.count,
      seats: this.seats.map((o) => ({
        name: o.who.name, sign: o.who.sign, colour: o.who.colour, bot: o.bot, purse: o.purse, coughing: o.cough > 0, ducking: o.duck > 0,
        looking: o.looking > 0, goggles: o.goggles > 0, items: o.bought.length,
      })),
      clue: s.clue, bribe: s.bribe, whisper: s.whisper, bowl: { ...s.bowl }, cough: s.cough, dizzy: s.dizzy, rest: s.rest, goggles: s.goggles,
      looking: s.looking, ducking: s.duck > 0, knocked: s.knocked,
      canBid: this.mayBid(me), canThrow: this.mayThrow(me), canDuck: s.rest <= 0 && s.duck <= 0, canLook: this.mayLook(me),
      flying: this.phase === 'goggles' && !this.taken && RULES.time.goggles - this.left > RULES.grab.from,
      thing: s.looking > 0 && lot && (this.phase === 'bid' || this.phase === 'clue') ? lot.thing : null,
      results: this.phase === 'end' ? this.results() : null,
    };
  }

  private results() {
    return this.seats.map((s, seat) => {
      const worth = s.bought.reduce((sum, b) => sum + b.worth, 0);
      return { seat, worth, purse: s.purse, total: worth + s.purse, bought: s.bought, bribes: this.paidBribes[seat] };
    }).sort((a, b) => b.total - a.total);
  }

  private now() { return this.lots[this.lot - 1]; }
  private next() { return this.leader === null ? RULES.opening : this.price + RULES.raise; }
  private mayBid(i: number) { const s = this.seats[i]; return this.phase === 'bid' && this.leader !== i && s.cough <= 0 && s.duck <= 0 && this.next() <= s.purse; }
  private mayThrow(i: number) { return ['clue', 'bid', 'goggles', 'sold'].includes(this.phase) && this.leader !== i && this.seats[i].cough <= 0; }
  private mayLook(i: number) { const s = this.seats[i]; return s.goggles > 0 && s.looking <= 0 && (this.phase === 'bid' || this.phase === 'clue'); }
  private tell(news: News) { this.inbox.push(news); }
}
