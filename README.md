# Blind Bids

A silly auction in 3D. Seven bidders sit at their own tables and fight over things hidden under a cloth. Bribe the auctioneer, grab the X-ray goggles, and throw tomatoes at whoever is leading. TypeScript, React and Three.js.

For now you play against six bots. Playing with friends comes next.

## Run it

You need Node.js 22 or newer.

    npm install
    npm run dev        # play while you change things
    npm test           # check the rules, and that no secret gets out
    npm run build      # makes one file, dist/index.html, that you can open directly
    npm run balance    # plays thousands of matches with bots and says who wins

## Where things are

| Folder | What it does |
| --- | --- |
| `src/rules` | The match itself, with no graphics. `numbers.ts` holds every number, `things.ts` the 24 things and their clues, `cast.ts` the bots, `match.ts` what happens. |
| `src/view` | Everything 3D. `people.ts` builds people, `models.ts` the things, `hall.ts` the room, `view.ts` moves it all. |
| `src/ui` | The React screens: start, buttons during the match, leaderboard. |
| `src/play` | Sounds, and your name and table sign. |
| `scripts` | `drapes.js` drops the cloth over each shape. `balance.ts` plays the test matches. |

## How secrets stay secret

`Match` knows everything: what is under the cloth, every clue and every bribe. The screen never reads it directly. It gets two things for one seat:

- `seen(seat)`: what that player may know right now
- `news(seat)`: what just happened, without other players' secrets

When friends can join, only the host will have a `Match`, and everyone else will receive these two. A test plays whole matches and fails if the name of a thing gets out before the end.

## Easy things to change

- Prices, times, bribes, how often clues are right, how long a cough lasts: `src/rules/numbers.ts`. Run `npm run balance` afterwards.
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

Drag to look around. On a keyboard: arrows or A and D look, Space bids, 1 to 4 throw, C ducks, G grabs or uses the goggles.
On a slow device the game draws fewer dots and then turns off shadows by itself.
