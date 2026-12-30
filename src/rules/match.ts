import type { Bidder, Me } from './cast';
import { Chance } from './chance';
import { FOODS, RULES, type Food } from './numbers';
import { PAIRS, type Pair, type Thing } from './things';

/** What the buyer lets everyone see after looking under the cloth. It does not have to be true. */
export type Face = 'laugh' | 'cry' | 'blank';
export const FACES: readonly Face[] = ['laugh', 'cry', 'blank'];

export type Phase = 'intro' | 'roll' | 'clue' | 'bid' | 'sold' | 'peek' | 'goggles' | 'end';
export type Bought = { thing: Thing; worth: number; paid: number; shape: string; lot: number; face: Face | null };
/** Something you sold on: what it cost you, what you got for it, and who has it now. */
export type SoldOn = Bought & { got: number; to: number };
/** Mr Gavelwala can be hit too, and he does not like it. */
export const HOST = -1;

/** What happened. An event with `only` is a secret for that seat, and nobody else may be told. */
export type News =
  | { what: 'phase'; phase: Phase; lot: number }
  | { what: 'bid'; seat: number; price: number }
  | { what: 'count'; count: number }
  /** `from` is the player who sold it on. Without a buyer, it goes back to them. */
  | { what: 'sold'; seat: number | null; price: number; from: number | null }
  | { what: 'face'; seat: number; face: Face }
  /** Someone wants to sell something on. Nobody hears what. */
  | { what: 'offered'; seat: number }
  | { what: 'bribe'; seat: number }
  /** Without `told`, he only says that you should have paid more. */
  | { what: 'whisper'; only: number; told: Told | null }
  /** Someone else was quicker, so your bid at that price did not count. */
  | { what: 'late'; only: number }
  /** A bot takes a place, or a person takes it back. */
  | { what: 'swap'; seat: number; name: string; bot: boolean }
  | { what: 'throw'; from: number; to: number | null; food: Food; flight: number; key: number }
  | { what: 'hit'; from: number; to: number; food: Food; lost: boolean; key: number }
  | { what: 'dodge'; from: number; to: number; food: Food; key: number }
  | { what: 'fine'; seat: number }
  | { what: 'duck'; seat: number }
  | { what: 'caught'; seat: number | null }
  | { what: 'look'; seat: number }
  | { what: 'refill' };

/** The truth about a lot, for the one whose money he took. */
export type Told = { high: boolean; about: number; paid: number };

type Seat = {
  who: Bidder; bot: boolean; purse: number; bought: Bought[]; sold: SoldOn[]; bowl: Record<Food, number>;
  cough: number; dizzy: number; duck: number; rest: number; goggles: number; looking: number; knocked: boolean;
  /** What they offered him for this lot: nothing yet, 0 for no thanks, or an amount. */
  offer: number | null; clue: string; whisper: Told | 'more' | null;
  /** Only for bots: the most they will pay, and how long until they do something. */
  limit: number; wait: number; belief: number; tail: boolean; offerAt: number;
  /** Which person sits here, so that they get their own place back. */
  person: string;
  /** Selling on is allowed once a match. */
  resold: boolean;
  /** The clue they had for each lot, and how much they believed in it, in case it comes back. */
  heard: Map<number, { clue: string; belief: number }>;
};
type Lot = { pair: Pair; good: boolean; thing: Thing; worth: number };
/** A lot that comes back, because its owner wants to be rid of it. `place` is where it stood on their table. */
type Again = { seller: number; item: Bought; place: number; live: Lot };
type Flying = { from: number; to: number | null; food: Food; left: number; key: number };

/** What one player is allowed to know. The screen is drawn from this and from nothing else. */
export type Seen = {
  me: number; phase: Phase; left: number; lot: number; lots: number; shape: string;
  price: number; next: number; leader: number | null; count: number;
  seats: { name: string; sign: string; colour: string; look: string; bot: boolean; purse: number; coughing: boolean; ducking: boolean; looking: boolean; goggles: boolean; items: number }[];
  /** The number that decides the pattern of the cloth. A thing that comes back still wears its own. */
  dye: number;
  /** Something that is being sold on: who sells it, the lot it was, what they paid, and the face they made when they saw it. */
  again: { seller: number; lot: number; paid: number; face: Face | null; place: number; /** Only the seller is reminded what it is. */ name: string | null } | null;
  /** The face of whoever is having a peek. Null until they make one. */
  face: Face | null;
  /** Only for the buyer, during their own peek. */
  peek: { thing: Thing; worth: number; paid: number } | null;
  /** What you own and have seen, and whether you may still sell one of them on. */
  mine: { name: string; worth: number; paid: number; lot: number; face: Face | null }[]; canSell: boolean; selling: boolean;
  clue: string; asking: boolean; offer: number | null; whisper: Told | 'more' | null;
  bowl: Record<Food, number>; cough: number; dizzy: number; rest: number; goggles: number; looking: number; ducking: boolean; knocked: boolean;
  canBid: boolean; canThrow: boolean; canDuck: boolean; canLook: boolean; flying: boolean;
  /** Only while your goggles are working. */
  thing: Thing | null;
  /** Only after the last lot. */
  results: { seat: number; worth: number; purse: number; total: number; bought: Bought[]; sold: SoldOn[]; bribes: number }[] | null;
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
  /** The lots in which Mr Gavelwala asks for money. */
  private asks: Set<number>;
  /** Offers for this lot in the order they came. If two are the same, the first one wins. */
  private offers: { seat: number; amount: number }[] = [];
  /** Things that will come back under the hammer after this lot. */
  private queue: { seat: number; lot: number }[] = [];
  private again: Again | null = null;
  private botSales = 0;
  private face: Face | null = null;
  private faceAt = 0;
  private chance: Chance;

  constructor(seed: number, people: { who: Bidder; bot: boolean; person?: string }[]) {
    const chance = this.chance = new Chance(seed);
    this.seats = people.map(({ who, bot, person = '' }) => ({
      who, bot, purse: RULES.purse, bought: [], sold: [], resold: false, heard: new Map(), bowl: fresh(), cough: 0, dizzy: 0, duck: 0, rest: 0, goggles: 0, looking: 0, knocked: false,
      offer: null, clue: '', whisper: null, limit: 0, wait: 0, belief: 0.5, tail: false, offerAt: 0, person,
    }));
    this.paidBribes = people.map(() => 0);
    this.asks = new Set(chance.shuffle([...Array(RULES.lots)].map((_, i) => i + 1)).slice(0, Math.floor(chance.between(RULES.asks.least, RULES.asks.most + 1))));
    this.lots = chance.shuffle(PAIRS).slice(0, RULES.lots).map((pair) => {
      const good = chance.is(0.5), move = (worth: number) => Math.round(worth * chance.between(1 - RULES.wobble, 1 + RULES.wobble) / 5) * 5;
      const thing = good ? pair.good : pair.bad;
      return { pair, good, thing, worth: move(thing.worth) };
    });
  }

  // ---- what players may do ----

  /** `at` is the price on the button. If someone was quicker, the bid does not count: nobody pays more than they saw. */
  bid(seat: number, at = this.next()) {
    const s = this.seats[seat];
    if (!this.mayBid(seat)) return false;
    if (at !== this.next()) { this.tell({ what: 'late', only: seat }); return false; }
    this.price = this.next(); this.leader = seat; this.count = 0; this.quiet = 0;
    this.bids.push({ seat, price: this.price });
    this.tell({ what: 'bid', seat, price: this.price });
    // Someone who has just looked through goggles and still bids makes the others wonder.
    if (s.tail) for (const [i, o] of this.seats.entries()) if (o.bot && i !== seat) o.limit = Math.min(o.purse, o.limit * 1.06);
    return true;
  }

  /** One secret offer per lot, of any whole amount. 0 means no thanks. The money goes only if it is the highest. */
  offer(seat: number, amount: number) {
    const s = this.seats[seat];
    if (this.phase !== 'clue' || !this.asking || s.offer !== null || !Number.isInteger(amount) || amount > s.purse || (amount !== 0 && amount < RULES.bribe)) return false;
    s.offer = amount;
    if (amount > 0) { this.offers.push({ seat, amount }); this.tell({ what: 'bribe', seat }); }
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
    this.taken = true; this.seats[seat].goggles++; this.left = Math.min(this.left, 1.6);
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

  /** The buyer has looked under the cloth, and shows everyone a face. */
  show(seat: number, face: Face) {
    if (this.phase !== 'peek' || this.leader !== seat || this.face !== null || !FACES.includes(face)) return false;
    this.face = face; this.left = Math.min(this.left, RULES.face);
    const item = this.seats[seat].bought.at(-1); if (item) item.face = face;
    this.tell({ what: 'face', seat, face });
    return true;
  }

  /** Puts something you bought, named by the lot it was, back under the hammer after this lot. */
  resell(seat: number, lot: number) {
    if (!this.maySell(seat) || !this.owned(seat).some((b) => b.lot === lot)) return false;
    this.seats[seat].resold = true; this.queue.push({ seat, lot });
    this.tell({ what: 'offered', seat });
    return true;
  }

  // ---- people who come and go ----

  /** A bot plays on for someone who left. Their name stays, so that everyone knows whose things these are. */
  leave(seat: number) {
    const s = this.seats[seat]; if (s.bot) return;
    s.bot = true; s.wait = 2; s.limit = 0;
    this.tell({ what: 'swap', seat, name: s.who.name, bot: true });
  }
  /** Someone comes in during a match: back to their own place, or into the place of a bot. Returns the seat, or -1. */
  enter(person: string, me: Me) {
    let seat = this.seats.findIndex((s) => s.bot && s.person !== '' && s.person === person);
    if (seat < 0) { seat = this.seats.findIndex((s) => s.bot && s.person === ''); if (seat < 0) seat = this.seats.findIndex((s) => s.bot); if (seat < 0) return -1; const s = this.seats[seat]; s.who = { ...s.who, name: me.name }; }
    const s = this.seats[seat]; s.bot = false; s.person = person;
    this.tell({ what: 'swap', seat, name: s.who.name, bot: false });
    return seat;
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
    if (this.phase === 'clue' && this.asking) {
      for (const [i, s] of this.seats.entries()) if (s.bot && s.offer === null && this.left < s.offerAt) this.offer(i, this.gift(s));
      // Nobody has to wait once every person has made up their mind.
      if (this.left > 1.6 && this.seats.every((s) => s.bot || s.offer !== null)) { for (const s of this.seats) s.offerAt = Math.max(s.offerAt, this.chance.between(0.3, 1.5)); this.left = 1.6; }
    }
    if (this.phase === 'goggles' && !this.taken) {
      const at = RULES.time.goggles - this.left, first = this.grabs.find((g) => at >= g.at);
      if (first) this.grab(first.seat);
      else if (at > RULES.grab.to) { this.taken = true; this.tell({ what: 'caught', seat: null }); }
    }
    if (this.phase === 'peek' && this.face === null) {
      // Someone who cannot decide has a blank face.
      const s = this.seats[this.leader!], passed = RULES.time.peek - this.left;
      if (this.left <= RULES.face) this.show(this.leader!, 'blank'); else if (s.bot && passed > this.faceAt) this.show(this.leader!, this.pretend(s));
    }
    if (this.left <= 0) this.turn();
  }

  private turn() {
    if (this.phase === 'intro') return this.start(1);
    if (this.phase === 'roll') { this.clues(); return this.go('clue', this.asking ? RULES.time.ask : RULES.time.clue); }
    if (this.phase === 'clue') { this.whispers(); return this.go('bid', 0); }
    if (this.phase === 'sold' && this.leader !== null) { this.face = null; this.faceAt = this.chance.between(1, 2.2); return this.go('peek', RULES.time.peek); }
    if (this.phase === 'sold' || this.phase === 'peek') {
      // Things that are sold on come first. The rest of the evening waits.
      if (!this.again) this.tidy();
      const next = this.queue.shift(); if (next && this.comeBack(next.seat, next.lot)) return;
      if (this.lot === RULES.refill) { for (const s of this.seats) s.bowl = fresh(); this.tell({ what: 'refill' }); }
      if (this.lot >= RULES.lots) return this.go('end', 0);
      if ((RULES.trips as readonly number[]).includes(this.lot)) {
        this.taken = false;
        this.grabs = this.chance.shuffle([...this.seats.keys()].filter((i) => this.seats[i].bot)).slice(0, 3).map((seat) => ({ seat, at: this.chance.between(RULES.botsGrab[0], RULES.botsGrab[1]) })).sort((a, b) => a.at - b.at);
        return this.go('goggles', RULES.time.goggles);
      }
    }
    this.start(this.lot + 1);
  }

  private go(phase: Phase, left: number) { this.phase = phase; this.left = left; this.tell({ what: 'phase', phase, lot: this.lot }); }

  private start(lot: number) { this.again = null; this.lot = lot; this.fresh(); }

  /** A bot that knows it bought rubbish may try to get rid of it. */
  private tidy() {
    for (const [i, s] of this.seats.entries()) {
      if (!s.bot || this.botSales >= RULES.botSales || this.lot < 3 || !this.maySell(i)) continue;
      const worst = [...s.bought].sort((a, b) => a.worth - a.paid - (b.worth - b.paid))[0];
      if (worst.worth < worst.paid * 0.8 && this.chance.is(0.2) && this.resell(i, worst.lot)) this.botSales++;
    }
  }
  private comeBack(seat: number, lot: number) {
    const s = this.seats[seat], place = s.bought.findIndex((b) => b.lot === lot); if (place < 0) return false;
    const [item] = s.bought.splice(place, 1), pair = PAIRS.find((p) => p.shape === item.shape)!;
    this.again = { seller: seat, item, place, live: { pair, good: item.thing.id === pair.good.id, thing: item.thing, worth: item.worth } };
    this.fresh(); return true;
  }

  /** A clean table for the next lump. */
  private fresh() {
    this.offers = []; this.face = null; this.price = 0; this.leader = null; this.count = 0; this.bids = []; this.quiet = 0; this.bidding = this.again ? RULES.hammer.patience / 2 : 0;
    for (const s of this.seats) { s.knocked = false; s.offer = null; s.clue = ''; s.whisper = null; s.tail = false; }
    this.go('roll', RULES.time.roll);
  }

  private clues() {
    if (this.again) {
      // Nothing new to hear. Everyone still has their old clue, and a good reason to doubt it.
      for (const s of this.seats) { const old = s.heard.get(this.again.item.lot); s.clue = old?.clue ?? ''; s.belief = this.doubt(old?.belief ?? 0.5); }
      return;
    }
    const { pair, good } = this.now(), chance = this.chance;
    const bags = [chance.shuffle(pair.good.clues), chance.shuffle(pair.bad.clues)];
    let g = 0, b = 0;
    for (const s of chance.shuffle(this.seats)) {
      const honest = chance.is(RULES.honest), hint = honest === good;
      s.clue = hint ? bags[0][g++ % bags[0].length] : bags[1][b++ % bags[1].length];
      s.belief = hint ? RULES.honest : 1 - RULES.honest;
      s.offerAt = chance.between(0.5, RULES.time.ask - 3);
      s.heard.set(this.lot, { clue: s.clue, belief: s.belief });
    }
  }
  /** Why would anyone sell something good? A laugh when they first saw it helps a little, and tears do not. */
  private doubt(belief: number) {
    const face = this.again?.item.face, trust = RULES.trust + (face === 'laugh' ? 0.12 : face === 'cry' ? -0.12 : 0), yes = belief * trust;
    return yes / (yes + (1 - belief) * (1 - trust));
  }
  /** The face a bot makes. Each has a habit, and breaks it now and then. */
  private pretend(s: Seat): Face {
    const item = s.bought.at(-1)!, happy = item.worth >= item.paid, tell = s.who.style.tell ?? 'true';
    if (this.chance.is(0.2)) return this.chance.pick(FACES);
    return tell === 'true' ? (happy ? 'laugh' : 'cry') : tell === 'lie' ? (happy ? 'cry' : 'laugh') : tell;
  }

  /** What a bot offers him. Brave bots offer more. */
  private gift(s: Seat) { return this.chance.is(s.who.style.bribes) ? Math.min(s.purse, Math.round(this.chance.between(RULES.bribe, 18 + s.who.style.nerve * 42))) : 0; }
  private get asking() { return !this.again && this.asks.has(this.lot); }

  /** He takes the highest offer and tells that person the truth. The others get to keep their money, and a piece of advice. */
  private whispers() {
    const { good, worth } = this.now(), best = this.offers.reduce<{ seat: number; amount: number } | null>((top, o) => (!top || o.amount > top.amount ? o : top), null);
    for (const { seat } of this.offers) {
      const s = this.seats[seat];
      if (seat === best!.seat) {
        const paid = Math.min(best!.amount, s.purse);
        s.purse -= paid; this.paidBribes[seat] += paid; this.know(s, good);
        s.whisper = { high: good, about: good ? Math.floor(worth / 50) * 50 : Math.max(50, Math.ceil(worth / 50) * 50), paid };
      } else s.whisper = 'more';
      this.tell({ what: 'whisper', only: seat, told: s.whisper === 'more' ? null : s.whisper });
    }
    const { pair } = this.now();
    for (const s of this.seats) {
      if (!s.bot) continue;
      if (s.goggles > 0 && this.chance.is(0.45)) { s.goggles--; s.tail = true; this.know(s, good); this.tell({ what: 'look', seat: this.seats.indexOf(s) }); s.looking = RULES.look; }
      const guess = s.belief * pair.good.worth + (1 - s.belief) * pair.bad.worth;
      s.limit = Math.min(s.purse, Math.max(0, guess * s.who.style.nerve * this.chance.between(0.85, 1.15)));
      s.wait = this.chance.between(0.5, 2.4);
    }
  }

  /** Someone found out for certain, and remembers it. */
  private know(s: Seat, good: boolean) { s.belief = good ? 1 : 0; const old = s.heard.get(this.lot); if (old && !this.again) old.belief = s.belief; }

  private hammer(dt: number) {
    this.bidding += dt; this.quiet += dt;
    if (this.leader === null) { if (this.quiet > RULES.hammer.nobody) this.sell(); return; }
    const each = this.bidding > RULES.hammer.patience ? RULES.hammer.quick : RULES.hammer.slow, count = Math.floor(this.quiet / each);
    if (count > this.count) { this.count = count; if (count >= 3) this.sell(); else this.tell({ what: 'count', count }); }
  }

  private sell() {
    const { thing, worth, pair } = this.now(), seat = this.leader;
    if (seat !== null) { const s = this.seats[seat]; s.purse -= this.price; s.bought.push({ thing, worth, paid: this.price, shape: pair.shape, lot: this.again?.item.lot ?? this.lot, face: null }); }
    if (this.again) {
      const from = this.seats[this.again.seller];
      if (seat === null) from.bought.push(this.again.item); else { from.purse += this.price; from.sold.push({ ...this.again.item, got: this.price, to: seat }); }
    }
    this.count = 3;
    this.tell({ what: 'sold', seat, price: this.price, from: this.again?.seller ?? null });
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
      if (s.wait > 0 || this.leader === i || this.again?.seller === i || this.next() > s.limit) continue;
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
        name: o.who.name, sign: o.who.sign, colour: o.who.colour, look: o.who.id, bot: o.bot, purse: o.purse, coughing: o.cough > 0, ducking: o.duck > 0,
        looking: o.looking > 0, goggles: o.goggles > 0, items: o.bought.length,
      })),
      dye: this.again?.item.lot ?? this.lot,
      again: this.again && { seller: this.again.seller, lot: this.again.item.lot, paid: this.again.item.paid, face: this.again.item.face, place: this.again.place, name: this.again.seller === me ? this.again.item.thing.name : null },
      face: this.phase === 'peek' ? this.face : null,
      peek: this.phase === 'peek' && this.leader === me ? (({ thing, worth, paid }) => ({ thing, worth, paid }))(s.bought.at(-1)!) : null,
      mine: this.owned(me).map((b) => ({ name: b.thing.name, worth: b.worth, paid: b.paid, lot: b.lot, face: b.face })), canSell: this.maySell(me), selling: this.queue.some((q) => q.seat === me),
      clue: s.clue, asking: this.asking && this.phase === 'clue', offer: s.offer, whisper: s.whisper, bowl: { ...s.bowl }, cough: s.cough, dizzy: s.dizzy, rest: s.rest, goggles: s.goggles,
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
      return { seat, worth, purse: s.purse, total: worth + s.purse, bought: s.bought, sold: s.sold, bribes: this.paidBribes[seat] };
    }).sort((a, b) => b.total - a.total);
  }

  /** What someone owns and knows. Until their peek, they do not know what they have just bought. */
  private owned(i: number) { const b = this.seats[i].bought; return this.phase === 'sold' && this.leader === i ? b.slice(0, -1) : b; }
  private maySell(i: number) { return this.phase !== 'end' && !this.seats[i].resold && this.owned(i).length > 0; }
  private now(): Lot { return this.again?.live ?? this.lots[this.lot - 1]; }
  private next() { return this.leader === null ? RULES.opening : this.price + RULES.raise; }
  private mayBid(i: number) { const s = this.seats[i]; return this.phase === 'bid' && this.leader !== i && this.again?.seller !== i && s.cough <= 0 && s.duck <= 0 && this.next() <= s.purse; }
  private mayThrow(i: number) { return ['clue', 'bid', 'goggles', 'sold', 'peek'].includes(this.phase) && (this.leader !== i || this.phase === 'peek') && this.seats[i].cough <= 0; }
  private mayLook(i: number) { const s = this.seats[i]; return s.goggles > 0 && s.looking <= 0 && (this.phase === 'bid' || this.phase === 'clue'); }
  private tell(news: News) { this.inbox.push(news); }
}
