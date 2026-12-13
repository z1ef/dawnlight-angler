// The painter: sky, sun and moon, layered hills and treeline, the lake with
// moving wave bands and a sun-glitter path, the dock and angler, reeds and
// lily pads, the rod, line, bobber, cast arc, splash particles, and the
// hooked fish thrashing at the surface. All canvas, all procedural.

import { VIEW } from './config.js';
import { drawFish } from './fish.js';

const W = VIEW.width;
const H = VIEW.height;
const WL = VIEW.waterline;

function skyGradient(ctx, phase) {
  const g = ctx.createLinearGradient(0, 0, 0, WL);
  g.addColorStop(0, phase.sky[0]);
  g.addColorStop(0.62, phase.sky[1]);
  g.addColorStop(1, phase.sky[2]);
  return g;
}

function drawSky(ctx, game, t) {
  const { phase } = game;
  ctx.fillStyle = skyGradient(ctx, phase);
  ctx.fillRect(0, 0, W, WL);
  const dayT = (game.hour - 5.5) / 15; // 0 at dawn .. 1 at nightfall
  const sunX = 180 + dayT * 900;
  const sunY = WL - 60 - Math.sin(Math.min(1, Math.max(0, dayT)) * Math.PI) * 250;
  if (phase.id === 'night') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173 + 41) % W;
      const sy = (i * 97 + 13) % 240;
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + i));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#eef3fb';
    ctx.beginPath(); ctx.arc(1040, 92, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = phase.sky[0];
    ctx.beginPath(); ctx.arc(1056, 82, 26, 0, Math.PI * 2); ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255,240,200,0.95)');
    glow.addColorStop(0.25, `rgba(255,214,140,${0.45 * phase.glow})`);
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = phase.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();
  }
  // Slow clouds.
  ctx.fillStyle = phase.id === 'night' ? 'rgba(30,45,75,0.75)' : 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 311 + t * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 46 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 5, 52, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48, cy + 6, 46, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds at dawn and dusk.
  if (phase.id === 'dawn' || phase.id === 'dusk' || phase.id === 'morning') {
    ctx.strokeStyle = 'rgba(30,40,60,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const bx = ((i * 263 + t * 26) % (W + 120)) - 60;
      const by = 90 + i * 22 + Math.sin(t * 2 + i * 2) * 5;
      const flap = Math.sin(t * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 9, by + flap);
      ctx.stroke();
    }
  }
  return { sunX, sunY };
}

function drawHills(ctx, game) {
  const night = game.phase.id === 'night';
  ctx.fillStyle = night ? '#16233c' : '#5d7d94';
  ctx.beginPath();
  ctx.moveTo(0, WL);
  ctx.quadraticCurveTo(220, WL - 128, 470, WL - 84);
  ctx.quadraticCurveTo(700, WL - 150, 940, WL - 92);
  ctx.quadraticCurveTo(1130, WL - 118, W, WL - 70);
  ctx.lineTo(W, WL);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? '#101c30' : '#3f5f52';
  ctx.beginPath();
  ctx.moveTo(0, WL);
  ctx.quadraticCurveTo(300, WL - 62, 620, WL - 44);
  ctx.quadraticCurveTo(920, WL - 74, W, WL - 38);
  ctx.lineTo(W, WL);
  ctx.closePath();
  ctx.fill();
  // Treeline spikes.
  ctx.fillStyle = night ? '#0b1526' : '#2e4f3e';
  for (let x = 6; x < W; x += 17) {
    const th = 20 + ((x * 37) % 23);
    const base = WL - 8 - ((x * 13) % 9);
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x + 7, base - th);
    ctx.lineTo(x + 14, base);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, game, t, sun) {
  const g = ctx.createLinearGradient(0, WL, 0, H);
  g.addColorStop(0, game.phase.water[0]);
  g.addColorStop(1, game.phase.water[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, WL, W, H - WL);
  // Sun-glitter path.
  const gx = game.phase.id === 'night' ? 1040 : sun.sunX;
  for (let i = 0; i < 46; i++) {
    const gy = WL + 6 + i * 7;
    const spread = 14 + i * 2.6;
    const wob = Math.sin(t * 2.2 + i * 1.9) * spread * 0.5;
    ctx.fillStyle = game.phase.id === 'night' ? 'rgba(200,220,250,0.20)' : `rgba(255,226,160,${0.30 - i * 0.004})`;
    ctx.fillRect(gx + wob - spread / 2, gy, spread, 2.4);
  }
  // Moving wave bands.
  for (let band = 0; band < 7; band++) {
    const y = WL + 18 + band * 44;
    ctx.strokeStyle = `rgba(255,255,255,${0.10 + band * 0.012})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.02 + t * (1.1 + band * 0.16) + band * 2) * 3.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Underwater light shafts and drifting weed.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 4; i++) {
    const sx = 420 + i * 190 + Math.sin(t * 0.4 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(sx, WL);
    ctx.lineTo(sx + 54, WL);
    ctx.lineTo(sx + 96, H);
    ctx.lineTo(sx + 8, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30,80,60,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const wx = 380 + i * 96 + ((i * 53) % 40);
    const sway = Math.sin(t * 1.3 + i * 1.8) * 7;
    ctx.beginPath();
    ctx.moveTo(wx, H);
    ctx.quadraticCurveTo(wx + sway, H - 60, wx + sway * 1.6, H - 104 - (i % 3) * 18);
    ctx.stroke();
  }
}

function drawDockAndAngler(ctx, game, t) {
  const dockY = WL + 26;
  // Dock posts and planks.
  ctx.fillStyle = '#5a4230';
  for (const px of [40, 130, 216]) ctx.fillRect(px, dockY, 14, 120);
  ctx.fillStyle = '#7a5c3e';
  ctx.fillRect(0, dockY - 10, 252, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 8; x < 252; x += 32) ctx.fillRect(x, dockY - 10, 3, 12);
  // Tackle box and lantern.
  ctx.fillStyle = '#a8433a';
  ctx.fillRect(52, dockY - 34, 44, 24);
  ctx.fillStyle = '#7e2f28';
  ctx.fillRect(52, dockY - 34, 44, 7);
  const lanternGlow = game.phase.id === 'night' || game.phase.id === 'dusk' || game.phase.id === 'dawn';
  ctx.fillStyle = '#3c4654';
  ctx.fillRect(118, dockY - 30, 12, 20);
  ctx.fillStyle = lanternGlow ? '#ffd98a' : '#9fb2c4';
  ctx.fillRect(120, dockY - 27, 8, 12);
  if (lanternGlow) {
    const lg = ctx.createRadialGradient(124, dockY - 21, 2, 124, dockY - 21, 66);
    lg.addColorStop(0, 'rgba(255,214,130,0.5)');
    lg.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(54, dockY - 90, 140, 140);
  }
  // Angler: seated figure, hat, jacket, arm to the rod grip.
  const ax = 196;
  const ay = dockY - 10;
  const bob = Math.sin(t * 1.6) * 1.4;
  ctx.fillStyle = '#31517a'; // legs
  ctx.fillRect(ax - 4, ay - 16, 26, 8);
  ctx.fillRect(ax + 16, ay - 12, 8, 14);
  ctx.fillStyle = '#c8543f'; // jacket
  ctx.beginPath();
  ctx.ellipse(ax + 2, ay - 34 + bob, 13, 19, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b98a'; // head
  ctx.beginPath(); ctx.arc(ax + 6, ay - 58 + bob, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e3c878'; // straw hat
  ctx.beginPath(); ctx.ellipse(ax + 6, ay - 64 + bob, 17, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 6, ay - 67 + bob, 9, 5, 0, Math.PI, Math.PI * 2); ctx.fill();
  // Arm to grip.
  const grip = rodGrip(game);
  ctx.strokeStyle = '#c8543f';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 8, ay - 44 + bob);
  ctx.lineTo(grip.x, grip.y);
  ctx.stroke();
  return { dockY };
}

export function rodGrip(game) {
  return { x: 214, y: WL - 52 };
}

export function rodTip(game, t) {
  const grip = rodGrip(game);
  const bend = game.state === 'reel' ? game.tension * 46 : game.state === 'charge' ? game.power * 18 : 6;
  const sway = Math.sin(t * 1.8) * 2.2;
  return { x: grip.x + 148, y: grip.y - 66 + bend + sway };
}

function drawRodAndLine(ctx, game, t) {
  const grip = rodGrip(game);
  const tip = rodTip(game, t);
  ctx.strokeStyle = '#3d2c1e';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 8);
  ctx.quadraticCurveTo(grip.x + 66, grip.y - 40, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#6b4e33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 8);
  ctx.quadraticCurveTo(grip.x + 66, grip.y - 40, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a24d';
  ctx.beginPath(); ctx.arc(grip.x + 6, grip.y + 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6d2c';
  ctx.beginPath(); ctx.arc(grip.x + 6, grip.y + 8, 3, 0, Math.PI * 2); ctx.fill();

  const bob = game.bobber;
  if (game.state === 'aim' || game.state === 'charge') {
    // Aim marker and dotted cast arc.
    const tx = game.aimX;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tx, WL + 4, 12 + Math.sin(t * 4) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(tx, WL + 4, 3, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 1; i < 12; i++) {
      const p = i / 12;
      const x = tip.x + (tx - tip.x) * p;
      const y = tip.y + (WL + 4 - tip.y) * p - Math.sin(p * Math.PI) * (70 + game.power * 60);
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    // Line hangs from the tip with the bobber.
    ctx.strokeStyle = 'rgba(240,248,255,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 10, tip.y + 44, tip.x + 6, tip.y + 62);
    ctx.stroke();
    drawBobber(ctx, tip.x + 6, tip.y + 66);
  } else if (bob.active) {
    const endX = game.state === 'reel' && game.hooked ? game.hooked.x : bob.x;
    const endY = game.state === 'reel' && game.hooked ? game.hooked.y : bob.y;
    const sag = game.state === 'reel' ? (1 - game.tension) * 26 : 30;
    ctx.strokeStyle = game.state === 'reel' && game.tension > 0.82 ? '#ffb3a0' : 'rgba(240,248,255,0.9)';
    ctx.lineWidth = game.state === 'reel' ? 1.8 : 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + endX) / 2, Math.max(tip.y, endY) + sag, endX, endY);
    ctx.stroke();
    if (game.state !== 'reel') drawBobber(ctx, bob.x, bob.y);
  }
}

function drawBobber(ctx, x, y) {
  ctx.fillStyle = '#e8483f';
  ctx.beginPath(); ctx.arc(x, y, 6, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7f3e8';
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.stroke();
}

function drawReedsAndPads(ctx, game, t) {
  // Reeds at the right bank and a cluster mid-lake for the shallows.
  const clusters = game.spot.id === 'reeds' ? [1090, 1160, 1230] : [1180, 1240];
  ctx.strokeStyle = '#3f7a4a';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (const cx of clusters) {
    for (let i = 0; i < 7; i++) {
      const rx = cx + i * 9 - 27;
      const sway = Math.sin(t * 1.4 + i * 1.3 + cx) * 5;
      ctx.beginPath();
      ctx.moveTo(rx, WL + 42);
      ctx.quadraticCurveTo(rx + sway * 0.4, WL - 18, rx + sway, WL - 52 - (i % 3) * 12);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#6b4a2a';
        ctx.fillRect(rx + sway - 2.5, WL - 66 - (i % 3) * 12, 5, 16);
      }
    }
  }
  // Lily pads with one pink bloom.
  for (let i = 0; i < 5; i++) {
    const px = 880 + i * 74 + ((i * 41) % 26);
    const py = WL + 66 + (i % 3) * 26 + Math.sin(t * 1.1 + i * 2) * 2;
    ctx.fillStyle = '#3e8a57';
    ctx.beginPath();
    ctx.ellipse(px, py, 21, 7, 0, 0.25, Math.PI * 2 - 0.25);
    ctx.lineTo(px, py);
    ctx.closePath();
    ctx.fill();
    if (i === 2) {
      ctx.fillStyle = '#f2a7c3';
      for (let p = 0; p < 5; p++) {
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(p * 1.26) * 4, py - 3 + Math.sin(p * 1.26) * 2, 4.4, 2.6, p * 1.26, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd95e';
      ctx.beginPath(); ctx.arc(px, py - 3, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Old pier posts when at the pier spot.
  if (game.spot.id === 'pier') {
    ctx.fillStyle = '#4c3826';
    for (const px of [760, 880, 1000]) {
      ctx.fillRect(px, WL - 30, 13, 96);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(px, WL + 30, 13, 3);
      ctx.fillStyle = '#4c3826';
    }
  }
}

function drawRipples(ctx, game, t) {
  for (const r of game.ripples) {
    const age = (t - r.born) / r.life;
    if (age < 0 || age > 1) continue;
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - age)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 6 + age * r.max, (6 + age * r.max) * 0.30, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, game, t) {
  for (const p of game.particles) {
    const age = t - p.born;
    if (age < 0 || age > p.life) continue;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + 300 * age * age;
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.max(0, 1 - age / p.life);
    ctx.beginPath(); ctx.arc(x, y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFishInWater(ctx, game, t) {
  // Ambient shadows cruising below; moonlit water needs a paler shade or
  // the silhouettes vanish into the dark.
  const shade = game.phase.id === 'night' ? 'rgba(140,175,215,0.34)' : undefined;
  for (const f of game.ambient) {
    drawFish(ctx, f.sp, f.kg, f.x, f.y, f.dir, t * 6 + f.phase, true, shade);
  }
  const bob = game.bobber;
  if (game.state === 'wait' && game.approach) {
    const a = game.approach;
    drawFish(ctx, a.sp, a.kg, a.x, a.y, a.dir, t * 7, true, shade);
    if (game.biteState === 'bite') {
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd95e';
      ctx.strokeStyle = 'rgba(20,30,45,0.85)';
      ctx.lineWidth = 5;
      ctx.strokeText('!', bob.x, bob.y - 26 - Math.abs(Math.sin(t * 10)) * 6);
      ctx.fillText('!', bob.x, bob.y - 26 - Math.abs(Math.sin(t * 10)) * 6);
    }
  }
  if (game.state === 'reel' && game.hooked) {
    const h = game.hooked;
    // The fish breaks the surface: body half out of the water, tail beating
    // spray, so the fight reads at a glance even in a small frame.
    const leap = Math.abs(Math.sin(t * 7.5)) * 16;
    const fy = WL - 4 - leap;
    const thrash = Math.sin(t * 16) * 0.5;
    ctx.save();
    ctx.translate(h.x, fy);
    ctx.rotate(thrash * 0.45 - 0.28);
    ctx.translate(-h.x, -fy);
    drawFish(ctx, h.sp, h.kg, h.x, fy, h.dir, t * 22, false);
    ctx.restore();
    // White spray crown and expanding rings at the thrash point.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI;
      const r = 26 + Math.sin(t * 11 + i * 2.1) * 7;
      ctx.beginPath();
      ctx.arc(h.x + Math.cos(a) * r, WL + 2 - Math.sin(a) * r * 0.55, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(h.x, WL + 6, 24 + i * 15 + Math.sin(t * 9 + i) * 4, 7 + i * 4, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawCatchCardFish(ctx, game, t) {
  if (game.state !== 'caught' || !game.lastCatch) return;
  const c = game.lastCatch;
  // The fish held up beside the dock, dripping.
  const x = 330;
  const y = WL - 96 + Math.sin(t * 2.4) * 4;
  drawFish(ctx, c.sp, c.kg, x, y, 1, t * 9, false);
  ctx.strokeStyle = 'rgba(240,248,255,0.9)';
  ctx.lineWidth = 1.4;
  const tip = rodTip(game, t);
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + x) / 2, tip.y + 40, x - 30, y - 6);
  ctx.stroke();
}

export function renderScene(ctx, game, t) {
  ctx.clearRect(0, 0, W, H);
  const sun = drawSky(ctx, game, t);
  drawHills(ctx, game);
  drawWater(ctx, game, t, sun);
  drawFishInWater(ctx, game, t);
  drawRipples(ctx, game, t);
  drawReedsAndPads(ctx, game, t);
  drawDockAndAngler(ctx, game, t);
  drawRodAndLine(ctx, game, t);
  drawCatchCardFish(ctx, game, t);
  drawParticles(ctx, game, t);
  // Vignette to seat the scene.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(6,12,22,0.28)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}
