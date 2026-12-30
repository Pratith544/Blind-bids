/** Every number worth tuning, in one place. Times are in seconds and money is in crore. */
export const RULES = {
  seats: 7,
  lots: 10,
  purse: 500,
  /** The first bid on a lot, and how much each tap adds. */
  opening: 20,
  raise: 10,
  /** How much a price may move from one match to the next, up or down. */
  wobble: 0.15,
  /** How often a clue belongs to the real thing and not to its twin. */
  honest: 0.7,
  /**
   * Mr Gavelwala asks for a bribe in some lots only, and nobody knows which. Everyone may offer any amount, once, in secret.
   * He takes only the highest offer and tells that person the truth. The others keep their money and hear nothing useful.
   */
  asks: { least: 3, most: 5 },
  bribe: 5,
  time: { intro: 3.2, roll: 3.6, clue: 5, ask: 14, sold: 2.6, goggles: 8, peek: 11 },
  /** The buyer looks under the cloth alone. Once they have made a face, or `peek` minus this has passed, everyone gets this long to look at it. */
  face: 2.5,
  /** Selling on. Everyone may do it once a match, but all bots together only this often, or a match gets too long. */
  botSales: 2,
  /** How often a clue about something that comes back is still believed, now that its owner wants to be rid of it. */
  trust: 0.35,
  /** Going once, going twice, sold. `slow` is one count, and after `patience` seconds of bidding it becomes `quick`. */
  hammer: { slow: 2, quick: 1.1, patience: 24, nobody: 7 },
  /** Lots after which the porter trips and a pair of goggles flies across the hall. */
  trips: [2, 5],
  /** When the goggles can be grabbed, from the moment that part starts. */
  grab: { from: 0.9, to: 7.2 },
  /** Bots reach for them somewhere in this time. They are in front of everyone from about 2.5 to 5.6, so a person who is awake comes first. */
  botsGrab: [4.4, 9],
  /** How long goggles work. */
  look: 3,
  duck: { lasts: 1, rest: 4 },
  bowl: { tomato: 2, egg: 2, pepper: 1, cake: 1 },
  /** The bowl is filled up once, after this lot. */
  refill: 5,
  /** Flight time of each food, and what a hit does. Every hit makes you cough. */
  food: {
    tomato: { flight: 0.95, cough: 2, splat: 'half' },
    egg: { flight: 0.95, cough: 2, splat: 'egg' },
    pepper: { flight: 1.0, cough: 4, splat: 'dust' },
    cake: { flight: 1.5, cough: 2, splat: 'full' },
  },
  dizzy: 3,
  /** What Mr Gavelwala charges for hitting him. */
  fine: 10,
} as const;
export type Food = keyof typeof RULES.food;
export const FOODS = Object.keys(RULES.food) as Food[];
