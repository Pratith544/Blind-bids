import { useEffect, useState } from 'react';
import type { Seen } from '../rules/match';
import { RULES } from '../rules/numbers';
import { Cross } from './icons';

/** Mr Gavelwala holds out his hand. One secret offer of any amount, and only the highest is taken. Closing the card means no thanks. */
export function Bribe({ s, offer, close }: { s: Seen; offer: (amount: number) => void; close: () => void }) {
  const purse = s.seats[s.me].purse, least = RULES.bribe, [text, setText] = useState(String(Math.min(30, purse))), amount = Number(text), good = text !== '' && amount >= least && amount <= purse;
  const change = (by: number) => setText(String(Math.max(least, Math.min(purse, (Math.round((amount || 0) / 5) * 5) + by))));
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); });
  const shut = <button type="button" className="shut" aria-label="Close, no thanks" onClick={close}><Cross /></button>;
  if (s.offer !== null) return (
    <div className="card bribe" role="status">
      {shut}
      <h2>You offered ₹{s.offer} crore</h2>
      <p>He is counting everyone’s money. If yours is not the highest, you keep it.</p>
      <Time s={s} />
    </div>
  );
  if (purse < least) return <div className="card bribe">{shut}<h2>Your purse is empty</h2><p>Mr Gavelwala walks past you without a word.</p><Time s={s} /></div>;
  return (
    <form className="card bribe" onSubmit={(e) => { e.preventDefault(); if (good) { (document.activeElement as HTMLElement | null)?.blur(); offer(amount); } }}>
      {shut}
      <h2>Slip him some money?</h2>
      <p>Offer any amount. He takes only the highest, and tells only that person what it is worth.</p>
      <div className="amount">
        <button type="button" className="plainbtn" aria-label="5 less" disabled={amount <= least} onClick={() => change(-5)}>−</button>
        <label><span>₹</span><input inputMode="numeric" pattern="[0-9]*" aria-label="Your offer in crore" value={text} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} /><span>cr</span></label>
        <button type="button" className="plainbtn" aria-label="5 more" disabled={amount >= purse} onClick={() => change(5)}>+</button>
      </div>
      {!good && <p className="wrong" role="alert">{amount > purse ? `You only have ₹${purse} crore.` : `At least ₹${least} crore.`}</p>}
      <button className="yellow" disabled={!good}>Slip it to him</button>
      <Time s={s} />
    </form>
  );
}
const Time = ({ s }: { s: Seen }) => <div className="time" aria-hidden="true"><i style={{ width: `${Math.min(1, s.left / RULES.time.ask) * 100}%` }} /></div>;
