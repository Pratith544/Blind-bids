import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HOST, type Bought, type Face, type News, type Seen } from '../rules/match';
import { RULES } from '../rules/numbers';
import { cloth, Crowd, podium, room, Screen, stand, table, THIN, weave } from './hall';
import { ball, box, can, melt, paint, pipe, V } from './kit';
import { bones, thing } from './models';
import { bodyOf, flyingGoggles, food, gavel, hand, paddle, Person } from './people';

/** Everything you see. It is told what your player may know (`Seen`) and what happened (`News`), and never asks for more. */
const EYE = V(0, 1.5, 4.12), RING = 3.35, HOST_AT = V(2, 0.34, -4.35), TOP = 0.45;
/** Where the tables are, in degrees round the hall from yours. The first is your own, and the rest go round from your right. */
const ANGLES = [0, 37, 72, 107, -107, -72, -37];
const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
type Show = { t: number; long: number; each: (k: number) => void; done?: () => void };
type Throw = { g: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; t: number; long: number; key: number; mine: boolean };
type Chair = { person: Person; busy: number; messy: number; turn: number; prizes: THREE.Group; seat: THREE.Group };

export class View {
  yaw = 0;
  pitch = -0.03;
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(58, 1, 0.05, 40);
  private screen = new Screen();
  private crowd = new Crowd();
  private chairs: (Chair | null)[] = [];
  private host = new Person('host');
  private guest = new Person('host');
  private hostSpot = new THREE.Group();
  private guestSpot!: THREE.Group;
  private lump = new THREE.Group();
  private cover?: THREE.Mesh;
  private inside?: THREE.Object3D;
  private shows: Show[] = [];
  private throws: Throw[] = [];
  private drops: { m: THREE.Mesh; v: THREE.Vector3; t: number }[] = [];
  private goggles = flyingGoggles();
  private gogglesT = -1;
  private hands = { right: new THREE.Group(), left: new THREE.Group() };
  private mine = new THREE.Group();
  private stageShow = new THREE.Group();
  private winners = new Map<number, Person>();
  /** What only you see: the thing you just bought, right in front of you. */
  private secret = new THREE.Group();
  /** Mr Gavelwala is saying something. */
  talking = false;
  private spoke = false;
  private t = 0;
  private seen!: Seen;
  private slow = 0;
  private level = 0;
  private key: THREE.SpotLight;
  private shift = { x: 0, y: 0 };
  private size = { w: 0, h: 0 };
  private stay = 0;
  /** Which lump this is. Things that were still going on with an older one must leave a new one alone. */
  private turnOf = 0;
  private bump = 0;
  private fling = 0;

  /** Your own seat. In a hall with friends, everyone sees the hall from their own chair. */
  private readonly my: number;

  constructor(private canvas: HTMLCanvasElement, first: Seen) {
    this.my = first.me;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
    const S = this.scene; S.background = new THREE.Color('#0c0826'); S.fog = new THREE.Fog('#130c38', 9, 24);
    const pm = new THREE.PMREMGenerator(r); S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.4; pm.dispose();
    S.add(room(), this.crowd.group, this.lump, this.goggles, this.stageShow, this.cam); this.goggles.visible = false;
    this.screen.mesh.position.set(0, 3.3, -7.3); S.add(this.screen.mesh);
    S.add(new THREE.HemisphereLight('#cbb8ff', '#5a2f7a', 1.05));
    const k = this.key = new THREE.SpotLight('#fff0d2', 170, 16, 0.66, 0.55, 1.7); k.position.set(1.2, 6.2, 3.4); k.target.position.set(0, 0.9, 0); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.025; k.shadow.camera.near = 1; k.shadow.camera.far = 12; S.add(k, k.target);
    const warm = new THREE.PointLight('#fff2de', 40, 14, 1.6); warm.position.set(0, 4.6, 0.6); S.add(warm);
    for (const [x, z, c] of [[-6, -3, '#4f8bff'], [6, -3, '#ff4fa3'], [0, 6.5, '#b98bff']] as const) { const p = new THREE.PointLight(c, 20, 12, 1.7); p.position.set(x, 3.6, z); S.add(p); }

    first.seats.forEach((b, i) => {
      if (i === this.my) { this.chairs.push(null); return; }
      const degrees = this.angle(i), a = (degrees * Math.PI) / 180, lean = Math.abs(degrees) > 100 ? Math.sign(a) * 1.05 : Math.abs(degrees) > 60 ? Math.sign(a) * 0.3 : 0, g = new THREE.Group(), p = new Person(b.look), prizes = new THREE.Group();
      prizes.position.set(0.12, 0.76, 0.1); const body = new THREE.Group(); body.position.z = -0.52; body.rotation.y = lean; p.group.position.z = 0; body.add(p.group);
      g.add(table(b.colour, b.sign), body, prizes); g.position.set(Math.sin(a) * RING, 0, Math.cos(a) * RING); g.rotation.y = a + Math.PI; S.add(g);
      const q = paddle(b.colour, String(i || 7)); p.hold('right', q); q.visible = false;
      this.pile(prizes, b.items);
      this.chairs.push({ person: p, busy: 0, messy: 0, turn: a + Math.PI + lean, prizes, seat: g }); p.group.userData.paddle = q;
    });
    const own = first.seats[this.my]; this.pile(this.mine, own.items);
    const mine = table(own.colour, own.sign, false); mine.position.set(0, 0, 3.42); mine.rotation.y = Math.PI; this.mine.position.set(-0.35, 0.76, 3.3); S.add(mine, this.mine);
    this.hostSpot.position.copy(HOST_AT); this.hostSpot.rotation.y = -0.3; const desk = podium(); this.host.group.position.y = 0; const hb = new THREE.Group(); hb.position.y = 0.22; hb.add(this.host.group); this.hostSpot.add(desk, hb); S.add(this.hostSpot);
    this.host.right('gavel'); this.host.hold('right', gavel()); this.host.left('rest'); this.host.eyes('plain', 0.25);
    this.guest.group.visible = false; const gb = new THREE.Group(); this.guestSpot = gb; gb.position.set(0.98, 0.42, 1.95); gb.rotation.y = -0.3; gb.add(this.guest.group); this.guest.stand(true); this.guest.left('beg'); this.guest.right('rest'); this.guest.eyes('plain', 0.35); this.guest.want = { yaw: -0.14, pitch: 0.02 }; S.add(gb);
    this.makeHands(own.look, own.colour); this.see(first); this.resize();
    // Someone who comes in halfway finds the lump already standing there.
    if (first.phase === 'roll' || first.phase === 'clue' || first.phase === 'bid') this.bring(first, false);
  }

  private angle(seat: number) { return ANGLES[(seat - this.my + ANGLES.length) % ANGLES.length]; }
  /** Lumps that somebody bought before you came in. */
  private pile(box_: THREE.Group, n: number) { for (let i = 0; i < n; i++) this.shelve(box_, cloth('cone', i + 1).geometry, i + 1); }
  private shelve(box_: THREE.Group, g: THREE.BufferGeometry, colour: number) { const small = new THREE.Mesh(g, weave(colour)), n = box_.children.length; small.scale.setScalar(0.17); small.position.set((n % 3) * 0.24, 0.075, Math.floor(n / 3) * -0.2); small.rotation.y = n * 1.3; small.castShadow = true; box_.add(small); }

  private makeHands(look: string, colour: string) {
    const body = bodyOf(look), skin = paint(body.skin), sleeve = body.sleeve ?? body.coat, limb = (s: number) => { const g = new THREE.Group(); g.add(pipe([V(s * 0.16, -0.42, 0.34), V(s * 0.09, -0.22, 0.16), V(0, -0.05, 0)], 0.058, sleeve)); const c = can(0.066, 0.066, body.cuff === false ? 0.001 : 0.04, body.cuff === false ? sleeve : '#ffffff', 0, -0.04, 0); c.rotation.z = s * 0.4; const h = hand(skin, true); h.scale.set(s, 1, 1); g.add(c, h); return melt(g); };
    const { right, left } = this.hands; right.add(limb(1), (() => { const p = paddle(colour, String(this.my || 7)); p.position.set(0, 0.05, 0.03); return p; })()); left.add(limb(-1));
    this.cam.add(right, left, this.secret);
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; if (w === this.size.w && h === this.size.h) return;
    this.size = { w, h }; const a = w / h; this.cam.aspect = a; this.cam.fov = a > 1.2 ? 60 : a > 0.8 ? 68 : 78; this.guestSpot.position.x = Math.min(0.98, 0.35 + a * 0.55); this.setQuality();
  }
  private setQuality() {
    const best = Math.min(devicePixelRatio || 1, 2), r = [best, Math.min(best, 1.25), 1, 0.75][this.level] ?? 0.6; this.r.setPixelRatio(r); this.r.setSize(this.size.w, this.size.h, false);
    if (this.level >= 2) this.r.shadowMap.enabled = this.key.castShadow = false; this.frame_();
  }
  private frame_() { const { w, h } = this.size, { x, y } = this.shift; if (x || y) this.cam.setViewOffset(w, h, x * w, y * h, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); }
  /** Moves the middle of the picture, to make room for a panel. Parts of the width and height. */
  makeRoom(x: number, y: number) { if (x === this.shift.x && y === this.shift.y) return; this.shift = { x, y }; this.frame_(); }

  // ---- questions the buttons ask ----

  private headOf(seat: number) { if (seat === HOST) return this.hostSpot.localToWorld(V(0, 1.6, 0)); const c = this.chairs[seat]; return c ? c.person.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.15, 0)) : EYE.clone().add(V(0, -0.12, -0.1)); }
  /** Who is in the middle of your view, or null. */
  aim(): number | null {
    const ahead = this.cam.getWorldDirection(V(0, 0, 0)); let best: number | null = null, least = 0.24;
    for (const i of [HOST, ...this.chairs.keys()]) {
      if (i === this.my) continue; const d = this.headOf(i).sub(EYE).normalize().angleTo(ahead), room = i === HOST ? d * 2.2 : d; if (room < least) { least = room; best = i; } }
    return best;
  }
  /** Where something is on the screen, in pixels, or null if it is behind you. */
  private where(p: THREE.Vector3) { const q = p.clone().project(this.cam); return q.z > 1 ? null : { x: ((q.x + 1) / 2) * this.size.w, y: ((1 - q.y) / 2) * this.size.h }; }
  markAt(seat: number) { return this.where(this.headOf(seat).add(V(0, 0.42, 0))); }
  /** From the middle of the picture to its side, in radians. */
  halfWidth() { return Math.atan(Math.tan((this.cam.fov * Math.PI) / 360) * this.cam.aspect); }
  gogglesAt() { return this.goggles.visible ? this.where(this.goggles.position) : null; }
  /** How far round the goggles are from where you look, in radians. Below 0 is left. Null if there are none in the air. */
  gogglesSide() { if (!this.goggles.visible || this.gogglesT < 0) return null; const p = this.goggles.position, a = Math.atan2(p.x, EYE.z - p.z) - this.yaw; return Math.atan2(Math.sin(a), Math.cos(a)); }
  /** The side that food for you comes from: how far round from where you look, in radians. */
  incoming() { const f = this.throws.find((x) => x.mine); if (!f) return null; const d = f.from.clone().sub(EYE); return Math.atan2(Math.sin(Math.atan2(d.x, -d.z) - this.yaw), Math.cos(Math.atan2(d.x, -d.z) - this.yaw)); }

  // ---- what happens ----

  private play(long: number, each: (k: number) => void, done?: () => void) { this.shows.push({ t: 0, long, each, done }); each(0); }
  private react(seat: number, long: number, f: (p: Person) => void) { const c = this.chairs[seat]; if (!c) return; c.busy = Math.max(c.busy, long); f(c.person); }

  hear(n: News, seen: Seen) {
    if (n.what === 'phase') this.phase(n.phase, seen);
    if (n.what === 'bid') { this.crowd.excite(0.25); this.host.want = this.turnTo(HOST, n.seat); if (n.seat === this.my) this.bump = 1; else this.react(n.seat, 0.5, (p) => { p.right('up'); p.mouth('open'); p.eyes('plain'); }); }
    if (n.what === 'count') this.bang(0.5);
    if (n.what === 'sold') this.sold(n.seat, n.from);
    if (n.what === 'face') this.faced(n.seat, n.face);
    if (n.what === 'offered' && n.seat !== this.my) this.react(n.seat, 1.6, (p) => { p.right('up'); p.left('point'); p.mouth('smile'); });
    if (n.what === 'bribe' && n.seat !== this.my) { const note = box(0.13, 0.002, 0.07, '#8fd14f', 0, 0, 0, 0.001), a = this.headOf(n.seat).add(V(0, -0.35, 0)), b = this.headOf(HOST); this.scene.add(note); this.react(n.seat, 1.2, (p) => { p.left('point'); p.eyes('plain', -0.3); p.mouth('smile'); }); this.play(1.3, (k) => { note.position.lerpVectors(a, b, k); note.position.y += Math.sin(k * Math.PI) * 0.5; note.rotation.set(k * 9, k * 7, 0); }, () => this.scene.remove(note)); }
    if (n.what === 'whisper') { this.stay = 3.2; this.guest.mouth(n.told ? 'open' : 'grit'); this.guest.left(n.told ? 'chin' : 'point'); }
    if (n.what === 'throw') this.launch(n);
    if (n.what === 'hit') this.hit(n);
    if (n.what === 'dodge') { const f = this.throws.find((x) => x.key === n.key); if (f) { f.from = f.g.position.clone(); f.to = f.to.clone().multiplyScalar(1.7).setY(0.2); f.t = 0; f.long = 0.5; f.mine = false; } this.react(n.to, 0.9, (p) => p.mouth('laugh')); }
    if (n.what === 'caught') this.caught(n.seat);
    if (n.what === 'look' && n.seat !== this.my) this.react(n.seat, RULES.look, (p) => { p.goggles(true); p.mouth('open'); this.chairs[n.seat]!.busy = RULES.look; });
  }

  private phase(phase: Seen['phase'], seen: Seen) {
    if (phase === 'roll') {
      if (seen.again) this.unshelve(seen.again.seller, seen.again.place);
      this.bring(seen, true);
    }
    if (phase === 'peek' && seen.leader !== null && seen.leader !== this.my) this.react(seen.leader, RULES.time.peek, (p) => { p.right('rest'); p.left('chin'); p.mouth('open'); p.eyes('wide', 0.2); p.want = { yaw: 0, pitch: 0.55 }; });
    if (phase !== 'peek') this.secret.clear();
    if (phase === 'clue' && seen.asking) { this.stay = 0; this.guest.group.visible = true; this.guest.left('beg'); this.play(0.45, (k) => { this.guest.duck((1 - ease(k)) * 2.6); }); this.guest.mouth('smile'); }
    // If he has something to whisper to you, he stays a little longer.
    if (phase === 'bid' && this.guest.group.visible) { const now = this.turnOf; setTimeout(() => now === this.turnOf && this.play(0.35, (k) => this.guest.duck(k * 2.6), () => { this.guest.group.visible = false; }), this.stay * 1000); }
    if (phase === 'goggles') { this.gogglesT = 0; this.crowd.excite(0.8); }
    if (phase === 'end') { this.lump.visible = false; this.uncover(); this.guest.group.visible = false; this.crowd.excite(1); }
  }

  /** Something leaves a table, and the rest moves up. */
  private unshelve(seat: number, place: number) {
    const box_ = seat === this.my ? this.mine : this.chairs[seat]!.prizes, gone = box_.children[place]; if (gone) box_.remove(gone);
    box_.children.forEach((c, n) => { c.position.set((n % 3) * 0.24, 0.075, Math.floor(n / 3) * -0.2); });
  }
  /** Where a lump lands when someone buys it, just above their table. */
  private spotOf(seat: number) { return seat === this.my ? V(this.mine.position.x, 0.4, 3.1) : V(0, 0, 0).setFromMatrixPosition(this.chairs[seat]!.seat.matrixWorld).multiplyScalar(0.9).setY(0.4); }

  /** Your own peek: the cloth flies off, and only your screen shows it. */
  private unveil(seen: Seen) {
    const it = thing(seen.peek!.thing.id), c = cloth(seen.shape, seen.dye), g = new THREE.Group(), tall = this.cam.aspect < 1, size = tall ? 0.62 : 0.86; it.visible = false; g.add(it, c);
    this.secret.clear(); this.secret.add(g); this.secret.position.set(tall ? 0 : 0.42, tall ? 0.02 : -0.55, -2.1); this.secret.rotation.x = 0.12; g.scale.setScalar(size);
    this.play(1.4, (k) => { const s = Math.max(0, (k - 0.35) / 0.65); g.scale.setScalar(size * ease(k / 0.3)); if (k < 0.35) { c.rotation.z = Math.sin(k * 90) * 0.05; return; } it.visible = true; c.position.set(s * 0.5, ease(s) * 2.4, -s * 0.6); c.rotation.set(s * 2.2, s * 1.4, s * 2); c.scale.setScalar(1 - s * 0.75); }, () => { c.visible = false; });
  }

  /** Everyone sees the face, on the big screen and at the table. */
  private faced(seat: number, face: Face) {
    this.crowd.excite(face === 'laugh' ? 1 : face === 'cry' ? 0.5 : 0.15);
    for (const [k, o] of this.chairs.entries()) if (o && k !== seat && o.busy < 0.3) this.react(k, 2.2, (p) => { p.want = this.turnTo(k, seat); p.mouth(face === 'laugh' ? 'open' : face === 'cry' ? 'laugh' : 'worry'); p.eyes(face === 'cry' ? 'shut' : 'plain', 0.2); });
    const c = this.chairs[seat]; if (!c) return; c.busy = 0;
    this.react(seat, 4, (p) => {
      p.want = { yaw: this.turnTo(seat, this.my).yaw, pitch: face === 'laugh' ? -0.18 : face === 'cry' ? 0.12 : 0 };
      if (face === 'laugh') { p.right('cheer'); p.left('cheer'); p.mouth('laugh'); p.eyes('shut', 0.2); p.shake = 1.2; }
      if (face === 'cry') { p.right('face'); p.left('face'); p.mouth('open'); p.eyes('shut', 0.35); p.shake = 0.9; }
      if (face === 'blank') { p.right('cross'); p.left('cross'); p.mouth('grit'); p.eyes('plain', 0); }
    });
    if (face === 'cry') for (let i = 0; i < 7; i++) setTimeout(() => this.burst(this.headOf(seat).add(V(0, -0.05, 0)), '#6fd8ff', 5), i * 330);
  }

  /** A new lump. It falls from the ceiling, or comes back from a table. If you come in when it is already there, it just stands there. */
  private bring(seen: Seen, fall: boolean) {
    const now = ++this.turnOf; this.guest.group.visible = false;
    this.uncover(); this.lump.clear(); this.lump.visible = true; this.lump.scale.setScalar(1); this.lump.position.set(0, 0, 0); this.lump.rotation.y = seen.dye * 1.9;
    this.lump.add(stand(TOP)); this.cover = cloth(seen.shape, seen.dye); this.cover.position.y = TOP; this.lump.add(this.cover);
    if (fall && seen.again) { const from = this.spotOf(seen.again.seller); this.play(1.1, (k) => { if (now !== this.turnOf) return; const e = ease(k); this.lump.position.lerpVectors(from, V(0, 0, 0), e); this.lump.position.y += Math.sin(k * Math.PI) * 0.9; this.lump.scale.setScalar(0.22 + 0.78 * e); }, () => { if (now !== this.turnOf) return; this.lump.scale.setScalar(1); this.lump.position.set(0, 0, 0); }); }
    else if (fall) this.play(1.5, (k) => { if (now !== this.turnOf) return; const drop = Math.min(1, k / 0.55), bounce = k < 0.55 ? 0 : Math.abs(Math.sin(((k - 0.55) / 0.45) * Math.PI * 2)) * (1 - k) * 0.55; this.lump.position.y = (1 - drop * drop) * 5.2 + bounce; const s = k < 0.55 ? 1 : 1 - Math.sin(((k - 0.55) / 0.45) * Math.PI) * 0.1; this.lump.scale.set(2 - s, s, 2 - s); }, () => { if (now !== this.turnOf) return; this.lump.scale.setScalar(1); this.lump.position.y = 0; });
    this.crowd.excite(0.5); for (const c of this.chairs) if (c) { c.person.mouth('smile'); c.person.eyes('plain'); }
  }

  private bang(hard: number) {
    this.host.mouth('open'); this.play(0.32, (k) => { this.host.group.rotation.x = Math.sin(k * Math.PI) * 0.16 * (0.6 + hard); this.host.right(k > 0.3 && k < 0.8 ? 'point' : 'gavel'); }, () => { this.host.group.rotation.x = 0; this.host.right('gavel'); this.host.mouth('smile'); });
  }

  private sold(buyer: number | null, from_: number | null) {
    // If nobody wants something that was sold on, it goes back to where it came from.
    const seat = buyer ?? from_;
    const now = this.turnOf;
    this.bang(1.2); this.crowd.excite(0.9);
    const g = this.lump, from = V(0, 0, 0), to = seat === null ? V(0, 6, 0) : this.spotOf(seat), cover = this.cover, colour = this.seen.dye;
    if (buyer !== null && buyer !== this.my) this.react(buyer, 2.4, (p) => { p.right('cheer'); p.left('cheer'); p.mouth('laugh'); p.eyes('plain', 0.2); });
    setTimeout(() => this.play(0.9, (k) => { if (now !== this.turnOf) return; const e = k * k * (3 - 2 * k); g.position.lerpVectors(from, to, e); g.position.y += Math.sin(k * Math.PI) * 0.8; g.scale.setScalar(1 - 0.78 * e); g.rotation.y += 0.09; }, () => {
      if (now === this.turnOf) g.visible = false; if (seat === null || !cover) return;
      this.shelve(seat === this.my ? this.mine : this.chairs[seat]!.prizes, cover.geometry, colour);
    }), 900);
  }

  private launch(n: Extract<News, { what: 'throw' }>) {
    const g = food(n.food), from = n.from === this.my ? this.cam.localToWorld(V(-0.3, -0.15, -0.6)) : this.headOf(n.from).add(V(0, 0.25, 0)), ahead = this.cam.getWorldDirection(V(0, 0, 0));
    const to = n.to === null ? (n.from === this.my ? EYE.clone().addScaledVector(ahead, 7).setY(Math.max(0.1, 1.5 + ahead.y * 7)) : V(0, 1, 0)) : this.headOf(n.to);
    g.scale.setScalar(1.35); this.scene.add(g); g.position.copy(from);
    if (n.from === this.my) this.fling = 1;
    else this.react(n.from, 0.9, (p) => { p.left('throw'); p.mouth('grit'); p.eyes('plain', -0.35); this.play(0.5, (k) => { if (k > 0.4) p.left('point'); }, () => p.left('rest')); });
    this.throws.push({ g, from, to, t: 0, long: n.flight, key: n.key, mine: n.to === this.my });
  }

  private hit(n: Extract<News, { what: 'hit' }>) {
    const i = this.throws.findIndex((x) => x.key === n.key); const at = i >= 0 ? this.throws[i].to.clone() : this.headOf(n.to); if (i >= 0) { this.scene.remove(this.throws[i].g); this.throws.splice(i, 1); }
    const c = { tomato: '#d8261c', egg: '#ffd35c', pepper: '#4b3a33', cake: '#fff5f7' }[n.food]; if (n.to !== this.my) this.burst(at, c); this.crowd.excite(1);
    if (n.to === HOST) { this.host.splat(n.food); this.host.shake = 1; this.host.eyes('wide', -0.3); this.host.mouth('grit'); setTimeout(() => { this.host.splat(null); this.host.eyes('plain', 0.25); this.host.mouth('smile'); }, 5000); return; }
    for (const [k, o] of this.chairs.entries()) if (o && k !== n.to && o.busy < 0.3) this.react(k, 1.4, (p) => { p.mouth('laugh'); p.eyes(k % 2 ? 'shut' : 'plain', 0.2); });
    this.react(n.to, 1.7, (p) => { p.splat(n.food); p.shake = 1; p.right('face'); p.left('face'); p.mouth('open'); p.eyes('shut'); }); const hitOne = this.chairs[n.to]; if (hitOne) { hitOne.busy = 1.7; hitOne.messy = 7; }
  }
  private burst(at: THREE.Vector3, colour: string, many = 12) { for (let i = 0; i < many; i++) { const m = ball(0.02 + Math.random() * 0.025, colour, at.x, at.y, at.z); this.scene.add(m); this.drops.push({ m, v: V(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).multiplyScalar(3.4), t: 0 }); } }

  private caught(seat: number | null) {
    const from = this.goggles.position.clone(); this.gogglesT = -1; if (!this.goggles.visible) return;
    if (seat === null) { this.play(0.6, (k) => { this.goggles.position.set(from.x, from.y - k * k * from.y, from.z); }, () => { this.goggles.visible = false; }); return; }
    if (seat !== this.my) this.react(seat, 1.8, (p) => { p.right('cheer'); p.left('cheer'); p.mouth('laugh'); });
    this.play(0.45, (k) => this.goggles.position.lerpVectors(from, seat === this.my ? this.cam.localToWorld(V(0, -0.1, -0.3)) : this.headOf(seat), ease(k)), () => { this.goggles.visible = false; });
  }

  /** The cloth goes see-through for you, or back. */
  private uncover() { if (this.inside) { this.lump.remove(this.inside); this.inside = undefined; } if (this.cover) { this.cover.material = weave(this.seen?.dye ?? 0); this.cover.castShadow = true; } }

  see(seen: Seen) {
    // Nobody wants him here, so he goes back to his desk.
    if (seen.offer === 0 && this.seen?.offer === null && this.guest.group.visible) { this.guest.mouth('worry'); this.play(0.45, (k) => this.guest.duck(k * 2.6), () => { this.guest.group.visible = false; }); }
    this.seen = seen;
    if (seen.peek && !this.secret.children.length) this.unveil(seen);
    if (seen.thing && !this.inside && this.cover) { this.inside = bones(seen.thing.id); this.inside.position.y = TOP; this.lump.add(this.inside); this.cover.material = THIN; this.cover.castShadow = false; }
    if (!seen.thing && this.inside) this.uncover();
    const who = seen.leader === null ? null : seen.seats[seen.leader], lot = seen.again ? `LOT ${seen.again.lot} IS BACK` : `LOT ${seen.lot} OF ${seen.lots}`, cr = `₹${seen.price} CR`;
    if (seen.phase === 'intro') this.screen.show({ top: 'WELCOME TO', big: 'BLIND BIDS', bar: 'NO REFUNDS. NO PEEKING.' });
    else if ((seen.phase === 'roll' || seen.phase === 'clue') && seen.again) this.screen.show({ top: lot, big: 'WHO WANTS IT?', bar: `NOT ${seen.seats[seen.again.seller].name.toUpperCase()}`, colour: seen.seats[seen.again.seller].colour });
    else if (seen.phase === 'peek' && who) this.screen.show(seen.face ? { top: who.name.toUpperCase(), face: seen.face, bar: { laugh: 'IS SO HAPPY', cry: 'IS IN TEARS', blank: 'SAYS NOTHING' }[seen.face], colour: who.colour } : { top: who.name.toUpperCase(), big: 'IS PEEKING', bar: 'WATCH THE FACE', colour: who.colour });
    else if (seen.phase === 'roll' || seen.phase === 'clue') this.screen.show({ top: lot, big: 'WHAT IS IT?' });
    else if (seen.phase === 'bid') this.screen.show(who ? { top: lot, big: cr, bar: who.sign, colour: who.colour, count: seen.count + 1 } : { top: lot, big: `₹${seen.next} CR`, bar: 'WHO WILL START?', colour: '#4a3a92' });
    else if (seen.phase === 'sold') this.screen.show(who ? { top: 'SOLD FOR', big: cr, bar: who.sign, colour: who.colour, count: 3 } : { top: lot, big: 'NOBODY?', bar: seen.again ? `BACK TO ${seen.seats[seen.again.seller].name.toUpperCase()}` : 'IT GOES BACK IN THE VAN', colour: '#4a3a92' });
    else if (seen.phase === 'goggles') this.screen.show({ top: 'THE PORTER TRIPPED!', big: 'GRAB THEM', bar: 'X-RAY GOGGLES' });
    else this.screen.show({ top: 'CHAMPION BIDDER', big: seen.results ? seen.seats[seen.results[0].seat].name.toUpperCase() : '', bar: seen.results ? seen.seats[seen.results[0].seat].sign : '', colour: seen.results ? seen.seats[seen.results[0].seat].colour : undefined });
  }

  /** After the match: one bidder and everything they bought. The cloths come off one after another. */
  reveal(seat: number, bought: Bought[], glad = false) {
    this.stageShow.clear(); this.shows = [];
    // Further away when there is more to show, or when the screen is narrow.
    this.stageShow.position.set(bought.length ? 0.45 : 0, 0, -0.55 * Math.min(4, bought.length) - (this.cam.aspect < 1 ? 1.1 : 0)); this.stageShow.scale.setScalar(this.cam.aspect < 1 ? Math.max(0.55, 1 - 0.13 * bought.length) : 1);
    let p = this.winners.get(seat); if (!p) { p = new Person(this.seen.seats[seat].look); p.stand(true); this.winners.set(seat, p); }
    const n = Math.max(1, bought.length), small = n > 3 ? 0.78 : 1, gap = 1.42 * small, wide = (n - 1) * gap, spot = new THREE.Group(); spot.position.set(-wide / 2 - (bought.length ? 1.12 : 0), 0.44, 0.5); spot.add(p.group); this.stageShow.add(spot);
    p.mouth('worry'); p.eyes('wide', 0.2); p.left('chin'); p.right('rest'); p.want = { yaw: bought.length ? 0.6 : 0, pitch: 0 };
    if (glad) { p.mouth('laugh'); p.eyes('plain', 0.2); p.left('cheer'); p.right('cheer'); this.crowd.excite(1); }
    let sum = 0;
    bought.forEach((b, i) => {
      const g = new THREE.Group(), c = cloth(b.shape, b.lot), it = thing(b.thing.id); g.position.set(-wide / 2 + i * gap + 0.15, 0, 0.7); g.scale.setScalar(small); it.position.y = c.position.y = 0.35; it.rotation.y = b.shape === 'beast' ? 0.75 : -0.25; it.visible = false; g.add(stand(0.35), it, c); this.stageShow.add(g);
      const wait = 0.7 + i * 0.9; this.play(wait + 0.8, (k) => { const s = (k * (wait + 0.8) - wait) / 0.8; if (s <= 0) return; it.visible = true; c.position.set(s * 0.5, 0.35 + ease(s) * 2.4, -s * 0.9); c.rotation.set(s * 2.2, s * 1.4, s * 2); c.scale.setScalar(1 - s * 0.75); }, () => {
        c.visible = false; sum += b.worth - b.paid; const good = b.worth >= b.paid; this.crowd.excite(good ? 0.9 : 0.5); p!.mouth(good ? 'laugh' : 'open'); p!.eyes('wide', good ? 0.1 : 0.35); p!.left(good ? 'cheer' : 'face'); p!.right(good ? 'cheer' : 'rest');
        if (i === bought.length - 1) setTimeout(() => { p!.want.yaw = 0; p!.mouth(sum >= 0 ? 'laugh' : 'worry'); p!.left(sum >= 0 ? 'cheer' : 'face'); p!.right(sum >= 0 ? 'cheer' : 'face'); p!.eyes(sum >= 0 ? 'plain' : 'wide', 0.3); }, 700);
      });
    });
  }

  private turnTo(from: number, to: number) {
    const a = this.headOf(from), b = this.headOf(to), turn = from === HOST ? -0.3 : this.chairs[from]!.turn, d = b.sub(a), yaw = Math.atan2(Math.sin(Math.atan2(d.x, d.z) - turn), Math.cos(Math.atan2(d.x, d.z) - turn));
    return { yaw: Math.max(-1.25, Math.min(1.25, yaw)), pitch: 0 };
  }

  frame(dt: number) {
    this.t += dt; const t = this.t, s = this.seen;
    // If the picture is slow, draw fewer dots, and then no shadows.
    this.slow += ((dt > 0.026 ? 1 : dt < 0.02 ? -0.4 : 0) - 0) * Math.min(dt, 0.1); this.slow = Math.max(0, this.slow); if (this.slow > 1.6 && this.level < 4) { this.slow = 0; this.level++; this.setQuality(); }
    const sway = s.dizzy > 0 ? Math.sin(t * 3) * 0.12 : 0, cough = s.cough > 0 ? Math.max(0, Math.sin(t * 13)) * 0.03 : 0;
    const low = s.ducking ? 0.72 : 0; this.cam.position.y += (EYE.y - low - this.cam.position.y) * (1 - Math.exp(-dt * 18)); this.cam.position.x = EYE.x; this.cam.position.z = EYE.z;
    this.cam.rotation.set(this.pitch - cough, -this.yaw, sway, 'YXZ');

    for (const w of [...this.shows]) { w.t += dt; w.each(Math.min(1, w.t / w.long)); if (w.t >= w.long) { this.shows.splice(this.shows.indexOf(w), 1); w.done?.(); } }
    for (const f of [...this.throws]) { f.t += dt; const k = f.t / f.long; f.g.position.lerpVectors(f.from, f.to, Math.min(1, k)); f.g.position.y += Math.sin(Math.min(1, k) * Math.PI) * 0.55; f.g.rotation.x += dt * 11; f.g.rotation.z += dt * 7; if (k > 1.25) { this.scene.remove(f.g); this.throws.splice(this.throws.indexOf(f), 1); if (!f.mine) this.burst(f.to, '#d8261c'); } }
    for (const d of [...this.drops]) { d.t += dt; d.v.y -= 9 * dt; d.m.position.addScaledVector(d.v, dt); if (d.t > 0.9 || d.m.position.y < 0) { this.scene.remove(d.m); this.drops.splice(this.drops.indexOf(d), 1); } }
    if (this.gogglesT >= 0) {
      this.gogglesT += dt; const k = (this.gogglesT - RULES.grab.from) / (RULES.grab.to - RULES.grab.from); this.goggles.visible = k > 0 && k < 1.05;
      // Quick at the sides and slow in front of you, where they float for about three seconds.
      const side = s.lot % 2 ? 1 : -1, x = 2 * k - 1, a = side * (0.4 * x + 1.2 * x ** 3); this.goggles.position.set(Math.sin(a) * 2.5, 1.5 + Math.sin(t * 2.6) * 0.12, EYE.z - Math.cos(a) * 2.5); this.goggles.rotation.set(Math.sin(t * 3) * 0.5, Math.sin(t * 2) * 0.9, Math.sin(t * 2.3) * 0.3); this.goggles.scale.setScalar(2.4); if (k >= 1.05) this.gogglesT = -1;
    }
    if (this.lump.visible && this.cover && !this.shows.length) { const itch = Math.max(0, Math.sin(t * 0.9) - 0.93) * 14; this.cover.rotation.z = Math.sin(t * 31) * 0.02 * itch; this.cover.scale.y = 1 + Math.abs(Math.sin(t * 17)) * 0.03 * itch; }

    for (const [i, c] of this.chairs.entries()) {
      if (!c) continue; const p = c.person, me = s.seats[i], lead = s.leader === i && (s.phase === 'bid' || s.phase === 'sold'); c.busy = Math.max(0, c.busy - dt); if (c.messy > 0) { c.messy -= dt; if (c.messy <= 0) p.splat(null); }
      if (c.busy <= 0) {
        p.right(lead ? 'up' : 'rest'); p.left(me.coughing ? 'chin' : (i + Math.floor(t / 7)) % 3 === 0 ? 'chin' : 'rest'); p.eyes(me.coughing ? 'shut' : 'plain', lead ? -0.1 : ((i * 7) % 5) * 0.08 - 0.12); p.mouth(me.coughing ? 'open' : lead ? 'smile' : (['smile', 'worry', 'smile', 'grit'] as const)[(i + Math.floor(t / 5)) % 4]);
        p.want = me.coughing ? { yaw: 0, pitch: 0.35 + Math.sin(t * 14) * 0.12 } : s.leader !== null && s.leader !== i && s.phase === 'bid' ? this.turnTo(i, s.leader) : Math.abs(this.angle(i)) > 100 && Math.sin(t * 0.5 + i) > 0 ? this.turnTo(i, this.my) : { yaw: Math.sin(t * 0.4 + i * 2) * 0.4, pitch: 0 };
      }
      (p.group.userData.paddle as THREE.Object3D).visible = lead || (c.busy > 0 && c.busy < 0.6 && s.phase === 'bid'); p.goggles(me.looking); p.duck(me.ducking ? 1 : 0); p.move(dt, t);
    }
    // His mouth moves while he talks.
    if (this.talking) { this.host.mouth(Math.sin(t * 21) + Math.sin(t * 13) > 0 ? 'open' : 'smile'); this.spoke = true; } else if (this.spoke) { this.host.mouth('smile'); this.spoke = false; }
    if (this.secret.children.length) this.secret.children[0].rotation.y = Math.sin(t * 0.9) * 0.5 - 0.2;
    this.host.move(dt, t); this.guest.move(dt, t); for (const p of this.winners.values()) p.move(dt, t); this.crowd.move(dt, t);

    const over = s.phase === 'end' || s.phase === 'intro', side = Math.min(0.46, 0.34 * this.cam.aspect * (this.cam.fov / 60)), up = s.leader === this.my && (s.phase === 'bid' || s.phase === 'sold') ? 1 : 0, { right, left } = this.hands; this.bump = Math.max(0, this.bump - dt * 3);
    right.visible = left.visible = !over && !s.thing && !s.peek; right.position.set(side, right.position.y + ((up ? -0.36 : -1.1) + this.bump * 0.06 - right.position.y) * (1 - Math.exp(-dt * 12)), -0.75); right.rotation.z = -0.12 + (s.cough > 0 ? Math.sin(t * 20) * 0.1 : 0);
    left.position.set(-side * 0.8, -0.95 + this.fling * 0.6, -0.75 - this.fling * 0.3); this.fling = Math.max(0, this.fling - dt * 3.2);
    this.r.render(this.scene, this.cam);
  }

  dispose() { this.r.dispose(); }
  /** For checks: how much is drawn. */
  get work() { return { ...this.r.info.render, level: this.level }; }
}
