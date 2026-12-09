// Canvas 2D renderer for Chrono-Brass: The Grand Observatory.
// Pre-renders the Prussian-indigo & gold-leaf astrolabe playfield to an offscreen buffer,
// then draws dynamic inserts, layer-0 balls, flippers, plunger spring, layer-1 wireform ramp,
// and particles at 60 FPS.

import {
  BALL_RADIUS,
  BALL_SAVE_POST,
  DROP_TARGETS,
  ORBIT_SENSOR,
  PLUNGER,
  POP_BUMPERS,
  POSTS,
  RAMP_SPLINE,
  RAMP_TRIGGER,
  ROLLOVER_LANES,
  SLINGSHOTS,
  SPINNER,
  STANDUP_TARGETS,
  STATIC_WALLS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  VAULT_SCOOP,
} from './table-config.js';

export class PlayfieldRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.bgCanvas = document.createElement('canvas');
    this.bgCanvas.width = TABLE_WIDTH;
    this.bgCanvas.height = TABLE_HEIGHT;
    this.buildStaticPlayfield();
  }

  buildStaticPlayfield() {
    const ctx = this.bgCanvas.getContext('2d');

    // Deep Prussian indigo enamel playfield
    const bgGrad = ctx.createRadialGradient(260, 390, 40, 260, 410, 490);
    bgGrad.addColorStop(0, '#173052');
    bgGrad.addColorStop(0.55, '#0f2039');
    bgGrad.addColorStop(1, '#08111f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

    // Shooter lane recessed walnut channel
    ctx.fillStyle = '#120d0a';
    ctx.fillRect(500, 195, 42, 570);

    // Subtle celestial star-chart dots across the Prussian enamel
    const stars = [
      [154, 154], [192, 134], [385, 138], [435, 165], [142, 342], [388, 365],
      [212, 410], [312, 405], [176, 520], [342, 520], [259, 608],
    ];
    ctx.fillStyle = 'rgba(253, 230, 138, 0.35)';
    for (const [sx, sy] of stars) {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle Art-Deco astrolabe centerpiece
    const cx = 259;
    const cy = 468;
    ctx.save();
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.19)';
    ctx.lineWidth = 1.5;
    for (const r of [58, 96, 138, 178]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Degree ticks around outer astrolabe ring
    for (let i = 0; i < 36; i++) {
      const a = (Math.PI * 2 * i) / 36;
      const inner = i % 3 === 0 ? 166 : 172;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * 178, cy + Math.sin(a) * 178);
      ctx.stroke();
    }
    // Compass star lines
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.11)';
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
      ctx.lineTo(cx + Math.cos(a) * 178, cy + Math.sin(a) * 178);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(230, 184, 92, 0.24)';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CHRONO-BRASS', cx, cy - 6);
    ctx.font = 'bold 9px Georgia, serif';
    ctx.fillStyle = 'rgba(246, 238, 217, 0.28)';
    ctx.fillText('OBSERVATORY', cx, cy + 9);
    ctx.restore();

    // Lower-center horological vernier arc & compass inlay above flippers
    ctx.save();
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(260, 694, 84, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(260, 694, 68, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (1.2 + (0.6 * i) / 12);
      const rIn = i % 3 === 0 ? 64 : 68;
      ctx.beginPath();
      ctx.moveTo(260 + Math.cos(a) * rIn, 694 + Math.sin(a) * rIn);
      ctx.lineTo(260 + Math.cos(a) * 84, 694 + Math.sin(a) * 84);
      ctx.stroke();
    }
    // Inlaid brass escutcheon ring around the Ball Save post
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.30)';
    ctx.beginPath();
    ctx.arc(260, 764, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Lower apron mahogany deck
    ctx.save();
    ctx.fillStyle = '#24140d';
    ctx.beginPath();
    ctx.moveTo(0, 682);
    ctx.lineTo(22, 682);
    ctx.lineTo(194, 794);
    ctx.lineTo(194, 800);
    ctx.lineTo(0, 800);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(560, 682);
    ctx.lineTo(500, 682);
    ctx.lineTo(326, 794);
    ctx.lineTo(326, 800);
    ctx.lineTo(560, 800);
    ctx.closePath();
    ctx.fill();

    // Art-Deco brass sunburst filigree on lower aprons
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.28)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i <= 5; i++) {
      const ray = i * 0.19;
      ctx.beginPath();
      ctx.moveTo(24, 788);
      ctx.lineTo(24 + Math.cos(-ray) * 76, 788 + Math.sin(-ray) * 76);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(494, 788);
      ctx.lineTo(494 - Math.cos(-ray) * 76, 788 + Math.sin(-ray) * 76);
      ctx.stroke();
    }

    // Gold pinstripe along drain aprons
    ctx.strokeStyle = '#c89438';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(22, 682);
    ctx.lineTo(194, 794);
    ctx.moveTo(498, 682);
    ctx.lineTo(326, 794);
    ctx.stroke();
    ctx.restore();

    // Static brass & steel wall rails
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const seg of STATIC_WALLS) {
      if (seg.kind === 'apron') continue;
      const thick = (seg.radius ?? 2.5) * 2;
      ctx.strokeStyle = '#1b1109';
      ctx.lineWidth = thick + 4;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      ctx.strokeStyle = seg.kind === 'lane-guide' ? '#fbbf24' : '#d6a449';
      ctx.lineWidth = thick;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();
    }
    ctx.restore();

    // Printed playfield shot labels (positioned cleanly clear of wireform rails)
    ctx.save();
    ctx.font = 'bold 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(246, 238, 217, 0.82)';
    ctx.fillText('ECLIPSE RAMP', 105, 346);
    ctx.fillText('VAULT LOCK', 194, 294);
    ctx.fillText('COMET ORBIT', 446, 338);
    ctx.fillText('INLANE', 80, 622);
    ctx.fillText('INLANE', 438, 622);
    ctx.restore();
  }

  render(world, rules, timeSec) {
    const ctx = this.ctx;
    ctx.save();

    if (rules.shake > 0.2) {
      const sx = (Math.sin(timeSec * 65) * rules.shake) * 0.6;
      const sy = (Math.cos(timeSec * 58) * rules.shake) * 0.6;
      ctx.translate(sx, sy);
    }

    ctx.drawImage(this.bgCanvas, 0, 0);

    this.drawShotArrows(ctx, rules, timeSec);
    this.drawRollovers(ctx, rules, timeSec);
    this.drawVaultScoop(ctx, rules, timeSec);
    this.drawSpinner(ctx, world);
    this.drawDropTargets(ctx, world);
    this.drawStandups(ctx, world);
    this.drawSlingshots(ctx, world);
    this.drawBumpers(ctx, world);
    this.drawBallSavePost(ctx, rules, timeSec);
    this.drawPosts(ctx);
    this.drawOneWayGate(ctx);
    this.drawPlunger(ctx, world);

    // Draw layer-0 balls underneath elevated brass ramp
    for (const b of world.balls) {
      if (b.layer === 0) this.drawBall(ctx, b, false);
    }

    // Flippers
    this.drawFlippers(ctx, world, rules.tilted);

    // Elevated layer-1 brass wireform ramp (cast shadow + twin brass rails)
    this.drawWireformRamp(ctx, rules, timeSec);

    // Draw layer-1 balls riding on top of wireform ramp
    for (const b of world.balls) {
      if (b.layer === 1) this.drawBall(ctx, b, true);
    }

    this.drawParticlesAndPopups(ctx, rules);
    if (rules.tilted) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);
      ctx.fillStyle = '#ffe4e6';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('TILT', 259, 455);
    }

    ctx.restore();
  }

  drawArrowInsert(ctx, x, y, angle, color, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(10, 9);
    ctx.lineTo(0, 4);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    if (lit) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = color;
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
    }
    ctx.fill();
    ctx.strokeStyle = '#d6a449';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  drawShotArrows(ctx, rules, timeSec) {
    const pulse = Math.sin(timeSec * 7) > 0;
    this.drawArrowInsert(ctx, 94, 372, -0.06, '#fbbf24', rules.multiballActive || pulse);
    this.drawArrowInsert(ctx, 200, 326, -0.1, rules.lockLit ? '#10b981' : '#fbbf24', rules.lockLit || rules.multiballActive || !pulse);
    this.drawArrowInsert(ctx, 444, 366, 0.08, '#38bdf8', pulse);
  }

  drawRollovers(ctx, rules, timeSec) {
    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 11);
    for (let i = 0; i < ROLLOVER_LANES.length; i++) {
      const lane = ROLLOVER_LANES[i];
      const lit = rules.rollovers[i];
      const isSkill = rules.skillShotActive && rules.skillShotLane === i;
      ctx.save();
      ctx.beginPath();
      ctx.arc(lane.x, lane.y, 12, 0, Math.PI * 2);
      if (isSkill) {
        ctx.fillStyle = `rgba(16, 185, 129, ${0.45 + 0.5 * pulse})`;
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 14;
      } else if (lit) {
        ctx.fillStyle = '#fbbf24';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 10;
      } else {
        ctx.fillStyle = '#18263d';
      }
      ctx.fill();
      ctx.strokeStyle = '#e6b85c';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = lit || isSkill ? '#0d1522' : '#e6b85c';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lane.label, lane.x, lane.y + 1);
      ctx.restore();
    }
  }

  drawVaultScoop(ctx, rules, timeSec) {
    const { x, y, radius } = VAULT_SCOOP;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(timeSec * (rules.multiballActive ? 2.4 : 0.7));

    // Brass iris gear ring
    ctx.strokeStyle = rules.lockLit || rules.multiballActive ? '#10b981' : '#e6b85c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (radius + 1), Math.sin(a) * (radius + 1));
      ctx.lineTo(Math.cos(a) * (radius + 7), Math.sin(a) * (radius + 7));
      ctx.stroke();
    }

    const scoopGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, radius);
    scoopGrad.addColorStop(0, rules.multiballActive ? '#fbbf24' : rules.lockLit ? '#10b981' : '#05080f');
    scoopGrad.addColorStop(1, '#121926');
    ctx.fillStyle = scoopGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Lock status pips right below scoop
    for (let i = 0; i < 2; i++) {
      const px = x - 9 + i * 18;
      const py = y + 32;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = i < rules.locksCollected || rules.multiballActive ? '#10b981' : '#1b2436';
      ctx.fill();
      ctx.strokeStyle = '#e6b85c';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  drawSpinner(ctx, world) {
    const scaleY = Math.cos(world.spinnerAngle);
    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(SPINNER.x1, SPINNER.cy);
    ctx.lineTo(SPINNER.x2, SPINNER.cy);
    ctx.stroke();

    ctx.fillStyle = '#f6d57a';
    ctx.strokeStyle = '#5b3b0d';
    ctx.lineWidth = 1.5;
    const halfH = Math.max(2, Math.abs(scaleY) * 11);
    ctx.fillRect(SPINNER.cx - 18, SPINNER.cy - halfH, 36, halfH * 2);
    ctx.strokeRect(SPINNER.cx - 18, SPINNER.cy - halfH, 36, halfH * 2);
    ctx.restore();
  }

  drawDropTargets(ctx, world) {
    for (let i = 0; i < DROP_TARGETS.length; i++) {
      const dt = DROP_TARGETS[i];
      const up = world.dropTargetsUp[i];
      ctx.save();
      ctx.lineCap = 'round';
      if (up) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(dt.x1, dt.y1);
        ctx.lineTo(dt.x2, dt.y2);
        ctx.stroke();

        ctx.strokeStyle = '#fffbeb';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(dt.x1, dt.y1);
        ctx.lineTo(dt.x2, dt.y2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(230, 184, 92, 0.25)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(dt.x1, dt.y1);
        ctx.lineTo(dt.x2, dt.y2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawStandups(ctx, world) {
    for (let i = 0; i < STANDUP_TARGETS.length; i++) {
      const st = STANDUP_TARGETS[i];
      const flash = world.standupFlash[i];
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = flash > 0.1 ? '#ffffff' : st.color;
      ctx.shadowColor = st.color;
      ctx.shadowBlur = flash > 0.1 ? 16 : 7;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(st.x1, st.y1);
      ctx.lineTo(st.x2, st.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawSlingshots(ctx, world) {
    for (let i = 0; i < SLINGSHOTS.length; i++) {
      const s = SLINGSHOTS[i];
      const flash = world.slingFlash[i];
      const bx = s.id === 'left' ? 98 : 420;
      const by = 614;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.lineTo(bx, by);
      ctx.closePath();
      ctx.fillStyle = flash > 0.1 ? '#7c4d12' : '#3a2214';
      ctx.fill();
      ctx.strokeStyle = '#e6b85c';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Active rubber face highlight
      ctx.strokeStyle = flash > 0.1 ? '#fef08a' : '#f59e0b';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawBumpers(ctx, world) {
    for (let i = 0; i < POP_BUMPERS.length; i++) {
      const bmp = POP_BUMPERS[i];
      const flash = world.bumperFlash[i];
      const scale = 1 + flash * 0.14;
      const r = bmp.radius * scale;

      ctx.save();
      if (flash > 0.05) {
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, r + 14 * (1 - flash), 0, Math.PI * 2);
        ctx.strokeStyle = bmp.color;
        ctx.globalAlpha = flash * 0.7;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Outer brass skirt
      ctx.beginPath();
      ctx.arc(bmp.x, bmp.y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#332211';
      ctx.fill();
      ctx.strokeStyle = '#f6d57a';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Glowing jewel cap
      const capGrad = ctx.createRadialGradient(bmp.x - 5, bmp.y - 5, 2, bmp.x, bmp.y, r - 5);
      capGrad.addColorStop(0, '#ffffff');
      capGrad.addColorStop(0.35, bmp.color);
      capGrad.addColorStop(1, '#111827');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.arc(bmp.x, bmp.y, r - 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#090d16';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bmp.label, bmp.x, bmp.y + 1);
      ctx.restore();
    }
  }

  drawBallSavePost(ctx, rules, timeSec) {
    const active = rules.ballSaveTimer > 0 && !rules.tilted;
    const blink = active && (rules.ballSaveTimer > 3.5 || Math.sin(timeSec * 18) > 0);
    ctx.save();
    if (blink) {
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 16;
    }
    ctx.beginPath();
    ctx.arc(BALL_SAVE_POST.x, BALL_SAVE_POST.y, BALL_SAVE_POST.radius, 0, Math.PI * 2);
    ctx.fillStyle = blink ? '#10b981' : '#1f2937';
    ctx.fill();
    ctx.strokeStyle = blink ? '#d1fae5' : '#6b7280';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.font = 'bold 8.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = blink ? '#6ee7b7' : 'rgba(246, 238, 217, 0.35)';
    ctx.fillText('BALL SAVE', BALL_SAVE_POST.x, BALL_SAVE_POST.y - 16);
    ctx.restore();
  }

  drawPosts(ctx) {
    for (const p of POSTS) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = '#3c290a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawOneWayGate(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(246, 238, 217, 0.5)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(500, 118);
    ctx.lineTo(500, 194);
    ctx.stroke();
    ctx.restore();
  }

  drawPlunger(ctx, world) {
    const pullPx = world.plungerPull * PLUNGER.maxPull;
    const headY = PLUNGER.restY + pullPx;
    const bottomY = 790;

    ctx.save();
    // Coiled brass spring
    ctx.strokeStyle = '#d6a449';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const coils = 8;
    for (let i = 0; i <= coils; i++) {
      const y = headY + ((bottomY - headY) * i) / coils;
      const x = PLUNGER.x + (i % 2 === 0 ? -9 : 9);
      if (i === 0) ctx.moveTo(PLUNGER.x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Brass plunger head & rod
    ctx.fillStyle = '#f6d57a';
    ctx.fillRect(PLUNGER.x - 13, headY, 26, 8);
    ctx.strokeStyle = '#5b3b0d';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(PLUNGER.x - 13, headY, 26, 8);

    // Pull gauge bar
    if (world.plungerPull > 0.02) {
      ctx.fillStyle = world.plungerPull > 0.8 ? '#10b981' : '#fbbf24';
      ctx.fillRect(542, PLUNGER.restY - world.plungerPull * 60, 4, world.plungerPull * 60);
    }
    ctx.restore();
  }

  drawFlippers(ctx, world, tilted) {
    for (const f of world.flippers) {
      const tipX = f.x + Math.cos(f.angle) * f.length;
      const tipY = f.y + Math.sin(f.angle) * f.length;
      const nx = -Math.sin(f.angle);
      const ny = Math.cos(f.angle);

      ctx.save();
      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.arc(f.x + 2, f.y + 5, f.baseRadius, 0, Math.PI * 2);
      ctx.arc(tipX + 2, tipY + 5, f.tipRadius, 0, Math.PI * 2);
      ctx.fill();

      // Tapered flipper body
      ctx.beginPath();
      ctx.moveTo(f.x + nx * f.baseRadius, f.y + ny * f.baseRadius);
      ctx.lineTo(tipX + nx * f.tipRadius, tipY + ny * f.tipRadius);
      ctx.arc(tipX, tipY, f.tipRadius, f.angle + Math.PI / 2, f.angle - Math.PI / 2, true);
      ctx.lineTo(f.x - nx * f.baseRadius, f.y - ny * f.baseRadius);
      ctx.arc(f.x, f.y, f.baseRadius, f.angle - Math.PI / 2, f.angle + Math.PI / 2, true);
      ctx.closePath();

      const grad = ctx.createLinearGradient(f.x, f.y - 12, tipX, tipY + 12);
      grad.addColorStop(0, tilted ? '#64748b' : '#fef3c7');
      grad.addColorStop(1, tilted ? '#334155' : '#e6b85c');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Brass pivot cap
      ctx.beginPath();
      ctx.arc(f.x, f.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#92400e';
      ctx.fill();
      ctx.restore();
    }
  }

  drawWireformRamp(ctx, rules, timeSec) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Shadow cast onto playfield underneath elevated ramp
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    RAMP_SPLINE.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x + 8, pt.y + 10);
      else ctx.lineTo(pt.x + 8, pt.y + 10);
    });
    ctx.stroke();

    // Outer brass wireform rails (parallel left/right edges)
    ctx.strokeStyle = '#9a6b1e';
    ctx.lineWidth = 20;
    ctx.beginPath();
    RAMP_SPLINE.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    // Inner open channel (translucent dark tint showing table underneath!)
    ctx.strokeStyle = 'rgba(13, 28, 52, 0.72)';
    ctx.lineWidth = 14;
    ctx.stroke();

    // Specular gold rail highlight
    ctx.strokeStyle = rules.multiballActive && Math.sin(timeSec * 12) > 0 ? '#fde68a' : '#e6b85c';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 12]);
    ctx.stroke();
    ctx.restore();
  }

  drawBall(ctx, b, elevated) {
    ctx.save();
    // Motion trail
    for (let i = 0; i < b.trail.length - 1; i++) {
      const t = b.trail[i];
      const alpha = ((i + 1) / b.trail.length) * 0.22;
      ctx.fillStyle = elevated ? `rgba(251, 191, 36, ${alpha})` : `rgba(226, 232, 240, ${alpha})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, BALL_RADIUS * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }

    const r = elevated ? BALL_RADIUS * 1.12 : BALL_RADIUS;
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.arc(b.x + (elevated ? 6 : 2), b.y + (elevated ? 8 : 3), r, 0, Math.PI * 2);
    ctx.fill();

    // Polished chrome steel sphere
    const grad = ctx.createRadialGradient(b.x - r * 0.35, b.y - r * 0.35, 1.5, b.x, b.y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.32, '#e2e8f0');
    grad.addColorStop(0.72, '#64748b');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Rotating meridian glint showing spin
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r * 0.55, b.spin, b.spin + 1.4);
    ctx.stroke();
    ctx.restore();
  }

  drawParticlesAndPopups(ctx, rules) {
    ctx.save();
    for (const pt of rules.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.font = 'bold 12px Consolas, monospace';
    ctx.textAlign = 'center';
    for (const pop of rules.popups) {
      ctx.globalAlpha = Math.min(1, pop.life / 0.4);
      ctx.fillStyle = '#07090e';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
  }
}
