/** Random numbers that can be repeated: the same seed always gives the same match, which makes tests possible. */
export class Chance {
  constructor(private seed: number) { this.seed = (seed % 2147483646) + 1; }
  /** From 0 up to, but not including, 1. */
  next() { this.seed = (this.seed * 16807) % 2147483647; return (this.seed - 1) / 2147483646; }
  between(low: number, high: number) { return low + this.next() * (high - low); }
  is(chance: number) { return this.next() < chance; }
  pick<T>(from: readonly T[]) { return from[Math.floor(this.next() * from.length)]; }
  shuffle<T>(from: readonly T[]) {
    const all = [...from];
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    return all;
  }
}
