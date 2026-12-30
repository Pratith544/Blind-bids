/**
 * Everything that can be under the cloth.
 *
 * Things come in twins: one good, one bad, with nearly the same outline. The cloth is shaped by the pair and never by
 * the twin, so nobody can tell them apart by looking. Prices are in crore. Clues must fit the thing without naming it.
 */
export type Thing = { id: string; name: string; worth: number; clues: string[] };
export type Pair = { shape: string; good: Thing; bad: Thing };

export const PAIRS: Pair[] = [
  {
    shape: 'throne',
    good: { id: 'throne', name: 'Gold throne', worth: 640, clues: ['It has seen a king.', 'It is very heavy.', 'Something under there sparkles.'] },
    bad: { id: 'plastic', name: 'Plastic garden chair', worth: 90, clues: ['It wobbles.', 'The porter lifted it with one finger.', 'It has been to many weddings.'] },
  },
  {
    shape: 'pot',
    good: { id: 'trophy', name: 'Champions trophy', worth: 380, clues: ['Grown men cried over it.', 'It has two handles.', 'Somebody drank out of it once.'] },
    bad: { id: 'cooker', name: 'Old pressure cooker', worth: 40, clues: ['It whistles.', 'It smells of dal.', 'It has lost its lid before.'] },
  },
  {
    shape: 'tall',
    good: { id: 'clock', name: 'Antique clock', worth: 450, clues: ['It ticks.', 'It is older than your grandfather.', 'It is made of dark wood.'] },
    bad: { id: 'fridge', name: 'Broken fridge', worth: 60, clues: ['It hums.', 'It is cold to touch.', 'There may be old curry in it.'] },
  },
  {
    shape: 'cone',
    good: { id: 'tree', name: 'Crystal tree', worth: 600, clues: ['It tinkles when it moves.', 'Do not drop it.', 'It throws little rainbows.'] },
    bad: { id: 'cone', name: 'Traffic cone', worth: 10, clues: ['It came from the side of a road.', 'It is made of rubber.', 'It is orange.'] },
  },
  {
    shape: 'beast',
    good: { id: 'horse', name: 'Marble horse', worth: 450, clues: ['It is cold and smooth.', 'It has not moved in 300 years.', 'It has four legs.'] },
    bad: { id: 'goat', name: 'Live goat', worth: -150, clues: ['It smells of hay.', 'It is warm. And breathing.', 'It has four legs and an appetite.'] },
  },
  {
    shape: 'thin',
    good: { id: 'violin', name: 'Famous violin', worth: 320, clues: ['It has strings.', 'It has been on stage.', 'It is thin at the top.'] },
    bad: { id: 'mop', name: 'Mop and bucket', worth: 60, clues: ['It is a little damp.', 'It has long hair.', 'It lives in a cupboard.'] },
  },
  {
    shape: 'egg',
    good: { id: 'egg', name: 'Dinosaur egg', worth: 500, clues: ['It is 80 million years old.', 'Something in it moved.', 'A museum wants it back.'] },
    bad: { id: 'melon', name: 'Giant watermelon', worth: 30, clues: ['It is mostly water.', 'It has stripes.', 'It will not last the week.'] },
  },
  {
    shape: 'chest',
    good: { id: 'chest', name: 'Treasure chest', worth: 700, clues: ['It was found under the sea.', 'It jingles.', 'It has a very big lock.'] },
    bad: { id: 'socks', name: 'Suitcase of odd socks', worth: 25, clues: ['It is soft inside.', 'It missed its flight.', 'No two are the same.'] },
  },
  {
    shape: 'dome',
    good: { id: 'moonrock', name: 'Moon rock', worth: 360, clues: ['It is not from here.', 'It is full of holes.', 'It travelled a very long way.'] },
    bad: { id: 'beanbag', name: 'Leaky beanbag', worth: 45, clues: ['It is squishy.', 'It leaves little white balls everywhere.', 'People fall asleep on it.'] },
  },
  {
    shape: 'tiers',
    good: { id: 'crown', name: 'Royal crown', worth: 560, clues: ['It comes with its own cushion.', 'It is only worn on Sundays.', 'It has points.'] },
    bad: { id: 'cake', name: 'Stale wedding cake', worth: 20, clues: ['It has layers.', 'Ants like it.', 'It was white once.'] },
  },
  {
    shape: 'figure',
    good: { id: 'statue', name: 'Bronze statue', worth: 300, clues: ['It has stood in the rain for years.', 'Pigeons love it.', 'It is somebody important.'] },
    bad: { id: 'dummy', name: 'Shop dummy', worth: 70, clues: ['It stares.', 'It has had many outfits.', 'One arm comes off.'] },
  },
  {
    shape: 'vase',
    good: { id: 'vase', name: 'Emperor’s vase', worth: 400, clues: ['It is hollow.', 'One chip and it is worthless.', 'It has a painted dragon on it.'] },
    bad: { id: 'hive', name: 'Beehive, with bees', worth: -120, clues: ['It buzzes.', 'It is sticky.', 'The porter ran away from it.'] },
  },
];
