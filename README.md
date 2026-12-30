# Blind Bids

A silly auction in 3D. Seven bidders sit at their own tables and fight over things hidden under a cloth. Slip the auctioneer some money, grab the X-ray goggles, and throw tomatoes at whoever is leading. TypeScript, React and Three.js.

Play against six bots, or open a hall and send friends the link. Up to seven people can play, and bots take the empty tables.

## Run it

You need Node.js 22 or newer.

    npm install
    npm run dev        # play while you change things
    npm test           # check the rules, and that no secret gets out
    npm run build      # makes one file, dist/index.html, that you can open directly
    npm run relay      # run this next to `npm run dev` to try playing with friends
    npm run balance    # plays thousands of matches with bots and says who wins

## Where things are

| Folder | What it does |
| --- | --- |
| `src/rules` | The match itself, with no graphics. `numbers.ts` holds every number, `things.ts` the 24 things and their clues, `cast.ts` the bots, `match.ts` what happens. |
| `src/view` | Everything 3D. `people.ts` builds people, `models.ts` the things, `hall.ts` the room, `view.ts` moves it all. |
| `src/ui` | The React screens: start, buttons during the match, leaderboard. |
| `src/play` | `game.ts` runs a match here (`Local`) or follows one on a friend's computer (`Remote`). Also sounds, and who you are. |
| `src/net` | Halls and codes (`room.ts`) and the messages (`wire.ts`). |
| `api/ws.js` | The relay. It runs on Vercel. |
| `scripts` | `drapes.js` drops the cloth over each shape. `balance.ts` plays the test matches. |

## How secrets stay secret

`Match` knows everything: what is under the cloth, every clue and every bribe. The screen never reads it directly. It gets two things for one seat:

- `seen(seat)`: what that player may know right now
- `news(seat)`: what just happened, without other players' secrets

With friends, only the host has a `Match`, and everyone else receives these two for their own seat. Tests play whole matches, also through the relay, and fail if the name of a thing gets out before the end or if one player hears another's whisper.

The host's own browser does know everything, so a host who opens the browser's tools could cheat. Among friends that is fine.

## How playing with friends works

One player opens a hall and is its host. The match runs in the host's browser. Guests send what they want to do, such as a bid at the price they saw, and get back what they may know about seven times a second, or at once when something happens.

There are two routes, tried at the same time: a direct connection between the browsers, introduced by the free public PeerJS server, and the relay in `api/ws.js`, which works on every network. `vercel.json` places the relay in Mumbai.

- If a guest leaves, a bot plays on for them. Coming back with the same link gives them their own table again.
- If the host leaves, that auction ends and the next person becomes the host of the hall.
- Raise `WIRE` in `src/net/wire.ts` when the messages or the rules change.

This needs the game's own website. A copy opened as a file, or inside another page, plays against bots only.

## Mr Gavelwala's side business

In three to five random lots he asks for money. Everyone may offer any amount once, in secret, or close the card. He takes only the highest offer and tells that person roughly what the lump is worth. The others keep their money and hear: "Next time give me more money, and I will tell you."

## Faces, and selling things on

Whoever buys a lump looks under the cloth alone, and then shows everyone a face: a laugh, tears, or nothing at all. It does not have to be true. The leaderboard at the end tells who bluffed. Each bot has a habit (`tell` in `cast.ts`), so whoever plays often can learn to read them.

Once a match, everyone may put something they own back under the hammer. The others hear who is selling, what they paid and which face they made, and they still have their old clue. The buyer pays the seller. If nobody bids, the seller keeps it.

## The sound of the hall

All sounds are made in the browser: the crowd in `babble.ts`, everything else in `sound.ts`. Mr Gavelwala speaks with the voice that is built into the phone or computer (`voice.ts`), so he sounds different on every device, and he never says a secret out loud.

## Easy things to change

- Prices, times, how often he asks for money, how often clues are right, how long a cough lasts: `src/rules/numbers.ts`. Run `npm run balance` afterwards.
- Names of things, what they are worth and their clues: `src/rules/things.ts`
- Bot names, table signs, how brave and how angry they are: `src/rules/cast.ts`
- What people look like: `STYLES` in `src/view/people.ts`
- Cloth colours: `CLOTHS` in `src/view/hall.ts`

## Adding a new thing

Things come in pairs, one good and one bad, with almost the same outline.

1. Add the pair to `PAIRS` in `src/rules/things.ts`, with a new `shape` name.
2. Describe the outline in `SHAPES` in `scripts/drapes.js` and run `npm run drapes`. It takes about two minutes.
3. Build both things in `src/view/models.ts`. They must fit inside the outline.

## Controls

Drag to look around, or turn your phone. The phone button at the top switches turning off and on, and an iPhone asks for permission first. When the X-ray goggles fly past, touch them or swipe over them.

On a keyboard: arrows or A and D look, Space bids, 1 to 4 throw, C ducks, G grabs or uses the goggles, 1 to 3 pick a face after you buy something, Escape closes a card.
On a slow device the game draws fewer dots and then turns off shadows by itself.
