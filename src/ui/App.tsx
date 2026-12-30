import { useEffect, useRef, useState } from 'react';
import { cleanMe, LOOKS, type Me } from '../rules/cast';
import { RULES } from '../rules/numbers';
import { forgetHall, lastHall, ownId, rememberHall } from '../net/last';
import { Room, type Before } from '../net/room';
import { Local, Remote, type Game } from '../play/game';
import { load, save } from '../play/me';
import { wake as wakeSound } from '../play/sound';
import { warmUp } from '../play/voice';
import { askTilt, isPhone, tiltWanted } from '../play/tilt';
import { portraits } from '../view/portraits';
import { canGoOnline, forgetInvite, Friends, Hall, invitation } from './Hall';
import { Play } from './Play';

export function App() {
  const [me, setMe] = useState(load), [game, setGame] = useState<{ key: number; is: Game } | null>(null), [, draw] = useState(0), [faces, setFaces] = useState<Map<string, string>>(new Map());
  const room = useRef<Room | null>(null), playing = useRef<Game | null>(null), count = useRef(0);

  const show = (is: Game | null) => { if (playing.current !== is) playing.current?.close(); playing.current = is; setGame(is && { key: ++count.current, is }); };
  const mine = (): Me => cleanMe(me);
  /** Sound, and on an iPhone the question about turning it, may only start with a tap. */
  const wake = () => { wakeSound(); warmUp(); if (isPhone() && tiltWanted()) void askTilt(); };
  const alone = () => { wake(); save(me); forgetInvite(); show(new Local([{ id: ownId(), me: mine() }])); };

  // ---- halls ----

  const open = (code: string, hosting: boolean, before: Before = {}) => {
    let noted = 0;
    const r: Room = new Room(hosting, code, mine(), {
      change: () => {
        // Remember the hall while it is there, for going back into it.
        if (r.final) forgetHall(); else if (r.state === 'open' && Date.now() - noted > 5000) { noted = Date.now(); rememberHall(r.code, r.hosting); }
        if (room.current !== r) return;
        if (r.state !== 'open' && playing.current instanceof Remote && playing.current.seen?.phase !== 'end') show(null);
        draw((n) => n + 1);
      },
      start: () => show(new Remote(r)),
      told: (m) => { if (playing.current instanceof Remote) playing.current.told(m); },
      act: (place, m) => { if (playing.current instanceof Local) playing.current.act(place, m); },
      left: (place) => { if (playing.current instanceof Local) playing.current.left(place); },
      seat: (id, who) => (playing.current instanceof Local ? playing.current.enter(id, who) : 0),
      benched: () => show(null),
      inherit: (news) => { if (room.current === r) carryOn(news); },
      moved: () => { if (room.current !== r) return; r.leave(true); show(null); open(r.code, false); },
    }, 'both', undefined, { id: ownId(), ...before });
    room.current = r; draw((n) => n + 1);
  };
  const enter = (code: string | null, hosting = code === null) => { wake(); save(me); forgetInvite(); room.current?.leave(); show(null); open(code ?? '', hosting); };
  /** Once more into the hall that this player just lost. */
  const retry = () => { const r = room.current; if (r) enter(r.code, r.hosting); };
  /** Guest: becomes the host, because the host has gone. */
  const carryOn = (news = 'You are the host now.') => { const r = room.current; if (!r || r.hosting) return; r.leave(); show(null); open(r.code, true, { news }); };
  const start = () => { const r = room.current; if (!r?.hosting) return; const next = new Local(r.players, r); r.begin(); show(next); };
  const leave = () => {
    const r = room.current; r?.leave();
    // Whoever leaves and comes back is a guest: by then someone else is the host.
    if (r && !r.final && r.view().people.length > 1) rememberHall(r.code, false); else if (r) forgetHall();
    // Without a match there is nothing for show() to change, so the page has to be drawn again on purpose.
    room.current = null; show(null); draw((n) => n + 1);
  };
  useEffect(() => {
    const gone = (e: PageTransitionEvent) => { if (!e.persisted) room.current?.away(); }, back = () => { if (!document.hidden) room.current?.wake(); };
    addEventListener('pagehide', gone); addEventListener('online', back); document.addEventListener('visibilitychange', back);
    const later = setTimeout(() => setFaces(new Map(portraits(LOOKS))), 50);
    return () => { clearTimeout(later); removeEventListener('pagehide', gone); removeEventListener('online', back); document.removeEventListener('visibilitychange', back); };
  }, []);

  const r = room.current, view = r?.view() ?? null;
  if (game) return <Play key={game.key} game={game.is} room={view} again={!r ? alone : r.hosting ? start : null} leave={leave} carryOn={() => carryOn()} />;
  if (r && view) return <main className="lobby"><div className="card"><Hall room={view} start={start} leave={leave} lock={(on) => r.lock(on)} remove={(n, name) => r.remove(n, name)} retry={retry} carryOn={() => carryOn()} /></div></main>;

  const code = invitation(), last = canGoOnline && !code ? lastHall() : null;
  return (
    <main className="lobby">
      <form className="card" onSubmit={(e) => { e.preventDefault(); if (code) enter(code); else alone(); }}>
        <h1>Blind Bids</h1>
        {code ? <p className="lead">You are invited to hall {code}. Choose who you are, then go in.</p> : <p className="lead">Seven bidders. {RULES.lots} mysterious lumps. One bowl of food each.</p>}
        <fieldset className="faces"><legend>Who are you?</legend>{LOOKS.map((l, i) => <label key={l}><input type="radio" name="look" checked={me.look === l} onChange={() => setMe({ ...me, look: l })} aria-label={`Character ${i + 1}`} />{faces.get(l) ? <img src={faces.get(l)} alt="" /> : <i />}</label>)}</fieldset>
        <div className="two">
          <label>Your name<input value={me.name} maxLength={14} placeholder="Guest" autoComplete="nickname" onChange={(e) => setMe({ ...me, name: e.target.value })} /></label>
          <label>Your table sign<input value={me.sign} maxLength={16} placeholder="POOR CHOICES" autoComplete="off" onChange={(e) => setMe({ ...me, sign: e.target.value })} /></label>
        </div>
        <button className="big red" type="submit">{code ? `Go into hall ${code}` : 'Play against bots'}</button>
        {code ? <button type="button" className="plainbtn" onClick={() => { forgetInvite(); draw((n) => n + 1); }}>Not now</button>
          : <Friends enter={enter} last={last && <button type="button" className="plainbtn" onClick={() => enter(last.code, last.hosting)}>Go back to hall {last.code}</button>} />}
        <ul className="how">
          <li><b>Look around</b> by dragging, or by turning your phone. Keep an eye on who is winding up.</li>
          <li><b>Bid</b> with the red paddle. Your score is what your things are worth plus the money you have left.</li>
          <li><b>Throw food</b> at whoever is leading. A hit makes them drop their bid.</li>
          <li><b>Slip money</b> to Mr Gavelwala when he asks. Only the highest offer hears what the lump is worth.</li>
          <li><b>Make a face.</b> When you win, only you see what it is. Laugh, cry or bluff, because everyone is watching you.</li>
          <li><b>Sell it on</b>, once a match. Got rubbish? Let a friend pay for it.</li>
        </ul>
        <p className="keys">On a keyboard: arrows look, Space bids, 1 to 4 throw, C ducks, G is for goggles.</p>
      </form>
    </main>
  );
}
