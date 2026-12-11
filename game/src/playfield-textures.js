// Chrono-Brass: Solaris Orrery 3D — Procedural High-Res PBR CanvasTexture Factory

import * as THREE from 'three';

const PF_W = 1024;
const PF_H = 1856;

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

export function createPlayfieldTextures(geometry) {
  const D = geometry.dims;
  const minX = D.playfieldMinX;
  const maxX = D.shooterMaxX;
  const minZ = D.topZ;
  const maxZ = D.bottomZ;
  const toC = (x, z) => ({ cx: ((x - minX) / (maxX - minX)) * PF_W, cy: ((z - minZ) / (maxZ - minZ)) * PF_H });
  const sx = PF_W / (maxX - minX);

  const { canvas: colorCanvas, ctx } = makeCanvas(PF_W, PF_H);

  // Rich Midnight Cobalt & Royal Observatory radial base
  const bg = ctx.createRadialGradient(PF_W * 0.45, PF_H * 0.44, 40, PF_W * 0.46, PF_H * 0.48, PF_H * 0.68);
  bg.addColorStop(0.0, '#224586');
  bg.addColorStop(0.35, '#162f62');
  bg.addColorStop(0.72, '#0d1d40');
  bg.addColorStop(1.0, '#081128');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PF_W, PF_H);

  // Radiant golden celestial sunburst behind central astrolabe
  const sc = toC(0.0, 0.25);
  const sunGlow = ctx.createRadialGradient(sc.cx, sc.cy, 20, sc.cx, sc.cy, 440);
  sunGlow.addColorStop(0.0, 'rgba(255, 208, 96, 0.46)');
  sunGlow.addColorStop(0.38, 'rgba(235, 152, 48, 0.22)');
  sunGlow.addColorStop(0.76, 'rgba(56, 195, 245, 0.09)');
  sunGlow.addColorStop(1.0, 'rgba(10, 20, 48, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, PF_W, PF_H);

  // Art-Deco Radial Sunburst Rays spanning entire playfield
  ctx.save();
  ctx.translate(sc.cx, sc.cy);
  for (let i = 0; i < 36; i++) {
    const a0 = (i / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 1280, a0, a0 + 0.072);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 110, 0.075)' : 'rgba(56, 226, 255, 0.04)';
    ctx.fill();
  }
  ctx.restore();

  // Procedural Starfield & Golden Constellation Polylines
  let seed = 13379;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const stars = [];
  for (let i = 0; i < 230; i++) {
    const x = rand() * PF_W;
    const y = rand() * PF_H;
    const r = 1.0 + rand() * 2.2;
    stars.push({ x, y });
    ctx.fillStyle = rand() > 0.35 ? 'rgba(255, 240, 196, 0.78)' : 'rgba(130, 232, 255, 0.70)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(244, 198, 108, 0.17)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < stars.length - 1; i += 3) {
    const a = stars[i];
    const b = stars[i + 1];
    if (Math.hypot(a.x - b.x, a.y - b.y) < 165) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  // Grand Central Horological Astrolabe, Degree Ticks & Under-Glass Clockwork Gears
  ctx.save();
  ctx.translate(sc.cx, sc.cy);
  const ringRadii = [118, 178, 252, 318, 392];
  ringRadii.forEach((r, i) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(248, 204, 114, 0.62)' : 'rgba(64, 220, 255, 0.38)';
    ctx.lineWidth = i === 2 ? 4.5 : 2.4;
    ctx.stroke();
    if (i === 1 || i === 3) {
      const ticks = i === 1 ? 48 : 72;
      ctx.strokeStyle = 'rgba(255, 220, 134, 0.48)';
      ctx.lineWidth = 1.6;
      for (let t = 0; t < ticks; t++) {
        const ang = (t / ticks) * Math.PI * 2;
        const inner = r - (t % 6 === 0 ? 15 : 6);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
        ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        ctx.stroke();
      }
    }
  });

  const drawGear = (gx, gy, gr, teeth, color) => {
    ctx.save();
    ctx.translate(gx, gy);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const ang = (i / (teeth * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? gr : gr * 0.88;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, gr * 0.52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  drawGear(-175, -285, 90, 16, 'rgba(248, 198, 102, 0.32)');
  drawGear(195, -240, 110, 20, 'rgba(248, 198, 102, 0.28)');
  drawGear(-205, 255, 76, 14, 'rgba(64, 220, 255, 0.25)');
  drawGear(215, 255, 76, 14, 'rgba(255, 168, 65, 0.25)');

  ctx.fillStyle = 'rgba(255, 228, 152, 0.90)';
  ctx.font = '700 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SOLARIS ORRERY', 0, 148);
  ctx.fillStyle = 'rgba(130, 232, 255, 0.78)';
  ctx.font = '700 17px "Trebuchet MS", sans-serif';
  ctx.fillText('CHRONO-BRASS OBSERVATORY', 0, 178);
  ctx.restore();

  // Crisp Art-Deco Shot Callout Banners (positioned cleanly forward of brass arch posts!)
  const drawBanner = (x, z, text, accent, rot = 0, w = 148) => {
    const p = toC(x, z);
    ctx.save();
    ctx.translate(p.cx, p.cy);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(8, 18, 42, 0.90)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -16, w, 32, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff6df';
    ctx.font = '800 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 1);
    ctx.restore();
  };
  drawBanner(-4.35, -3.45, 'ECLIPSE RAMP', '#38e2ff', -0.14, 146);
  drawBanner(4.22, -3.42, 'SOLSTICE RAMP', '#ffa62b', 0.14, 148);
  drawBanner(-1.95, -3.50, 'ORRERY LOCK', '#18f0c0', -0.04, 136);
  drawBanner(0.0, 4.75, 'MULTIPLIER', '#ffd166', 0, 142);

  // Subtle dark velvet calm backdrop behind the Spinning 3D Brass Orrery so gold rings & steel balls pop!
  const oc = toC(geometry.lockScoop.orreryCenter.x, geometry.lockScoop.orreryCenter.z);
  const orrCalm = ctx.createRadialGradient(oc.cx, oc.cy, 20, oc.cx, oc.cy, 195);
  orrCalm.addColorStop(0.0, 'rgba(6, 11, 24, 0.72)');
  orrCalm.addColorStop(0.62, 'rgba(7, 14, 30, 0.42)');
  orrCalm.addColorStop(1.0, 'rgba(7, 14, 30, 0.0)');
  ctx.fillStyle = orrCalm;
  ctx.beginPath();
  ctx.arc(oc.cx, oc.cy, 195, 0, Math.PI * 2);
  ctx.fill();

  // Illuminated Halos under the 3 Faceted Jewel Pop Bumpers
  for (const bm of geometry.bumpers) {
    const p = toC(bm.x, bm.z);
    const hex = `#${bm.color.toString(16).padStart(6, '0')}`;
    const g = ctx.createRadialGradient(p.cx, p.cy, 20, p.cx, p.cy, bm.radius * sx * 1.95);
    g.addColorStop(0, `${hex}77`);
    g.addColorStop(0.55, `${hex}28`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.cx, p.cy, bm.radius * sx * 1.95, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shooter Lane Graduations + Inlane/Outlane Stripes
  const shL = toC(D.shooterMinX, -7.2);
  const shR = toC(D.shooterMaxX, 12.2);
  ctx.fillStyle = '#162444';
  ctx.fillRect(shL.cx, shL.cy, shR.cx - shL.cx, shR.cy - shL.cy);
  ctx.strokeStyle = 'rgba(248, 206, 112, 0.58)';
  ctx.lineWidth = 2.5;
  for (let z = 6.5; z <= 11.4; z += 0.55) {
    const a = toC(D.shooterMinX + 0.14, z);
    const b = toC(D.shooterMaxX - 0.14, z);
    ctx.beginPath();
    ctx.moveTo(a.cx, a.cy);
    ctx.lineTo(b.cx, b.cy);
    ctx.stroke();
  }

  // Lower Drain Warning Glow & Crimson Chevrons
  const dc = toC(0, 11.15);
  const dg = ctx.createRadialGradient(dc.cx, dc.cy + 36, 10, dc.cx, dc.cy + 36, 215);
  dg.addColorStop(0, 'rgba(255, 48, 76, 0.62)');
  dg.addColorStop(0.55, 'rgba(145, 20, 42, 0.34)');
  dg.addColorStop(1, 'rgba(8, 12, 26, 0)');
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.arc(dc.cx, dc.cy + 36, 215, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 3; i++) {
    const p = toC(0, 10.6 + i * 0.55);
    ctx.strokeStyle = `rgba(255, 108, 126, ${0.85 - i * 0.18})`;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(p.cx - 48, p.cy - 14);
    ctx.lineTo(p.cx, p.cy + 15);
    ctx.lineTo(p.cx + 48, p.cy - 14);
    ctx.stroke();
  }

  // Gold bezel sockets around inserts (actual glowing glass lenses sit directly over them in lighting-vfx.js!)
  for (const ins of geometry.inserts) {
    const p = toC(ins.x, ins.z);
    const rx = ins.radius * sx * 1.04;
    ctx.save();
    ctx.translate(p.cx, p.cy);
    ctx.strokeStyle = 'rgba(248, 212, 128, 0.78)';
    ctx.lineWidth = 4;
    if (ins.shape === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -rx); ctx.lineTo(rx, 0); ctx.lineTo(0, rx); ctx.lineTo(-rx, 0);
      ctx.closePath();
      ctx.stroke();
    } else if (ins.shape === 'arrow') {
      ctx.rotate(ins.angle || 0);
      ctx.beginPath();
      ctx.moveTo(0, -rx * 1.15); ctx.lineTo(rx * 0.82, rx * 0.78); ctx.lineTo(0, rx * 0.34); ctx.lineTo(-rx * 0.82, rx * 0.78);
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Varied clearcoat roughness map: waxed glossy deck (#242424) with matte velvet zone beneath the Orrery (#6c6c6c)
  const { canvas: roughCanvas, ctx: rctx } = makeCanvas(256, 512);
  rctx.fillStyle = '#262626';
  rctx.fillRect(0, 0, 256, 512);
  const rOrr = rctx.createRadialGradient(oc.cx * 0.25, oc.cy * (512 / PF_H), 6, oc.cx * 0.25, oc.cy * (512 / PF_H), 56);
  rOrr.addColorStop(0, '#727272');
  rOrr.addColorStop(1, 'rgba(38,38,38,0)');
  rctx.fillStyle = rOrr;
  rctx.fillRect(0, 0, 256, 512);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  return { colorMap, roughnessMap };
}

export function createWalnutWoodTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, '#32190d');
  g.addColorStop(0.5, '#4c2816');
  g.addColorStop(1, '#2a140a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 84; i++) {
    const x = (i / 84) * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(20, 9, 4, 0.38)' : 'rgba(128, 72, 36, 0.16)';
    ctx.lineWidth = 2 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 64) ctx.lineTo(x + Math.sin(y * 0.02 + i * 0.65) * 8, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(232, 184, 92, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 476);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createBrushedBrassTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#d8aa4c');
  g.addColorStop(0.45, '#f7db8e');
  g.addColorStop(0.75, '#b8832c');
  g.addColorStop(1, '#eac066');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(60,38,10,0.08)';
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createBackglassTexture() {
  const { canvas, ctx } = makeCanvas(1024, 420);
  const bg = ctx.createRadialGradient(512, 240, 30, 512, 240, 520);
  bg.addColorStop(0, '#ffe088');
  bg.addColorStop(0.28, '#e07228');
  bg.addColorStop(0.62, '#1d3268');
  bg.addColorStop(1, '#091129');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 420);
  ctx.save();
  ctx.translate(512, 270);
  for (let i = 0; i < 28; i++) {
    const a0 = (i / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 580, a0, a0 + 0.11);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 130, 0.28)' : 'rgba(56, 226, 255, 0.15)';
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = '#f2c56b';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 392);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates vivid stained-glass jewel Playfield Insert lenses with crisp backlit glyphs
 * so every target, multiplier chevron, SOLARIS orb & ramp arrow pops unmistakably!
 */
export function createInsertGlyphTexture(label, shape, hexColor) {
  const { canvas, ctx } = makeCanvas(128, 128);
  const col = `#${hexColor.toString(16).padStart(6, '0')}`;

  ctx.save();
  ctx.translate(64, 64);
  const g = ctx.createRadialGradient(0, -6, 6, 0, 0, 58);
  g.addColorStop(0.0, '#ffffff');
  g.addColorStop(0.36, col);
  g.addColorStop(0.84, col);
  g.addColorStop(1.0, '#1c140e');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#fff2c4';
  ctx.lineWidth = 5;

  if (shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -56); ctx.lineTo(56, 0); ctx.lineTo(0, 56); ctx.lineTo(-56, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'arrow') {
    ctx.beginPath();
    ctx.moveTo(0, -56); ctx.lineTo(44, 42); ctx.lineTo(0, 18); ctx.lineTo(-44, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (label) {
    ctx.font = label.length > 2 ? '900 25px "Trebuchet MS", sans-serif' : '900 46px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(10, 12, 24, 0.92)';
    ctx.strokeText(label, 0, shape === 'arrow' ? 8 : 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, 0, shape === 'arrow' ? 8 : 3);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createApronPlaqueTexture() {
  const { canvas, ctx } = makeCanvas(512, 128);
  ctx.fillStyle = '#14203c';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f2c86c';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffe092';
  ctx.font = '700 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHRONO-BRASS · SOLARIS', 256, 48);
  ctx.fillStyle = '#72e6ff';
  ctx.font = '700 18px "Trebuchet MS", sans-serif';
  ctx.fillText('600HZ WIDEBODY ORRERY EDITION', 256, 88);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a bright, smooth silver-and-champagne studio dome environment map
 * so mirror-chrome steel pinballs gleam like real polished stainless steel!
 */
export function createDropTargetTexture(numeral, hexColor) {
  const { canvas, ctx } = makeCanvas(128, 128);
  const col = `#${hexColor.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = '#f8eed4';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = col;
  ctx.fillRect(0, 0, 128, 34);
  ctx.strokeStyle = '#c89228';
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.fillStyle = '#141d35';
  ctx.font = '900 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numeral, 64, 82);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSlingshotTexture(side) {
  const { canvas, ctx } = makeCanvas(256, 256);
  const isLeft = side === 'left';
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, isLeft ? '#0b3a66' : '#6e2806');
  g.addColorStop(0.55, isLeft ? '#157ab8' : '#c8600e');
  g.addColorStop(1, isLeft ? '#072240' : '#4a1804');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Crisp Art-Deco gilded chevrons & sunburst stripes so slingshots read as detailed screen-printed plastics
  ctx.strokeStyle = 'rgba(255, 224, 140, 0.82)';
  ctx.lineWidth = 5;
  for (let i = -2; i < 10; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 36, 0);
    ctx.lineTo(i * 36 + 110, 256);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffd778';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.32, 0.32);
  return tex;
}

export function createStudioEnvMap(renderer) {
  const { canvas, ctx } = makeCanvas(512, 256);
  // Crisp high-contrast silver-chrome studio dome: bright top sky, narrow dark metallic horizon band, silver lower bounce!
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.0, '#f4f8ff');
  bg.addColorStop(0.26, '#9cb6dc');
  bg.addColorStop(0.44, '#101a34');
  bg.addColorStop(0.52, '#ffe09c');
  bg.addColorStop(0.68, '#536c96');
  bg.addColorStop(1.0, '#223150');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  // Sharp asymmetric studio softboxes for liquid-chrome pinball pop + burnished brass luster
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(46, 20, 152, 46);
  ctx.fillStyle = '#d4f6ff';
  ctx.fillRect(348, 34, 108, 28);
  ctx.fillStyle = '#ffe9ac';
  ctx.fillRect(184, 126, 134, 18);

  const keyOrb = ctx.createRadialGradient(122, 44, 6, 122, 44, 76);
  keyOrb.addColorStop(0, 'rgba(255,255,255,1)');
  keyOrb.addColorStop(0.55, 'rgba(232,246,255,0.68)');
  keyOrb.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = keyOrb;
  ctx.beginPath();
  ctx.arc(122, 44, 76, 0, Math.PI * 2);
  ctx.fill();

  const equirect = new THREE.CanvasTexture(canvas);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromEquirectangular(equirect).texture;
  equirect.dispose();
  pmrem.dispose();
  return envTex;
}
