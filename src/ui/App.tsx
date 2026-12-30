import { useState } from 'react';
import { RULES } from '../rules/numbers';
import { load, save } from '../play/me';
import { wake } from '../play/sound';
import { Play } from './Play';

export function App() {
  const [me, setMe] = useState(load), [game, setGame] = useState(0);
  const begin = () => { wake(); save(me); setGame((g) => g + 1); };
  if (game) return <Play key={game} me={{ name: me.name.trim() || 'You', sign: me.sign.trim().toUpperCase() || 'POOR CHOICES' }} again={begin} leave={() => setGame(0)} />;
  return (
    <main className="lobby">
      <form className="card" onSubmit={(e) => { e.preventDefault(); begin(); }}>
        <h1>Blind Bids</h1>
        <p className="lead">Seven bidders. {RULES.lots} mysterious lumps. One bowl of tomatoes each.</p>
        <div className="two">
          <label>Your name<input value={me.name} maxLength={14} placeholder="You" autoComplete="nickname" onChange={(e) => setMe({ ...me, name: e.target.value })} /></label>
          <label>Your table sign<input value={me.sign} maxLength={16} placeholder="POOR CHOICES" autoComplete="off" onChange={(e) => setMe({ ...me, sign: e.target.value })} /></label>
        </div>
        <button className="big red" type="submit">Start the auction</button>
        <ul className="how">
          <li><b>Look around</b> by dragging. Keep an eye on who is winding up.</li>
          <li><b>Bid</b> with the red paddle. Your score is what your things are worth plus the money you have left.</li>
          <li><b>Throw food</b> at whoever is leading. A hit makes them drop their bid.</li>
          <li><b>Bribe</b> Mr Gavelwala for a tip, but only the highest bribe hears the truth.</li>
        </ul>
        <p className="keys">On a keyboard: arrows look, Space bids, 1 to 4 throw, C ducks, G is for goggles.</p>
      </form>
    </main>
  );
}
