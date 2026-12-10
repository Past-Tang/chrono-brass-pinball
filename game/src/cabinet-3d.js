/**
 * Chrono-Brass: Solaris Orrery 3D — Full-Frame Three.js Widebody Pinball Cabinet
 * Renders walnut & brushed-brass widebody cabinet, full-coverage celestial playfield,
 * spinning 3D Brass Orrery toy, twin elevated illuminated glass Sky-Ramps with LED ribs,
 * 3 faceted jewel Pop Bumpers, 4 retracting Drop Targets, Lock Scoop, 3 Flippers, Plunger & Drain.
 */

import * as THREE from 'three';
import {
  createApronPlaqueTexture,
  createBackglassTexture,
  createBrushedBrassTexture,
  createDropTargetTexture,
  createPlayfieldTextures,
  createStudioEnvMap,
  createWalnutWoodTexture,
} from './playfield-textures.js';

export class PinballCabinet3D {
  constructor(canvas, geometry) {
    this.canvas = canvas;
    this.geo = geometry;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x09080f);
    this.scene.fog = new THREE.FogExp2(0x09080f, 0.011);
    this.envMap = createStudioEnvMap(this.renderer);
    this.scene.environment = this.envMap;

    // Tight full-frame widebody framing: top ramp arches, S-O-L, Drain & Helical Brass Spring all cleanly in frame!
    this.baseCamPos = new THREE.Vector3(0.68, 17.6, 24.4);
    this.baseLookAt = new THREE.Vector3(0.68, -0.40, 0.58);
    this.camera = new THREE.PerspectiveCamera(35.8, 16 / 10, 0.5, 140);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.baseLookAt);

    this.root = new THREE.Group();
    this.scene.add(this.root);

    const pfTex = createPlayfieldTextures(geometry);
    const walnutTex = createWalnutWoodTexture();
    const brassTex = createBrushedBrassTexture();
    const backglassTex = createBackglassTexture();
    const apronTex = createApronPlaqueTexture();

    this.materials = {
      playfield: new THREE.MeshStandardMaterial({ map: pfTex.colorMap, roughnessMap: pfTex.roughnessMap, roughness: 0.22, metalness: 0.14 }),
      walnut: new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.36, metalness: 0.08 }),
      brass: new THREE.MeshStandardMaterial({ map: brassTex, color: 0xf6cf74, roughness: 0.22, metalness: 0.88 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: 0.07, metalness: 0.96 }),
      steelBall: new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        emissive: 0x3a4c6e,
        emissiveIntensity: 0.24,
        roughness: 0.05,
        metalness: 0.94,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.75,
      }),
      backglass: new THREE.MeshStandardMaterial({ map: backglassTex, emissiveMap: backglassTex, emissive: 0xffd280, emissiveIntensity: 0.98, roughness: 0.2 }),
      apronPlaque: new THREE.MeshStandardMaterial({ map: apronTex, roughness: 0.26, metalness: 0.42 }),
      rubberCream: new THREE.MeshStandardMaterial({ color: 0xfbf3df, roughness: 0.40, metalness: 0.05 }),
      rubberCrimson: new THREE.MeshStandardMaterial({ color: 0xe0284f, roughness: 0.34, metalness: 0.08 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: 0x162038, roughness: 0.38, metalness: 0.72 }),
    };

    this.ballMeshes = new Map();
    this.flipperMeshes = [];
    this.bumperVisuals = [];
    this.slingVisuals = [];
    this.dropVisuals = [];
    this.rampLedStrips = [];
    this.orreryPlanets = [];
    this.orreryRings = [];

    this._buildCabinetAndSurround();
    this._buildPlayfieldAndWalls();
    this._buildJewelPopBumpers();
    this._buildSpinningOrreryToy();
    this._buildElevatedSkyRamps();
    this._buildDropTargetsAndScoop();
    this._buildSlingshotsAndSpinner();
    this._buildFlippers();
    this._buildPlungerAndDrain();

    this.resize(canvas.clientWidth || 1280, canvas.clientHeight || 800);
  }

  _addMesh(geo, mat, x, y, z, shadow = false, parent = this.root) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (shadow) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    parent.add(m);
    return m;
  }

  _buildCabinetAndSurround() {
    const D = this.geo.dims;
    const minX = D.playfieldMinX;
    const maxX = D.shooterMaxX;
    const cx = (minX + maxX) * 0.5;
    const fullW = maxX - minX;
    const fullL = D.bottomZ - D.topZ;
    const sideThick = 1.05;

    // Deep warm-mahogany observatory parlor surround framing the widebody cabinet
    const floor = this._addMesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: 0x0c080c, roughness: 0.72, metalness: 0.18 }), 0.7, -2.5, 0);
    floor.rotation.x = -Math.PI / 2;
    const darkWalnut = new THREE.MeshStandardMaterial({ map: this.materials.walnut.map, color: 0x5c3a28, roughness: 0.55, metalness: 0.08 });
    for (const side of [-1, 1]) {
      this._addMesh(new THREE.BoxGeometry(7.2, 0.35, 31), darkWalnut, side < 0 ? -11.6 : 13.0, -1.8, 0.2);
      this._addMesh(new THREE.BoxGeometry(0.14, 0.42, 31.2), this.materials.brass, side < 0 ? -8.02 : 9.42, -1.72, 0.2);
      this._addMesh(new THREE.BoxGeometry(0.10, 0.10, 24), new THREE.MeshBasicMaterial({ color: side < 0 ? 0x2a88c8 : 0xd48b28 }), side < 0 ? -8.25 : 9.65, -1.0, -0.5);
    }

    // Walnut widebody side bolsters + brushed brass crown rails + corner finials
    for (const sx of [minX - sideThick * 0.5, maxX + sideThick * 0.5]) {
      this._addMesh(new THREE.BoxGeometry(sideThick, 2.65, fullL + 2.4), this.materials.walnut, sx, 0.55, 0.2, true);
      this._addMesh(new THREE.BoxGeometry(sideThick + 0.14, 0.26, fullL + 2.55), this.materials.brass, sx, 1.95, 0.2);
      for (const cz of [D.topZ - 0.9, D.bottomZ + 1.05]) {
        this._addMesh(new THREE.CylinderGeometry(0.42, 0.46, 0.42, 12), this.materials.brass, sx, 2.08, cz);
      }
    }

    // Front brushed-brass widebody Lockbar & lower Apron cheeks (keeps Outlanes & Center Drain wide open!)
    this._addMesh(new THREE.BoxGeometry(fullW + sideThick * 2 + 0.35, 0.72, 1.45), this.materials.brass, cx, 1.38, D.bottomZ + 1.15);
    const apL = this._addMesh(new THREE.BoxGeometry(4.6, 0.72, 2.05), this.materials.darkSteel, -4.45, 0.36, 12.25);
    apL.rotation.y = -0.32;
    const apR = this._addMesh(new THREE.BoxGeometry(4.6, 0.72, 2.05), this.materials.darkSteel, 4.45, 0.36, 12.25);
    apR.rotation.y = 0.32;
    const plaque = this._addMesh(new THREE.PlaneGeometry(2.55, 0.62), this.materials.apronPlaque, -4.72, 0.76, 11.88);
    plaque.rotation.set(-Math.PI / 2, 0, -0.32);
    const plaqueR = this._addMesh(new THREE.PlaneGeometry(2.55, 0.62), this.materials.apronPlaque, 4.72, 0.76, 11.88);
    plaqueR.rotation.set(-Math.PI / 2, 0, 0.32);

    // Illuminated Art-Deco Backbox / Stained-Glass Translite Arch
    this._addMesh(new THREE.BoxGeometry(fullW + sideThick * 2 + 0.4, 7.8, 1.35), this.materials.walnut, cx, 3.6, D.topZ - 1.25);
    this._addMesh(new THREE.PlaneGeometry(fullW + 0.7, 6.4), this.materials.backglass, cx, 3.8, D.topZ - 0.54);
    this._addMesh(new THREE.BoxGeometry(fullW + sideThick * 2 + 0.55, 0.36, 1.55), this.materials.brass, cx, 7.55, D.topZ - 1.25);
  }

  _buildPlayfieldAndWalls() {
    const D = this.geo.dims;
    const width = D.shooterMaxX - D.playfieldMinX;
    const length = D.bottomZ - D.topZ;
    const deck = this._addMesh(new THREE.BoxGeometry(width, 0.6, length), this.materials.playfield, (D.playfieldMinX + D.shooterMaxX) * 0.5, -0.3, 0);
    deck.receiveShadow = true;

    for (const seg of this.geo.walls) {
      const len = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az);
      if (len < 0.02) continue;
      const isOuter = seg.tag.startsWith('outer') || seg.tag.startsWith('shooter');
      const isRail = seg.tag.includes('inlane') || seg.tag === 'rollover-fin' || seg.tag === 'upper-feeder';
      const h = isOuter ? 1.05 : isRail ? 0.62 : 0.76;
      const t = isOuter ? 0.22 : isRail ? 0.14 : 0.18;
      const m = this._addMesh(new THREE.BoxGeometry(len, h, t), isRail ? this.materials.chrome : this.materials.brass, (seg.ax + seg.bx) * 0.5, h * 0.5, (seg.az + seg.bz) * 0.5, true);
      m.rotation.y = -Math.atan2(seg.bz - seg.az, seg.bx - seg.ax);
    }

    const gate = this.geo.oneWayGates[0];
    const bar = this._addMesh(new THREE.CylinderGeometry(0.05, 0.05, Math.hypot(gate.bx - gate.ax, gate.bz - gate.az), 8), this.materials.chrome, (gate.ax + gate.bx) * 0.5, 0.68, (gate.az + gate.bz) * 0.5);
    bar.rotation.z = Math.PI / 2;

    const postCapGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.72, 14);
    const postRingGeo = new THREE.TorusGeometry(0.20, 0.075, 10, 18);
    for (const p of this.geo.posts) {
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      const s = p.radius / 0.22;
      const cap = this._addMesh(postCapGeo, this.materials.brass, 0, 0.36, 0, true, g);
      cap.scale.set(s, 1, s);
      const ring = this._addMesh(postRingGeo, this.materials.rubberCrimson, 0, 0.34, 0, false, g);
      ring.rotation.x = Math.PI / 2;
      ring.scale.set(s, s, 1);
      this.root.add(g);
    }
  }

  _buildJewelPopBumpers() {
    for (const bm of this.geo.bumpers) {
      const g = new THREE.Group();
      g.position.set(bm.x, 0, bm.z);

      const haloMat = new THREE.MeshBasicMaterial({ color: bm.color, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false });
      const halo = this._addMesh(new THREE.RingGeometry(bm.radius * 0.88, bm.radius * 1.42, 32), haloMat, 0, 0.04, 0, false, g);
      halo.rotation.x = -Math.PI / 2;

      const skirt = this._addMesh(new THREE.CylinderGeometry(bm.radius * 0.96, bm.radius * 1.04, 0.36, 24), this.materials.chrome, 0, 0.24, 0, true, g);
      this._addMesh(new THREE.CylinderGeometry(bm.radius * 0.86, bm.radius * 0.94, 0.30, 16), this.materials.brass, 0, 0.55, 0, true, g);

      // Deep-saturated faceted crystal jewel dome (rich ruby/amber/emerald at rest, blazes on impact!)
      const jewelMat = new THREE.MeshPhysicalMaterial({
        color: bm.color,
        emissive: new THREE.Color(bm.color),
        emissiveIntensity: 0.26,
        roughness: 0.10,
        metalness: 0.16,
        clearcoat: 1.0,
        flatShading: true,
      });
      const jewel = this._addMesh(new THREE.CylinderGeometry(bm.radius * 0.52, bm.radius * 0.88, 0.54, 10), jewelMat, 0, 0.96, 0, true, g);

      // Deep jewel-tinted bezel ring + brass star cap
      const topNeon = this._addMesh(new THREE.TorusGeometry(bm.radius * 0.56, 0.055, 8, 20), new THREE.MeshStandardMaterial({ color: bm.color, emissive: bm.color, emissiveIntensity: 0.55 }), 0, 1.20, 0, false, g);
      topNeon.rotation.x = Math.PI / 2;
      this._addMesh(new THREE.CylinderGeometry(bm.radius * 0.36, bm.radius * 0.44, 0.14, 12), this.materials.brass, 0, 1.28, 0, false, g);

      this.root.add(g);
      this.bumperVisuals.push({ group: g, skirt, jewel, jewelMat, haloMat });
    }
  }

  _buildSpinningOrreryToy() {
    const oc = this.geo.lockScoop.orreryCenter;
    this._addMesh(new THREE.CylinderGeometry(0.18, 0.28, 2.25, 14), this.materials.brass, oc.x, 1.12, oc.z - 0.62, true);
    this._addMesh(new THREE.BoxGeometry(0.24, 0.18, 0.85), this.materials.brass, oc.x, 2.15, oc.z - 0.28);

    const orrery = new THREE.Group();
    orrery.position.set(oc.x, oc.y, oc.z);
    const sunMat = new THREE.MeshStandardMaterial({ color: 0xffe89e, emissive: 0xffa622, emissiveIntensity: 1.9, roughness: 0.12, metalness: 0.3 });
    this._addMesh(new THREE.IcosahedronGeometry(0.48, 2), sunMat, 0, 0, 0, false, orrery);

    for (const [r, tx, tz, spd] of [[0.78, 0.42, 0.15, 1.2], [1.08, -0.34, 0.28, -0.85], [1.38, 0.18, -0.22, 0.55]]) {
      const ring = this._addMesh(new THREE.TorusGeometry(r, 0.048, 10, 40), this.materials.brass, 0, 0, 0, false, orrery);
      ring.rotation.set(Math.PI / 2 + tx, 0, tz);
      this.orreryRings.push({ mesh: ring, speed: spd });
    }

    for (const [radius, size, color, speed, phase] of [[0.82, 0.19, 0x38e8ff, 1.95, 0.4], [1.14, 0.24, 0xff4d6d, 1.25, 2.5], [1.44, 0.22, 0x24f0b8, 0.85, 4.4]]) {
      const pivot = new THREE.Group();
      const rod = this._addMesh(new THREE.CylinderGeometry(0.026, 0.026, radius, 8), this.materials.brass, radius * 0.5, 0, 0, false, pivot);
      rod.rotation.z = Math.PI / 2;
      const pMat = new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 1.5, roughness: 0.08, clearcoat: 1.0 });
      const planet = this._addMesh(new THREE.OctahedronGeometry(size, 1), pMat, radius, 0, 0, false, pivot);
      orrery.add(pivot);
      this.orreryPlanets.push({ pivot, planet, speed, phase });
    }
    this.root.add(orrery);
  }

  _buildElevatedSkyRamps() {
    for (const ramp of this.geo.ramps) {
      const pts = ramp.spline.sampled;
      const n = pts.length;
      const halfW = 0.50;
      const wallH = 0.40;
      const positions = [];
      const indices = [];
      const leftPts = [];
      const rightPts = [];
      const ledPts = [];

      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const next = pts[Math.min(n - 1, i + 1)];
        const prev = pts[Math.max(0, i - 1)];
        const tx = next.x - prev.x;
        const tz = next.z - prev.z;
        const tLen = Math.hypot(tx, tz) || 1;
        const nx = -tz / tLen;
        const nz = tx / tLen;
        const baseY = p.y - 0.40;

        const v0 = [p.x - nx * halfW, baseY + wallH, p.z - nz * halfW];
        const v1 = [p.x - nx * halfW, baseY, p.z - nz * halfW];
        const v2 = [p.x + nx * halfW, baseY, p.z + nz * halfW];
        const v3 = [p.x + nx * halfW, baseY + wallH, p.z + nz * halfW];
        positions.push(...v0, ...v1, ...v2, ...v3);
        leftPts.push(new THREE.Vector3(v0[0], v0[1] + 0.04, v0[2]));
        rightPts.push(new THREE.Vector3(v3[0], v3[1] + 0.04, v3[2]));
        ledPts.push(new THREE.Vector3(p.x, baseY + 0.03, p.z));

        if (i < n - 1) {
          const rA = i * 4;
          const rB = (i + 1) * 4;
          for (let q = 0; q < 3; q++) indices.push(rA + q, rB + q, rA + q + 1, rA + q + 1, rB + q, rB + q + 1);
        }
      }

      const troughGeo = new THREE.BufferGeometry();
      troughGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      troughGeo.setIndex(indices);
      troughGeo.computeVertexNormals();

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: ramp.color,
        emissive: new THREE.Color(ramp.color),
        emissiveIntensity: 0.36,
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        metalness: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.root.add(new THREE.Mesh(troughGeo, glassMat));

      this._addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftPts), 80, 0.068, 8, false), this.materials.brass, 0, 0, 0, true);
      this._addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightPts), 80, 0.068, 8, false), this.materials.brass, 0, 0, 0, true);

      const ledMat = new THREE.MeshBasicMaterial({ color: ramp.color, transparent: true, opacity: 0.90 });
      this._addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ledPts), 80, 0.052, 6, false), ledMat, 0, 0, 0);
      this.rampLedStrips.push({ mat: ledMat, glassMat, baseColor: ramp.color, accent: ramp.accent });

      // Brass support pillars + cleanly arched perpendicular neon speed-gates over the glass trough!
      for (const frac of [0.18, 0.36, 0.56, 0.76]) {
        const sp = ramp.spline.sampleAtDistance(ramp.spline.totalLength * frac);
        const h = Math.max(0.35, sp.y - 0.40);
        this._addMesh(new THREE.CylinderGeometry(0.07, 0.11, h, 8), this.materials.brass, sp.x, h * 0.5, sp.z, true);
        const rib = this._addMesh(new THREE.TorusGeometry(0.56, 0.036, 6, 16, Math.PI), ledMat, sp.x, sp.y - 0.04, sp.z);
        rib.rotation.y = Math.atan2(sp.tx, sp.tz);
      }

      // Glowing Art-Deco Sky-Ramp Entrance Arch
      const arch = new THREE.Group();
      arch.position.set(ramp.entryX, 0, ramp.entryZ);
      arch.rotation.y = ramp.side === 'left' ? 0.18 : -0.18;
      this._addMesh(new THREE.TorusGeometry(0.88, 0.095, 10, 22, Math.PI), this.materials.brass, 0, 0.74, 0, false, arch);
      this._addMesh(new THREE.TorusGeometry(0.76, 0.055, 8, 22, Math.PI), new THREE.MeshBasicMaterial({ color: ramp.color }), 0, 0.74, 0, false, arch);
      for (const sx of [-0.88, 0.88]) this._addMesh(new THREE.CylinderGeometry(0.08, 0.10, 0.78, 10), this.materials.brass, sx, 0.39, 0, false, arch);
      this.root.add(arch);
    }
  }

  _buildDropTargetsAndScoop() {
    for (const dt of this.geo.dropTargets) {
      const g = new THREE.Group();
      g.position.set(dt.x, 0, dt.z);
      g.rotation.y = -dt.angle;
      const faceTex = createDropTargetTexture(dt.numeral, dt.color);
      const bodyMat = new THREE.MeshStandardMaterial({ map: faceTex, emissive: new THREE.Color(dt.color), emissiveIntensity: 0.22, roughness: 0.24, metalness: 0.12 });
      this._addMesh(new THREE.BoxGeometry(dt.halfLen * 2, 0.92, 0.32), bodyMat, 0, 0.46, 0, true, g);
      this.root.add(g);
      this.dropVisuals.push({ group: g, bodyMat });
    }

    const sc = this.geo.lockScoop;
    this._addMesh(new THREE.CylinderGeometry(0.64, 0.48, 0.14, 24), this.materials.darkSteel, sc.x, 0.04, sc.z);
    this.scoopRingMat = new THREE.MeshBasicMaterial({ color: 0x18f0c0 });
    const ring = this._addMesh(new THREE.TorusGeometry(0.66, 0.085, 10, 28), this.scoopRingMat, sc.x, 0.13, sc.z);
    ring.rotation.x = Math.PI / 2;
  }

  _buildSlingshotsAndSpinner() {
    for (const sl of this.geo.slingshots) {
      const [p0, p1, p2] = sl.points;
      const shape = new THREE.Shape();
      shape.moveTo(p0.x, -p0.z);
      shape.lineTo(p1.x, -p1.z);
      shape.lineTo(p2.x, -p2.z);
      shape.closePath();

      const capGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05 });
      capGeo.rotateX(-Math.PI / 2);
      const col = sl.side === 'left' ? 0x0088cc : 0xd46a00;
      const capMat = new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.18, metalness: 0.16, clearcoat: 0.95 });
      this._addMesh(capGeo, capMat, 0, 0.56, 0, true);

      // Ornate brass corner acorn nuts on top of each slingshot plastic
      for (const pt of sl.points) {
        this._addMesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 10), this.materials.brass, pt.x, 0.85, pt.z);
      }

      for (const [a, b] of [[p0, p1], [p1, p2], [p2, p0]]) {
        const band = this._addMesh(new THREE.BoxGeometry(Math.hypot(b.x - a.x, b.z - a.z), 0.26, 0.12), this.materials.rubberCrimson, (a.x + b.x) * 0.5, 0.34, (a.z + b.z) * 0.5);
        band.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      }
      this.slingVisuals.push({ capMat });
    }

    const sp = this.geo.spinner;
    this._addMesh(new THREE.TorusGeometry(0.56, 0.045, 8, 18, Math.PI), this.materials.chrome, sp.x, 0.45, sp.z);
    this.spinnerBlade = this._addMesh(new THREE.BoxGeometry(0.92, 0.58, 0.06), this.materials.brass, sp.x, 0.65, sp.z);
  }

  _buildFlippers() {
    for (const f of this.geo.flippers) {
      const g = new THREE.Group();
      g.position.set(f.pivotX, 0.36, f.pivotZ);
      const mkShape = (br, tr) => {
        const s = new THREE.Shape();
        s.absarc(0, 0, br, Math.PI * 0.5, Math.PI * 1.5, false);
        s.absarc(f.length, 0, tr, -Math.PI * 0.5, Math.PI * 0.5, false);
        s.closePath();
        return s;
      };
      const rubGeo = new THREE.ExtrudeGeometry(mkShape(f.baseRadius, f.tipRadius), { depth: 0.48, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, curveSegments: 16 });
      rubGeo.rotateX(Math.PI / 2);
      rubGeo.translate(0, 0.24, 0);
      this._addMesh(rubGeo, this.materials.rubberCrimson, 0, 0, 0, true, g);

      const coreGeo = new THREE.ExtrudeGeometry(mkShape(f.baseRadius * 0.72, f.tipRadius * 0.68), { depth: 0.56, bevelEnabled: false, curveSegments: 16 });
      coreGeo.rotateX(Math.PI / 2);
      coreGeo.translate(0, 0.29, 0);
      this._addMesh(coreGeo, this.materials.rubberCream, 0, 0, 0, false, g);
      this._addMesh(new THREE.CylinderGeometry(f.baseRadius * 0.54, f.baseRadius * 0.54, 0.64, 16), this.materials.brass, 0, 0, 0, false, g);

      g.rotation.y = -f.restAngle;
      this.root.add(g);
      this.flipperMeshes.push(g);
    }
  }

  _buildPlungerAndDrain() {
    const D = this.geo.dims;
    const x = D.shooterCenterX;
    const springPts = [];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const ang = t * 10 * Math.PI * 2;
      springPts.push(new THREE.Vector3(Math.cos(ang) * 0.28, Math.sin(ang) * 0.28, t * 2.15));
    }
    this.plungerSpringMesh = this._addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 80, 0.055, 7, false), this.materials.brass, x, 0.46, D.plungerRestZ + 0.18);

    this.plungerRodGroup = new THREE.Group();
    this.plungerRodGroup.position.set(x, 0.46, D.plungerRestZ);
    const tip = this._addMesh(new THREE.CylinderGeometry(0.32, 0.30, 0.32, 16), this.materials.rubberCrimson, 0, 0, 0.14, false, this.plungerRodGroup);
    tip.rotation.x = Math.PI / 2;
    const shaft = this._addMesh(new THREE.CylinderGeometry(0.10, 0.10, 3.0, 12), this.materials.chrome, 0, 0, 1.75, false, this.plungerRodGroup);
    shaft.rotation.x = Math.PI / 2;
    this._addMesh(new THREE.SphereGeometry(0.38, 16, 12), this.materials.brass, 0, 0, 3.25, false, this.plungerRodGroup);
    this.root.add(this.plungerRodGroup);

    // Deep unmistakable recessed Drain Trough + glowing ruby warning rail right between the flippers
    this._addMesh(new THREE.BoxGeometry(3.65, 0.12, 1.60), new THREE.MeshStandardMaterial({ color: 0x04060d, roughness: 0.94 }), 0, 0.02, 12.15);
    this._addMesh(new THREE.BoxGeometry(3.85, 0.16, 0.18), this.materials.brass, 0, 0.14, 11.36);
    this.drainGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2d55 });
    this._addMesh(new THREE.BoxGeometry(3.45, 0.10, 0.16), this.drainGlowMat, 0, 0.14, 11.54);
  }

  resize(width, height) {
    const w = Math.max(320, width);
    const h = Math.max(240, height);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = Math.max(33.5, 35.8 - Math.max(0, (w / h - 1.58) * 3.0));
    this.camera.updateProjectionMatrix();
  }

  sync(physics, rules, time, shakeOffset) {
    const activeIds = new Set();
    const ballGeo = this._ballGeo || (this._ballGeo = new THREE.SphereGeometry(this.geo.dims.ballRadius, 28, 22));
    for (const b of physics.balls) {
      activeIds.add(b.id);
      let mesh = this.ballMeshes.get(b.id);
      if (!mesh) {
        mesh = new THREE.Mesh(ballGeo, this.materials.steelBall);
        mesh.castShadow = true;
        this.root.add(mesh);
        this.ballMeshes.set(b.id, mesh);
      }
      mesh.visible = !b.captured;
      mesh.position.set(b.x, b.y, b.z);
      mesh.rotation.set(b.spinX, 0, b.spinZ);
    }
    for (const [id, mesh] of this.ballMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.root.remove(mesh);
        this.ballMeshes.delete(id);
      }
    }

    for (let i = 0; i < physics.flipperStates.length; i++) {
      this.flipperMeshes[i].rotation.y = -physics.flipperStates[i].angle;
    }
    for (let i = 0; i < this.bumperVisuals.length; i++) {
      const f = physics.bumperFlash[i];
      const bv = this.bumperVisuals[i];
      const ks = 1 + f * 0.16;
      bv.skirt.scale.set(ks, 1 - f * 0.25, ks);
      bv.skirt.position.y = 0.24 - f * 0.08;
      bv.jewelMat.emissiveIntensity = 0.26 + f * 2.8 + (rules.multiballActive ? 0.35 * Math.sin(time * 12 + i * 2) : 0);
      bv.haloMat.opacity = 0.42 + f * 0.55;
    }
    for (let i = 0; i < this.slingVisuals.length; i++) {
      this.slingVisuals[i].capMat.emissiveIntensity = 0.25 + physics.slingFlash[i] * 2.2;
    }
    for (let i = 0; i < this.dropVisuals.length; i++) {
      const ds = physics.dropStates[i];
      this.dropVisuals[i].group.position.y = ds.animY;
      this.dropVisuals[i].bodyMat.emissiveIntensity = ds.down ? 0.08 : 0.24 + 0.12 * Math.sin(time * 4 + i);
    }

    const spd = rules.multiballActive ? 2.8 : rules.lockLit ? 1.35 : 0.85;
    for (const r of this.orreryRings) r.mesh.rotation.z += 0.014 * r.speed * spd;
    for (const p of this.orreryPlanets) {
      p.pivot.rotation.y = time * p.speed * spd + p.phase;
      p.planet.rotation.y = time * 2.5;
    }

    const spPulse = rules.lockLit || rules.multiballActive ? 0.5 + 0.5 * Math.sin(time * 8) : 0.35;
    this.scoopRingMat.color.setHex(rules.multiballActive ? 0xffd166 : rules.lockLit ? 0x18f0c0 : 0x3b60a8);
    this.scoopRingMat.color.multiplyScalar(0.75 + spPulse * 0.55);

    this.spinnerBlade.rotation.x = physics.spinnerAngle;
    const pullDist = physics.plungerPull * 1.35;
    this.plungerRodGroup.position.z = this.geo.dims.plungerRestZ + pullDist;
    this.plungerSpringMesh.position.z = this.geo.dims.plungerRestZ + 0.18 + pullDist;
    this.plungerSpringMesh.scale.z = Math.max(0.32, 1 - physics.plungerPull * 0.62);

    for (let i = 0; i < this.rampLedStrips.length; i++) {
      const rl = this.rampLedStrips[i];
      const pulse = 0.5 + 0.5 * Math.sin(time * (rules.multiballActive ? 11 : 4.5) + i * Math.PI);
      rl.mat.color.setHex(rules.multiballActive && pulse > 0.5 ? rl.accent : rl.baseColor);
      rl.mat.opacity = 0.68 + pulse * 0.32;
      rl.glassMat.emissiveIntensity = 0.32 + pulse * (rules.multiballActive ? 0.48 : 0.24);
    }

    this.drainGlowMat.color.setHex(rules.ballSaveTimer > 0 && Math.sin(time * 14) > 0 ? 0xffc857 : 0xff2d55);

    const sx = shakeOffset ? shakeOffset.x : 0;
    const sy = shakeOffset ? shakeOffset.y : 0;
    this.camera.position.set(this.baseCamPos.x + sx, this.baseCamPos.y + sy, this.baseCamPos.z);
    this.camera.lookAt(this.baseLookAt.x + sx * 0.45, this.baseLookAt.y, this.baseLookAt.z);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
