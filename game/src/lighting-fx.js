// Dynamic General Illumination (GI) pools, rotating under-glass brass clockwork gears,
// animated backlit playfield inserts, shockwaves, sparks, and pill-backed score callouts.

import { projectPoint, projectRadius } from './camera-projection.js';
import { POP_BUMPERS, SOLAR_KICKBACK } from './table-geometry.js';

const MULT_INSERTS = [
  { mult: 2, x: 204, y: 594, color: '#fbbf24' },
  { mult: 3, x: 236, y: 610, color: '#f59e0b' },
  { mult: 4, x: 270, y: 618, color: '#10b981' },
  { mult: 5, x: 304, y: 610, color: '#38bdf8' },
  { mult: 8, x: 336, y: 594, color: '#f43f5e' },
];

export function drawClockworkWindow(ctx, rules, timeSec) {
  const cx = 270;
  const cy = 486;
  const p = projectPoint(cx, cy, 0);
  const clipR = 73 * p.scale;
  const speed = rules.multiballActive ? 1.85 : 0.45;

  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, clipR, 0, Math.PI * 2);
  ctx.clip();

  // Subtle glowing amber core beneath interlocking brass gears
  const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, clipR);
  glow.addColorStop(0, rules.multiballActive ? 'rgba(16, 185, 129, 0.38)' : 'rgba(251, 191, 36, 0.25)');
  glow.addColorStop(1, 'rgba(6, 15, 30, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - clipR, p.y - clipR, clipR * 2, clipR * 2);

  drawGear(ctx, p.x - 24 * p.scale, p.y - 16 * p.scale, 34 * p.scale, 12, timeSec * speed, '#d6a449', '#6e4a12');
  drawGear(ctx, p.x + 28 * p.scale, p.y + 12 * p.scale, 30 * p.scale, 10, -timeSec * speed * 1.2 + 0.3, '#f3cb73', '#7c5316');
  drawGear(ctx, p.x - 10 * p.scale, p.y + 34 * p.scale, 22 * p.scale, 8, timeSec * speed * 1.5, '#b47d2a', '#4a300b');

  // Enameled center medallion plaque keeping title ultra-crisp over rotating gears
  ctx.fillStyle = 'rgba(8, 16, 32, 0.88)';
  ctx.strokeStyle = '#f3cb73';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(p.x - 52 * p.scale, p.y - 16 * p.scale, 104 * p.scale, 32 * p.scale, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef9c3';
  ctx.font = `bold ${Math.round(10.5 * p.scale)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHRONO-BRASS', p.x, p.y - 5 * p.scale);
  ctx.fillStyle = rules.multiballActive ? '#34d399' : '#fbbf24';
  ctx.font = `bold ${Math.round(8 * p.scale)}px Georgia, serif`;
  ctx.fillText(rules.multiballActive ? 'GRAND ALIGNMENT' : 'SOLARIS ORRERY', p.x, p.y + 7 * p.scale);
  ctx.restore();
}

function drawGear(ctx, x, y, radius, teeth, angle, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  const outer = radius + 5;
  const inner = radius - 3;
  for (let i = 0; i < teeth; i++) {
    const a0 = (Math.PI * 2 * i) / teeth;
    const a1 = a0 + (Math.PI * 2) / (teeth * 4);
    const a2 = a0 + (Math.PI * 2) / (teeth * 2);
    const a3 = a0 + (Math.PI * 6) / (teeth * 4);
    if (i === 0) ctx.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    else ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
    ctx.lineTo(Math.cos(a2) * outer, Math.sin(a2) * outer);
    ctx.lineTo(Math.cos(a3) * inner, Math.sin(a3) * inner);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.globalAlpha = 0.76;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Inner cutout spokes
  ctx.fillStyle = '#0a1628';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = fill;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawDynamicGiPools(ctx, world, rules) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Bumper glow pools that flare dramatically on impact
  for (let i = 0; i < POP_BUMPERS.length; i++) {
    const bmp = POP_BUMPERS[i];
    const flash = world.bumperFlash[i];
    const p = projectPoint(bmp.x, bmp.y, 0);
    const r = (46 + flash * 42) * p.scale;
    const alpha = 0.14 + flash * 0.48;
    const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, r);
    g.addColorStop(0, hexToRgba(bmp.color, alpha));
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Whole-table celebratory GI pulse on big shots / multiball
  if (rules.giFlash > 0.02) {
    const c = projectPoint(270, 420, 0);
    const g = ctx.createRadialGradient(c.x, c.y, 20, c.x, c.y, 420);
    g.addColorStop(0, hexToRgba(rules.giFlashColor, rules.giFlash * 0.28));
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 860, 800);
  }
  ctx.restore();
}

export function drawBacklitInserts(ctx, rules, timeSec) {
  const attract = rules.mode !== 'playing';
  const step = Math.floor(timeSec * 5);

  // 1. Triple animated chase chevrons cleanly aligned below each shot plaque (zero overlap!)
  const lanes = [
    { pts: [[86, 412], [85, 388], [84, 364]], angle: -0.05, color: '#fbbf24', hot: rules.multiballActive || rules.comboCount > 0 },
    { pts: [[194, 362], [188, 336], [182, 310]], angle: -0.22, color: rules.lockLit ? '#34d399' : '#fbbf24', hot: rules.lockLit || rules.multiballActive },
    { pts: [[450, 410], [456, 386], [462, 362]], angle: 0.16, color: '#38bdf8', hot: rules.multiballActive || rules.comboCount > 0 },
  ];
  for (const lane of lanes) {
    lane.pts.forEach(([x, y], idx) => {
      const lit = attract ? (step + idx) % 3 === 0 : lane.hot || (step + idx) % 3 === 0;
      drawChevronInsert(ctx, x, y, lane.angle, lane.color, lit);
    });
  }

  // 2. Classic Pinball Bonus Multiplier Starburst Fan (2X - 8X) above the flippers
  for (let i = 0; i < MULT_INSERTS.length; i++) {
    const ins = MULT_INSERTS[i];
    const lit = attract ? step % MULT_INSERTS.length === i : rules.multiplier >= ins.mult;
    drawRoundInsert(ctx, ins.x, ins.y, 14.5, `${ins.mult}X`, ins.color, lit);
  }

  // 3. Large SHOOT AGAIN Emerald Shield centered with 23px+ clearance above raised flippers & below 4X!
  const saveLit = attract ? Math.sin(timeSec * 4) > 0 : rules.ballSaveTimer > 0 && !rules.tilted;
  const saveBlink = saveLit && (attract || rules.ballSaveTimer > 3.5 || Math.sin(timeSec * 16) > 0);
  drawShieldInsert(ctx, 270, 668, 'SHOOT AGAIN', saveBlink ? '#10b981' : '#334155', saveBlink);

  // 4. Left Outlane SOLAR KICKBACK Arrow Insert
  const kbLit = attract ? Math.sin(timeSec * 3.5 + 1) > 0 : rules.kickbackLit && !rules.tilted;
  drawChevronInsert(ctx, SOLAR_KICKBACK.x, SOLAR_KICKBACK.y - 34, 0, '#38bdf8', kbLit);
  const kp = projectPoint(SOLAR_KICKBACK.x, SOLAR_KICKBACK.y + 18, 0);
  ctx.save();
  ctx.font = `bold ${Math.round(8.5 * kp.scale)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = kbLit ? '#7dd3fc' : 'rgba(203, 213, 225, 0.35)';
  ctx.fillText('KICK', kp.x, kp.y);
  ctx.restore();

  // 5. Multiball JACKPOT & LOCK Indicator Diamonds on Mid-Playfield
  drawDiamondInsert(ctx, 270, 382, rules.multiballActive ? 'JACKPOT' : 'LOCK', rules.multiballActive ? '#fbbf24' : '#34d399', rules.multiballActive || rules.lockLit || attract);
}

function drawChevronInsert(ctx, x, y, angle, color, lit) {
  const p = projectPoint(x, y, 0);
  const s = p.scale * 1.15;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, -13 * s);
  ctx.lineTo(11 * s, 9 * s);
  ctx.lineTo(0, 4 * s);
  ctx.lineTo(-11 * s, 9 * s);
  ctx.closePath();

  if (lit) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    const g = ctx.createRadialGradient(0, -2 * s, 1, 0, 0, 14 * s);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, color);
    g.addColorStop(1, color);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = lit ? '#fef9c3' : '#b88732';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawRoundInsert(ctx, x, y, radius, label, color, lit) {
  const p = projectPoint(x, y, 0);
  const r = radius * p.scale;
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  if (lit) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    const g = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, color);
    g.addColorStop(1, '#78350f');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = lit ? '#fef9c3' : '#a67b2e';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = lit ? '#0b101b' : '#d6a449';
  ctx.font = `bold ${Math.round(11 * p.scale)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, p.x, p.y + 0.5);
  ctx.restore();
}

function drawDiamondInsert(ctx, x, y, label, color, lit) {
  const p = projectPoint(x, y, 0);
  const rx = 38 * p.scale;
  const ry = 17 * p.scale;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - ry);
  ctx.lineTo(p.x + rx, p.y);
  ctx.lineTo(p.x, p.y + ry);
  ctx.lineTo(p.x - rx, p.y);
  ctx.closePath();
  if (lit) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = color;
  } else {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.74)';
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = lit ? '#fef9c3' : '#b88732';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = lit ? '#08101c' : '#e6b85c';
  ctx.font = `bold ${Math.round(10 * p.scale)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, p.x, p.y + 0.5);
  ctx.restore();
}

function drawShieldInsert(ctx, x, y, label, color, lit) {
  const p = projectPoint(x, y, 0);
  const w = 78 * p.scale;
  const h = 22 * p.scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(p.x - w * 0.5, p.y - h * 0.5, w, h, 10);
  if (lit) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = color;
  } else {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = lit ? '#d1fae5' : '#64748b';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = lit ? '#052e16' : '#94a3b8';
  ctx.font = `bold ${Math.round(9.5 * p.scale)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, p.x, p.y + 0.5);
  ctx.restore();
}

export function drawShockwavesSparksAndPopups(ctx, rules) {
  ctx.save();

  // Impact shockwave rings
  for (const sw of rules.shockwaves) {
    const p = projectPoint(sw.x, sw.y, 12);
    const alpha = Math.max(0, sw.life / sw.maxLife);
    ctx.strokeStyle = hexToRgba(sw.color, alpha * 0.88);
    ctx.lineWidth = 3.5 * alpha + 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, projectRadius(sw.y, sw.radius), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Glowing sparks
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of rules.particles) {
    const p = projectPoint(pt.x, pt.y, 16);
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = hexToRgba(pt.color, alpha);
    ctx.beginPath();
    ctx.arc(p.x, p.y, pt.size * p.scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  // High-contrast pill-backed floating score popups (zero overlap, crisp on thumbnails!)
  ctx.font = 'bold 14px Consolas, "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pop of rules.popups) {
    const p = projectPoint(pop.x, pop.y, 26);
    const alpha = Math.min(1, pop.life / 0.35);
    const textW = ctx.measureText(pop.text).width + 18;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(7, 11, 20, 0.88)';
    ctx.strokeStyle = pop.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(p.x - textW * 0.5, p.y - 12, textW, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, p.x, p.y + 0.5);
  }
  ctx.restore();
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 251;
  const g = parseInt(clean.slice(2, 4), 16) || 191;
  const b = parseInt(clean.slice(4, 6), 16) || 36;
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}
