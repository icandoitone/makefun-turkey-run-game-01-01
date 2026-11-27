// Turkey Trot — a small seeded random source, so a ?seed= run replays exactly.

/** Mulberry32: a tiny deterministic generator from one 32-bit seed. */
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    },
    /** A value in [min, max). */
    range(min, max) {
      return min + this.next() * (max - min);
    },
    /** A whole number in [min, max]. */
    integer(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** True with the given probability. */
    chance(probability) {
      return this.next() < probability;
    },
    /** One element of an array, at random. */
    pick(items) {
      return items[Math.floor(this.next() * items.length)];
    },
  };
}
