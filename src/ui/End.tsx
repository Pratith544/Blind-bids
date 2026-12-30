import { useEffect, useState } from 'react';
import type { Seen } from '../rules/match';
import type { View } from '../view/view';

const n = (v: number) => String(v).replace('-', '−');
const cash = (v: number) => `${v < 0 ? '−' : ''}₹${Math.abs(v)}`;

/** The leaderboard. Nobody knows what anybody bought until you tap them: then their cloths come off. */
export function End({ seen, view, again, leave }: { seen: Seen; view: View; again: () => void; leave: () => void }) {
  const results = seen.results!, [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    const room = () => { const wide = innerWidth > innerHeight * 1.15; view.makeRoom(wide ? 0.22 : 0, wide ? 0 : 0.27); };
    room(); addEventListener('resize', room); view.reveal(results[0].seat, [], true);
    return () => { removeEventListener('resize', room); view.makeRoom(0, 0); };
  }, []);
  const pick = (seat: number) => { if (open === seat) return setOpen(null); setOpen(seat); view.reveal(seat, results.find((r) => r.seat === seat)!.bought); };
  const mine = results.findIndex((r) => r.seat === 0), gap = results[0].total - results[mine].total;
  return (
    <section className="end card">
      <h1>{mine === 0 ? 'You win!' : `${seen.seats[results[0].seat].name} wins`}</h1>
      <p>{mine === 0 ? `By ₹${n(results[0].total - results[1].total)} crore.` : `You came ${['', 'second', 'third', 'fourth', 'fifth', 'sixth', 'last'][mine]}, ₹${n(gap)} crore behind.`} Tap a player to see what they bought.</p>
      <ol>
        {results.map((r, i) => {
          const s = seen.seats[r.seat], on = open === r.seat;
          return (
            <li key={r.seat} className={`${on ? 'on' : ''} ${r.seat === 0 ? 'me' : ''}`}>
              <button aria-expanded={on} onClick={() => pick(r.seat)}>
                <i style={{ background: s.colour }}>{i + 1}</i><span>{s.name}{r.seat === 0 && s.name !== 'You' ? ' (you)' : ''}<small>{r.bought.length === 0 ? 'Bought nothing' : r.bought.length === 1 ? '1 thing' : `${r.bought.length} things`}</small></span><b>{cash(r.total)} cr</b>
              </button>
              {on && <div className="loot">
                {r.bought.map((b, k) => { const d = b.worth - b.paid; return <div key={b.lot} style={{ animationDelay: `${1.05 + k * 0.9}s` }}><span>{b.thing.name}<small>Paid ₹{b.paid}, worth {b.worth < 0 ? 'minus ' : ''}₹{Math.abs(b.worth)}</small></span><b className={d >= 0 ? 'up' : 'down'}>{d >= 0 ? '+' : ''}{n(d)}</b></div>; })}
                <div className="plain"><span>Money left{r.bribes > 0 && <small>After ₹{r.bribes} crore in bribes</small>}</span><b>₹{r.purse}</b></div>
              </div>}
            </li>
          );
        })}
      </ol>
      <div className="row"><button className="red" onClick={again}>Play again</button><button className="plainbtn" onClick={leave}>Back to the start</button></div>
    </section>
  );
}
