// Dawnlight Angler — the game loop and the fishing itself: aiming and the
// charged cast, the wait with its nibbles and the bite, the tension fight
// against a running fish, and the day's rhythm from dawn to lantern-light.

import { CAST_MINUTES, SPOTS, VIEW } from './config.js';
import { drawSpecies, rollWeight } from './fish.js';
import { makeRng, seedFromUrl } from './random.js';
import { renderScene } from './render.js';
import { isMuted, setMuted, sfx } from './sound.js';
import {
  addRipple, advanceClock, baitOf, buyItem, createGame, currentPhase,
  rareBoost, recordCatch, rodOf, splash, startNextDay, strainRate, updateAmbient,
} from './world.js';
import {
  buildUi, closePanels, hideCatchCard, hideDayEnd, panelOpen, refreshMeters,
  refreshUi, setPrompt, setToast, showCatchCard, showDayEnd, togglePanel,
} from './ui.js';
import { stageShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const rng = makeRng(seedFromUrl());
const game = createGame(rng);
game.phase = currentPhase(game);

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
let started = false;
let held = false;
let lastClickSound = 0;

const actions = {
  setSpot(id) {
    if (game.state === 'reel' || game.state === 'cast') return;
    game.spot = SPOTS.find((s) => s.id === id) || game.spot;
    game.aimX = clampAim(game.aimX);
    resetToAim();
    sfx.plip();
    refreshUi(game, actions);
  },
  buy(kind, id) {
    const result = buyItem(game, kind, id);
    if (result === 'bought') { sfx.buy(); setToast('New gear equipped. The lake approves.'); }
    else if (result === 'poor') { sfx.denied(); setToast('Not enough coins yet — land a few more fish.'); }
    refreshUi(game, actions);
  },
  toggleMute() {
    setMuted(!isMuted());
    document.getElementById('btn-mute').textContent = isMuted() ? '✕ (M)' : '♪ (M)';
  },
  dismissCatch() {
    if (game.state !== 'caught') return;
    hideCatchCard();
    finishCast();
  },
  nextDay() {
    hideDayEnd();
    startNextDay(game);
    game.phase = currentPhase(game);
    setToast(`Day ${game.day} — the water is glassy and waiting.`);
    refreshUi(game, actions);
  },
  startDay() {
    started = true;
    document.getElementById('title-card').classList.remove('show');
    sfx.plip();
  },
};

function clampAim(x) {
  return Math.min(game.spot.castMax, Math.max(game.spot.castMin, x));
}

function resetToAim() {
  game.state = 'aim';
  game.power = 0;
  game.bobber.active = false;
  game.approach = null;
  game.hooked = null;
  game.biteState = 'none';
  game.tension = 0;
  game.strain = 0;
  game.progress = 0;
}

function finishCast() {
  resetToAim();
  if (advanceClock(game, CAST_MINUTES)) {
    game.state = 'dayend';
    showDayEnd(game);
    sfx.quest();
  }
  game.phase = currentPhase(game);
  refreshUi(game, actions);
}

function beginCharge() {
  if (!started || game.state !== 'aim') return;
  game.state = 'charge';
  game.power = 0;
}

function releaseCast(t) {
  if (game.state !== 'charge') return;
  const spot = game.spot;
  const reach = spot.castMin + game.power * (spot.castMax - spot.castMin);
  const targetX = Math.min(spot.castMax, Math.max(spot.castMin, game.aimX * 0.55 + reach * 0.45));
  game.bobber = { active: true, x: 362, y: VIEW.waterline - 120, vx: (targetX - 362) / 0.62, vy: -240, targetX };
  game.state = 'cast';
  game.castT = 0;
  sfx.cast();
  addRipple(game, targetX, VIEW.waterline + 4, 26, 1.1, t + 0.62);
}

function landBobber(t) {
  game.state = 'wait';
  game.bobber.y = VIEW.waterline + 3;
  game.biteState = 'none';
  const bait = baitOf(game);
  game.waitTimer = rng.range(2.2, 5.2) / (bait.bite * game.spot.biteScale);
  game.approach = null;
  sfx.plip();
  splash(game, game.bobber.x, VIEW.waterline + 2, 8, t);
  addRipple(game, game.bobber.x, VIEW.waterline + 4, 34, 1.4, t);
}

function startApproach() {
  const sp = drawSpecies(rng, game.spot, game.phase, rareBoost(game));
  const kg = rollWeight(rng, sp);
  const fromRight = rng.chance(0.6);
  game.approach = {
    sp, kg,
    x: game.bobber.x + (fromRight ? 150 : -150),
    y: VIEW.waterline + rng.range(38, 74),
    dir: fromRight ? -1 : 1,
    stage: 'approach',
    nibbles: 1 + rng.int(3),
    timer: 0,
  };
}

function strike(t) {
  if (game.state !== 'wait') return;
  if (game.biteState === 'bite' && game.approach) {
    const a = game.approach;
    game.hooked = {
      sp: a.sp, kg: a.kg,
      x: game.bobber.x, y: VIEW.waterline + 10,
      dir: a.dir, fight: a.sp.fight, stamina: 1,
    };
    game.state = 'reel';
    game.tension = 0.45;
    game.strain = 0;
    game.slack = 0;
    game.progress = 0.06;
    game.runTimer = rng.range(0.8, 1.8);
    game.approach = null;
    game.biteState = 'none';
    sfx.hook();
    sfx.bite();
    splash(game, game.hooked.x, VIEW.waterline + 2, 22, t);
    addRipple(game, game.hooked.x, VIEW.waterline + 5, 60, 1.6, t);
    setPrompt('Fish on! Ride the green band.');
  } else if (game.biteState === 'nibble') {
    // Struck too early: the fish bolts.
    sfx.escape();
    setToast('Too early — that was only a nibble. Wait for the !');
    game.approach = null;
    game.biteState = 'none';
    game.waitTimer = rng.range(2.4, 4.6) / baitOf(game).bite;
    splash(game, game.bobber.x, VIEW.waterline + 2, 6, t);
  }
}

function landFish(t) {
  const h = game.hooked;
  const { entry, completed } = recordCatch(game, h.sp, h.kg);
  game.lastCatch = entry;
  game.state = 'caught';
  game.hooked = null;
  game.bobber.active = false;
  sfx.catchChime();
  setTimeout(() => sfx.coin(), 260);
  splash(game, 330, VIEW.waterline + 2, 26, t);
  addRipple(game, 330, VIEW.waterline + 5, 70, 1.8, t);
  showCatchCard(game);
  if (completed.length) {
    sfx.quest();
    setToast(`Quest complete: ${completed[0].label} (+${completed[0].reward} coins)`);
  }
  document.getElementById('status').textContent = `Caught a ${h.sp.name}, ${h.kg.toFixed(2)} kilograms, worth ${entry.coins} coins.`;
  refreshUi(game, actions);
}

function loseFish(reason, t) {
  const h = game.hooked;
  if (reason === 'snap') {
    sfx.snap();
    setToast(`The line snapped! The ${h.sp.name} keeps your hook as a souvenir.`);
  } else {
    sfx.escape();
    setToast(`The ${h.sp.name} shook free. Too much slack.`);
  }
  splash(game, h.x, VIEW.waterline + 2, 14, t);
  addRipple(game, h.x, VIEW.waterline + 5, 50, 1.4, t);
  game.hooked = null;
  finishCast();
}

function updateReel(dt, t) {
  const h = game.hooked;
  const rod = rodOf(game);
  game.runTimer -= dt;
  const running = game.runTimer < 0.55 && game.runTimer > 0;
  if (game.runTimer <= 0) game.runTimer = rng.range(1.1, 2.6) / (0.5 + h.fight);

  // Tension: reeling pulls it up, a run yanks it, easing lets it fall.
  let delta = 0;
  if (held) delta += 0.85 * rod.reel;
  else delta -= 0.9;
  if (running) delta += h.fight * 1.15;
  game.tension = Math.min(1.08, Math.max(0, game.tension + delta * dt));

  const green = rod.green;
  const lo = 0.5 - green / 2;
  const hi = 0.5 + green / 2;
  const inGreen = game.tension >= lo && game.tension <= hi;

  if (held && inGreen) game.progress += dt * 0.16 * rod.reel / (0.6 + h.kg * 0.22);
  else if (held) game.progress += dt * 0.07 * rod.reel / (0.6 + h.kg * 0.22);
  if (running && !held) game.progress -= dt * 0.05 * h.fight;
  game.progress = Math.min(1, Math.max(0, game.progress));

  if (game.tension > 0.85) {
    game.strain += dt * 0.55 * strainRate(game) * (game.tension - 0.8) * 4;
    if (t - lastClickSound > 0.4) { sfx.strain(); lastClickSound = t; }
  } else {
    game.strain = Math.max(0, game.strain - dt * 0.22);
  }
  if (game.tension < 0.16) game.slack += dt;
  else game.slack = Math.max(0, game.slack - dt * 2);

  // The fish surges toward the dock as progress grows, thrashing at the top.
  const targetX = game.bobber.x + (430 - game.bobber.x) * game.progress;
  h.x += (targetX - h.x) * Math.min(1, dt * 2.2) + (running ? h.dir * -46 * dt : 0);
  h.y = VIEW.waterline + 8 + Math.sin(t * 13) * 5;
  h.dir = h.x > 430 ? -1 : 1;
  if (rng.chance(dt * 6)) splash(game, h.x, VIEW.waterline + 2, 3, t);
  if (held && t - lastClickSound > 0.12) { sfx.reelClick(); lastClickSound = t; }

  if (game.strain >= 1) return loseFish('snap', t);
  if (game.slack > 1.6) return loseFish('slack', t);
  if (game.progress >= 1) return landFish(t);
}

function updateWait(dt, t) {
  const bob = game.bobber;
  bob.y = VIEW.waterline + 3 + Math.sin(t * 2.1) * 1.6;
  if (rng.chance(dt * 0.35)) addRipple(game, bob.x, VIEW.waterline + 4, 20, 1.2, t);
  if (!game.approach) {
    game.waitTimer -= dt;
    if (game.waitTimer <= 0) startApproach();
    return;
  }
  const a = game.approach;
  a.timer += dt;
  if (a.stage === 'approach') {
    const dx = bob.x - a.x;
    a.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 62);
    a.y += ((VIEW.waterline + 30) - a.y) * dt * 1.6;
    if (Math.abs(dx) < 26) { a.stage = 'nibble'; a.timer = 0; }
  } else if (a.stage === 'nibble') {
    game.biteState = 'nibble';
    bob.y += Math.abs(Math.sin(t * 9)) * 3.4;
    if (a.timer > 0.85) {
      a.nibbles -= 1;
      a.timer = 0;
      sfx.nibble();
      addRipple(game, bob.x, VIEW.waterline + 4, 24, 1.0, t);
      if (a.nibbles <= 0) {
        a.stage = 'bite';
        game.biteState = 'bite';
        game.biteTimer = 0.95;
        sfx.bite();
        splash(game, bob.x, VIEW.waterline + 2, 12, t);
        addRipple(game, bob.x, VIEW.waterline + 5, 44, 1.2, t);
      }
    }
  } else if (a.stage === 'bite') {
    bob.y = VIEW.waterline + 9 + Math.sin(t * 16) * 2;
    game.biteTimer -= dt;
    if (game.biteTimer <= 0) {
      // The moment passed; the fish drifts off with the bait.
      game.approach = null;
      game.biteState = 'none';
      game.waitTimer = rng.range(2.6, 5) / baitOf(game).bite;
      setToast('It took the bait and left. Watch for the ! next time.');
    }
  }
}

function updateCast(dt, t) {
  const bob = game.bobber;
  game.castT += dt;
  bob.x += bob.vx * dt;
  bob.y += bob.vy * dt;
  bob.vy += 780 * dt;
  if (bob.y >= VIEW.waterline + 3 && bob.vy > 0) {
    bob.x = bob.targetX;
    landBobber(t);
  }
}

function updatePrompt() {
  if (!started) return setPrompt('');
  if (game.state === 'aim') setPrompt('Aim with the mouse, then hold to cast');
  else if (game.state === 'charge') setPrompt(game.power > 0.92 ? 'Release — overcharged!' : 'Release in the green…', game.power > 0.92);
  else if (game.state === 'cast') setPrompt('');
  else if (game.state === 'wait') {
    if (game.biteState === 'bite') setPrompt('BITE! Press SPACE / click NOW!', true);
    else if (game.biteState === 'nibble') setPrompt('Nibbles… wait for the !');
    else if (game.approach) setPrompt('Something is circling the bobber…');
    else setPrompt('Watching the water…');
  } else if (game.state === 'reel') setPrompt('');
  else if (game.state === 'caught') setPrompt('');
  else if (game.state === 'dayend') setPrompt('');
}

function step(dt, t) {
  game.phase = currentPhase(game);
  updateAmbient(game, dt, t);
  if (!started) return;
  if (game.state === 'charge') {
    game.power = Math.min(1, game.power + dt * 0.85);
    if (game.power >= 1) releaseCast(t);
  } else if (game.state === 'cast') updateCast(dt, t);
  else if (game.state === 'wait') updateWait(dt, t);
  else if (game.state === 'reel') updateReel(dt, t);
  updatePrompt();
}

// --- Input: mouse and keyboard share one "hold" verb. ---
function pressDown(t) {
  if (!started) return;
  held = true;
  if (game.state === 'aim') beginCharge();
  else if (game.state === 'wait') strike(t);
}
function pressUp(t) {
  held = false;
  if (game.state === 'charge') releaseCast(t);
}

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * VIEW.width;
  if (game.state === 'aim' || game.state === 'charge') game.aimX = clampAim(x);
});
canvas.addEventListener('mousedown', (e) => { e.preventDefault(); pressDown(performance.now() / 1000); });
window.addEventListener('mouseup', () => pressUp(performance.now() / 1000));

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const t = performance.now() / 1000;
  if (e.code === 'Space') { e.preventDefault(); pressDown(t); }
  else if (e.code === 'ArrowLeft') game.aimX = clampAim(game.aimX - 26);
  else if (e.code === 'ArrowRight') game.aimX = clampAim(game.aimX + 26);
  else if (e.key === '1' || e.key === '2' || e.key === '3') actions.setSpot(SPOTS[Number(e.key) - 1].id);
  else if (e.key === 'l' || e.key === 'L') togglePanel('log-panel');
  else if (e.key === 'b' || e.key === 'B') togglePanel('shop-panel');
  else if (e.key === 'h' || e.key === 'H') togglePanel('help-panel');
  else if (e.key === 'm' || e.key === 'M') actions.toggleMute();
  else if (e.key === 'Enter') {
    if (!started) actions.startDay();
    else if (game.state === 'caught') actions.dismissCatch();
    else if (game.state === 'dayend') actions.nextDay();
  } else if (e.key === 'Escape') closePanels();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') pressUp(performance.now() / 1000);
});

// --- Boot. ---
buildUi(game, actions);
game.aimX = clampAim(660);
if (shotMode) {
  started = true;
  document.getElementById('title-card').classList.remove('show');
  stageShotScene(game, shotMode, actions);
  refreshUi(game, actions);
}
window.__game = game;
window.__actions = actions;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = shotMode ? 42.5 : now / 1000;
  if (!shotMode) step(dt, t);
  else { game.phase = currentPhase(game); updatePrompt(); }
  renderScene(ctx, game, t);
  refreshMeters(game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
