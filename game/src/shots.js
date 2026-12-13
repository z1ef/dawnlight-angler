// Screenshot scenes (?shot=cover|catch|shop|dusk): each stages a real game
// state — a mid-fight reel at dawn, a landed golden koi with the log open,
// the tackle shop over a dusk cast, and a night bite at the Deep Drop —
// so the four dossier screenshots show the whole game at a glance.

import { PHASES, SPECIES, SPOTS, VIEW } from './config.js';
import { phaseAt } from './fish.js';
import { addRipple, recordCatch, splash } from './world.js';
import { showCatchCard, togglePanel } from './ui.js';

const T = 42.5; // the frozen frame time main.js renders in shot mode

function species(id) {
  return SPECIES.find((s) => s.id === id);
}

function seedHistory(game, rows) {
  for (const [id, kg, hour] of rows) {
    game.hour = hour;
    recordCatch(game, species(id), kg);
  }
  game.hour = rows[rows.length - 1][2];
}

function stageCover(game) {
  // Dawn, mid-fight: a reed pike thrashing at the surface, tension in the
  // green, seven fish already in the log, quests part-done.
  game.spot = SPOTS[0];
  seedHistory(game, [
    ['sunperch', 0.62, 6.4], ['silver-darter', 0.31, 6.9], ['sunperch', 0.78, 7.3],
    ['mirror-carp', 2.4, 7.8], ['silver-darter', 0.44, 8.1], ['golden-koi', 1.6, 8.4],
    ['sunperch', 0.55, 8.6],
  ]);
  game.hour = 7.6;
  game.coins = 148;
  game.rodTier = 1;
  game.baitTier = 1;
  game.state = 'reel';
  game.bobber = { active: true, x: 720, y: VIEW.waterline + 3, targetX: 720 };
  game.hooked = { sp: species('reed-pike'), kg: 4.6, x: 612, y: VIEW.waterline + 8, dir: -1, fight: 0.7, stamina: 1 };
  game.tension = 0.52;
  game.progress = 0.58;
  game.strain = 0.12;
  splash(game, 612, VIEW.waterline + 2, 30, T - 0.15);
  splash(game, 640, VIEW.waterline + 2, 16, T - 0.3);
  addRipple(game, 612, VIEW.waterline + 5, 66, 1.6, T - 0.5);
  addRipple(game, 720, VIEW.waterline + 4, 30, 1.4, T - 0.4);
}

function stageCatch(game) {
  // Morning: a golden koi just landed, catch card up, log panel open.
  game.spot = SPOTS[2];
  seedHistory(game, [
    ['sunperch', 0.7, 6.5], ['reed-pike', 2.9, 7.1], ['silver-darter', 0.4, 7.7],
    ['mirror-carp', 3.1, 8.3], ['sunperch', 0.5, 8.9],
  ]);
  game.hour = 9.2;
  const { entry } = recordCatch(game, species('golden-koi'), 2.15);
  game.coins = 288;
  game.lastCatch = entry;
  game.state = 'caught';
  game.bobber.active = false;
  splash(game, 330, VIEW.waterline + 2, 24, T - 0.2);
  addRipple(game, 330, VIEW.waterline + 5, 64, 1.8, T - 0.5);
  showCatchCard(game);
  togglePanel('log-panel');
}

function stageShop(game) {
  // Dusk at the pier: shop open over a waiting cast, purse fat enough to
  // show real choices.
  game.spot = SPOTS[2];
  seedHistory(game, [
    ['mirror-carp', 3.8, 15.2], ['reed-pike', 4.2, 16.1], ['sunperch', 0.8, 16.8],
    ['silver-darter', 0.46, 17.3], ['mirror-carp', 2.2, 17.9], ['golden-koi', 1.9, 18.2],
  ]);
  game.hour = 18.4;
  game.coins = 262;
  game.rodTier = 1;
  game.baitTier = 1;
  game.tackleOwned.add('braided');
  game.state = 'wait';
  game.bobber = { active: true, x: 1024, y: VIEW.waterline + 3, targetX: 1024 };
  game.approach = { sp: species('dusk-catfish'), kg: 4.6, x: 1108, y: VIEW.waterline + 44, dir: -1, stage: 'approach', nibbles: 2, timer: 0 };
  addRipple(game, 1024, VIEW.waterline + 4, 30, 1.4, T - 0.4);
  addRipple(game, 1092, VIEW.waterline + 6, 22, 1.2, T - 0.6);
  togglePanel('shop-panel');
}

function stageDusk(game) {
  // Night at the Deep Drop: lantern lit, bobber down, the bite moment —
  // a dusk catfish shadow under the line and the ! in the frame.
  game.spot = SPOTS[1];
  seedHistory(game, [
    ['mirror-carp', 2.8, 16.4], ['reed-pike', 3.6, 17.6], ['dusk-catfish', 5.2, 18.9],
    ['sunperch', 0.66, 19.4], ['silver-darter', 0.38, 19.8],
  ]);
  game.hour = 20.1;
  game.coins = 224;
  game.rodTier = 2;
  game.baitTier = 2;
  game.state = 'wait';
  game.bobber = { active: true, x: 840, y: VIEW.waterline + 9, targetX: 840 };
  game.biteState = 'bite';
  game.approach = { sp: species('dusk-catfish'), kg: 6.1, x: 852, y: VIEW.waterline + 34, dir: -1, stage: 'bite', nibbles: 0, timer: 0 };
  splash(game, 840, VIEW.waterline + 2, 16, T - 0.12);
  addRipple(game, 840, VIEW.waterline + 5, 48, 1.3, T - 0.3);
  addRipple(game, 812, VIEW.waterline + 6, 26, 1.1, T - 0.7);
}

export function stageShotScene(game, mode, actions) {
  game.clockFrozen = true;
  if (mode === 'cover') stageCover(game);
  else if (mode === 'catch') stageCatch(game);
  else if (mode === 'shop') stageShop(game);
  else if (mode === 'dusk') stageDusk(game);
  else stageCover(game);
  game.phase = phaseAt(game.hour, PHASES);
}
