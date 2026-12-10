/**
 * Chrono-Brass: Solaris Orrery 3D — Dynamic Lighting, Insert Matrix & Particle VFX
 * Manages:
 *   - Studio GI lights + directional shadow caster (making Sky-Ramp balls cast real 3D shadows!)
 *   - Dynamic PointLight pool (Ruby/Amber/Emerald bumpers, Orrery sun core, action burst light)
 *   - 30+ Backlit Physical Playfield Insert Lenses showing exact live game state
 *   - Glowing 3D Ball Speed Comet Trails & Impact Spark Bursts + Expanding Shock Rings
 *   - Multiball chromatic light show & cabinet micro-shake impulse system
 */

import * as THREE from 'three';
import { createInsertGlyphTexture } from './playfield-textures.js';

export class LightingVfxSystem {
  constructor(scene, root, geometry) {
    this.scene = scene;
    this.root = root;
    this.geo = geometry;

    this.insertMeshes = new Map();
    this.sparks = [];
    this.rings = [];
    this.trailPool = [];
    this.shakeAmp = 0;
    this.shakeX = 0;
    this.shakeY = 0;

    this._setupLights();
    this._buildInsertMatrix();
    this._initVfxPools();
  }

  _setupLights() {
    // Rich warm/cool ambient foundation so Art-Deco playfield art glows vividly in full clarity
    const hemi = new THREE.HemisphereLight(0xaad8ff, 0x3b2416, 1.05);
    this.scene.add(hemi);

    // Overhead studio key light casting real crisp shadows from elevated Sky-Ramps & steel balls!
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.75);
    keyLight.position.set(5.5, 22.0, 9.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 48;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 13;
    keyLight.shadow.camera.top = 17;
    keyLight.shadow.camera.bottom = -17;
    keyLight.shadow.bias = -0.0008;
    this.scene.add(keyLight);

    // Cool observatory cyan rim light catching brass edges & translucent glass ramps
    const rimLight = new THREE.DirectionalLight(0x52c8ff, 0.85);
    rimLight.position.set(-10.0, 11.0, -12.0);
    this.scene.add(rimLight);

    // 3 Dynamic Jewel Pop Bumper PointLights (illuminate surrounding deck on every hit!)
    this.bumperLights = this.geo.bumpers.map((bm) => {
      const pl = new THREE.PointLight(bm.color, 4.5, 9.5, 1.6);
      pl.position.set(bm.x, 1.85, bm.z);
      this.root.add(pl);
      return pl;
    });

    // Central Spinning Orrery golden sun PointLight
    const oc = this.geo.lockScoop.orreryCenter;
    this.orreryLight = new THREE.PointLight(0xffb845, 7.5, 13.0, 1.4);
    this.orreryLight.position.set(oc.x, oc.y + 0.4, oc.z);
    this.root.add(this.orreryLight);

    // Lower flipper/drain warm spotlight ensuring crisp flipper & drain visibility
    this.flipperLight = new THREE.PointLight(0xffe0a6, 5.2, 13.5, 1.5);
    this.flipperLight.position.set(0.0, 5.5, 9.2);
    this.root.add(this.flipperLight);

    // Dynamic transient impact flash light (snaps to hit location on slingshot, lock, ramp, target)
    this.impactLight = new THREE.PointLight(0xffffff, 0, 12.0, 1.5);
    this.impactLight.position.set(0, 2.2, 0);
    this.root.add(this.impactLight);
    this.impactLightIntensity = 0;
  }

  _buildInsertMatrix() {
    // Soft radial LED bloom texture so lit inserts emit smooth subsurface glow instead of hard discs
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 64;
    glowCanvas.height = 64;
    const gctx = glowCanvas.getContext('2d');
    const rg = gctx.createRadialGradient(32, 32, 4, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,255,255,0.95)');
    rg.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    gctx.fillStyle = rg;
    gctx.fillRect(0, 0, 64, 64);
    const softGlowTex = new THREE.CanvasTexture(glowCanvas);

    for (const ins of this.geo.inserts) {
      const tex = createInsertGlyphTexture(ins.label, ins.shape, ins.color);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const size = ins.radius * 2.1;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
      mesh.rotation.x = -Math.PI / 2;
      if (ins.angle) mesh.rotation.z = -ins.angle;
      mesh.position.set(ins.x, 0.045, ins.z);
      mesh.renderOrder = 3;
      this.root.add(mesh);

      // Silky radial additive LED bloom halo around lit inserts
      const haloMat = new THREE.MeshBasicMaterial({
        map: softGlowTex,
        color: ins.color,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(ins.radius * 3.8, ins.radius * 3.8), haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(ins.x, 0.036, ins.z);
      halo.renderOrder = 2;
      this.root.add(halo);

      this.insertMeshes.set(ins.id, { def: ins, mat, haloMat, level: 0 });
    }
  }

  _initVfxPools() {
    // Reusable spark cubes (additive glowing embers)
    const sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.sparks.push({ mesh, mat, active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.5 });
    }

    // Expanding shockwave rings on bumper / lock / drop hits
    const ringGeo = new THREE.RingGeometry(0.42, 0.58, 24);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.rings.push({ mesh, mat, active: false, life: 0, maxLife: 0.35, maxScale: 3.0 });
    }

    // Glowing ball velocity trail spheres (supports up to 3-ball Multiball seamlessly)
    const trailGeo = new THREE.SphereGeometry(0.30, 10, 8);
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffc857,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(trailGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.trailPool.push({ mesh, mat });
    }
  }

  spawnBurst(x, y, z, colorHex, count = 12, speed = 8.5, withRing = true) {
    let spawned = 0;
    for (const s of this.sparks) {
      if (s.active) continue;
      s.active = true;
      s.x = x;
      s.y = y + 0.25;
      s.z = z;
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.75);
      s.vx = Math.cos(ang) * spd;
      s.vy = 2.5 + Math.random() * 6.5;
      s.vz = Math.sin(ang) * spd;
      s.maxLife = 0.28 + Math.random() * 0.30;
      s.life = s.maxLife;
      s.mat.color.setHex(colorHex);
      s.mat.opacity = 1;
      s.mesh.visible = true;
      s.mesh.position.set(s.x, s.y, s.z);
      if (++spawned >= count) break;
    }

    if (withRing) {
      for (const r of this.rings) {
        if (r.active) continue;
        r.active = true;
        r.maxLife = 0.28;
        r.life = r.maxLife;
        r.maxScale = 1.45;
        r.mat.color.setHex(colorHex);
        r.mat.opacity = 0.58;
        r.mesh.position.set(x, y + 0.08, z);
        r.mesh.scale.setScalar(0.45);
        r.mesh.visible = true;
        break;
      }
    }

    this.impactLight.position.set(x, y + 2.2, z);
    this.impactLight.color.setHex(colorHex);
    this.impactLightIntensity = withRing ? 6.5 : 3.2;
  }

  addShake(amount) {
    this.shakeAmp = Math.min(0.42, this.shakeAmp + amount);
  }

  _setInsertState(id, intensity) {
    const item = this.insertMeshes.get(id);
    if (!item) return;
    item.level = intensity;
    // Unlit stained-glass inserts keep crisp legible brightness (top S-O-L always readable!)
    const bright = 0.56 + intensity * 0.44;
    item.mat.color.setRGB(bright, bright, bright);
    item.mat.opacity = 0.84 + intensity * 0.16;
    item.haloMat.opacity = intensity > 0.3 ? (intensity - 0.2) * 0.68 : 0.05;
  }

  update(dt, time, physics, rules) {
    const isLightShow = rules.multiballActive || rules.lightShowTimer > 0;

    // 1. Update Bumper PointLights
    for (let i = 0; i < this.bumperLights.length; i++) {
      const f = physics.bumperFlash[i];
      const showWave = isLightShow ? 2.8 * (0.5 + 0.5 * Math.sin(time * 11 + i * 2.1)) : 0;
      this.bumperLights[i].intensity = 4.2 + f * 15.0 + showWave;
    }

    // 2. Update Orrery & Impact Flash lights
    this.orreryLight.intensity = rules.multiballActive
      ? 10.5 + 3.5 * Math.sin(time * 9)
      : 7.2 + 1.4 * Math.sin(time * 3.2);
    if (rules.multiballActive) {
      this.orreryLight.color.setHSL((time * 0.25) % 1, 0.85, 0.62);
    } else {
      this.orreryLight.color.setHex(0xffb845);
    }

    if (this.impactLightIntensity > 0.05) {
      this.impactLightIntensity *= Math.exp(-dt * 9.5);
      this.impactLight.intensity = this.impactLightIntensity;
    } else {
      this.impactLight.intensity = 0;
    }

    // 3. Drive every Playfield Insert Light strictly from live RulesEngine state!
    const mult = rules.multiplier;
    this._setInsertState('mult-2x', mult >= 2 ? 1 : 0.12);
    this._setInsertState('mult-4x', mult >= 4 ? 1 : 0.10);
    this._setInsertState('mult-6x', mult >= 6 ? 1 : 0.10);
    this._setInsertState('mult-8x', mult >= 8 ? 1 : 0.10);

    for (let i = 0; i < 7; i++) {
      const show = isLightShow ? 0.5 + 0.5 * Math.sin(time * 10 - i * 0.7) : 0;
      this._setInsertState(`sol-${i}`, rules.solarisLit[i] ? 1.0 : Math.max(0.14, show));
    }

    // Chasing directional chevron arrows leading eyes cleanly into both Sky-Ramps!
    const chaseSpeed = rules.multiballActive ? 9.5 : 4.2;
    for (let i = 0; i < 3; i++) {
      const waveL = 0.25 + 0.75 * Math.max(0, Math.sin(time * chaseSpeed - i * 1.15));
      const waveR = 0.25 + 0.75 * Math.max(0, Math.sin(time * chaseSpeed - i * 1.15 + 1.5));
      this._setInsertState(`l-arrow-${i}`, waveL);
      this._setInsertState(`r-arrow-${i}`, waveR);
    }

    // Lock scoop & lock progress orbs
    const lockBlink = rules.lockLit ? 0.45 + 0.55 * Math.sin(time * 7.5) : 0.15;
    this._setInsertState('lock-arrow', rules.multiballActive ? 1.0 : lockBlink);
    this._setInsertState('lock-1', rules.lockedBalls >= 1 || rules.multiballActive ? 1.0 : 0.15);
    this._setInsertState('lock-2', rules.lockedBalls >= 2 || rules.multiballActive ? 1.0 : 0.15);

    // Ball Save, Kickback, Surge indicators
    const saveState = rules.ballSaveTimer > 0
      ? (rules.ballSaveTimer < 3.5 ? (Math.sin(time * 18) > 0 ? 1 : 0.2) : 0.85 + 0.15 * Math.sin(time * 7))
      : 0.14;
    this._setInsertState('ball-save', saveState);
    this._setInsertState('kickback-lit', rules.kickbackLit ? 0.8 + 0.2 * Math.sin(time * 5) : 0.12);
    this._setInsertState('surge-lit', rules.surgeActive ? 0.7 + 0.3 * Math.sin(time * 12) : 0.18);

    // Top S-O-L rollovers (Skill Shot lane pulses brightly before first playfield hit!)
    const topIds = ['top-S', 'top-O', 'top-L'];
    for (let i = 0; i < 3; i++) {
      const isSkill = rules.skillShotActive && rules.skillShotLane === i;
      const val = rules.topLanes[i] ? 1.0 : isSkill ? 0.55 + 0.45 * Math.sin(time * 12) : 0.18;
      this._setInsertState(topIds[i], val);
    }

    // 4 Drop Target status jewels
    for (let i = 0; i < 4; i++) {
      this._setInsertState(`drop-lit-${i}`, rules.dropsCleared[i] ? 1.0 : 0.28);
    }

    // 4. Update impact sparks
    for (const s of this.sparks) {
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      s.vy -= 18.0 * dt;
      s.x += s.vx * dt;
      s.y = Math.max(0.08, s.y + s.vy * dt);
      s.z += s.vz * dt;
      const frac = s.life / s.maxLife;
      s.mesh.position.set(s.x, s.y, s.z);
      s.mesh.scale.setScalar(0.5 + frac * 0.9);
      s.mesh.rotation.x += dt * 10;
      s.mesh.rotation.y += dt * 12;
      s.mat.opacity = frac;
    }

    // 5. Update expanding shockwave rings
    for (const r of this.rings) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      r.mesh.scale.setScalar(0.45 + prog * r.maxScale);
      r.mat.opacity = (1 - prog) * 0.58;
    }

    // 6. Update glowing 3D Ball Speed Comet Trails
    let idx = 0;
    for (const b of physics.balls) {
      if (b.captured || b.inShooter) continue;
      const spd = Math.hypot(b.vx, b.vz);
      if (spd < 5.0 && !b.ramp) continue;
      const len = b.trail.length;
      for (let i = 0; i < len - 1 && idx < this.trailPool.length; i += 2) {
        const pt = b.trail[i];
        const frac = (i + 1) / len;
        const item = this.trailPool[idx++];
        item.mesh.visible = true;
        item.mesh.position.set(pt.x, pt.y, pt.z);
        item.mesh.scale.setScalar(0.28 + frac * 0.68);
        item.mat.color.setHex(pt.onRamp ? 0x38e8ff : rules.multiballActive ? 0xff70a6 : 0xffc857);
        item.mat.opacity = frac * (pt.onRamp ? 0.62 : 0.42);
      }
    }
    while (idx < this.trailPool.length) {
      this.trailPool[idx++].mesh.visible = false;
    }

    // 7. Decay micro camera shake
    if (this.shakeAmp > 0.002) {
      this.shakeAmp *= Math.exp(-dt * 16);
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeAmp;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shakeAmp;
    } else {
      this.shakeAmp = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  getShakeOffset() {
    return { x: this.shakeX, y: this.shakeY };
  }
}
