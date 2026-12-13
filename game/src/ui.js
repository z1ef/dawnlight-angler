// DOM interface over the canvas: the top status bar, quest tracker, spot
// buttons, the power and tension meters, the catch log with its species
// collection, the tackle shop, the catch card, the day-end summary, and
// the help overlay. Every panel is built here and refreshed from game state.

import { BAITS, RODS, SPOTS, SPECIES, TACKLE } from './config.js';
import { baitOf, clockText, rodOf } from './world.js';

const $ = (id) => document.getElementById(id);

export function buildUi(game, actions) {
  const spotRow = $('spots');
  spotRow.innerHTML = '';
  for (const spot of SPOTS) {
    const btn = document.createElement('button');
    btn.className = 'spot-btn';
    btn.dataset.spot = spot.id;
    btn.innerHTML = `<b>${spot.key}</b> ${spot.name}<span>${spot.depth}</span>`;
    btn.title = spot.note;
    btn.addEventListener('click', () => actions.setSpot(spot.id));
    spotRow.appendChild(btn);
  }
  $('btn-log').addEventListener('click', () => togglePanel('log-panel'));
  $('btn-shop').addEventListener('click', () => togglePanel('shop-panel'));
  $('btn-help').addEventListener('click', () => togglePanel('help-panel'));
  $('btn-mute').addEventListener('click', () => actions.toggleMute());
  $('catch-keep').addEventListener('click', () => actions.dismissCatch());
  $('day-next').addEventListener('click', () => actions.nextDay());
  $('title-start').addEventListener('click', () => actions.startDay());
  refreshUi(game, actions);
}

export function togglePanel(id) {
  const el = $(id);
  const open = el.classList.contains('open');
  for (const p of document.querySelectorAll('.panel')) p.classList.remove('open');
  if (!open) el.classList.add('open');
  return !open;
}

export function closePanels() {
  for (const p of document.querySelectorAll('.panel')) p.classList.remove('open');
}

export function panelOpen(id) {
  return $(id).classList.contains('open');
}

function questRow(q) {
  const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
  return `<div class="quest ${q.done ? 'done' : ''}">
    <div class="quest-head"><span>${q.done ? '✓' : '○'} ${q.label}</span><b>+${q.reward}c</b></div>
    <div class="quest-bar"><i style="width:${pct}%"></i></div>
  </div>`;
}

function shopItem(kind, item, owned, current, game) {
  const state = current ? '<em class="tag now">Equipped</em>'
    : owned ? '<em class="tag owned">Owned</em>'
    : game.coins >= item.price ? `<em class="tag price">${item.price} coins</em>`
    : `<em class="tag poor">${item.price} coins</em>`;
  return `<button class="shop-item" data-kind="${kind}" data-id="${item.id}" ${owned || current ? 'disabled' : ''}>
    <span class="shop-name">${item.name} ${state}</span>
    <span class="shop-note">${item.note}</span>
  </button>`;
}

export function refreshShop(game, actions) {
  const box = $('shop-items');
  let html = '<h4>Rods — tension sweet spot &amp; reel speed</h4>';
  RODS.forEach((r, i) => { html += shopItem('rod', r, i < game.rodTier, i === game.rodTier, game); });
  html += '<h4>Bait — bite speed &amp; rare-fish pull</h4>';
  BAITS.forEach((b, i) => { html += shopItem('bait', b, i < game.baitTier, i === game.baitTier, game); });
  html += '<h4>Line &amp; charms — strain resistance</h4>';
  for (const t of TACKLE) html += shopItem('tackle', t, game.tackleOwned.has(t.id), false, game);
  box.innerHTML = html;
  for (const btn of box.querySelectorAll('.shop-item')) {
    btn.addEventListener('click', () => actions.buy(btn.dataset.kind, btn.dataset.id));
  }
}

export function refreshLog(game) {
  const list = $('log-entries');
  if (!game.log.length) {
    list.innerHTML = '<p class="empty">No catches yet. The lake is patient; be patient back.</p>';
  } else {
    list.innerHTML = game.log.slice(0, 9).map((e) => `<div class="log-row">
      <span class="dot" style="background:${e.sp.body}"></span>
      <span class="log-name">${e.sp.name}</span>
      <span class="log-kg">${e.kg.toFixed(2)} kg</span>
      <span class="log-coins">+${e.coins}c</span>
    </div>`).join('');
  }
  const grid = $('collection-grid');
  grid.innerHTML = SPECIES.map((sp) => {
    const c = game.collection[sp.id];
    const seen = c.count > 0;
    return `<div class="species ${seen ? '' : 'unseen'}">
      <span class="dot big" style="background:${seen ? sp.body : '#54606e'}"></span>
      <b>${seen ? sp.name : '???'}</b>
      <span>${seen ? `${c.count} caught · best ${c.best.toFixed(2)} kg` : sp.rarity}</span>
    </div>`;
  }).join('');
  $('log-summary').textContent = `Day ${game.day} · ${game.caught} fish landed · ${game.totalKg.toFixed(1)} kg total · best ${game.bestKg ? game.bestKg.toFixed(2) + ' kg' : '—'}`;
}

export function showCatchCard(game) {
  const c = game.lastCatch;
  if (!c) return;
  $('catch-name').textContent = c.sp.name;
  $('catch-latin').textContent = c.sp.latin;
  $('catch-rarity').textContent = c.sp.rarity.toUpperCase();
  $('catch-rarity').className = `rarity ${c.sp.rarity}`;
  $('catch-stats').innerHTML = `<b>${c.kg.toFixed(2)} kg</b> · worth <b>${c.coins} coins</b> · ${game.spot.name}`;
  $('catch-blurb').textContent = c.sp.blurb;
  $('catch-count').textContent = `Catch #${game.caught} — ${game.caught} fish in the log`;
  const card = $('catch-card');
  card.classList.add('show');
  const swatch = $('catch-swatch');
  swatch.style.background = `linear-gradient(180deg, ${c.sp.body} 55%, ${c.sp.belly})`;
}

export function hideCatchCard() {
  $('catch-card').classList.remove('show');
}

export function showDayEnd(game) {
  const dayFish = game.log.filter((e) => e.day === game.day);
  $('day-title').textContent = `Day ${game.day} at the lake`;
  $('day-stats').innerHTML =
    `<div><b>${dayFish.length}</b><span>fish landed</span></div>` +
    `<div><b>${game.dayEarned}c</b><span>coins earned</span></div>` +
    `<div><b>${game.daySpecies.size}</b><span>species</span></div>` +
    `<div><b>${game.coins}c</b><span>in the purse</span></div>`;
  $('day-quests').innerHTML = game.quests.map((q) =>
    `<div class="quest ${q.done ? 'done' : ''}"><div class="quest-head"><span>${q.done ? '✓' : '○'} ${q.label}</span><b>${q.done ? '+' + q.reward + 'c' : 'missed'}</b></div></div>`).join('');
  $('day-card').classList.add('show');
}

export function hideDayEnd() {
  $('day-card').classList.remove('show');
}

export function setPrompt(text, urgent = false) {
  const el = $('prompt');
  el.textContent = text;
  el.classList.toggle('urgent', urgent);
}

export function setToast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(setToast.timer);
  setToast.timer = setTimeout(() => el.classList.remove('show'), 3400);
}

export function refreshUi(game, actions) {
  $('hud-day').textContent = `Day ${game.day} · ${clockText(game)} · ${game.phase.name}`;
  $('hud-coins').textContent = `${game.coins} coins`;
  $('hud-caught').textContent = `Caught: ${game.caught}`;
  $('hud-best').textContent = game.bestKg ? `Best: ${game.bestKg.toFixed(2)} kg` : 'Best: —';
  $('hud-gear').textContent = `${rodOf(game).name} · ${baitOf(game).name}`;
  $('quest-list').innerHTML = game.quests.map(questRow).join('');
  for (const btn of document.querySelectorAll('.spot-btn')) {
    btn.classList.toggle('active', btn.dataset.spot === game.spot.id);
  }
  $('spot-note').textContent = game.spot.note;
  refreshShop(game, actions);
  refreshLog(game);
}

export function refreshMeters(game) {
  const powerWrap = $('power-wrap');
  const tensionWrap = $('tension-wrap');
  if (game.state === 'charge' || game.state === 'aim') {
    powerWrap.classList.add('show');
    tensionWrap.classList.remove('show');
    const pct = Math.round(game.power * 100);
    $('power-fill').style.width = `${pct}%`;
    $('power-fill').className = game.power > 0.92 ? 'over' : game.power >= 0.55 ? 'sweet' : '';
    $('power-label').textContent = game.state === 'charge'
      ? (game.power > 0.92 ? 'Overcharged — release now!' : 'Release to cast…')
      : 'Hold SPACE or mouse to charge the cast';
  } else if (game.state === 'reel') {
    powerWrap.classList.remove('show');
    tensionWrap.classList.add('show');
    const green = rodOf(game).green;
    const lo = 0.5 - green / 2;
    const hi = 0.5 + green / 2;
    const zone = $('tension-zone');
    zone.style.left = `${lo * 100}%`;
    zone.style.width = `${green * 100}%`;
    $('tension-needle').style.left = `${Math.min(1, Math.max(0, game.tension)) * 100}%`;
    $('progress-fill').style.width = `${Math.round(game.progress * 100)}%`;
    $('strain-fill').style.width = `${Math.round(game.strain * 100)}%`;
    const inGreen = game.tension >= lo && game.tension <= hi;
    $('tension-label').textContent = game.tension > 0.85 ? 'LINE STRAINING — let go!'
      : game.tension < 0.16 ? 'Too slack — reel in!'
      : inGreen ? 'Perfect tension — keep winding' : 'Hold to reel · release to ease';
    $('tension-label').className = game.tension > 0.85 ? 'danger' : inGreen ? 'good' : '';
  } else {
    powerWrap.classList.remove('show');
    tensionWrap.classList.remove('show');
  }
}
