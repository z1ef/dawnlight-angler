// World state: the day clock, coins, gear tiers, the catch log and
// collection, the three daily quests, and every rule that turns a landed
// fish into coins, log lines and quest progress.

import { BAITS, DAY_END, DAY_START, PHASES, QUEST_TEMPLATES, RODS, SPOTS, SPECIES, TACKLE } from './config.js';
import { fishValue, phaseAt } from './fish.js';

export function createGame(rng) {
  const game = {
    rng,
    state: 'aim', // aim | charge | cast | wait | reel | caught | dayend
    day: 1,
    hour: DAY_START + 0.4,
    coins: 25,
    caught: 0,
    totalKg: 0,
    bestKg: 0,
    spot: SPOTS[0],
    rodTier: 0,
    baitTier: 0,
    tackleOwned: new Set(['cotton']),
    aimX: 640,
    power: 0,
    bobber: { active: false, x: 0, y: 0, vx: 0, vy: 0 },
    approach: null,
    biteState: 'none', // none | nibble | bite
    biteTimer: 0,
    waitTimer: 0,
    hooked: null,
    tension: 0,
    strain: 0,
    slack: 0,
    progress: 0,
    reeling: false,
    runTimer: 0,
    lastCatch: null,
    message: '',
    messageUntil: 0,
    log: [],          // {day, hour, sp, kg, coins}
    collection: {},   // species id -> {count, best}
    quests: [],
    dayEarned: 0,
    daySpecies: new Set(),
    ripples: [],
    particles: [],
    ambient: [],
    clockFrozen: false,
  };
  for (const sp of SPECIES) game.collection[sp.id] = { count: 0, best: 0 };
  rollQuests(game);
  seedAmbient(game);
  return game;
}

export function currentPhase(game) {
  return phaseAt(game.hour, PHASES);
}

export function rodOf(game) { return RODS[game.rodTier]; }
export function baitOf(game) { return BAITS[game.baitTier]; }
export function strainRate(game) {
  let rate = 1;
  for (const item of TACKLE) if (game.tackleOwned.has(item.id) && item.strain) rate = Math.min(rate, item.strain);
  return rate;
}
export function rareBoost(game) {
  let boost = baitOf(game).rare;
  if (game.tackleOwned.has('charm')) boost *= 1.5;
  return boost;
}

export function clockText(game) {
  const h = Math.floor(game.hour);
  const m = Math.floor((game.hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function advanceClock(game, minutes) {
  if (game.clockFrozen) return false;
  game.hour += minutes / 60;
  if (game.hour >= DAY_END) {
    game.hour = DAY_END;
    return true;
  }
  return false;
}

export function rollQuests(game) {
  const pool = [...QUEST_TEMPLATES];
  game.quests = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const idx = game.rng.int(pool.length);
    const tpl = pool.splice(idx, 1)[0];
    game.quests.push({ ...tpl.make(game.rng), done: false, progress: 0 });
  }
  // Labels are rebuilt from the rolled targets so the numbers always match.
  for (const q of game.quests) {
    if (q.kind === 'catches') q.label = `Land ${q.target} fish today`;
    else if (q.kind === 'species') q.label = 'Catch 3 different species';
    else if (q.kind === 'weight') q.label = `Land a fish over ${q.target} kg`;
    else if (q.kind === 'coins') q.label = `Earn ${q.target} coins from catches`;
    else if (q.kind === 'rare') q.label = 'Land a rare or legendary fish';
    else if (q.kind === 'dusk') q.label = 'Catch a fish at dusk or night';
  }
}

function seedAmbient(game) {
  game.ambient = [];
  for (let i = 0; i < 5; i++) {
    const sp = SPECIES[game.rng.int(4)];
    game.ambient.push({
      sp, kg: game.rng.range(sp.kg[0], sp.kg[1]),
      x: game.rng.range(380, 1150), y: game.rng.range(470, 640),
      dir: game.rng.chance(0.5) ? 1 : -1, speed: game.rng.range(9, 22),
      phase: game.rng.range(0, 6),
    });
  }
}

export function updateAmbient(game, dt, t) {
  for (const f of game.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(t * 0.8 + f.phase) * 4 * dt;
    if (f.x < 340) { f.x = 340; f.dir = 1; }
    if (f.x > 1210) { f.x = 1210; f.dir = -1; }
  }
}

export function addRipple(game, x, y, max, life, t) {
  game.ripples.push({ x, y, max, life, born: t });
  if (game.ripples.length > 24) game.ripples.shift();
}

export function splash(game, x, y, n, t, colour = 'rgba(235,248,255,0.9)') {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x, y,
      vx: game.rng.range(-70, 70), vy: game.rng.range(-190, -60),
      life: game.rng.range(0.35, 0.8), size: game.rng.range(1.4, 3.2),
      born: t, colour,
    });
  }
  if (game.particles.length > 220) game.particles.splice(0, game.particles.length - 220);
}

// Turn a landed fish into coins, a log line, collection progress and quest
// progress. Returns the quest completions to announce.
export function recordCatch(game, sp, kg) {
  const coins = fishValue(sp, kg);
  game.coins += coins;
  game.caught += 1;
  game.totalKg += kg;
  game.bestKg = Math.max(game.bestKg, kg);
  game.dayEarned += coins;
  game.daySpecies.add(sp.id);
  const entry = { day: game.day, hour: game.hour, sp, kg, coins, spot: game.spot.name };
  game.log.unshift(entry);
  const col = game.collection[sp.id];
  col.count += 1;
  col.best = Math.max(col.best, kg);
  const completed = [];
  for (const q of game.quests) {
    if (q.done) continue;
    if (q.kind === 'catches') q.progress += 1;
    else if (q.kind === 'species') q.progress = game.daySpecies.size;
    else if (q.kind === 'weight') q.progress = Math.max(q.progress, kg);
    else if (q.kind === 'coins') q.progress = game.dayEarned;
    else if (q.kind === 'rare' && (sp.rarity === 'rare' || sp.rarity === 'legendary')) q.progress = 1;
    else if (q.kind === 'dusk' && (game.phase.id === 'dusk' || game.phase.id === 'night')) q.progress = 1;
    if (q.progress >= q.target) {
      q.done = true;
      game.coins += q.reward;
      completed.push(q);
    }
  }
  return { entry, completed };
}

export function buyItem(game, kind, id) {
  if (kind === 'rod') {
    const idx = RODS.findIndex((r) => r.id === id);
    const item = RODS[idx];
    if (idx <= game.rodTier) return 'owned';
    if (game.coins < item.price) return 'poor';
    game.coins -= item.price;
    game.rodTier = idx;
    return 'bought';
  }
  if (kind === 'bait') {
    const idx = BAITS.findIndex((b) => b.id === id);
    const item = BAITS[idx];
    if (idx <= game.baitTier) return 'owned';
    if (game.coins < item.price) return 'poor';
    game.coins -= item.price;
    game.baitTier = idx;
    return 'bought';
  }
  const item = TACKLE.find((t) => t.id === id);
  if (game.tackleOwned.has(id)) return 'owned';
  if (game.coins < item.price) return 'poor';
  game.coins -= item.price;
  game.tackleOwned.add(id);
  return 'bought';
}

export function startNextDay(game) {
  game.day += 1;
  game.hour = DAY_START + 0.4;
  game.dayEarned = 0;
  game.daySpecies = new Set();
  game.state = 'aim';
  game.bobber.active = false;
  game.hooked = null;
  game.approach = null;
  rollQuests(game);
  seedAmbient(game);
}
