// Seeded randomness (mulberry32) so a screenshot scene and a replayed day
// behave the same every time they are opened with the same ?seed=.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (n) => Math.floor(next() * n),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
  };
}

export function seedFromUrl() {
  const q = new URLSearchParams(location.search);
  const raw = Number(q.get('seed'));
  return Number.isFinite(raw) && raw > 0 ? raw : 20261213;
}
