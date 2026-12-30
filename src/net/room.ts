import type { DataConnection, Peer } from 'peerjs';
import { clean, cleanMe, type Me } from '../rules/cast';
import { RULES } from '../rules/numbers';
import { pack, unpack, WIRE } from './wire';

const MOST = RULES.seats;

/** What the screens show about a hall. */
export interface RoomView {
  code: string;
  hosting: boolean;
  state: 'joining' | 'open' | 'closed';
  /** Why it closed, in words for the player. */
  problem: string;
  people: { name: string; sign: string; look: string; you: boolean; host: boolean; ping: number; relayed: boolean }[];
  /** Nobody new can come in. */
  locked: boolean;
  /** Guest: no answer from this hall yet, but still trying. */
  slow: boolean;
  /** A match is on. */
  playing: boolean;
  /** Guest: nothing has come from the host for a few seconds. */
  away: boolean;
  /** Guest: the host has been gone so long that someone else may carry on with the hall. */
  alone: boolean;
  /** The hall ended because someone decided so. Trying again would not help. */
  final: boolean;
  /** Something about the hall that its people should know, such as a new host. */
  news: string;
}

/** What the game does when something happens in the hall. */
export interface RoomEvents {
  change(): void;
  /** Guest: the host has started a match, and you have a place in it. */
  start(match: number): void;
  /** Guest: what you may know right now, and what just happened. */
  told(message: Record<string, unknown>): void;
  /** Host: a guest wants to do something, and someone leaving their place. */
  act(place: number, message: Record<string, unknown>): void;
  left(place: number): void;
  /** Host: someone came in during a match. Returns the place they get, or 0 if there is none. */
  seat(id: string, me: Me): number;
  /** Guest: the host has given this guest's place to someone else, so wait for the next match. */
  benched(): void;
  /** Guest: the host has left, and you are next, so the hall is yours now. */
  inherit(news: string): void;
  /** Host: while you were away, someone else carried on with this hall. */
  moved(): void;
}

/** For going back into a hall, or taking one over. */
export interface Before { id?: string; news?: string }

/** One way to reach one other computer. A person can have two at once: directly, and through the relay. */
interface Link { /** Messages since `since`, and when it last introduced itself. */ count?: number; since?: number; hello?: number; relayed: boolean; ready: boolean; heard: number; send(bytes: Uint8Array<ArrayBuffer>): void; close(): void }

interface Person { id: string; me: Me; links: Link[]; place: number; ping: number; heard: number }

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const PREFIX = 'blind-bids-1-';
/** Host: after this long without a sign of life, a bot takes someone's place. They can always come back in. */
const GONE_AFTER = 12_000;
/** Guest: a host can be away for a while, to answer a call or send the invite. Keep trying this long. */
const GIVE_UP_AFTER = 5 * 60_000;
/** Guest: after this long, someone else may carry on as the host. */
const CARRY_ON_AFTER = 20_000;
const STALE_AFTER = 4_000;
/** An open connection that has gone this quiet is broken, even if the browser has not noticed. Phones do this after a sleep. */
const DEAD_AFTER = 6_000;
/** The most messages a second to listen to from one connection. The game itself sends about 20. */
const MOST_A_SECOND = 120;
/** The website's server cuts every connection after five minutes. Between two matches is a better moment for a new one. */
const OLD_AFTER = 100_000;
/** A match can be as long as a connection lasts, so change to a new one in time. Not everyone at the same moment. */
const TOO_OLD = { host: 200_000, guest: 235_000 };
/** The website runs on several computers. A host can be on this many of them at once, so that guests find it on any. */
const MOST_LINES = 4;
/** What our server means when it refuses a connection. A guest hears 4013 when the hall is full. */
const TURNED_AWAY: Record<number, string> = {
  4013: 'Too many halles are open right now. Wait a few minutes and try again.',
  4030: 'Too many people are playing from your network right now. Wait a minute and try again, or use another network.',
};
/** Direct connections that have not said who they are. */
const MOST_STRANGERS = 20;

const random = (length: number, from: string) => Array.from(crypto.getRandomValues(new Uint32Array(length)), (n) => from[n % from.length]).join('');
export const cleanCode = (text: string) => text.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);

/** Where the relay lives: next to the page itself. */
function relayAddress(): string | null {
  if (import.meta.env.VITE_RELAY) return import.meta.env.VITE_RELAY as string;
  if (typeof location === 'undefined' || !location.protocol.startsWith('http')) return null;
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`;
}

/** Free public servers that tell a browser its own address on the internet. */
const ICE: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];

function settings() {
  const own = import.meta.env.VITE_MEETING as string | undefined; // host:port of your own PeerJS server
  if (!own) return { config: { iceServers: ICE } };
  const [host, port] = own.split(':');
  return { host, port: Number(port), path: '/', secure: false, config: { iceServers: [] } };
}

/** A hall that friends join with a code. The person who opened it is the host, and everyone else talks only to the host. */
export class Room {
  code: string;
  state: RoomView['state'];
  problem = '';
  /** The number of the match being played, or 0. */
  match = 0;
  /** Starts anywhere, so that a match of a new host is never taken for one of the host before. */
  private matches = Math.floor(Math.random() * 1e6);
  private id: string;
  final = false;
  private news = '';
  private newsUntil = Date.now() + 30_000;
  private people = new Map<string, Person>();
  /** Guest: what the host last said about everyone. */
  private told: RoomView['people'] = [];
  private host: Person = { id: 'host', me: cleanMe(null), links: [], place: 0, ping: 0, heard: 0 };
  private peer: Peer | null = null;
  private socket: WebSocket | null = null;
  private place = 0;
  locked = false;
  private removed = new Set<string>();
  /** Host: everyone who has been in this hall. A locked door stays open for them. */
  private members = new Set<string>();
  /** Host: every open connection to the relay, and when it last showed a sign of life. */
  private lines = new Map<WebSocket, { heard: number; linkTo(id: string): Link }>();
  private readonly given: boolean;
  /** How often in a row the relay did not know this hall. */
  private refused = 0;
  private socketBorn = 0;
  /** Guest: starts using a newer connection that is already open. */
  private useNewer: (() => void) | null = null;
  private strangers = 0;
  private socketTried = 0;
  private directTried = 0;
  private nobody = 0;
  /** Why our server turned us away, in words for the player. It may still let us in on the next try. */
  private turnedAway = '';
  private born = Date.now();
  private pulsed = Date.now();
  private clock: ReturnType<typeof setInterval>;

  constructor(readonly hosting: boolean, code: string, private me: Me, private events: RoomEvents, private routes: 'both' | 'relay' | 'direct' = 'both', private relay = relayAddress(), before: Before = {}) {
    this.id = before.id ?? random(8, 'abcdefghijklmnopqrstuvwxyz0123456789');
    this.given = hosting && code !== '';
    this.code = hosting && !code ? random(5, LETTERS) : code;
    this.news = before.news ?? '';
    this.state = 'joining';
    void this.meet();
    this.connectRelay();
    this.clock = setInterval(() => this.pulse(), 1000);
  }

  view(): RoomView {
    const mine = { ...this.me, you: true, host: this.hosting, ping: 0, relayed: false };
    const people = this.hosting
      ? [mine, ...[...this.people.values()].map((p) => ({ ...p.me, you: false, host: false, ping: p.ping, relayed: this.best(p)?.relayed ?? false }))]
      : this.told;
    const silent = !this.hosting && this.state === 'open' ? Date.now() - this.host.heard : 0;
    return { away: silent > STALE_AFTER, alone: silent > CARRY_ON_AFTER, final: this.final, news: Date.now() < this.newsUntil ? this.news : '', code: this.code, hosting: this.hosting, state: this.state, problem: this.problem, people, locked: this.locked, slow: this.state === 'joining' && !this.hosting && Date.now() - this.born > 5000, playing: this.hosting ? this.match > 0 : this.hostPlaying };
  }

  /** Quietly means without a goodbye: when someone else has this hall now, the others should stay in it. */
  leave(quietly = false) {
    // By every way there is, because this is the last thing they hear
    const bye = pack({ t: 'bye' });
    if (!quietly && this.state !== 'closed') for (const p of this.hosting ? this.people.values() : [this.host]) p.links.forEach((l) => { if (l.ready) l.send(bye); });
    // Give the goodbye a moment to get out.
    clearInterval(this.clock);
    this.state = 'closed';
    const { peer, socket, lines } = this;
    // 4100 tells the relay that this hall needs a new host
    setTimeout(() => { peer?.destroy(); if (this.hosting) for (const line of lines.keys()) line.close(quietly ? 1000 : 4100); else socket?.close(); }, 250);
  }

  /** The page is being closed or reloaded: say goodbye now, so nobody has to wait for a person who is gone. */
  away() { this.close('You left the page, so you left the hall too.'); }

  private close(problem: string, final = false) {
    if (this.state === 'closed') return;
    this.final = final;
    this.problem = problem;
    this.leave();
    this.events.change();
  }

  // ---------------------------------------------------------------- Host

  /** Whether new people can come in. Those who are in stay in. */
  lock(on: boolean) { this.locked = on; this.tellAll(); }

  /** Takes someone out of the hall. `n` is their place in the list of people, where 0 is the host. */
  remove(n: number, name?: string) {
    // The list can change just before the tap, and then this number is somebody else
    const people = [...this.people.values()];
    const person = name === undefined || people[n - 1]?.me.name === name ? people[n - 1] : people.find((p) => p.me.name === name);
    if (!person) return;
    this.removed.add(person.id);
    this.say(person, { t: 'no', why: 'The host took you out of this hall.' });
    this.drop(person);
  }

  /** The people who will be in the next match, the host first. */
  get players(): { id: string; me: Me }[] { return [{ id: this.id, me: this.me }, ...[...this.people.values()].map(({ id, me }) => ({ id, me }))]; }

  begin() {
    this.match = ++this.matches;
    [...this.people.values()].forEach((p, i) => { p.place = i + 1; this.sayStart(p); });
    this.tellAll();
  }

  finish() { this.match = 0; this.tellAll(); this.renew(); }

  /** A fresh connection to the relay lasts for the whole next match. */
  private renew() { if (Date.now() - this.socketBorn > OLD_AFTER) this.connectRelay(); }

  /** Someone without a place in a match that is on: give them one that a bot has, if there is any. */
  private seat(p: Person) {
    if (this.match === 0 || p.place > 0) return;
    p.place = this.events.seat(p.id, p.me);
    this.sayStart(p);
  }

  private sayStart(p: Person) { if (this.match > 0 && p.place > 0) this.say(p, { t: 'start', match: this.match, place: p.place }); }

  /** Tells the person in one place what they may know. */
  tell(place: number, message: object) { for (const p of this.people.values()) if (p.place === place) this.say(p, { t: 'seen', match: this.match, ...message }); }
  get places() { return [...this.people.values()].map((p) => p.place).filter((p) => p > 0); }

  private tellAll() {
    const { people, playing, locked } = this.view();
    [...this.people.values()].forEach((p, i) => this.say(p, { t: 'hall', people: people.map((q, n) => ({ ...q, you: n === i + 1 })), playing, locked, place: p.place }));
    this.events.change();
  }

  private hear(id: string, link: Link, bytes: Uint8Array) {
    if (this.state === 'closed' || tooMany(link)) return;
    link.heard = Date.now();
    const person = this.people.get(id);
    if (person) {
      person.heard = Date.now();
      // A new connection to the relay brings new links to the same people.
      if (!person.links.includes(link)) person.links = [...person.links.filter((l) => l.relayed !== link.relayed), link];
    }
    const m = unpack(bytes);
    if (!m) return;
    if (m.t === 'hello') { this.welcome(id, link, m); return; }
    // Someone who was away too long, such as a phone that slept, may simply come back in.
    if (!person) { if (m.t === 'ping') link.send(pack({ t: 'who' })); return; }
    if (m.t === 'ping') { link.send(pack({ t: 'pong', at: m.at })); if (this.match > 0 && person.place > 0 && m.match !== this.match) this.sayStart(person); }
    if (m.t === 'pong' && typeof m.at === 'number') person.ping = Math.max(1, Math.min(9999, Math.round(performance.now() - m.at)));
    if (m.t === 'do' && person.place > 0 && m.match === this.match) this.events.act(person.place, m);
    if (m.t === 'bye') this.drop(person);
  }

  private welcome(id: string, link: Link, m: Record<string, unknown>) {
    const no = (why: string) => { link.send(pack({ t: 'no', why })); };
    if (m.wire !== WIRE) { no('Your game and the host’s are different versions. Reload the page on both.'); return; }
    if (this.removed.has(id)) { no('The host took you out of this hall.'); return; }
    const me = cleanMe(m);
    // Someone who came back in another tab, before anyone noticed that they were gone
    if (!this.people.has(id)) for (const p of [...this.people.values()]) if (p.me.name === me.name && p.me.look === me.look && Date.now() - p.heard > 3000) { this.members.add(id); this.drop(p); }
    const known = this.people.get(id);
    if (known && link.hello && Date.now() - link.hello < 500) return;
    link.hello = Date.now();
    if (!known && this.locked && !this.members.has(id)) { no('This hall is locked. Ask the host to unlock it.'); return; }
    if (!known && this.people.size + 1 >= MOST) { no(`This hall is full. ${MOST} people can play together.`); return; }
    const person = known ?? { id, me, links: [], place: 0, ping: 0, heard: Date.now() };
    person.me = me;
    this.members.add(id);
    person.links = [...person.links.filter((l) => l !== link && l.relayed !== link.relayed), link];
    this.people.set(id, person);
    this.seat(person);
    this.tellAll();
  }

  private drop(person: Person) {
    if (!this.people.delete(person.id)) return;
    setTimeout(() => person.links.forEach((l) => l.close()), 200); // a last message may still be on its way
    if (person.place > 0 && this.match > 0) this.events.left(person.place);
    // Someone may have been waiting for a place
    const next = [...this.people.values()].find((p) => p.place === 0);
    if (next) this.seat(next);
    this.tellAll();
  }

  // ---------------------------------------------------------------- Guest

  /** Asks the host to do something for you. */
  act(message: object) { this.say(this.host, { t: 'do', match: this.match, ...message }); }

  private hearHost(link: Link, bytes: Uint8Array) {
    if (this.state === 'closed') return;
    link.heard = this.host.heard = Date.now();
    const m = unpack(bytes);
    if (!m) return;
    if (m.t === 'ping') link.send(pack({ t: 'pong', at: m.at }));
    if (m.t === 'who') this.hello(link);
    if (m.t === 'no') this.close(typeof m.why === 'string' ? clean(m.why, 200) : 'You could not join this hall.', true);
    if (m.t === 'bye' && this.state === 'open') { this.hostLeft(); return; }
    if (m.t === 'hall' && Array.isArray(m.people)) {
      this.state = 'open';
      this.told = m.people.slice(0, MOST).map((p: Record<string, unknown>) => ({ ...cleanMe(p), you: p?.you === true, host: p?.host === true, ping: Number(p?.ping) || 0, relayed: p?.relayed === true }));
      if (this.hostPlaying && m.playing !== true) this.renew();
      this.hostPlaying = m.playing === true;
      this.locked = m.locked === true;
      if (this.hostPlaying && m.place === 0 && this.place > 0) { this.place = this.match = 0; this.events.benched(); }
      this.events.change();
    }
    if (m.t === 'start' && Number.isInteger(m.match) && Number.isInteger(m.place)) {
      if (m.match === this.match && m.place === this.place) return;
      this.match = m.match as number;
      this.place = m.place as number;
      this.hostPlaying = true;
      this.state = 'open'; // the list of people comes right after this
      this.events.start(this.match);
      this.events.change();
    }
    if (m.t === 'seen' && m.match === this.match) this.events.told(m);
  }
  /** The host has left, but the others are still here. The first of them carries on, and the rest go to them. */
  private hostLeft() {
    const old = this.told.find((p) => p.host)?.name ?? 'The host';
    const next = this.told.find((p) => !p.host);
    if (!next || next.you) { this.events.inherit(`${old} left, so this is your hall now.`); return; }
    this.news = `${old} left. ${next.name} is the new host.`;
    this.newsUntil = Date.now() + 30_000;
    this.host.links.forEach((l) => { if (!l.relayed) l.close(); });
    this.host.links = this.host.links.filter((l) => l.relayed);
    this.host.heard = this.born = Date.now();
    this.state = 'joining';
    this.hostPlaying = false;
    this.nobody = this.match = this.place = 0;
    this.events.change();
  }

  /** Guest: the hall is in a match, even if this guest came too late for it. */
  hostPlaying = false;

  // ---------------------------------------------------------------- Connections

  /** The best way to reach someone right now: directly if that is working, otherwise through the relay. */
  private best(p: Person): Link | undefined {
    const now = Date.now();
    const ready = p.links.filter((l) => l.ready);
    return ready.find((l) => !l.relayed && now - l.heard < STALE_AFTER) ?? ready.find((l) => l.relayed) ?? ready[0];
  }

  private say(p: Person, message: object) { this.best(p)?.send(pack(message)); }

  private hello(link: Link) { link.send(pack({ t: 'hello', wire: WIRE, ...this.me })); }

  /** The direct way. A public PeerJS server introduces the two browsers, and after that they talk without it. */
  private async meet() {
    if (typeof RTCPeerConnection === 'undefined' || this.routes === 'relay') return;
    this.directTried = Date.now();
    try {
      const { Peer } = await import('peerjs');
      if (this.state === 'closed') return;
      this.peer?.destroy();
      const peer = (this.peer = this.hosting ? new Peer(PREFIX + this.code, settings()) : new Peer(settings()));
      peer.on('open', () => {
        if (this.hosting) { this.state = 'open'; this.events.change(); return; }
        this.attach(peer.connect(PREFIX + this.code, { serialization: 'raw', reliable: true, metadata: this.id }));
      });
      if (this.hosting) peer.on('connection', (c) => this.attach(c));
      peer.on('error', (e) => { if (e.type === 'peer-unavailable') this.nobody |= 1; });
      peer.on('disconnected', () => { if (this.hosting && this.state !== 'closed' && !peer.destroyed) setTimeout(() => { if (!peer.destroyed && peer.disconnected && this.state !== 'closed') peer.reconnect(); }, 2000); });
    } catch { /* the relay may still work */ }
  }

  private attach(c: DataConnection) {
    const id = String(c.metadata);
    if (this.hosting) {
      if (!/^[a-z0-9]{8}$/.test(id) || this.strangers >= MOST_STRANGERS) { c.close(); return; }
      this.strangers++;
      setTimeout(() => { this.strangers--; if (!this.people.get(id)?.links.includes(link)) c.close(); }, 10_000);
    }
    const link: Link = {
      relayed: false, ready: false, heard: Date.now(),
      send: (bytes) => { if (link.ready) try { void c.send(bytes); } catch { link.ready = false; } },
      close: () => { link.ready = false; c.close(); },
    };
    c.on('open', () => { link.ready = true; link.heard = Date.now(); if (!this.hosting) { this.addToHost(link); this.hello(link); } });
    c.on('data', (data) => {
      const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : null;
      if (!bytes || bytes.length === 0) return;
      if (this.hosting) this.hear(id, link, bytes); else this.hearHost(link, bytes);
    });
    c.on('close', () => { link.ready = false; });
    c.on('error', () => { link.ready = false; });
  }

  private addToHost(link: Link) { this.host.links = [...this.host.links.filter((l) => l.relayed !== link.relayed), link]; }

  /** The way through the website's own server. It works on any network, but takes a little longer. */
  private connectRelay() {
    if (!this.relay || this.routes === 'direct' || this.state === 'closed') return;
    this.socketTried = Date.now();
    // The old connection stays until the new one works. A host keeps it even then, in case it is on another computer.
    const old = this.socket;
    const replace = () => { if (old && old.readyState <= 1) old.close(); };
    let socket: WebSocket;
    try { socket = new WebSocket(`${this.relay}?role=${this.hosting ? 'host' : 'guest'}&hall=${this.code}&id=${this.id}`); } catch { return; }
    this.socket = socket;
    socket.binaryType = 'arraybuffer';
    if (this.hosting) {
      const links = new Map<string, Link>();
      const latin = new TextDecoder('latin1');
      const linkTo = (id: string): Link => {
        const known = links.get(id);
        if (known) return known;
        const name = new TextEncoder().encode(id);
        const link: Link = {
          relayed: true, ready: true, heard: Date.now(), close: () => { links.delete(id); },
          send: (bytes) => { if (socket.readyState !== WebSocket.OPEN) return; const out = new Uint8Array(bytes.length + 8); out.set(name); out.set(bytes, 8); socket.send(out); },
        };
        links.set(id, link);
        return link;
      };
      const line = { heard: Date.now(), linkTo };
      socket.onopen = () => {
        if (this.state === 'closed') { socket.close(); return; }
        line.heard = this.socketBorn = Date.now();
        this.lines.set(socket, line);
        if (this.lines.size > MOST_LINES) [...this.lines.keys()][0].close();
        socket.send(new Uint8Array([0]));
      };
      socket.onmessage = (e) => {
        const all = new Uint8Array(e.data as ArrayBuffer);
        line.heard = Date.now();
        // Any answer means that the relay has this hall for us, and did not turn us away
        if (this.state === 'joining') { this.state = 'open'; this.events.change(); }
        if (all.length < 9) return;
        const id = latin.decode(all.subarray(0, 8));
        this.hear(id, linkTo(id), all.subarray(8));
      };
      socket.onclose = (e) => {
        for (const l of links.values()) l.ready = false;
        this.lines.delete(socket);
        if (this.state === 'closed') return;
        // The relay has put a newer connection of ours in place of this one, so everyone can be reached through that right away
        const newer = e.code === 4010 && this.socket ? this.lines.get(this.socket) : undefined;
        if (newer) for (const p of this.people.values()) p.links = p.links.map((l) => (l === links.get(p.id) ? newer.linkTo(p.id) : l));
        this.turnedAway = TURNED_AWAY[e.code] ?? '';
        if (e.code !== 4009) return;
        // The host before this one may still be on their way out, so the next try can work.
        if (this.given && Date.now() - this.born < 4000) return;
        // Somebody else has this code. If it is a new hall, take another one. If it was ours, someone carried on with it.
        if (this.state === 'joining' && !this.given) { this.code = random(5, LETTERS); this.events.change(); void this.meet(); this.connectRelay(); } else this.events.moved();
      };
      return;
    }
    const link: Link = { relayed: true, ready: false, heard: Date.now(), send: (bytes) => { if (socket.readyState === WebSocket.OPEN) socket.send(bytes); }, close: () => socket.close() };
    // The old connection works until the host has answered on the new one, because the new one may have reached a computer without this hall.
    const change = () => { if (this.host.links.includes(link)) return; this.addToHost(link); this.socketBorn = Date.now(); replace(); };
    socket.onopen = () => { link.ready = true; link.heard = Date.now(); this.useNewer = () => { if (link.ready) change(); }; if (!this.host.links.some((l) => l.relayed && l.ready)) change(); this.hello(link); };
    socket.onmessage = (e) => { const bytes = new Uint8Array(e.data as ArrayBuffer); this.refused = 0; change(); if (bytes.length > 0) this.hearHost(link, bytes); };
    socket.onclose = (e) => {
      link.ready = false;
      if (this.socket === socket && old?.readyState === WebSocket.OPEN) this.socket = old;
      // On the same computer, the relay closes the old connection as soon as there is a new one
      if (this.socket !== socket) this.useNewer?.();
      if (e.code === 4004) { this.nobody |= 2; this.refused++; }
      this.turnedAway = e.code === 4013 ? '' : TURNED_AWAY[e.code] ?? '';
      if (e.code === 4010 && this.socket === socket) this.close('You opened this hall in another tab, so you play there now.', true);
      if (e.code === 4013 && this.state === 'joining') this.close(`This hall is full. ${MOST} people can play together.`);
    };
  }

  /** Once a second: say you are still here, notice who is not, and mend what has broken. */
  private pulse() {
    const now = Date.now();
    // This computer or phone was asleep, so nobody could be heard. Start counting again.
    if (now - this.pulsed > 4000) { this.host.heard = now; for (const p of this.people.values()) p.heard = now; for (const l of this.lines.values()) l.heard = Math.min(l.heard, now - DEAD_AFTER + 2500); }
    this.pulsed = now;
    const socketDown = !this.socket || this.socket.readyState > 1;
    const beat = () => pack({ t: 'ping', at: performance.now(), match: this.match });
    if (this.hosting) {
      for (const [line, { heard }] of [...this.lines]) {
        if (now - heard > DEAD_AFTER) { this.lines.delete(line); line.close(); } else if (line.readyState === WebSocket.OPEN) line.send(new Uint8Array([0])); // the relay answers this itself
      }
      // The website runs on several computers. If a guest cannot be heard, the host and the guest may have reached different ones, so go to another one as well.
      const people = [...this.people.values()];
      const relayed = people.some((p) => p.links.some((l) => l.relayed && l.ready && now - l.heard < STALE_AFTER));
      const lost = people.some((p) => now - p.heard > STALE_AFTER);
      if (now - this.socketTried > (this.lines.size === 0 ? (socketDown ? 1000 : 5000) : lost ? 3000 : relayed ? Infinity : 40_000)) this.connectRelay();
      if (this.lines.size > 0 && now - this.socketBorn > TOO_OLD.host && now - this.socketTried > 10_000) this.connectRelay();
      // Someone else may still have had the code, such as this same person before a reload
      if (this.peer?.destroyed && now - this.directTried > 10_000) void this.meet();
      if (this.state === 'joining' && now - this.born > 15_000) { this.close(this.turnedAway || 'Could not reach the internet to open a hall. Check your connection and try again.'); return; }
      for (const p of [...this.people.values()]) { p.links.forEach((l) => { if (l.ready) l.send(beat()); }); if (now - p.heard > GONE_AFTER) this.drop(p); }
      if (this.people.size > 0) this.tellAll();
      return;
    }
    const direct = this.host.links.find((l) => !l.relayed && l.ready && now - l.heard < STALE_AFTER);
    this.host.links.forEach((l) => { if (l.ready) l.send(beat()); });
    // The relay is only needed while there is no direct way.
    if (direct && this.socket && !socketDown && now - this.born > 8000) this.socket.close();
    const byRelay = this.host.links.find((l) => l.relayed && l.ready);
    const dead = !socketDown && byRelay && now - byRelay.heard > DEAD_AFTER;
    if (!direct && now - this.socketTried > (socketDown ? (this.refused > 5 ? 4000 : 1500) : dead ? 3000 : now - this.socketBorn > TOO_OLD.guest ? 10_000 : Infinity)) this.connectRelay();
    if (!direct && now - this.directTried > (this.state === 'open' ? 15_000 : 9000)) void this.meet();
    if (this.state === 'joining') {
      // The host may only be away for a moment: sending the invite from a phone puts the game to sleep. So keep trying for a while.
      if (now - this.born > 45_000) this.close(this.nobody === 3 ? `There is no hall with the code ${this.code}. Check the code, and that your friend still has the hall open.` : this.turnedAway || `Could not get into hall ${this.code}. Check the code, or ask your friend to open a new hall.`);
      else this.events.change();
    } else if (now - this.host.heard > GIVE_UP_AFTER) this.close('The host has been gone for five minutes.');
    else if (now - this.host.heard > STALE_AFTER) this.events.change();
  }

  /** The page is on the screen again, or the phone is back on the internet: do not wait for the next try. */
  wake() {
    if (this.state === 'closed') return;
    if (this.socket?.readyState !== WebSocket.OPEN) this.socketTried = 0;
    this.pulse();
  }
}

/** Counts what comes in on a connection. True when it is far more than the game would ever send. */
function tooMany(link: Link): boolean {
  const now = Date.now();
  if (now - (link.since ?? 0) > 1000) { link.since = now; link.count = 0; }
  link.count = (link.count ?? 0) + 1;
  return link.count > MOST_A_SECOND;
}
