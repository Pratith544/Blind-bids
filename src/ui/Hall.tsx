import { useState } from 'react';
import { RULES } from '../rules/numbers';
import { cleanCode, type RoomView } from '../net/room';
import { portraits } from '../view/portraits';
import { LOOKS } from '../rules/cast';

export const SITE = 'https://blind-bids.vercel.app/';
/** Inside another page, or opened as a file, the browser does not allow the connections that friends need. */
export const canGoOnline = location.protocol.startsWith('http') && window.self === window.top;

const invited = canGoOnline ? cleanCode(new URLSearchParams(location.search).get('hall') ?? '') : '';
let pending = invited.length === 5 ? invited : null;
export const invitation = () => pending;
/** An invite counts once, so neither a reload nor the next visit to this page goes back to an old hall. */
export const forgetInvite = () => { if (pending) history.replaceState(null, '', location.pathname); pending = null; };

/** The way into a hall: open one, or type the code of a friend. */
export function Friends({ enter, last }: { enter: (code: string | null) => void; last: React.ReactNode }) {
  const [code, setCode] = useState('');
  if (!canGoOnline) return <p className="online">To play with friends, open the game on its own website. This copy plays against bots only.</p>;
  return (
    <div className="online">
      <h2>Play with friends</h2>
      {last}
      <button type="button" className="yellow" onClick={() => enter(null)}>Open a new hall</button>
      <div className="join">
        <input value={code} onChange={(e) => setCode(cleanCode(e.target.value))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (code.length === 5) enter(code); } }} placeholder="Hall code" aria-label="Hall code, 5 letters" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        <button type="button" className="plainbtn" disabled={code.length !== 5} onClick={() => enter(code)}>Join</button>
      </div>
    </div>
  );
}

/** The hall before an auction starts. */
export function Hall({ room, start, leave, lock, remove, retry, carryOn }: { room: RoomView; start: () => void; leave: () => void; lock: (on: boolean) => void; remove: (n: number, name: string) => void; retry: () => void; carryOn: () => void }) {
  const [copied, setCopied] = useState(''), link = `${location.origin}${location.pathname}?hall=${room.code}`, faces = portraits(LOOKS);
  const send = async () => {
    // Phones have a share sheet, which is the quickest way into a chat.
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: 'Blind Bids', text: `Come and bid against me! Hall code ${room.code}`, url: link }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(link); setCopied('Link copied. Send it to your friends.'); } catch { setCopied(link); }
  };
  if (room.state === 'closed') return <>
    <h2>{room.final ? 'You are out of the hall' : `Lost hall ${room.code}`}</h2><p role="alert">{room.problem}</p>
    <div className="row">{!room.final && <button className="red" onClick={retry}>Try to get back in</button>}<button className="plainbtn" onClick={leave}>Back</button></div>
  </>;
  if (room.state === 'joining') return <>
    <h2>{room.hosting ? 'Opening a hall…' : `Joining ${room.code}…`}</h2>{room.news && <p>{room.news}</p>}
    <p role="status">{room.slow ? 'No answer yet, still trying. Your friend needs to have the game open on their screen.' : 'This can take a few seconds.'}</p>
    <button className="plainbtn" onClick={leave}>Cancel</button>
  </>;
  const n = room.people.length, bots = RULES.seats - n, host = room.people.find((p) => p.host)?.name ?? 'the host';
  return <>
    <h2>Hall {room.code}</h2>
    {room.news && <p className="news" role="status">{room.news}</p>}
    <Away room={room} carryOn={carryOn} />
    <ul className="people">{room.people.map((p, i) => <li key={i}>
      {faces.get(p.look) ? <img src={faces.get(p.look)} alt="" width="46" height="46" /> : <i />}
      <span>{p.name}{p.you ? ' (you)' : ''}<small>{p.sign}</small></span>
      <small>{p.host ? 'Host' : p.ping > 0 ? `${p.ping} ms` : ''}</small>
      {room.hosting && !p.host && <button className="plainbtn" aria-label={`Remove ${p.name} from the hall`} onClick={() => remove(i, p.name)}>Remove</button>}
    </li>)}</ul>
    <p>{bots === 0 ? 'Every table is taken.' : `Bots take the other ${bots} ${bots === 1 ? 'table' : 'tables'}.`}</p>
    {room.hosting ? <>
      <button className="yellow" onClick={send}>Invite friends</button>{copied && <p className="copied" role="status">{copied}</p>}
      <button className="big red" onClick={start}>Start the auction</button>
      {n > 1 && <button className="plainbtn" onClick={() => lock(!room.locked)}>{room.locked ? 'Locked. Let new people in' : 'Lock the hall'}</button>}
    </> : !room.away && <p role="status">{room.playing ? 'An auction is on. Getting you a seat…' : `Waiting for ${host} to start.`}</p>}
    <button className="plainbtn" onClick={leave}>{room.hosting && n === 1 ? 'Close the hall' : 'Leave the hall'}</button>
    {room.hosting && n > 1 && <p className="small">If you leave, {room.people[1].name} becomes the host.</p>}
  </>;
}

/** For guests, while nothing comes from the host. They stay in the hall, so there is nothing they have to do. */
export function Away({ room, carryOn }: { room: RoomView; carryOn: () => void }) {
  if (!room.away) return null;
  const host = room.people.find((p) => p.host)?.name ?? 'the host';
  return <div className="away" role="status">
    <p><b>Connection lost.</b> {room.alone ? `${host} may be in another app. You go back in by yourself as soon as they return.` : 'Getting you back in…'}</p>
    {room.alone && <button className="yellow" onClick={carryOn}>Carry on without {host}</button>}
  </div>;
}
