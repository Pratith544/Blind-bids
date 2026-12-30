import { useEffect, useState } from 'react';
import type { Face, Seen } from '../rules/match';
import type { RoomView } from '../net/room';
import type { View } from '../view/view';
import { Away } from './Hall';

const n = (v: number) => String(v).replace('-', '−');
const cash = (v: number) => `${v < 0 ? '−' : ''}₹${Math.abs(v)}`;

const FACED: Record<Face, string> = { laugh: 'Laughed about it.', cry: 'Cried about it.', blank: 'Kept a straight face.' };

/** The leaderboard. Nobody knows what anybody bought until you tap them: then their cloths come off. */
export function End({ seen, view, room, again, leave, carryOn }: { seen: Seen; view: View; room: RoomView | null; again: (() => void) | null; leave: () => void; carryOn: () => void }) {
  const results = seen.results!, [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    const room = () => { const wide = innerWidth > innerHeight * 1.15; view.makeRoom(wide ? 0.22 : 0, wide ? 0 : 0.27); };
    room(); addEventListener('resize', room); view.reveal(results[0].seat, [], true);
    return () => { removeEventListener('resize', room); view.makeRoom(0, 0); };
  }, []);
  const pick = (seat: number) => { if (open === seat) return setOpen(null); setOpen(seat); view.reveal(seat, results.find((r) => r.seat === seat)!.bought); };
  const mine = results.findIndex((r) => r.seat === seen.me), gap = results[0].total - results[mine].total;
  return (
    <section className="end card">
      <h1>{mine === 0 ? 'You win!' : `${seen.seats[results[0].seat].name} wins`}</h1>
      <p>{mine === 0 ? `By ₹${n(results[0].total - results[1].total)} crore.` : `You came ${['', 'second', 'third', 'fourth', 'fifth', 'sixth', 'last'][mine]}, ₹${n(gap)} crore behind.`} Tap a player to see what they bought.</p>
      <ol>
        {results.map((r, i) => {
          const s = seen.seats[r.seat], on = open === r.seat;
          return (
            <li key={r.seat} className={`${on ? 'on' : ''} ${r.seat === seen.me ? 'me' : ''}`}>
              <button aria-expanded={on} onClick={() => pick(r.seat)}>
                <i style={{ background: s.colour }}>{i + 1}</i><span>{s.name}{r.seat === seen.me ? ' (you)' : ''}<small>{r.bought.length === 0 ? (r.sold.length ? 'Sold it all on' : 'Bought nothing') : `${r.bought.length === 1 ? '1 thing' : `${r.bought.length} things`}${r.sold.length ? ', sold 1 on' : ''}`}</small></span><b>{cash(r.total)} cr</b>
              </button>
              {on && <div className="loot">
                {r.bought.map((b, k) => { const d = b.worth - b.paid; return <div key={b.lot} style={{ animationDelay: `${1.05 + k * 0.9}s` }}><span>{b.thing.name}<small>Paid ₹{b.paid}, worth {b.worth < 0 ? 'minus ' : ''}₹{Math.abs(b.worth)}. {b.face && FACED[b.face]}</small></span><b className={d >= 0 ? 'up' : 'down'}>{d >= 0 ? '+' : ''}{n(d)}</b></div>; })}
                {r.sold.map((b) => <div key={b.lot} style={{ animationDelay: `${1.05 + r.bought.length * 0.9}s` }}><span>{b.thing.name}, sold on<small>Paid ₹{b.paid}, got ₹{b.got} from {b.to === seen.me ? 'you' : seen.seats[b.to].name}. {b.face && FACED[b.face]}</small></span><b className={b.got >= b.paid ? 'up' : 'down'}>{b.got >= b.paid ? '+' : ''}{n(b.got - b.paid)}</b></div>)}
                <div className="plain"><span>Money left{r.bribes > 0 && <small>After ₹{r.bribes} crore in bribes</small>}</span><b>₹{r.purse}</b></div>
              </div>}
            </li>
          );
        })}
      </ol>
      {room?.away ? <Away room={room} carryOn={carryOn} /> : !again && <p role="status">Waiting for {room?.people.find((p) => p.host)?.name ?? 'the host'} to start the next auction.</p>}
      <div className="row">{again && <button className="red" onClick={again}>{room ? 'Next auction' : 'Play again'}</button>}<button className="plainbtn" onClick={leave}>{room ? 'Leave the hall' : 'Back to the start'}</button></div>
    </section>
  );
}
