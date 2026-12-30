import { useEffect } from 'react';
import { FACES, type Face, type Seen } from '../rules/match';
import { RULES } from '../rules/numbers';
import { Cross, FaceIcon } from './icons';

export const FACE_NAMES: Record<Face, string> = { laugh: 'Laugh', cry: 'Cry', blank: 'Poker face' };
const cash = (v: number) => `${v < 0 ? 'minus ' : ''}₹${Math.abs(v)}`;

/** You alone know what you bought. What everyone else gets is your face. */
export function Peek({ s, show }: { s: Seen; show: (face: Face) => void }) {
  const { thing, worth, paid } = s.peek!, good = worth >= paid, long = RULES.time.peek - RULES.face;
  return (
    <div className="card bribe peek">
      <h2>{thing.name}</h2>
      <p>Worth {cash(worth)} crore, and you paid ₹{paid}. <b className={good ? 'up' : 'down'}>{good ? `You gain ₹${worth - paid}.` : `You lose ₹${paid - worth}.`}</b></p>
      {s.face ? <p role="status" className="shown"><FaceIcon kind={s.face} /> Everyone sees your face. Nobody knows the truth.</p> : <>
        <p>Only you can see it. Everyone else sees your face. Which one?</p>
        <div className="faces3">{FACES.map((f) => <button key={f} onClick={() => show(f)}><FaceIcon kind={f} /><span>{FACE_NAMES[f]}</span></button>)}</div>
        <div className="time" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(1, (s.left - RULES.face) / long)) * 100}%` }} /></div>
      </>}
    </div>
  );
}

/** Once a match, something you own goes back under the hammer, and the money is yours. */
export function Sell({ s, sell, close }: { s: Seen; sell: (lot: number) => void; close: () => void }) {
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); });
  return (
    <div className="card bribe sell" role="dialog" aria-label="Sell something on">
      <button type="button" className="shut" aria-label="Close" onClick={close}><Cross /></button>
      <h2>Sell something on</h2>
      <p>Once a match. It comes back after this lot, still under its cloth. The others only know what you paid and the face you made.</p>
      {s.mine.map((m) => <button key={m.lot} className="yellow" onClick={() => sell(m.lot)}><span>{m.name}<small>Paid ₹{m.paid}, worth {cash(m.worth)}</small></span>{m.face && <FaceIcon kind={m.face} />}</button>)}
    </div>
  );
}
