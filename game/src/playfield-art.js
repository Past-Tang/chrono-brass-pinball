// Pre-rendered procedural Art-Deco Celestial Orrery playfield & 2.5D mahogany/brass cabinet art.
// Fills the entire 860x800 perspective canvas with rich silk-screened sunburst illustrations,
// constellation filigree, inlaid brass moldings, extruded walls, and decorative slingshot plastics.

import { projectPoint, VIEW_HEIGHT, VIEW_WIDTH } from './camera-projection.js';
import { SLINGSHOTS, STATIC_WALLS, TABLE_HEIGHT, TABLE_WIDTH } from './table-geometry.js';

function tracePlayfieldOutline(ctx, z = 0) {
  const cx = 290;
  const cy = 215;
  const rx = 266;
  const ry = 195;
  const steps = 40;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI + (Math.PI * i) / steps;
    const p = projectPoint(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  const br = projectPoint(556, 855, z);
  const bl = projectPoint(24, 855, z);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
}

function drawProjectedPolygon(ctx, pts, z = 0) {
  ctx.beginPath();
  pts.forEach(([x, y], idx) => {
    const p = projectPoint(x, y, z);
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
}

function drawProjectedArc(ctx, cx, cy, r, a0 = 0, a1 = Math.PI * 2, z = 0, steps = 48) {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const p = projectPoint(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
}

export function buildCabinetPlayfieldArt() {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  const ctx = canvas.getContext('2d');

  // 1. Warm arcade wood-and-brass cabinet surround background
  const envGrad = ctx.createRadialGradient(VIEW_WIDTH * 0.5, 220, 40, VIEW_WIDTH * 0.5, 420, 620);
  envGrad.addColorStop(0, '#3a2216');
  envGrad.addColorStop(0.55, '#1f120c');
  envGrad.addColorStop(1, '#0e0806');
  ctx.fillStyle = envGrad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Subtle woodgrain sheen stripes along outer cabinet cheeks
  ctx.save();
  ctx.strokeStyle = 'rgba(230, 184, 92, 0.04)';
  ctx.lineWidth = 2;
  for (let x = 18; x < VIEW_WIDTH; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (x - VIEW_WIDTH * 0.5) * 0.14, VIEW_HEIGHT);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Sculpted outer mahogany cabinet shell & thick beveled brass siderails
  const outerShellPts = [
    [0, 14], [580, 14], [580, 860], [0, 860],
  ];
  ctx.save();
  drawProjectedPolygon(ctx, outerShellPts, 34);
  const cabGrad = ctx.createLinearGradient(0, 0, VIEW_WIDTH, 0);
  cabGrad.addColorStop(0, '#4f2c1a');
  cabGrad.addColorStop(0.08, '#2b160d');
  cabGrad.addColorStop(0.5, '#190e09');
  cabGrad.addColorStop(0.92, '#2b160d');
  cabGrad.addColorStop(1, '#4f2c1a');
  ctx.fillStyle = cabGrad;
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Inner angled wood sidewalls (left & right cabinet cheeks rising from z=0 to z=34)
  ctx.save();
  // Left inner cabinet wall
  const lt0 = projectPoint(24, 215, 0);
  const lb0 = projectPoint(24, 855, 0);
  const lb1 = projectPoint(6, 855, 34);
  const lt1 = projectPoint(6, 200, 34);
  const lWallGrad = ctx.createLinearGradient(lt1.x, 0, lt0.x, 0);
  lWallGrad.addColorStop(0, '#5a321d');
  lWallGrad.addColorStop(0.6, '#2b170e');
  lWallGrad.addColorStop(1, '#120a07');
  ctx.fillStyle = lWallGrad;
  ctx.beginPath();
  ctx.moveTo(lt0.x, lt0.y);
  ctx.lineTo(lb0.x, lb0.y);
  ctx.lineTo(lb1.x, lb1.y);
  ctx.lineTo(lt1.x, lt1.y);
  ctx.closePath();
  ctx.fill();

  // Right inner cabinet wall
  const rt0 = projectPoint(556, 215, 0);
  const rb0 = projectPoint(556, 855, 0);
  const rb1 = projectPoint(574, 855, 34);
  const rt1 = projectPoint(574, 200, 34);
  const rWallGrad = ctx.createLinearGradient(rt0.x, 0, rt1.x, 0);
  rWallGrad.addColorStop(0, '#120a07');
  rWallGrad.addColorStop(0.4, '#2b170e');
  rWallGrad.addColorStop(1, '#5a321d');
  ctx.fillStyle = rWallGrad;
  ctx.beginPath();
  ctx.moveTo(rt0.x, rt0.y);
  ctx.lineTo(rb0.x, rb0.y);
  ctx.lineTo(rb1.x, rb1.y);
  ctx.lineTo(rt1.x, rt1.y);
  ctx.closePath();
  ctx.fill();

  // Gleaming metallic brass siderails with rivets along top bevel edges
  for (const [a, b] of [[lt1, lb1], [rt1, rb1]]) {
    ctx.strokeStyle = '#f3cb73';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    ctx.strokeStyle = '#6c4911';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    for (let i = 1; i <= 7; i++) {
      const t = i / 8;
      const rx = a.x + (b.x - a.x) * t;
      const ry = a.y + (b.y - a.y) * t;
      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 3. Clip inside the arched playfield bed and paint the full-coverage Solaris Orrery mural
  ctx.save();
  tracePlayfieldOutline(ctx, 0);
  ctx.clip();

  // Base rich royal-sapphire & warm celestial gold enamel backdrop
  const bedGrad = ctx.createRadialGradient(VIEW_WIDTH * 0.49, 390, 30, VIEW_WIDTH * 0.49, 430, 510);
  bedGrad.addColorStop(0, '#234a78');
  bedGrad.addColorStop(0.38, '#173256');
  bedGrad.addColorStop(0.76, '#10213b');
  bedGrad.addColorStop(1, '#091224');
  ctx.fillStyle = bedGrad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Warm overhead arcade incandescent GI pools (creates immediate physical warmth!)
  const giZones = [
    { x: 286, y: 248, r: 220, c0: 'rgba(251, 191, 36, 0.22)', c1: 'rgba(251, 191, 36, 0)' },
    { x: 270, y: 486, r: 230, c0: 'rgba(245, 158, 11, 0.24)', c1: 'rgba(180, 83, 9, 0)' },
    { x: 112, y: 318, r: 130, c0: 'rgba(251, 191, 36, 0.20)', c1: 'rgba(251, 191, 36, 0)' },
    { x: 460, y: 260, r: 145, c0: 'rgba(56, 189, 248, 0.22)', c1: 'rgba(56, 189, 248, 0)' },
    { x: 270, y: 715, r: 190, c0: 'rgba(253, 224, 71, 0.16)', c1: 'rgba(253, 224, 71, 0)' },
  ];
  for (const g of giZones) {
    const p = projectPoint(g.x, g.y, 0);
    const rad = g.r * p.scale;
    const rg = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, rad);
    rg.addColorStop(0, g.c0);
    rg.addColorStop(1, g.c1);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grand Art-Deco Sunburst & Crimson Enamel Rays radiating from Center Orrery (270, 486)
  const sunCx = 270;
  const sunCy = 486;
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const a0 = (Math.PI * 2 * i) / 24;
    const a1 = a0 + Math.PI / 24;
    const rIn = 84;
    const rOut = i % 2 === 0 ? 310 : 250;
    const pts = [
      [sunCx + Math.cos(a0) * rIn, sunCy + Math.sin(a0) * rIn],
      [sunCx + Math.cos(a0) * rOut, sunCy + Math.sin(a0) * rOut],
      [sunCx + Math.cos(a1) * rOut, sunCy + Math.sin(a1) * rOut],
      [sunCx + Math.cos(a1) * rIn, sunCy + Math.sin(a1) * rIn],
    ];
    drawProjectedPolygon(ctx, pts, 0);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(234, 179, 8, 0.13)' : 'rgba(190, 24, 93, 0.11)';
    ctx.fill();
  }
  ctx.restore();

  // Illustrated Planetary Orbit Sweeps & Zodiac Star Constellations
  ctx.save();
  for (const [r, alpha, width] of [
    [108, 0.45, 2.2],
    [148, 0.34, 1.8],
    [192, 0.28, 1.5],
    [244, 0.20, 1.3],
  ]) {
    drawProjectedArc(ctx, sunCx, sunCy, r, 0, Math.PI * 2, 0, 64);
    ctx.strokeStyle = `rgba(246, 206, 114, ${alpha})`;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  // Brass Degree Dial Ticks around the Astrolabe Ring
  ctx.strokeStyle = 'rgba(253, 224, 130, 0.42)';
  for (let i = 0; i < 72; i++) {
    const a = (Math.PI * 2 * i) / 72;
    const r0 = i % 6 === 0 ? 132 : 140;
    const r1 = 148;
    const p0 = projectPoint(sunCx + Math.cos(a) * r0, sunCy + Math.sin(a) * r0, 0);
    const p1 = projectPoint(sunCx + Math.cos(a) * r1, sunCy + Math.sin(a) * r1, 0);
    ctx.lineWidth = i % 6 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }

  // Golden compass rose points & star filigree around upper-mid playfield
  for (const [fx, fy, fr] of [[156, 354, 14], [380, 386, 13], [166, 560, 11], [374, 560, 11]]) {
    const fp = projectPoint(fx, fy, 0);
    const rad = fr * fp.scale;
    ctx.fillStyle = 'rgba(253, 230, 138, 0.36)';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (Math.PI * k) / 4;
      const rr = k % 2 === 0 ? rad : rad * 0.34;
      if (k === 0) ctx.moveTo(fp.x + Math.cos(a) * rr, fp.y + Math.sin(a) * rr);
      else ctx.lineTo(fp.x + Math.cos(a) * rr, fp.y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Golden constellation star lines & gleaming 4-point stars
  const constellations = [
    [[72, 168], [116, 128], [166, 146], [194, 114]],
    [[368, 126], [412, 142], [448, 118], [482, 152]],
    [[64, 524], [112, 502], [148, 536]],
    [[416, 514], [454, 492], [486, 530]],
  ];
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.24)';
  ctx.lineWidth = 1.1;
  for (const chain of constellations) {
    ctx.beginPath();
    chain.forEach(([x, y], idx) => {
      const p = projectPoint(x, y, 0);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    for (const [x, y] of chain) {
      const p = projectPoint(x, y, 0);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Recessed dark sapphire clockwork porthole housing at (270, 486) (live gears animate inside!)
  const portP = projectPoint(sunCx, sunCy, 0);
  const portR = 76 * portP.scale;
  const portGrad = ctx.createRadialGradient(portP.x, portP.y, 8, portP.x, portP.y, portR);
  portGrad.addColorStop(0, '#071222');
  portGrad.addColorStop(0.75, '#0b1930');
  portGrad.addColorStop(1, '#1d324f');
  ctx.fillStyle = portGrad;
  ctx.beginPath();
  ctx.arc(portP.x, portP.y, portR, 0, Math.PI * 2);
  ctx.fill();

  // Ornate brass riveted porthole bezel
  ctx.strokeStyle = '#e6b85c';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.strokeStyle = '#6c4911';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(portP.x, portP.y, portR + 3, 0, Math.PI * 2);
  ctx.stroke();

  // Lower Horological Vernier Arc above the flippers
  ctx.save();
  drawProjectedArc(ctx, 270, 744, 118, Math.PI * 1.16, Math.PI * 1.84, 0, 40);
  ctx.strokeStyle = 'rgba(246, 206, 114, 0.36)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawProjectedArc(ctx, 270, 744, 102, Math.PI * 1.2, Math.PI * 1.8, 0, 40);
  ctx.strokeStyle = 'rgba(246, 206, 114, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Recessed walnut shooter lane channel with brass launch yardstick markings
  drawProjectedPolygon(ctx, [
    [516, 198], [556, 198], [556, 822], [516, 822],
  ], 0);
  const shootGrad = ctx.createLinearGradient(projectPoint(516, 500).x, 0, projectPoint(556, 500).x, 0);
  shootGrad.addColorStop(0, '#160d09');
  shootGrad.addColorStop(0.5, '#251711');
  shootGrad.addColorStop(1, '#100906');
  ctx.fillStyle = shootGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(246, 206, 114, 0.35)';
  ctx.lineWidth = 1.4;
  for (let y = 260; y <= 740; y += 34) {
    const a = projectPoint(522, y, 0);
    const b = projectPoint(532, y, 0);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Painted Silk-Screen Enamel Ribbon Plaques positioned cleanly clear of posts, jewels, arrows & ramps
  drawPaintedPlaque(ctx, 84, 342, 'ECLIPSE', '#fbbf24', '#451a03', 62);
  drawPaintedPlaque(ctx, 166, 286, 'VAULT LOCK', '#34d399', '#052e16', 74);
  drawPaintedPlaque(ctx, 466, 336, 'COMET RAMP', '#38bdf8', '#082f49', 82);

  // Lower Mahogany & Crimson Lacquer Pinball Apron with Art-Deco Gold Wings
  ctx.save();
  drawProjectedPolygon(ctx, [
    [0, 728], [24, 728], [202, 850], [202, 868], [0, 868],
  ], 6);
  const apronL = ctx.createLinearGradient(0, 680, 320, 800);
  apronL.addColorStop(0, '#4c1d1b');
  apronL.addColorStop(0.5, '#2d1110');
  apronL.addColorStop(1, '#180a09');
  ctx.fillStyle = apronL;
  ctx.fill();
  ctx.strokeStyle = '#f3cb73';
  ctx.lineWidth = 3;
  ctx.stroke();

  drawProjectedPolygon(ctx, [
    [580, 728], [516, 728], [338, 850], [338, 868], [580, 868],
  ], 6);
  const apronR = ctx.createLinearGradient(860, 680, 520, 800);
  apronR.addColorStop(0, '#4c1d1b');
  apronR.addColorStop(0.5, '#2d1110');
  apronR.addColorStop(1, '#180a09');
  ctx.fillStyle = apronR;
  ctx.fill();
  ctx.strokeStyle = '#f3cb73';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Golden Art-Deco Wing Filigree on Aprons
  ctx.strokeStyle = 'rgba(246, 206, 114, 0.55)';
  ctx.lineWidth = 1.8;
  for (let i = 1; i <= 5; i++) {
    const a = i * 0.16;
    const p0 = projectPoint(36, 834, 6);
    const p1 = projectPoint(36 + Math.cos(-a) * 92, 834 + Math.sin(-a) * 92, 6);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    const q0 = projectPoint(504, 834, 6);
    const q1 = projectPoint(504 - Math.cos(-a) * 92, 834 + Math.sin(-a) * 92, 6);
    ctx.beginPath();
    ctx.moveTo(q0.x, q0.y);
    ctx.lineTo(q1.x, q1.y);
    ctx.stroke();
  }

  // Engraved Brass Apron Badges
  const badgeL = projectPoint(88, 814, 6);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SOLARIS ORRERY', badgeL.x, badgeL.y);
  const badgeR = projectPoint(448, 814, 6);
  ctx.fillText('NO. 7 OBSERVATORY', badgeR.x, badgeR.y);
  ctx.restore();

  // 4. 3D Extruded Static Metal Wall Guides & Lane Dividers (shadow at z=0, brass rail at z=12)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const seg of STATIC_WALLS) {
    if (seg.kind === 'apron') continue;
    const a0 = projectPoint(seg.x1, seg.y1, 0);
    const b0 = projectPoint(seg.x2, seg.y2, 0);
    const zH = seg.kind === 'lane-guide' ? 14 : seg.kind === 'inlane' ? 11 : 15;
    const a1 = projectPoint(seg.x1, seg.y1, zH);
    const b1 = projectPoint(seg.x2, seg.y2, zH);
    const thick = (seg.radius ?? 2.6) * 2.1 * ((a0.scale + b0.scale) * 0.5);

    // Extruded dark bronze side face
    ctx.fillStyle = '#301d0e';
    ctx.beginPath();
    ctx.moveTo(a0.x, a0.y);
    ctx.lineTo(b0.x, b0.y);
    ctx.lineTo(b1.x, b1.y);
    ctx.lineTo(a1.x, a1.y);
    ctx.closePath();
    ctx.fill();

    // Base shadow line
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.lineWidth = thick + 3;
    ctx.beginPath();
    ctx.moveTo(a0.x, a0.y + 2);
    ctx.lineTo(b0.x, b0.y + 2);
    ctx.stroke();

    // Raised polished gold/steel top rail
    ctx.strokeStyle = seg.kind === 'lane-guide' ? '#fde047' : seg.kind === 'inlane' ? '#e2e8f0' : '#eab354';
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.moveTo(a1.x, a1.y);
    ctx.lineTo(b1.x, b1.y);
    ctx.stroke();

    // Specular ridge
    ctx.strokeStyle = 'rgba(255, 252, 232, 0.72)';
    ctx.lineWidth = Math.max(1.2, thick * 0.28);
    ctx.beginPath();
    ctx.moveTo(a1.x, a1.y - 0.8);
    ctx.lineTo(b1.x, b1.y - 0.8);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Slingshot decorative plastics (bounded strictly by physical slingshot collision triangles)
  for (const s of SLINGSHOTS) {
    drawCornerPlastic(ctx, [[s.x1, s.y1], [s.x2, s.y2], [s.bx, s.by]], '#7c2d12', '#fbbf24');
  }

  ctx.restore(); // end playfield clip

  // 6. Outer metallic dome arch trim at z=16
  ctx.save();
  tracePlayfieldOutline(ctx, 16);
  ctx.strokeStyle = '#f3cb73';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  return canvas;
}

function drawPaintedPlaque(ctx, x, y, text, borderColor, fillColor, baseWidth = 90) {
  const p = projectPoint(x, y, 0);
  const w = baseWidth * p.scale;
  const h = 19 * p.scale;
  ctx.save();
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(p.x - w * 0.5, p.y - h * 0.5, w, h, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef9c3';
  ctx.font = `bold ${Math.round(9.5 * p.scale)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, p.x, p.y + 0.5);
  ctx.restore();
}

function drawCornerPlastic(ctx, pts, fill, stroke) {
  ctx.save();
  drawProjectedPolygon(ctx, pts, 14);
  ctx.fillStyle = fill;
  ctx.globalAlpha = 0.78;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
