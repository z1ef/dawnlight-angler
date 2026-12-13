// Fish: the species draw for a spot and hour, the weight roll, and the
// painter that draws each species in its own colours and silhouette —
// perched, slim, carp-deep, pike-long, whiskered, or sturgeon-plated.

import { SPECIES } from './config.js';

export function phaseAt(hour, phases) {
  for (const p of phases) if (hour >= p.from && hour < p.to) return p;
  return phases[phases.length - 1];
}

export function drawSpecies(rng, spot, phase, rareBoost) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spot.id)) continue;
    let w = sp.draw;
    if (sp.phases.includes(phase.id)) w *= 2.2; else w *= 0.35;
    if (sp.rarity === 'rare' || sp.rarity === 'legendary') w *= rareBoost;
    pool.push({ sp, w });
  }
  let total = pool.reduce((s, e) => s + e.w, 0);
  let roll = rng.next() * total;
  for (const e of pool) { roll -= e.w; if (roll <= 0) return e.sp; }
  return pool[pool.length - 1].sp;
}

export function rollWeight(rng, sp) {
  // Skew toward the middle of the range; the top end is a story, not a norm.
  const t = (rng.next() + rng.next() + rng.next()) / 3;
  return Math.round((sp.kg[0] + t * (sp.kg[1] - sp.kg[0])) * 100) / 100;
}

export function fishValue(sp, kg) {
  return Math.max(2, Math.round(kg * sp.coinsPerKg));
}

export function fishLengthPx(sp, kg) {
  return 46 + Math.sqrt(kg) * 42;
}

// Draw one fish centred at (x, y), facing dir (+1 right, -1 left), tail
// beating with `swim` (radians). `shadow` paints the dark underwater shape.
export function drawFish(ctx, sp, kg, x, y, dir, swim, shadow, shadowColour) {
  const len = fishLengthPx(sp, kg);
  const hgt = len * (sp.shape === 'slim' ? 0.24 : sp.shape === 'pike' ? 0.22 : sp.shape === 'carp' ? 0.42 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const tailSwing = Math.sin(swim) * len * 0.10;
  const shade = shadowColour || 'rgba(16,34,52,0.55)';
  const body = shadow ? shade : sp.body;
  const belly = shadow ? shade : sp.belly;
  const fin = shadow ? shade : sp.fin;

  // Tail fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.68, -hgt * 0.62 + tailSwing * 0.4);
  ctx.lineTo(-len * 0.60, tailSwing * 0.4);
  ctx.lineTo(-len * 0.68, hgt * 0.62 + tailSwing * 0.4);
  ctx.closePath();
  ctx.fill();

  // Body: nose right, back arched, belly soft.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -hgt * 0.52, -len * 0.05, -hgt * 0.46);
  ctx.quadraticCurveTo(-len * 0.34, -hgt * 0.34, -len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.34, hgt * 0.34, -len * 0.05, hgt * 0.46);
  ctx.quadraticCurveTo(len * 0.28, hgt * 0.52, len * 0.5, 0);
  ctx.closePath();
  ctx.fill();

  if (!shadow) {
    // Dorsal fin and flank markings by shape.
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-len * 0.05, -hgt * 0.44);
    ctx.quadraticCurveTo(len * 0.10, -hgt * 0.78, len * 0.24, -hgt * 0.40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = sp.stripe;
    if (sp.shape === 'perch') {
      for (let i = 0; i < 4; i++) {
        const sx = len * (0.22 - i * 0.13);
        ctx.fillRect(sx, -hgt * 0.34, len * 0.045, hgt * 0.68);
      }
    } else if (sp.shape === 'pike') {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(len * (0.25 - i * 0.1), (i % 2 ? -1 : 1) * hgt * 0.12, len * 0.03, hgt * 0.07, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sp.shape === 'carp') {
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(len * (0.2 - i * 0.11), 0, hgt * 0.30, -1.1, 1.1);
        ctx.strokeStyle = sp.stripe;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (sp.shape === 'sturgeon') {
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(len * (0.28 - i * 0.13), -hgt * 0.30);
        ctx.lineTo(len * (0.32 - i * 0.13), -hgt * 0.52);
        ctx.lineTo(len * (0.36 - i * 0.13), -hgt * 0.30);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (sp.shape === 'catfish') {
      ctx.strokeStyle = sp.stripe;
      ctx.lineWidth = 2.4;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, s * hgt * 0.10);
        ctx.quadraticCurveTo(len * 0.62, s * hgt * 0.30, len * 0.70, s * hgt * 0.18);
        ctx.stroke();
      }
    }
    // Pectoral fin, gill line, eye.
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.ellipse(len * 0.18, hgt * 0.22, len * 0.09, hgt * 0.16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(len * 0.30, 0, hgt * 0.34, -1.2, 1.2);
    ctx.stroke();
    ctx.fillStyle = '#17202b';
    ctx.beginPath();
    ctx.arc(len * 0.38, -hgt * 0.10, Math.max(2.4, len * 0.028), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(len * 0.39, -hgt * 0.13, Math.max(1, len * 0.010), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
