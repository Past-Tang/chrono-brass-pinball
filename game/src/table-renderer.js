// Layered 2.5D pinball table renderer for Chrono-Brass: Solaris Orrery.
// Draws base playfield mural, animated gears, GI pools, backlit inserts, 3D mechanisms,
// lower balls, 3 extruded flippers, cast ramp shadows, elevated twin ramps, airborne balls,
// cabinet glass sheen, and dynamic sparks/popups.

import { projectPoint, projectRadius, VIEW_HEIGHT, VIEW_WIDTH } from './camera-projection.js';
import {
  drawBacklitInserts,
  drawClockworkWindow,
  drawDynamicGiPools,
  drawShockwavesSparksAndPopups,
} from './lighting-fx.js';
import { buildCabinetPlayfieldArt } from './playfield-art.js';
import {
  BALL_RADIUS,
  BALL_SAVE_POST,
  COMET_RAMP_SPLINE,
  DROP_TARGETS,
  ECLIPSE_RAMP_SPLINE,
  PLUNGER,
  POP_BUMPERS,
  POSTS,
  ROLLOVER_LANES,
  sampleCatmullRom3D,
  SLINGSHOTS,
  SOLAR_KICKBACK,
  SPINNER,
  STANDUP_TARGETS,
  VAULT_SCOOP,
} from './table-geometry.js';

export class TableRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.bgCanvas = buildCabinetPlayfieldArt();
  }

  render(world, rules, timeSec) {
    const ctx = this.ctx;
    ctx.save();

    if (rules.shake > 0.2) {
      const sx = Math.sin(timeSec * 68) * rules.shake * 0.65;
      const sy = Math.cos(timeSec * 60) * rules.shake * 0.65;
      ctx.translate(sx, sy);
    }

    // 1. Pre-rendered 2.5D mahogany cabinet & full-coverage celestial mural
    ctx.drawImage(this.bgCanvas, 0, 0);

    // 2. Under-glass clockwork gears, dynamic GI light pools, and backlit inserts
    drawClockworkWindow(ctx, rules, timeSec);
    drawDynamicGiPools(ctx, world, rules);
    drawBacklitInserts(ctx, rules, timeSec);

    // 3. Playfield mechanisms (layer 0)
    this.drawRollovers(ctx, rules, timeSec);
    this.drawVaultScoop(ctx, rules, timeSec);
    this.drawSpinner(ctx, world);
    this.drawDropTargets(ctx, world);
    this.drawStandups(ctx, world);
    this.drawSlingshots(ctx, world);
    this.drawKickbackSolenoid(ctx, world, rules);
    this.drawBumpers(ctx, world);
    this.drawBallSavePost(ctx, rules, timeSec);
    this.drawPosts(ctx);
    this.drawOneWayGate(ctx);
    this.drawPlunger(ctx, world);

    // 4. Layer-0 balls rolling on main playfield
    for (const b of world.balls) {
      if (b.layer === 0) this.drawBall(ctx, b, false);
    }

    // 5. 3D Extruded Flippers (lower pair + upper-right mini-flipper)
    this.drawFlippers(ctx, world, rules.tilted);

    // 6. Dual Elevated 3D Ramps (Left Brass Wireform + Right Sapphire Glass Habitrail)
    this.drawEclipseWireformRamp(ctx, world, rules, timeSec);
    this.drawCometGlassRamp(ctx, world, rules, timeSec);

    // 7. Airborne Balls soaring along elevated ramps (layer 1 & layer 2)
    for (const b of world.balls) {
      if (b.layer > 0) this.drawBall(ctx, b, true);
    }

    // 8. Shockwaves, Sparks & Crisp Score Callouts
    drawShockwavesSparksAndPopups(ctx, rules);

    // 9. Subtle cabinet glass specular reflection across upper corner
    this.drawGlassSheen(ctx);

    if (rules.tilted) {
      ctx.fillStyle = 'rgba(225, 29, 72, 0.24)';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      ctx.fillStyle = '#ffe4e6';
      ctx.font = 'bold 46px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#e11d48';
      ctx.shadowBlur = 20;
      ctx.fillText('TILT', VIEW_WIDTH * 0.5, 420);
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  drawRollovers(ctx, rules, timeSec) {
    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 12);
    for (let i = 0; i < ROLLOVER_LANES.length; i++) {
      const lane = ROLLOVER_LANES[i];
      const p = projectPoint(lane.x, lane.y, 1);
      const r = 13.5 * p.scale;
      const lit = rules.rollovers[i];
      const isSkill = rules.skillShotActive && rules.skillShotLane === i;

      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      if (isSkill) {
        ctx.fillStyle = `rgba(16, 185, 129, ${0.55 + 0.45 * pulse})`;
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 18;
      } else if (lit) {
        ctx.fillStyle = '#fbbf24';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 16;
      } else {
        ctx.fillStyle = '#14233b';
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#f3cb73';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = lit || isSkill ? '#0b1220' : '#f6d57a';
      ctx.font = `bold ${Math.round(13 * p.scale)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lane.label, p.x, p.y + 1);
      ctx.restore();
    }
  }

  drawVaultScoop(ctx, rules, timeSec) {
    const p = projectPoint(VAULT_SCOOP.x, VAULT_SCOOP.y, 4);
    const r = projectRadius(VAULT_SCOOP.y, VAULT_SCOOP.radius);
    const hot = rules.lockLit || rules.multiballActive;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(timeSec * (rules.multiballActive ? 2.8 : 0.8));

    // Rotating brass iris ring with 8 teeth
    ctx.strokeStyle = hot ? '#34d399' : '#f3cb73';
    ctx.lineWidth = 3.5;
    if (hot) {
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 16;
    }
    ctx.beginPath();
    ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r + 1), Math.sin(a) * (r + 1));
      ctx.lineTo(Math.cos(a) * (r + 8), Math.sin(a) * (r + 8));
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // Deep glowing vault recess
    const scoopGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
    scoopGrad.addColorStop(0, rules.multiballActive ? '#fde047' : rules.lockLit ? '#34d399' : '#030712');
    scoopGrad.addColorStop(0.6, rules.multiballActive ? '#d97706' : '#0f172a');
    scoopGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = scoopGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Two emerald lock status jewels tucked cleanly between vault iris and VAULT LOCK plaque
    for (let i = 0; i < 2; i++) {
      const jp = projectPoint(VAULT_SCOOP.x - 12 + i * 24, VAULT_SCOOP.y + 30, 1);
      const locked = i < rules.locksCollected || rules.multiballActive;
      ctx.save();
      if (locked) {
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      ctx.arc(jp.x, jp.y, 6 * jp.scale, 0, Math.PI * 2);
      ctx.fillStyle = locked ? '#34d399' : '#1e293b';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#f3cb73';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawSpinner(ctx, world) {
    const left = projectPoint(SPINNER.x1, SPINNER.cy, 16);
    const right = projectPoint(SPINNER.x2, SPINNER.cy, 16);
    const mid = projectPoint(SPINNER.cx, SPINNER.cy, 16);
    const scaleY = Math.cos(world.spinnerAngle);

    ctx.save();
    // Overhead steel axle crossbar
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(right.x, right.y);
    ctx.stroke();

    // Spinning gleaming golden brass blade
    const bladeW = 36 * mid.scale;
    const halfH = Math.max(3, Math.abs(scaleY) * 14 * mid.scale);
    const grad = ctx.createLinearGradient(mid.x, mid.y - halfH, mid.x, mid.y + halfH);
    grad.addColorStop(0, '#fef9c3');
    grad.addColorStop(0.5, '#f59e0b');
    grad.addColorStop(1, '#78350f');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.6;
    ctx.fillRect(mid.x - bladeW * 0.5, mid.y - halfH, bladeW, halfH * 2);
    ctx.strokeRect(mid.x - bladeW * 0.5, mid.y - halfH, bladeW, halfH * 2);

    // Motion blur glint when spinning rapidly
    if (Math.abs(world.spinnerVel) > 8) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(mid.x, mid.y, bladeW * 0.58, 16 * mid.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawDropTargets(ctx, world) {
    for (let i = 0; i < DROP_TARGETS.length; i++) {
      const dt = DROP_TARGETS[i];
      const up = world.dropTargetsUp[i];
      const a0 = projectPoint(dt.x1, dt.y1, 0);
      const b0 = projectPoint(dt.x2, dt.y2, 0);
      ctx.save();
      ctx.lineCap = 'round';
      if (up) {
        const a1 = projectPoint(dt.x1, dt.y1, 18);
        const b1 = projectPoint(dt.x2, dt.y2, 18);
        // 3D raised brass/ivory drop target face
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.moveTo(a0.x, a0.y);
        ctx.lineTo(b0.x, b0.y);
        ctx.lineTo(b1.x, b1.y);
        ctx.lineTo(a1.x, a1.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Top luminous ivory target ridge
        ctx.strokeStyle = '#fffbeb';
        ctx.lineWidth = 6 * a1.scale;
        ctx.beginPath();
        ctx.moveTo(a1.x, a1.y);
        ctx.lineTo(b1.x, b1.y);
        ctx.stroke();

        // Roman numeral printed on target face
        const mx = (a0.x + b0.x + a1.x + b1.x) * 0.25;
        const my = (a0.y + b0.y + a1.y + b1.y) * 0.25;
        ctx.fillStyle = '#451a03';
        ctx.font = 'bold 10px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dt.label, mx, my);
      } else {
        // Recessed flush slot when dropped down!
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(a0.x, a0.y);
        ctx.lineTo(b0.x, b0.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.72)';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawStandups(ctx, world) {
    for (let i = 0; i < STANDUP_TARGETS.length; i++) {
      const st = STANDUP_TARGETS[i];
      const flash = world.standupFlash[i];
      const a0 = projectPoint(st.x1, st.y1, 0);
      const b0 = projectPoint(st.x2, st.y2, 0);
      const a1 = projectPoint(st.x1, st.y1, 16);
      const b1 = projectPoint(st.x2, st.y2, 16);
      ctx.save();
      ctx.fillStyle = flash > 0.1 ? '#ffffff' : st.color;
      ctx.shadowColor = st.color;
      ctx.shadowBlur = flash > 0.1 ? 22 : 10;
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y);
      ctx.lineTo(b0.x, b0.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.lineTo(a1.x, a1.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawSlingshots(ctx, world) {
    for (let i = 0; i < SLINGSHOTS.length; i++) {
      const s = SLINGSHOTS[i];
      const flash = world.slingFlash[i];
      const a0 = projectPoint(s.x1, s.y1, 0);
      const b0 = projectPoint(s.x2, s.y2, 0);
      const c0 = projectPoint(s.bx, s.by, 0);
      const a1 = projectPoint(s.x1, s.y1, 14);
      const b1 = projectPoint(s.x2, s.y2, 14);
      const c1 = projectPoint(s.bx, s.by, 14);

      ctx.save();
      // 3D base body
      ctx.fillStyle = '#29150b';
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y);
      ctx.lineTo(b0.x, b0.y);
      ctx.lineTo(c0.x, c0.y);
      ctx.closePath();
      ctx.fill();

      // Raised ornate crimson-and-gold plastic top cap
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.lineTo(c1.x, c1.y);
      ctx.closePath();
      ctx.fillStyle = flash > 0.1 ? '#f59e0b' : '#7f1d1d';
      ctx.fill();
      ctx.strokeStyle = '#f3cb73';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Active stretched amber kicker rubber band
      ctx.strokeStyle = flash > 0.1 ? '#ffffff' : '#fbbf24';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = flash > 0.1 ? 18 : 6;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.stroke();

      // Hex bolts at corners
      ctx.shadowBlur = 0;
      for (const pt of [a1, b1, c1]) {
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawKickbackSolenoid(ctx, world, rules) {
    const p = projectPoint(SOLAR_KICKBACK.x, SOLAR_KICKBACK.y, 4);
    const active = rules.kickbackLit && !rules.tilted;
    ctx.save();
    if (world.kickbackFlash > 0.05) {
      ctx.strokeStyle = '#7dd3fc';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 22;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + 12);
      ctx.lineTo(p.x + 8, p.y - 88);
      ctx.stroke();
    }
    ctx.fillStyle = active ? '#38bdf8' : '#334155';
    ctx.strokeStyle = active ? '#e0f2fe' : '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(p.x - 10, p.y - 5, 20, 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawBumpers(ctx, world) {
    for (let i = 0; i < POP_BUMPERS.length; i++) {
      const bmp = POP_BUMPERS[i];
      const flash = world.bumperFlash[i];
      const baseP = projectPoint(bmp.x, bmp.y, 0);
      const topP = projectPoint(bmp.x, bmp.y, 18 + flash * 4);
      const scale = 1 + flash * 0.14;
      const rBase = projectRadius(bmp.y, bmp.radius) * scale;
      const rCap = rBase * 0.88;

      ctx.save();
      // Cast dark contact shadow on playfield
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.ellipse(baseP.x + 3, baseP.y + 5, rBase * 1.08, rBase * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();

      // Metallic chrome skirt ring at base
      ctx.beginPath();
      ctx.arc(baseP.x, baseP.y, rBase, 0, Math.PI * 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = flash > 0.1 ? '#ffffff' : '#f3cb73';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // 3D cylindrical glowing collar connecting base to lifted cap
      ctx.fillStyle = bmp.color;
      ctx.globalAlpha = 0.55 + flash * 0.45;
      ctx.beginPath();
      ctx.arc(topP.x, (baseP.y + topP.y) * 0.5, rCap * 0.96, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Illuminated 3D translucent jewel dome cap
      ctx.shadowColor = bmp.color;
      ctx.shadowBlur = 14 + flash * 22;
      const capGrad = ctx.createRadialGradient(topP.x - rCap * 0.32, topP.y - rCap * 0.32, 2, topP.x, topP.y, rCap);
      capGrad.addColorStop(0, '#ffffff');
      capGrad.addColorStop(0.28, bmp.glow);
      capGrad.addColorStop(0.72, bmp.color);
      capGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.arc(topP.x, topP.y, rCap, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Ornate gold bezel ring & starburst finial
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#090d16';
      ctx.font = `bold ${Math.round(13.5 * topP.scale)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bmp.label, topP.x, topP.y + 1);
      ctx.restore();
    }
  }

  drawBallSavePost(ctx, rules, timeSec) {
    const active = rules.ballSaveTimer > 0 && !rules.tilted;
    const blink = active && (rules.ballSaveTimer > 3.5 || Math.sin(timeSec * 18) > 0);
    const p = projectPoint(BALL_SAVE_POST.x, BALL_SAVE_POST.y, 8);
    const r = projectRadius(BALL_SAVE_POST.y, BALL_SAVE_POST.radius);

    ctx.save();
    if (blink) {
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 18;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = blink ? '#34d399' : '#334155';
    ctx.fill();
    ctx.strokeStyle = blink ? '#d1fae5' : '#94a3b8';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  drawPosts(ctx) {
    for (const pt of POSTS) {
      const p0 = projectPoint(pt.x, pt.y, 0);
      const p1 = projectPoint(pt.x, pt.y, 12);
      const r = projectRadius(pt.y, pt.radius);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.arc(p0.x + 2, p0.y + 3, r, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(p1.x - 2, p1.y - 2, 1, p1.x, p1.y, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, pt.color);
      grad.addColorStop(1, '#5b3b0d');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3c290a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawOneWayGate(ctx) {
    const a = projectPoint(516, 114, 12);
    const b = projectPoint(516, 198, 12);
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.72)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  drawPlunger(ctx, world) {
    const pullPx = world.plungerPull * PLUNGER.maxPull;
    const headY = PLUNGER.restY + pullPx;
    const bottomY = 852;
    const headP = projectPoint(PLUNGER.x, headY, 8);
    const botP = projectPoint(PLUNGER.x, bottomY, 8);

    ctx.save();
    // Coiled brass spring
    ctx.strokeStyle = '#eab354';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const coils = 9;
    for (let i = 0; i <= coils; i++) {
      const t = i / coils;
      const y = headP.y + (botP.y - headP.y) * t;
      const x = headP.x + (i === 0 ? 0 : (i % 2 === 0 ? -11 : 11));
      if (i === 0) ctx.moveTo(headP.x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Brushed brass plunger head
    const hw = 16 * headP.scale;
    const grad = ctx.createLinearGradient(headP.x - hw, headP.y, headP.x + hw, headP.y);
    grad.addColorStop(0, '#92400e');
    grad.addColorStop(0.5, '#fef08a');
    grad.addColorStop(1, '#78350f');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.fillRect(headP.x - hw, headP.y - 4, hw * 2, 11);
    ctx.strokeRect(headP.x - hw, headP.y - 4, hw * 2, 11);

    // Tension glow gauge beside shooter rail
    if (world.plungerPull > 0.02) {
      const barTop = projectPoint(552, PLUNGER.restY - world.plungerPull * 80, 12);
      const barBot = projectPoint(552, PLUNGER.restY, 12);
      ctx.strokeStyle = world.plungerPull > 0.78 ? '#34d399' : '#fbbf24';
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(barBot.x, barBot.y);
      ctx.lineTo(barTop.x, barTop.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawFlippers(ctx, world, tilted) {
    for (const f of world.flippers) {
      const tipX = f.x + Math.cos(f.angle) * f.length;
      const tipY = f.y + Math.sin(f.angle) * f.length;
      const nx = -Math.sin(f.angle);
      const ny = Math.cos(f.angle);

      const drawTaper = (z) => {
        const pBaseA = projectPoint(f.x + nx * f.baseRadius, f.y + ny * f.baseRadius, z);
        const pTipA = projectPoint(tipX + nx * f.tipRadius, tipY + ny * f.tipRadius, z);
        const pTipB = projectPoint(tipX - nx * f.tipRadius, tipY - ny * f.tipRadius, z);
        const pBaseB = projectPoint(f.x - nx * f.baseRadius, f.y - ny * f.baseRadius, z);
        const pBase = projectPoint(f.x, f.y, z);
        const pTip = projectPoint(tipX, tipY, z);
        const rBase = projectRadius(f.y, f.baseRadius);
        const rTip = projectRadius(tipY, f.tipRadius);

        ctx.beginPath();
        ctx.moveTo(pBaseA.x, pBaseA.y);
        ctx.lineTo(pTipA.x, pTipA.y);
        ctx.arc(pTip.x, pTip.y, rTip, Math.atan2(pTipA.y - pTip.y, pTipA.x - pTip.x), Math.atan2(pTipB.y - pTip.y, pTipB.x - pTip.x), true);
        ctx.lineTo(pBaseB.x, pBaseB.y);
        ctx.arc(pBase.x, pBase.y, rBase, Math.atan2(pBaseB.y - pBase.y, pBaseB.x - pBase.x), Math.atan2(pBaseA.y - pBase.y, pBaseA.x - pBase.x), true);
        ctx.closePath();
      };

      ctx.save();
      // 1. Soft shadow on playfield bed
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      drawTaper(0);
      ctx.fill();

      // 2. 3D crimson rubber side skirt
      drawTaper(6);
      ctx.fillStyle = tilted ? '#475569' : '#b91c1c';
      ctx.fill();

      // 3. Elevated sculpted ivory & gold flipper top bat
      drawTaper(13);
      const p0 = projectPoint(f.x, f.y, 13);
      const p1 = projectPoint(tipX, tipY, 13);
      const grad = ctx.createLinearGradient(p0.x, p0.y - 10, p1.x, p1.y + 10);
      grad.addColorStop(0, tilted ? '#94a3b8' : '#fffdf2');
      grad.addColorStop(0.65, tilted ? '#64748b' : '#f6d57a');
      grad.addColorStop(1, tilted ? '#334155' : '#d99b38');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = tilted ? '#1e293b' : '#dc2626';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Brass pivot cap bolt
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, 5.2 * p0.scale, 0, Math.PI * 2);
      ctx.fillStyle = '#92400e';
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawEclipseWireformRamp(ctx, world, rules, timeSec) {
    const smooth3D = sampleCatmullRom3D(ECLIPSE_RAMP_SPLINE, 7);
    const pts0 = smooth3D.map((pt) => projectPoint(pt.x, pt.y, 0));
    const ptsZ = smooth3D.map((pt) => projectPoint(pt.x, pt.y, pt.z));
    const glowHot = rules.multiballActive || world.eclipseRampFlash > 0.1;
    const { leftRail, rightRail } = offsetTwinRails(ptsZ, 8.5);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Soft cast shadow on playfield bed
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.lineWidth = 20;
    traceSmoothPath(ctx, pts0, 6, 8);
    ctx.stroke();

    // Vertical brass support stanchions holding wireform above playfield
    ctx.strokeStyle = '#92621e';
    ctx.lineWidth = 2.6;
    for (let i = 6; i < ptsZ.length - 6; i += 10) {
      ctx.beginPath();
      ctx.moveTo(pts0[i].x, pts0[i].y);
      ctx.lineTo(ptsZ[i].x, ptsZ[i].y);
      ctx.stroke();
    }

    // Subtle open translucent bronze tint underneath wireform ribs
    ctx.strokeStyle = 'rgba(217, 155, 56, 0.14)';
    ctx.lineWidth = 17;
    traceSmoothPath(ctx, ptsZ, 0, 0);
    ctx.stroke();

    // Curved metallic cross-ribs connecting left & right tubular wireform rails
    ctx.strokeStyle = '#b9832a';
    ctx.lineWidth = 2.4;
    for (let i = 2; i < ptsZ.length - 2; i += 5) {
      ctx.beginPath();
      ctx.moveTo(leftRail[i].x, leftRail[i].y);
      ctx.lineTo(rightRail[i].x, rightRail[i].y);
      ctx.stroke();
    }

    // Twin gleaming 3D brass tubular wireform rails (dark outline -> metallic gold -> specular rim)
    for (const rail of [leftRail, rightRail]) {
      ctx.strokeStyle = '#4a2e08';
      ctx.lineWidth = 6.2;
      traceSmoothPath(ctx, rail, 0, 0);
      ctx.stroke();

      ctx.strokeStyle = glowHot ? '#fde047' : '#e6b44c';
      ctx.lineWidth = 3.8;
      traceSmoothPath(ctx, rail, 0, 0);
      ctx.stroke();

      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 1.2;
      traceSmoothPath(ctx, rail, -0.5, -0.7);
      ctx.stroke();
    }

    // Gleaming 3D brass ramp entry arch & beveled lead-in flap at ramp mouth
    drawRampEntryArch(ctx, ECLIPSE_RAMP_SPLINE[0].x, ECLIPSE_RAMP_SPLINE[0].y, '#f59e0b', '#fef3c7', glowHot);

    // Warm chase LED beacons mounted along outer brass rail
    for (let i = 3; i < leftRail.length - 3; i += 6) {
      const lit = glowHot || Math.floor(timeSec * 9 - i * 0.3) % 3 === 0;
      if (lit) {
        ctx.fillStyle = '#fef08a';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 11;
        ctx.beginPath();
        ctx.arc(leftRail[i].x, leftRail[i].y, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawCometGlassRamp(ctx, world, rules, timeSec) {
    const smooth3D = sampleCatmullRom3D(COMET_RAMP_SPLINE, 7);
    const pts0 = smooth3D.map((pt) => projectPoint(pt.x, pt.y, 0));
    const ptsZ = smooth3D.map((pt) => projectPoint(pt.x, pt.y, pt.z));
    const glowHot = rules.multiballActive || world.cometRampFlash > 0.1;
    const { leftRail, rightRail } = offsetTwinRails(ptsZ, 8.2);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Cast shadow onto playfield
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.lineWidth = 19;
    traceSmoothPath(ctx, pts0, -5, 8);
    ctx.stroke();

    // Translucent sapphire-glass curved acrylic trough
    ctx.strokeStyle = glowHot ? 'rgba(56, 189, 248, 0.34)' : 'rgba(14, 116, 144, 0.32)';
    ctx.lineWidth = 17;
    traceSmoothPath(ctx, ptsZ, 0, 0);
    ctx.stroke();

    // Soft glass highlight sheen inside trough
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
    ctx.lineWidth = 5;
    traceSmoothPath(ctx, ptsZ, -1.5, -1.5);
    ctx.stroke();

    // Brushed chrome & glowing cyan acrylic sidewalls
    for (const rail of [leftRail, rightRail]) {
      ctx.strokeStyle = '#082f49';
      ctx.lineWidth = 5.6;
      traceSmoothPath(ctx, rail, 0, 0);
      ctx.stroke();

      ctx.strokeStyle = glowHot ? '#bae6fd' : '#38bdf8';
      ctx.lineWidth = 3.2;
      traceSmoothPath(ctx, rail, 0, 0);
      ctx.stroke();

      ctx.strokeStyle = '#f0f9ff';
      ctx.lineWidth = 1.1;
      traceSmoothPath(ctx, rail, -0.4, -0.6);
      ctx.stroke();
    }

    // Gleaming 3D sapphire & chrome ramp entry arch right above the Comet Spinner
    drawRampEntryArch(ctx, COMET_RAMP_SPLINE[0].x, COMET_RAMP_SPLINE[0].y, '#38bdf8', '#e0f2fe', glowHot);

    // Sparkling cyan chase LEDs along outer rim
    for (let i = 3; i < rightRail.length - 3; i += 6) {
      const lit = glowHot || Math.floor(timeSec * 9 - i * 0.3) % 3 === 0;
      if (lit) {
        ctx.fillStyle = '#bae6fd';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 11;
        ctx.beginPath();
        ctx.arc(rightRail[i].x, rightRail[i].y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawBall(ctx, b, elevated) {
    const p = projectPoint(b.x, b.y, b.z);
    const pShadow = projectPoint(b.x + (elevated ? 8 : 3), b.y + (elevated ? 10 : 4), 0);
    const r = projectRadius(b.y, BALL_RADIUS) * (elevated ? 1.1 : 1.0);

    ctx.save();
    // Luminous multi-segment velocity comet trail
    for (let i = 0; i < b.trail.length - 1; i++) {
      const t = b.trail[i];
      const tp = projectPoint(t.x, t.y, t.z);
      const frac = (i + 1) / b.trail.length;
      const alpha = frac * (elevated ? 0.42 : 0.3);
      ctx.fillStyle = b.layer === 2
        ? `rgba(125, 211, 252, ${alpha})`
        : elevated
          ? `rgba(253, 224, 71, ${alpha})`
          : `rgba(226, 232, 240, ${alpha})`;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, r * (0.35 + frac * 0.52), 0, Math.PI * 2);
      ctx.fill();
    }

    // Grounded contact/elevation shadow
    ctx.fillStyle = elevated ? 'rgba(0, 0, 0, 0.36)' : 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(pShadow.x, pShadow.y, r * 1.02, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mirror-polished chrome steel sphere with warm observatory reflection
    const grad = ctx.createRadialGradient(p.x - r * 0.34, p.y - r * 0.34, 1.5, p.x, p.y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, '#f8fafc');
    grad.addColorStop(0.58, '#94a3b8');
    grad.addColorStop(0.84, '#334155');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Warm rim bounce + rotating spin glint
    ctx.strokeStyle = elevated ? 'rgba(254, 240, 138, 0.78)' : 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.58, b.spin, b.spin + 1.45);
    ctx.stroke();
    ctx.restore();
  }

  drawGlassSheen(ctx) {
    ctx.save();
    const sheen = ctx.createLinearGradient(120, 0, 560, 480);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.065)');
    sheen.addColorStop(0.32, 'rgba(255, 255, 255, 0.015)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.82, 'rgba(255, 248, 220, 0.025)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.restore();
  }
}

function traceSmoothPath(ctx, pts, ox, oy) {
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    const x = pt.x + ox;
    const y = pt.y + oy;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
}

function drawRampEntryArch(ctx, x, y, color, rimColor, glowHot) {
  const bL = projectPoint(x - 17, y + 6, 0);
  const bR = projectPoint(x + 17, y + 6, 0);
  const tL = projectPoint(x - 15, y - 4, 24);
  const tR = projectPoint(x + 15, y - 4, 24);
  const topMid = projectPoint(x, y - 8, 30);

  ctx.save();
  // Metallic entry apron tongue resting on playfield
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(bL.x, bL.y + 4);
  ctx.lineTo(bR.x, bR.y + 4);
  ctx.lineTo(bR.x - 3, bR.y - 10);
  ctx.lineTo(bL.x + 3, bL.y - 10);
  ctx.closePath();
  ctx.fill();

  // 3D sculpted overhead arch framing the ramp entrance
  ctx.strokeStyle = glowHot ? rimColor : color;
  ctx.shadowColor = color;
  ctx.shadowBlur = glowHot ? 16 : 8;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(bL.x, bL.y);
  ctx.lineTo(tL.x, tL.y);
  ctx.quadraticCurveTo(topMid.x, topMid.y, tR.x, tR.y);
  ctx.lineTo(bR.x, bR.y);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function offsetTwinRails(pts, halfWidth) {
  const leftRail = [];
  const rightRail = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const w = halfWidth * (pts[i].scale ?? 1);
    leftRail.push({ x: pts[i].x + nx * w, y: pts[i].y + ny * w });
    rightRail.push({ x: pts[i].x - nx * w, y: pts[i].y - ny * w });
  }
  return { leftRail, rightRail };
}
