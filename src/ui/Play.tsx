import { useEffect, useRef, useState } from 'react';
import { FACES, HOST, type Face, type News, type Seen } from '../rules/match';
import { FOODS, RULES, type Food } from '../rules/numbers';
import { View } from '../view/view';
import type { Game } from '../play/game';
import type { RoomView } from '../net/room';
import { quiet, setQuiet, sound } from '../play/sound';
import { askTilt, isPhone, mustAsk, Tilt, tiltAnswer, tiltWanted, wantTilt } from '../play/tilt';
import { Away } from './Hall';
import { Bribe } from './Bribe';
import { Peek, Sell } from './Peek';
import { hush, say as speak, talking } from '../play/voice';
import { End } from './End';
import { Arrow, Cross, FaceIcon, FoodIcon, Goggles, Mess, Speaker, Tag, Turn } from './icons';

/** For trying things out: open the game with ?check at the end, and `game` is there in the console. */
const CHECK = import.meta.env.DEV || new URLSearchParams(location.search).has('check');
/** How close to the goggles a finger has to come, in pixels. The ring around them is a little smaller. */
const REACH = 110;
/** The hall turns further than the phone, so that you can see your neighbours without leaving your chair. */
const TILT = { right: 1.5, up: 1 };
const NAMES: Record<Food, string> = { tomato: 'Tomato', egg: 'Egg', pepper: 'Pepper', cake: 'Cake' };
const FACED: Record<Face, string> = { laugh: 'laughed', cry: 'cried', blank: 'said nothing' };
const LINES = ['No touching.', 'The porter would not tell me either.', 'It is heavier than it looks.', 'My lawyer says I may not describe it.', 'I would not stand so close.', 'Please, no sniffing.', 'It came without a receipt.', 'I have been told it is legal.', 'Bid now, regret later.', 'The last one. Hold on to your purse.'];
type Hud = { seen: Seen; aim: number | null; away: boolean; incoming: number | null; mark: { x: number; y: number } | null; flying: number | null; tilt: boolean; messes: { key: number; kind: Food; left: number }[]; notes: { key: number; text: string; mine?: boolean }[] };

export function Play({ game, room, again, leave, carryOn }: { game: Game; room: RoomView | null; again: (() => void) | null; leave: () => void; carryOn: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), [hud, setHud] = useState<Hud | null>(null), [broken, setBroken] = useState(false), [mute, setMute] = useState(quiet), [sure, setSure] = useState(false), [shut, setShut] = useState(0), [selling, setSelling] = useState(false);
  const run = useRef<View | null>(null), ring = useRef<HTMLDivElement>(null), toggle = useRef(() => {});

  useEffect(() => {
    let close = () => {};
    // A moment for the words "Opening the hall" to appear, because building it keeps the browser busy.
    // A guest also has to wait until the host has said how things are.
    const soon = setInterval(() => { const first = game.seen; if (first) { clearInterval(soon); close = start(first); } }, 60);
    return () => { clearInterval(soon); close(); };

    function start(first: Seen) {
    const el = canvas.current!;
    const my = first.me;
    let view: View, seen = first;
    try { view = new View(el, first); } catch { setBroken(true); return () => {}; }
    const messes: Hud['messes'] = [], notes: (Hud['notes'][number] & { until: number })[] = [], keys = new Set<string>();
    let last = performance.now(), pull = 0, shown = 0, clock = 0, turn = 0, lift = 0, alive = true, n = 0;
    const say = (text: string, mine = false) => { notes.push({ key: ++n, text, mine, until: clock + 3.6 }); if (notes.length > 2) notes.shift(); };
    run.current = view;
    if (CHECK) (window as unknown as { game: unknown }).game = { game, view };

    // Looking around by turning the phone.
    let owed = { right: 0, up: 0 };
    const tilt = new Tilt((right, up) => { owed.right += right * TILT.right; owed.up += up * TILT.up; });
    if (isPhone() && tiltWanted()) { tilt.start(); if (mustAsk()) void tiltAnswer().then((yes) => { if (alive && yes) tilt.start(); }); }
    toggle.current = () => {
      if (tilt.heard) { tilt.stop(); wantTilt(false); say('Turning your phone no longer moves the view.', true); return; }
      wantTilt(true);
      void askTilt().then((yes) => {
        if (!alive) return;
        if (!yes) { say('Your phone did not allow it. Close this page, open it again and tap Allow.', true); return; }
        tilt.start(); say('Turn your phone to look around.', true);
      });
    };
    // Nobody touches the screen while looking around like this, so ask the phone not to go dark.
    let lamp: { release(): Promise<void> } | undefined;
    const stayAwake = () => { if (document.hidden) { sound.silence(); hush(); } else navigator.wakeLock?.request('screen').then((l) => { if (alive) lamp = l; else void l.release(); }, () => {}); };
    stayAwake(); document.addEventListener('visibilitychange', stayAwake);

    const name = (seat: number) => (seat === my ? 'you' : seat === HOST ? 'Mr Gavelwala' : seen.seats[seat].name);

    // What Mr Gavelwala says out loud. Never a secret, because friends may sit in the same room.
    const called = (seat: number) => seen.seats[seat].name, later = (ms: number, f: () => void) => setTimeout(() => { if (alive) f(); }, ms);
    let wow = 0, heard = 0, told = false;
    const aloud = (news: News) => {
      const much = Math.min(1, seen.price / 400);
      if (['bid', 'sold', 'phase', 'hit'].includes(news.what)) sound.drums(false);
      if (news.what === 'phase') {
        if (news.phase === 'intro') speak('Welcome, everybody!');
        if (news.phase === 'roll') { wow = 0; speak(seen.again ? `${called(seen.again.seller)} does not want this one any more. I wonder why.` : `Lot ${seen.lot}. ${LINES[(seen.lot - 1) % LINES.length]}`); }
        if (news.phase === 'clue' && seen.asking) speak('My hand is open. That is all I am saying.');
        if (news.phase === 'peek' && seen.leader !== null) speak(`Go on, ${called(seen.leader)}. Have a little look.`);
        if (news.phase === 'goggles') { speak('Careful! Those are expensive!', 1); sound.gasp(); }
        if (news.phase === 'end' && seen.results) { speak(`And the winner is, ${called(seen.results[0].seat)}!`, 1); sound.cheer(); }
      }
      if (news.what === 'bid') { speak(`${news.price}!`, much); const step = Math.floor(news.price / 100); if (step >= 3 && step > wow) { wow = step; sound.ooh(); } }
      if (news.what === 'count') { speak(news.count === 1 ? 'Going once!' : 'Going twice!', much); if (news.count === 2) sound.drums(true); }
      if (news.what === 'sold') { if (news.seat !== null) { speak(`Sold! To ${called(news.seat)}, for ${news.price} crore!`, 1); sound.cheer(); } else speak(news.from === null ? 'Nobody? Really? Back in the van.' : `Nobody? Then it goes back to ${called(news.from)}.`); }
      if (news.what === 'face') { if (news.face === 'cry') sound.gasp(); sound.face(news.face); later(1300, () => speak({ laugh: 'Oh, somebody is happy!', cry: 'Oh dear. No refunds!', blank: 'That face tells me nothing.' }[news.face])); }
      if (news.what === 'hit') { if (news.to === HOST) speak('My suit! That is a fine!', 1); else if (news.lost) sound.ooh(); }
    };

    const hear = (news: News) => {
      view.hear(news, seen); aloud(news);
      if (news.what === 'phase') { if (news.phase === 'roll') setTimeout(sound.thud, 780); if (news.phase === 'end') sound.fanfare(); if (news.phase === 'goggles') { sound.goggles(); say('X-ray goggles in the air! Tap them before the others do.', true); } }
      if (news.what === 'bid') sound.bid(news.seat === my);
      if (news.what === 'count') sound.knock(false);
      if (news.what === 'sold') { sound.knock(true); if (news.seat === my) say(`Sold to you for ₹${news.price} crore. No refunds.`, true); else if (news.from === my) say(news.seat === null ? 'Nobody wanted it. It is yours again.' : `You got ₹${news.price} crore for it!`, true); }
      if (news.what === 'face') {
        if (news.seat !== my) say({ laugh: `${name(news.seat)} laughs. Good buy, or good actor?`, cry: `${name(news.seat)} cries. Real tears?`, blank: `${name(news.seat)} says nothing. Hmm.` }[news.face]);
        else if (seen.canSell && !told) { told = true; say('Not happy with it? You may sell one thing on.', true); }
      }
      if (news.what === 'offered') say(news.seat === my ? 'It goes under the hammer after this lot.' : `${name(news.seat)} wants to sell something!`, news.seat === my);
      if (news.what === 'whisper') sound.whisper();
      if (news.what === 'late') say('Too late! Someone was quicker.', true);
      if (news.what === 'swap' && news.seat !== my) say(news.bot ? `${news.name} left. A bot plays on.` : `${news.name} is here!`);
      if (news.what === 'throw') { if (news.to === my) sound.incoming(); else sound.toss(); }
      if (news.what === 'dodge') { if (news.to === my) say(`You ducked ${name(news.from)}’s ${news.food}!`, true); else if (news.from === my) say(`${name(news.to)} ducked.`, true); }
      if (news.what === 'hit') {
        sound.splat(news.food); if (news.to === my) { sound.cough(); messes.push({ key: news.key, kind: news.food, left: 1 }); say(news.lost ? `${name(news.from)} hit you! Your bid is gone.` : `${name(news.from)} hit you!`, true); }
        else if (news.to !== HOST) { if (news.lost) say(news.from === my ? `Got them! ${name(news.to)} lost the bid.` : `${name(news.from)} hit ${name(news.to)}. Bid gone!`, news.from === my); else if (news.from === my) say(`Splat! Right on ${name(news.to)}.`, true); }
      }
      if (news.what === 'fine' && news.seat === my) say(`Mr Gavelwala fines you ₹${RULES.fine} crore.`, true);
      if (news.what === 'caught') { if (news.seat === my) { sound.coin(); say('You got the goggles! Use them on any lot.', true); } else say(news.seat === null ? 'The goggles smashed.' : `${name(news.seat)} grabbed the goggles.`); }
      if (news.what === 'look' && news.seat !== my) { sound.goggles(); say(`${name(news.seat)} is wearing the goggles…`); }
      if (news.what === 'look' && news.seat === my) { sound.goggles(); pull = 0.7; }
      if (news.what === 'refill') say('Fresh food! Your bowl is full again.', true);
    };

    // Looking around: drag with a finger or the mouse. While you have egg in your eyes, everything goes the wrong way.
    let grab: { id: number; x: number; y: number } | null = null;
    /** Touching the goggles is enough, also while dragging. Nobody has to lift their finger in time. */
    const reach = (e: PointerEvent, far: number) => { const g = seen.flying ? view.gogglesAt() : null; if (!g) return; const r = el.getBoundingClientRect(); if (Math.hypot(g.x - (e.clientX - r.left), g.y - (e.clientY - r.top)) < far) game.grab(); };
    const down = (e: PointerEvent) => { reach(e, REACH); if (grab) return; grab = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch { /* Not every browser has it. */ } };
    const move = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y, way = seen.dizzy > 0 ? -1 : 1, per = 1.9 / Math.min(900, Math.max(360, el.clientWidth)); grab.x = e.clientX; grab.y = e.clientY;
      turn -= dx * per * way; lift = Math.max(-0.55, Math.min(0.5, lift + dy * per * way * 0.8)); for (const m of messes) m.left -= Math.hypot(dx, dy) / 1500; reach(e, REACH * 0.7);
    };
    const up = (e: PointerEvent) => { if (!grab || e.pointerId !== grab.id) return; grab = null; };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k)) { keys.add(k); e.preventDefault(); }
      if (e.repeat || seen.phase === 'end') return;
      if (k === ' ' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); game.bid(seen.next); } if (k === 'c') game.duck(); if (k === 'g') { const g = seen.flying ? view.gogglesAt() : null; if (g) { if (Math.abs(g.x / el.clientWidth - 0.5) < 0.5) game.grab(); } else game.look(); }
      if (seen.peek && !seen.face && FACES[Number(k) - 1]) { game.show(FACES[Number(k) - 1]); return; }
      const f = FOODS[Number(k) - 1]; if (f) game.toss(f, view.aim());
    };
    const free = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase()), blur = () => keys.clear();
    addEventListener('keydown', key); addEventListener('keyup', free); addEventListener('blur', blur);

    const frame = (now: number) => {
      if (!alive) return; requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000); last = now; clock += dt;
      game.pump(); seen = game.seen!; view.see(seen); const news = game.take(), fresh = news.length > 0; for (const x of news) hear(x);
      const way = seen.dizzy > 0 ? -1 : 1, on = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0); turn += (on('arrowright', 'd') - on('arrowleft', 'a')) * dt * 2.1 * way; lift = Math.max(-0.55, Math.min(0.5, lift + (on('arrowup', 'w') - on('arrowdown', 's')) * dt * way));
      // A little behind the phone, which takes the shaking of a hand out of it.
      const part = Math.min(1, dt * 22); turn += owed.right * part * way; lift = Math.max(-0.55, Math.min(0.5, lift + owed.up * part * way)); owed = { right: owed.right * (1 - part), up: owed.up * (1 - part) };
      if (pull > 0) { pull -= dt; turn -= Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9); lift += (-0.1 - lift) * Math.min(1, dt * 9); }
      if (seen.phase === 'end') { turn *= 1 - Math.min(1, dt * 4); if (Math.abs(turn) > Math.PI) turn -= Math.sign(turn) * Math.PI * 2; lift += (-0.09 - lift) * Math.min(1, dt * 4); }
      if (clock - heard > 0.25) { heard = clock; const e = seen.phase; sound.room(e === 'bid' ? Math.min(1, 0.1 + seen.price / 450 + seen.count * 0.12) : { intro: 0.3, roll: 0.35, clue: 0.12, sold: 0.7, peek: seen.face ? 0.6 : 0.1, goggles: 0.7, end: 0.35 }[e]); }
      view.talking = talking(); view.yaw = turn; view.pitch = lift - 0.03; view.resize(); view.frame(dt);
      // The ring follows the goggles in every picture, because the buttons are drawn less often.
      const at = seen.flying ? view.gogglesAt() : null, o = ring.current; if (o) { o.style.visibility = at ? 'visible' : 'hidden'; if (at) o.style.translate = `${at.x}px ${at.y}px`; }
      for (const m of [...messes]) { m.left -= dt / 7; if (m.left <= 0) messes.splice(messes.indexOf(m), 1); }
      while (notes.length && notes[0].until < clock) notes.shift();
      if (fresh || clock - shown > 0.07) { shown = clock; const aim = view.aim(), off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))); setHud({ seen, aim, away: off > 0.42 || lift < -0.32, incoming: view.incoming(), mark: aim === null ? null : view.markAt(aim), flying: seen.flying ? view.gogglesSide() : null, tilt: tilt.heard, messes: messes.map((m) => ({ ...m })), notes: notes.map((x) => ({ ...x })) }); }
    };
    requestAnimationFrame(frame);
    return () => { alive = false; run.current = null; tilt.stop(); sound.silence(); hush(); void lamp?.release(); document.removeEventListener('visibilitychange', stayAwake); view.dispose(); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); removeEventListener('keydown', key); removeEventListener('keyup', free); removeEventListener('blur', blur); };
    }
  }, [game]);

  const s = hud?.seen, view = run.current, asking = s?.phase === 'clue' && s.asking && s.offer !== 0 && shut !== s.lot;
  return (
    <div className="play">
      <canvas ref={canvas} tabIndex={-1} aria-label="The auction hall, seen from your chair" />
      {!hud && !broken && <p className="opening">Opening the hall…</p>}
      {broken && <div className="card middle"><h2>The hall will not open</h2><p>This browser cannot draw 3D pictures. Try the newest Chrome, Edge, Firefox or Safari.</p><button className="yellow" onClick={leave}>Back</button></div>}
      {hud && s && view && <>
        {s.thing && <div className="xray" aria-hidden="true" />}
        {hud.messes.map((m) => <Mess key={m.key} kind={m.kind} left={m.left} />)}
        {s.phase === 'end' ? <End seen={s} view={view} room={room} again={again} leave={leave} carryOn={carryOn} /> : <>
          <header>
            <div className="left">
              {s.again && s.phase !== 'sold' && s.phase !== 'peek' && <div className="slip whisper">{s.again.name ? <><small>You are selling your</small><b>{s.again.name}</b><small>Look innocent.</small></> : <><small>{s.seats[s.again.seller].name} is selling this on</small><b>Paid ₹{s.again.paid}{s.again.face && <>, then {FACED[s.again.face]} <FaceIcon kind={s.again.face} /></>}</b></>}</div>}
              {s.clue && s.again?.seller !== s.me && s.phase !== 'sold' && s.phase !== 'goggles' && s.phase !== 'peek' && <div className="slip tilt"><small>{s.again ? 'Your old clue' : 'Your secret clue'}</small><b>“{s.clue}”</b></div>}
              {s.whisper && s.phase === 'bid' && <div className="slip whisper"><small>Mr Gavelwala whispers</small>{s.whisper === 'more' ? <b>“Next time give me more money, and I will tell you.”</b> : <><b>{s.whisper.high ? `“Worth ₹${s.whisper.about} crore, easily. Go on.”` : `“Not even ₹${s.whisper.about} crore. It is rubbish.”`}</b><small>You paid the most. He took your ₹{s.whisper.paid} crore.</small></>}</div>}
              {s.thing && <div className="slip"><small>You can see it is a</small><b className="fat">{s.thing.name}</b></div>}
            </div>
            <div className="mid">
              {hud.away && s.phase === 'bid' && <div className="slip price" aria-live="off"><b className="fat">₹{s.leader === null ? s.next : s.price} cr</b><small>{s.leader === null ? 'Nobody yet' : s.leader === s.me ? 'You lead' : s.seats[s.leader].name}{s.count === 1 ? '. Going once!' : s.count === 2 ? '. Going twice!' : ''}</small></div>}
              <div className="notes" aria-live="polite">{hud.notes.map((x) => <div key={x.key} className={x.mine ? 'note mine' : 'note'}>{x.text}</div>)}</div>
            </div>
            <div className="right">
              <div className="slip purse"><small>Your purse</small><b className="fat">₹{s.seats[s.me].purse} cr</b></div>
              <div className="tools">{isPhone() && (hud.tilt || mustAsk()) || (isPhone() && !tiltWanted()) ? <button aria-label={hud.tilt ? 'Stop looking around by turning the phone' : 'Look around by turning the phone'} onClick={() => toggle.current()}><Turn off={!hud.tilt} /></button> : null}<button aria-label={mute ? 'Turn sound on' : 'Turn sound off'} onClick={() => { setQuiet(!mute); hush(); setMute(!mute); }}><Speaker off={mute} /></button><button aria-label="Leave the auction" onClick={() => setSure(true)}><Cross /></button></div>
            </div>
          </header>

          {hud.mark && s.canThrow && <div className="target" style={{ left: hud.mark.x, top: hud.mark.y }}>{hud.aim === HOST ? 'Mr Gavelwala' : s.seats[hud.aim!].name}{hud.aim === s.leader && s.phase === 'bid' ? ' leads' : ''}</div>}
          {hud.incoming !== null && <div className={`incoming ${hud.incoming < -0.5 ? 'l' : hud.incoming > 0.5 ? 'r' : ''}`}>{hud.incoming < -0.5 && <Arrow left />}Duck!{hud.incoming > 0.5 && <Arrow />}</div>}
          {s.flying && <div className="ring" ref={ring} style={{ visibility: 'hidden' }} aria-hidden="true" />}
          {hud.flying !== null && hud.incoming === null && Math.abs(hud.flying) > view.halfWidth() && <div className={`incoming ${hud.flying < 0 ? 'l' : 'r'}`}>{hud.flying < 0 && <Arrow left />}Goggles!{hud.flying > 0 && <Arrow />}</div>}
          {s.dizzy > 0 && <div className="state">Dizzy! Left is right.</div>}

          {s.phase === 'intro' && <div className="hint">{hud.tilt ? 'Turn your phone or drag to look around.' : 'Drag to look around.'} The first lump is on its way.</div>}
          {asking && <Bribe key={s.lot} s={s} offer={(n) => { game.offer(n); sound.coin(); }} close={() => { setShut(s.lot); if (s.offer === null) game.offer(0); canvas.current?.focus(); }} />}

          {s.peek && <Peek key={s.dye} s={s} show={(f) => { game.show(f); }} />}
          {selling && s.canSell && !s.peek && !asking && <Sell s={s} sell={(lot) => { game.resell(lot); sound.coin(); setSelling(false); }} close={() => { setSelling(false); canvas.current?.focus(); }} />}

          <footer className={asking || s.peek || (selling && s.canSell) ? 'asking' : ''}>
            <div className="bowl" role="group" aria-label="Your bowl of food">{FOODS.map((f) => <button key={f} disabled={!s.canThrow || s.bowl[f] < 1} aria-label={`Throw ${NAMES[f].toLowerCase()}, ${s.bowl[f]} left`} onClick={() => game.toss(f, view.aim())}><FoodIcon kind={f} /><span>{NAMES[f]} {s.bowl[f]}</span></button>)}</div>
            <div className="act">
              <div className="extras">
                {s.canSell && <button className="goggles" onClick={() => setSelling(true)}><Tag /><span>Sell</span></button>}
                {s.goggles > 0 && <button className="goggles" disabled={!s.canLook} onClick={() => game.look()}><Goggles /><span>Look</span></button>}
              </div>
              <button className="duck" disabled={!s.canDuck} onClick={() => game.duck()}>{s.ducking ? 'Down' : s.rest > 0 ? Math.ceil(s.rest) : 'Duck'}</button>
              <button className="bid" disabled={!s.canBid} onClick={() => game.bid(s.next)}>{bidLabel(s)}</button>
            </div>
          </footer>
        </>}
        {room?.away && s.phase !== 'end' && <div className="card lost"><Away room={room} carryOn={carryOn} /></div>}
        {sure && <div className="veil"><div className="card middle" role="dialog" aria-modal="true" aria-label="Leave the auction?"><h2>Leave the auction?</h2><p>{!room ? 'This match will be lost.' : room.hosting && room.people.length > 1 ? 'You are the host, so this ends the auction for everyone.' : 'A bot will play on for you. You can come back with the same code.'}</p><div className="row"><button className="yellow" autoFocus onClick={() => setSure(false)}>Stay</button><button className="red" onClick={leave}>Leave</button></div></div></div>}
      </>}
    </div>
  );
}

function bidLabel(s: Seen) {
  if (s.phase !== 'bid') return <small>Wait for the bidding</small>;
  if (s.again?.seller === s.me) return <small>You are selling this</small>;
  if (s.cough > 0) return <><b className="tight">Cough!</b><small>Wait {Math.ceil(s.cough)}</small></>;
  if (s.leader === s.me) return <><b className="tight">You lead</b><small>₹{s.price} cr</small></>;
  if (s.next > s.seats[s.me].purse) return <small>Not enough money</small>;
  return <><b>Bid</b><b>₹{s.next}</b></>;
}
