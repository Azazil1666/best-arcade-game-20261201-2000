// A tiny deterministic PRNG (mulberry32): the same seed always gives the same debris field, so a
// ?seed= URL replays the same run and a ?shot= frame is identical every time it is captured.

export function createRandom(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max). */
export function range(random, min, max) {
  return min + random() * (max - min);
}
