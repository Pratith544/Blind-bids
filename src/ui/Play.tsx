import { useEffect, useRef, useState } from 'react';
import { BOTS, YOU } from '../rules/cast';
import { HOST, Match, type News, type Seen } from '../rules/match';
import { FOODS, RULES, type Food } from '../rules/numbers';
import { View } from '../view/view';
import type { Me } from '../play/me';
import { quiet, setQuiet, sound } from '../play/sound';
import { End } from './End';
import { Arrow, Cross, FoodIcon, Goggles, Mess, Speaker } from './icons';

const STEP = 1 / 30, NAMES: Record<Food, string> = { tomato: 'Tomato', egg: 'Egg', pepper: 'Pepper', cake: 'Cake' };
type Hud = { seen: Seen; aim: number | null; away: boolean; incoming: number | null; mark: { x: number; y: number } | null; flying: { x: number; y: number } | null; messes: { key: number; kind: Food; left: number }[]; notes: { key: number; text: string; mine?: boolean }[] };

export function Play({ me, again, leave }: { me: Me; again: () => void; leave: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), [hud, setHud] = useState<Hud | null>(null), [broken, setBroken] = useState(false), [mute, setMute] = useState(quiet), [sure, setSure] = useState(false);
  const run = useRef<{ match: Match; view: View; say: (text: string, mine?: boolean) => void } | null>(null);

  useEffect(() => {
    let close = () => {};
    // A moment for the words "Opening the hall" to appear, because building it keeps the browser busy.
    const soon = setTimeout(() => { close = start(); }, 60);
    return () => { clearTimeout(soon); close(); };

    function start() {
    const el = canvas.current!;
    // One seat is you and the others are bots. When friends can join, only the host will have a Match.
    const match = new Match(Math.floor(Math.random() * 2 ** 31), [{ who: { id: 'you', ...YOU, ...me, style: { nerve: 0, temper: 0, bribes: 0 } }, bot: false }, ...BOTS.map((who) => ({ who, bot: true }))]);
    let view: View;
    try { view = new View(el, match.seen(0)); } catch { setBroken(true); return () => {}; }
    const messes: Hud['messes'] = [], notes: (Hud['notes'][number] & { until: number })[] = [], keys = new Set<string>();
    let last = performance.now(), owed = 0, pull = 0, shown = 0, clock = 0, turn = 0, lift = 0, alive = true, n = 0;
    const say = (text: string, mine = false) => { notes.push({ key: ++n, text, mine, until: clock + 3.6 }); if (notes.length > 2) notes.shift(); };
    run.current = { match, view, say };
    if (import.meta.env.DEV || new URLSearchParams(location.search).has('check')) (window as unknown as { game: unknown }).game = { match, view };
    const name = (seat: number) => (seat === 0 ? 'you' : seat === HOST ? 'Mr Gavelwala' : match.seen(0).seats[seat].name);

    const hear = (news: News, seen: Seen) => {
      view.hear(news, seen);
      if (news.what === 'phase') { if (news.phase === 'roll') setTimeout(sound.thud, 780); if (news.phase === 'end') sound.fanfare(); if (news.phase === 'goggles') { sound.goggles(); say('X-ray goggles in the air! Look for them and tap them.', true); } }
      if (news.what === 'bid') sound.bid(news.seat === 0);
      if (news.what === 'count') sound.knock(false);
      if (news.what === 'sold') { sound.knock(true); if (news.seat === 0) say(`Sold to you for ₹${news.price} crore. No refunds.`, true); }
      if (news.what === 'whisper') { sound.whisper(); }
      if (news.what === 'throw') { if (news.to === 0) sound.incoming(); else sound.toss(); }
      if (news.what === 'dodge') { if (news.to === 0) say(`You ducked ${name(news.from)}’s ${news.food}!`, true); else if (news.from === 0) say(`${name(news.to)} ducked.`, true); }
      if (news.what === 'hit') {
        sound.splat(news.food); if (news.to === 0) { sound.cough(); messes.push({ key: news.key, kind: news.food, left: 1 }); say(news.lost ? `${name(news.from)} hit you! Your bid is gone.` : `${name(news.from)} hit you!`, true); }
        else if (news.to !== HOST) { if (news.lost) say(news.from === 0 ? `Got them! ${name(news.to)} lost the bid.` : `${name(news.from)} hit ${name(news.to)}. Bid gone!`, news.from === 0); else if (news.from === 0) say(`Splat! Right on ${name(news.to)}.`, true); }
      }
      if (news.what === 'fine' && news.seat === 0) say(`Mr Gavelwala fines you ₹${RULES.fine} crore.`, true);
      if (news.what === 'caught') { if (news.seat === 0) { sound.coin(); say('You got the goggles! Use them on any lot.', true); } else say(news.seat === null ? 'The goggles smashed.' : `${name(news.seat)} grabbed the goggles.`); }
      if (news.what === 'look' && news.seat !== 0) { sound.goggles(); say(`${name(news.seat)} is wearing the goggles…`); }
      if (news.what === 'look' && news.seat === 0) { sound.goggles(); pull = 0.7; }
      if (news.what === 'refill') say('Fresh food! Your bowl is full again.', true);
    };

    // Looking around: drag with a finger or the mouse. While you have egg in your eyes, everything goes the wrong way.
    let grab: { id: number; x: number; y: number; far: number } | null = null;
    const down = (e: PointerEvent) => { if (grab) return; grab = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; try { el.setPointerCapture(e.pointerId); } catch { /* Not every browser has it. */ } };
    const move = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y, way = match.seen(0).dizzy > 0 ? -1 : 1, per = 1.9 / Math.min(900, Math.max(360, el.clientWidth)); grab.x = e.clientX; grab.y = e.clientY; grab.far += Math.hypot(dx, dy);
      turn -= dx * per * way; lift = Math.max(-0.55, Math.min(0.5, lift + dy * per * way * 0.8)); for (const m of messes) m.left -= Math.hypot(dx, dy) / 1500;
    };
    const up = (e: PointerEvent) => { if (!grab || e.pointerId !== grab.id) return; const tap = grab.far < 14; grab = null; if (tap && e.type === 'pointerup') { const g = view.gogglesAt(), r = el.getBoundingClientRect(); if (g && Math.hypot(g.x - (e.clientX - r.left), g.y - (e.clientY - r.top)) < 85) match.grab(0); } };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k)) { keys.add(k); e.preventDefault(); }
      if (e.repeat || match.phase === 'end') return;
      if (k === ' ' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); match.bid(0); } if (k === 'c') match.duck(0); if (k === 'g') { const g = view.gogglesAt(); if (g) { if (Math.abs(g.x / el.clientWidth - 0.5) < 0.4) match.grab(0); } else match.look(0); }
      const f = FOODS[Number(k) - 1]; if (f) match.toss(0, f, view.aim());
    };
    const free = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase()), blur = () => keys.clear();
    addEventListener('keydown', key); addEventListener('keyup', free); addEventListener('blur', blur);

    const frame = (now: number) => {
      if (!alive) return; requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000); last = now; clock += dt; owed += dt;
      let seen = match.seen(0), fresh = false;
      while (owed >= STEP) { owed -= STEP; match.step(STEP); const news = match.news(0); if (news.length) { seen = match.seen(0); view.see(seen); for (const x of news) hear(x, seen); match.clear(); fresh = true; } }
      seen = match.seen(0); view.see(seen);
      const way = seen.dizzy > 0 ? -1 : 1, on = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0); turn += (on('arrowright', 'd') - on('arrowleft', 'a')) * dt * 2.1 * way; lift = Math.max(-0.55, Math.min(0.5, lift + (on('arrowup', 'w') - on('arrowdown', 's')) * dt * way));
      if (pull > 0) { pull -= dt; turn -= Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9); lift += (-0.1 - lift) * Math.min(1, dt * 9); }
      if (seen.phase === 'end') { turn *= 1 - Math.min(1, dt * 4); if (Math.abs(turn) > Math.PI) turn -= Math.sign(turn) * Math.PI * 2; lift += (-0.09 - lift) * Math.min(1, dt * 4); }
      view.yaw = turn; view.pitch = lift - 0.03; view.resize(); view.frame(dt);
      for (const m of [...messes]) { m.left -= dt / 7; if (m.left <= 0) messes.splice(messes.indexOf(m), 1); }
      while (notes.length && notes[0].until < clock) notes.shift();
      if (fresh || clock - shown > 0.07) { shown = clock; const aim = view.aim(), off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))); setHud({ seen, aim, away: off > 0.42 || lift < -0.32, incoming: view.incoming(), mark: aim === null ? null : view.markAt(aim), flying: seen.flying ? view.gogglesAt() : null, messes: messes.map((m) => ({ ...m })), notes: notes.map((x) => ({ ...x })) }); }
    };
    requestAnimationFrame(frame);
    return () => { alive = false; run.current = null; view.dispose(); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); removeEventListener('keydown', key); removeEventListener('keyup', free); removeEventListener('blur', blur); };
    }
  }, [me.name, me.sign]);

  const s = hud?.seen, go = run.current;
  return (
    <div className="play">
      <canvas ref={canvas} aria-label="The auction hall, seen from your chair" />
      {!hud && !broken && <p className="opening">Opening the hall…</p>}
      {broken && <div className="card middle"><h2>The hall will not open</h2><p>This browser cannot draw 3D pictures. Try the newest Chrome, Edge, Firefox or Safari.</p><button className="yellow" onClick={leave}>Back</button></div>}
      {hud && s && go && <>
        {s.thing && <div className="xray" aria-hidden="true" />}
        {hud.messes.map((m) => <Mess key={m.key} kind={m.kind} left={m.left} />)}
        {s.phase === 'end' ? <End seen={s} view={go.view} again={again} leave={leave} /> : <>
          <header>
            <div className="left">
              {s.clue && s.phase !== 'sold' && s.phase !== 'goggles' && <div className="slip tilt"><small>Your secret clue</small><b>“{s.clue}”</b></div>}
              {s.whisper && s.phase === 'bid' && <div className="slip whisper"><small>Mr Gavelwala whispers</small><b>{s.whisper.high ? `“Worth ₹${s.whisper.about} crore, easily. Go on.”` : `“Not even ₹${s.whisper.about} crore. It is rubbish.”`}</b></div>}
              {s.thing && <div className="slip"><small>You can see it is a</small><b className="fat">{s.thing.name}</b></div>}
            </div>
            <div className="mid">
              {hud.away && s.phase === 'bid' && <div className="slip price" aria-live="off"><b className="fat">₹{s.leader === null ? s.next : s.price} cr</b><small>{s.leader === null ? 'Nobody yet' : s.leader === 0 ? 'You lead' : s.seats[s.leader].name}{s.count === 1 ? '. Going once!' : s.count === 2 ? '. Going twice!' : ''}</small></div>}
              <div className="notes" aria-live="polite">{hud.notes.map((x) => <div key={x.key} className={x.mine ? 'note mine' : 'note'}>{x.text}</div>)}</div>
            </div>
            <div className="right">
              <div className="slip purse"><small>Your purse</small><b className="fat">₹{s.seats[0].purse} cr</b></div>
              <div className="tools"><button aria-label={mute ? 'Turn sound on' : 'Turn sound off'} onClick={() => { setQuiet(!mute); setMute(!mute); }}><Speaker off={mute} /></button><button aria-label="Leave the auction" onClick={() => setSure(true)}><Cross /></button></div>
            </div>
          </header>

          {hud.mark && s.canThrow && <div className="target" style={{ left: hud.mark.x, top: hud.mark.y }}>{hud.aim === HOST ? 'Mr Gavelwala' : s.seats[hud.aim!].name}{hud.aim === s.leader && s.phase === 'bid' ? ' leads' : ''}</div>}
          {hud.incoming !== null && <div className={`incoming ${hud.incoming < -0.5 ? 'l' : hud.incoming > 0.5 ? 'r' : ''}`}>{hud.incoming < -0.5 && <Arrow left />}Duck!{hud.incoming > 0.5 && <Arrow />}</div>}
          {hud.flying && <div className="ring" style={{ left: hud.flying.x, top: hud.flying.y }} aria-hidden="true" />}
          {s.dizzy > 0 && <div className="state">Dizzy! Left is right.</div>}

          {s.phase === 'intro' && <div className="hint">Drag to look around. The first lump is on its way.</div>}
          {s.phase === 'clue' && <div className="card bribe">
            <h2>{s.bribe ? `You slipped him ₹${s.bribe} crore` : 'Slip him a bribe?'}</h2>
            <p>{s.bribe ? 'He will whisper when the bidding opens.' : 'The highest bribe hears the truth. Every other bribe hears a lie.'}</p>
            {!s.bribe && <div className="row">{RULES.bribes.map((b) => <button key={b} className="yellow" disabled={b > s.seats[0].purse} onClick={() => { if (go.match.offer(0, b)) sound.coin(); }}>₹{b} cr</button>)}</div>}
            <div className="time" aria-hidden="true"><i style={{ width: `${(s.left / RULES.time.clue) * 100}%` }} /></div>
          </div>}

          <footer className={`during-${s.phase}`}>
            <div className="bowl" role="group" aria-label="Your bowl of food">{FOODS.map((f) => <button key={f} disabled={!s.canThrow || s.bowl[f] < 1} aria-label={`Throw ${NAMES[f].toLowerCase()}, ${s.bowl[f]} left`} onClick={() => go.match.toss(0, f, go.view.aim())}><FoodIcon kind={f} /><span>{NAMES[f]} {s.bowl[f]}</span></button>)}</div>
            <div className="act">
              {s.goggles > 0 && <button className="goggles" disabled={!s.canLook} onClick={() => go.match.look(0)}><Goggles /><span>Look</span></button>}
              <button className="duck" disabled={!s.canDuck} onClick={() => go.match.duck(0)}>{s.ducking ? 'Down' : s.rest > 0 ? Math.ceil(s.rest) : 'Duck'}</button>
              <button className="bid" disabled={!s.canBid} onClick={() => go.match.bid(0)}>{bidLabel(s)}</button>
            </div>
          </footer>
        </>}
        {sure && <div className="veil"><div className="card middle" role="dialog" aria-modal="true" aria-label="Leave the auction?"><h2>Leave the auction?</h2><p>This match will be lost.</p><div className="row"><button className="yellow" autoFocus onClick={() => setSure(false)}>Stay</button><button className="red" onClick={leave}>Leave</button></div></div></div>}
      </>}
    </div>
  );
}

function bidLabel(s: Seen) {
  if (s.phase !== 'bid') return <small>Wait for the bidding</small>;
  if (s.cough > 0) return <><b className="tight">Cough!</b><small>Wait {Math.ceil(s.cough)}</small></>;
  if (s.leader === 0) return <><b className="tight">You lead</b><small>₹{s.price} cr</small></>;
  if (s.next > s.seats[0].purse) return <small>Not enough money</small>;
  return <><b>Bid</b><b>₹{s.next}</b></>;
}
