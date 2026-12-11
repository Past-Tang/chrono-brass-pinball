// Chrono-Brass: Solaris Orrery 3D — 600Hz Sub-Stepped Pinball Physics Engine

const GRAVITY_Z = 25.8;
const ROLL_DRAG = 0.08;
const MAX_SPEED = 42.0;
const SUBSTEPS = 10;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function closestPointOnSegment(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-8) return { cx: ax, cz: az, t: 0 };
  const t = clamp(((px - ax) * abx + (pz - az) * abz) / lenSq, 0, 1);
  return { cx: ax + abx * t, cz: az + abz * t, t };
}

export class PinballPhysicsWorld {
  constructor(geometry, callbacks = {}) {
    this.geo = geometry;
    this.cb = callbacks;
    this.ballRadius = geometry.dims.ballRadius;
    this.nextBallId = 1;
    this.balls = [];

    this.flipperStates = geometry.flippers.map((f) => ({
      def: f, angle: f.restAngle, prevAngle: f.restAngle, omega: 0, pressed: false,
    }));
    this.dropStates = geometry.dropTargets.map((d) => ({
      def: d, down: false, animY: 0, cooldown: 0,
    }));
    this.bumperFlash = geometry.bumpers.map(() => 0);
    this.slingFlash = geometry.slingshots.map(() => 0);
    this.rolloverCooldowns = new Map();

    this.spinnerAngle = 0;
    this.spinnerOmega = 0;
    this.spinnerAccum = 0;
    this.plungerPull = 0;
    this.plungerCharging = false;
    this.tiltHeat = 0;
    this.tiltWarnings = 0;
    this.tilted = false;
    this.nudgeCooldown = 0;
    this.scoopHold = null;
  }

  resetTableObjects() {
    for (const d of this.dropStates) { d.down = false; d.animY = 0; d.cooldown = 0; }
    this.tiltHeat = 0;
    this.tiltWarnings = 0;
    this.tilted = false;
    this.nudgeCooldown = 0;
    this.plungerPull = 0;
    this.plungerCharging = false;
    this.scoopHold = null;
    this.rolloverCooldowns.clear();
  }

  resetDropTargets() {
    for (const d of this.dropStates) { d.down = false; d.cooldown = 0.25; }
  }

  _makeBall(x, z, vx, vz, inShooter) {
    const ball = {
      id: this.nextBallId++, x, y: this.ballRadius, z, vx, vz,
      inShooter, ramp: null, captured: false, spinX: 0, spinZ: 0,
      trail: [], rampCooldown: inShooter ? 0 : 0.35, scoopCooldown: inShooter ? 0 : 1.25,
      flipperImpactCooldown: 0, age: 0, stuckTimer: 0,
    };
    this.balls.push(ball);
    return ball;
  }

  spawnBallInShooter() {
    const D = this.geo.dims;
    return this._makeBall(D.shooterCenterX, D.plungerRestZ - this.ballRadius - 0.08, 0, 0, true);
  }

  spawnMultiballFromScoop(vx = 5.5, vz = 14.5) {
    const s = this.geo.lockScoop;
    return this._makeBall(s.x + (Math.random() - 0.5) * 0.16, s.z + 0.55, vx, vz, false);
  }

  spawnAutoLaunchedBall(power = 0.86) {
    const ball = this.spawnBallInShooter();
    ball.vz = -(29.0 + power * 10.5);
    ball.vx = (Math.random() - 0.5) * 0.25;
    return ball;
  }

  setFlipperInput(side, pressed) {
    if (this.tilted) pressed = false;
    for (const fs of this.flipperStates) {
      if (fs.def.side === side) {
        if (pressed && !fs.pressed && this.cb.onFlipperFlip) this.cb.onFlipperFlip(fs.def.id, side);
        fs.pressed = pressed;
      }
    }
  }

  setPlungerCharging(active) {
    if (active && !this.plungerCharging) this.plungerCharging = true;
    else if (!active && this.plungerCharging) this.releasePlunger();
  }

  setPlungerPullDirect(ratio) { this.plungerPull = clamp(ratio, 0, 1); }

  releasePlunger() {
    this.plungerCharging = false;
    const pull = this.plungerPull;
    this.plungerPull = 0;
    if (pull < 0.06) return false;
    const D = this.geo.dims;
    let launched = false;
    for (const b of this.balls) {
      if (b.inShooter && b.z > D.plungerRestZ - 2.2) {
        // Calibrated curve: <52% returns cleanly for retry; 68%..84% hits top S-O-L Skill Shot lanes!
        b.vz = -(21.2 + pull * 19.6);
        b.vx = (Math.random() - 0.5) * 0.20;
        launched = true;
      }
    }
    if (launched && this.cb.onPlungerRelease) this.cb.onPlungerRelease(pull);
    return launched;
  }

  hasBallInShooter() { return this.balls.some((b) => b.inShooter && b.z > 8.0); }

  nudge(dirX = 0, dirZ = -1) {
    if (this.tilted || this.nudgeCooldown > 0) return false;
    const liveBalls = this.balls.filter((b) => !b.ramp && !b.captured && !b.inShooter);
    if (liveBalls.length === 0) return false;
    this.nudgeCooldown = 0.24;
    this.tiltHeat += 1.05;
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    for (const b of liveBalls) { b.vx += nx * 3.4; b.vz += nz * 2.8; }
    if (this.tiltHeat >= 3.25) {
      this.tilted = true;
      for (const fs of this.flipperStates) fs.pressed = false;
      if (this.cb.onTilt) this.cb.onTilt();
    } else if (this.tiltHeat >= 1.95) {
      this.tiltWarnings += 1;
      if (this.cb.onTiltWarning) this.cb.onTiltWarning(this.tiltWarnings);
    } else if (this.cb.onNudge) {
      this.cb.onNudge(nx, nz);
    }
    return true;
  }

  stepFrame(frameDt) {
    const dt = clamp(frameDt, 0.001, 1 / 30);
    const subDt = dt / SUBSTEPS;

    this.nudgeCooldown = Math.max(0, this.nudgeCooldown - dt);
    this.tiltHeat = Math.max(0, this.tiltHeat - dt * 0.58);
    for (let i = 0; i < this.bumperFlash.length; i++) this.bumperFlash[i] = Math.max(0, this.bumperFlash[i] - dt * 4.5);
    for (let i = 0; i < this.slingFlash.length; i++) this.slingFlash[i] = Math.max(0, this.slingFlash[i] - dt * 5.2);
    for (const [k, v] of this.rolloverCooldowns.entries()) {
      if (v <= dt) this.rolloverCooldowns.delete(k);
      else this.rolloverCooldowns.set(k, v - dt);
    }
    for (const d of this.dropStates) {
      d.cooldown = Math.max(0, d.cooldown - dt);
      d.animY += ((d.down ? -0.78 : 0) - d.animY) * Math.min(1, dt * 16);
    }
    if (this.plungerCharging) this.plungerPull = clamp(this.plungerPull + dt * 1.15, 0, 1);

    if (Math.abs(this.spinnerOmega) > 0.05) {
      const prev = this.spinnerAngle;
      this.spinnerAngle += this.spinnerOmega * dt;
      this.spinnerOmega *= Math.exp(-dt * 2.1);
      this.spinnerAccum += Math.abs(this.spinnerAngle - prev);
      while (this.spinnerAccum >= Math.PI) {
        this.spinnerAccum -= Math.PI;
        if (this.cb.onSpinnerTick) this.cb.onSpinnerTick();
      }
    }

    if (this.scoopHold) {
      this.scoopHold.timer -= dt;
      if (this.scoopHold.timer <= 0) {
        const { ball, releaseMode } = this.scoopHold;
        this.scoopHold = null;
        if (releaseMode === 'consume') {
          const idx = this.balls.indexOf(ball);
          if (idx >= 0) this.balls.splice(idx, 1);
        } else {
          const s = this.geo.lockScoop;
          ball.captured = false;
          ball.x = s.x + 0.12;
          ball.z = s.z + 0.55;
          ball.vx = s.ejectVx + (Math.random() - 0.5) * 1.6;
          ball.vz = s.ejectVz + (Math.random() - 0.5) * 1.2;
          ball.scoopCooldown = 1.25;
        }
        if (this.cb.onScoopEject) this.cb.onScoopEject(releaseMode);
      }
    }

    for (let step = 0; step < SUBSTEPS; step++) {
      this._stepFlippers(subDt);
      for (const b of this.balls) {
        if (b.captured) continue;
        b.age += subDt;
        b.rampCooldown = Math.max(0, b.rampCooldown - subDt);
        b.scoopCooldown = Math.max(0, b.scoopCooldown - subDt);
        b.flipperImpactCooldown = Math.max(0, b.flipperImpactCooldown - subDt);
        if (b.ramp) this._stepBallOnRamp(b, subDt);
        else this._stepBallOnPlayfield(b, subDt);
      }
      this._resolveBallBallCollisions();
    }

    const drained = [];
    const anyFlipperHeld = this.flipperStates.some((fs) => fs.pressed);
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (!b.captured) {
        b.trail.push({ x: b.x, y: b.y, z: b.z, onRamp: Boolean(b.ramp) });
        if (b.trail.length > 16) b.trail.shift();
        // Authentic electromechanical Ball Search: frees any stalled playfield ball not cradled on a held flipper
        const isCradled = anyFlipperHeld && Math.abs(b.x) < 3.6 && b.z > 8.6 && b.z < 10.3;
        if (!b.inShooter && !b.ramp && Math.hypot(b.vx, b.vz) < 0.75 && !isCradled) {
          b.stuckTimer += dt;
          if (b.stuckTimer > 2.8) {
            b.vx += (b.x > 0 ? -4.2 : 4.2);
            b.vz += 6.2;
            b.stuckTimer = 0;
          }
        } else {
          b.stuckTimer = 0;
        }
      }
      if (!b.inShooter && !b.ramp && !b.captured && b.z > this.geo.dims.drainZ) {
        this.balls.splice(i, 1);
        drained.push(b);
      }
    }
    // Atomic single-frame drain handoff: never splits simultaneous multi-ball drains into duplicate tallies!
    if (drained.length > 0) {
      if (this.cb.onBallsDrained) this.cb.onBallsDrained(drained);
      else if (this.cb.onBallDrain) this.cb.onBallDrain(drained[drained.length - 1]);
    }
  }

  _stepFlippers(dt) {
    for (const fs of this.flipperStates) {
      const d = fs.def;
      fs.prevAngle = fs.angle;
      const target = fs.pressed ? d.upAngle : d.restAngle;
      const diff = target - fs.angle;
      const maxDelta = (fs.pressed ? d.upSpeed : d.downSpeed) * dt;
      fs.angle = Math.abs(diff) <= maxDelta ? target : fs.angle + Math.sign(diff) * maxDelta;
      fs.omega = (fs.angle - fs.prevAngle) / dt;
    }
  }

  _stepBallOnRamp(b, dt) {
    const ramp = b.ramp.def;
    const spline = ramp.spline;
    const sp = spline.sampleAtDistance(b.ramp.s);
    b.ramp.speed += (GRAVITY_Z * sp.tz * 0.72 - 15.5 * sp.ty) * dt;
    if (sp.t > 0.32 && b.ramp.speed < 11.5) b.ramp.speed += 14.0 * dt;
    b.ramp.speed = clamp(b.ramp.speed, -16.0, 26.0);
    b.ramp.s += b.ramp.speed * dt;

    if (b.ramp.s < 0) {
      b.ramp = null;
      b.y = this.ballRadius;
      b.vx = -ramp.entryDirX * 5.2;
      b.vz = 7.2;
      b.rampCooldown = 0.55;
      return;
    }
    if (b.ramp.s >= spline.totalLength) {
      const end = spline.sampleAtDistance(spline.totalLength);
      b.x = end.x; b.y = this.ballRadius; b.z = end.z;
      b.vx = ramp.exitVx; b.vz = ramp.exitVz;
      b.ramp = null;
      b.rampCooldown = 0.75;
      if (this.cb.onRampComplete) this.cb.onRampComplete(ramp, b);
      return;
    }
    const next = spline.sampleAtDistance(b.ramp.s);
    b.x = next.x; b.y = next.y; b.z = next.z;
    b.vx = next.tx * b.ramp.speed;
    b.vz = next.tz * b.ramp.speed;
    b.spinX += b.vz * dt * 2.2;
    b.spinZ -= b.vx * dt * 2.2;
  }

  _stepBallOnPlayfield(b, dt) {
    const D = this.geo.dims;
    const R = this.ballRadius;

    b.vz += GRAVITY_Z * dt;
    const drag = Math.exp(-ROLL_DRAG * dt);
    b.vx *= drag;
    b.vz *= drag;
    const spd = Math.hypot(b.vx, b.vz);
    if (spd > MAX_SPEED) { const s = MAX_SPEED / spd; b.vx *= s; b.vz *= s; }

    const prevZ = b.z;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.y = R;
    b.spinX += (b.vz * dt) / R;
    b.spinZ -= (b.vx * dt) / R;

    // Only clear inShooter once the ball crosses past the angled shooter throat gate into the main arch!
    if (b.inShooter) {
      const g = this.geo.oneWayGates[0];
      const pastGate = (b.x - g.ax) * g.allowNx + (b.z - g.az) * g.allowNz;
      if (pastGate > R + 0.12) b.inShooter = false;
    }
    if (b.inShooter) {
      const floorZ = D.plungerRestZ + this.plungerPull * 1.35;
      if (b.z + R > floorZ) {
        b.z = floorZ - R;
        if (b.vz > 0) b.vz = -b.vz * 0.22;
        b.vx *= 0.85;
      }
    }

    for (const seg of this.geo.walls) this._collideSegment(b, seg.ax, seg.az, seg.bx, seg.bz, seg.restitution, 0);
    for (const gate of this.geo.oneWayGates) {
      if (!b.inShooter && b.vx * gate.allowNx + b.vz * gate.allowNz < 0) {
        this._collideSegment(b, gate.ax, gate.az, gate.bx, gate.bz, 0.55, 0);
      }
    }
    for (const p of this.geo.posts) this._collideCircle(b, p.x, p.z, p.radius, p.restitution, 0);

    for (let i = 0; i < this.geo.bumpers.length; i++) {
      const bm = this.geo.bumpers[i];
      if (this._collideCircle(b, bm.x, bm.z, bm.radius, 0.85, bm.kickSpeed)) {
        this.bumperFlash[i] = 1.0;
        if (this.cb.onBumperHit) this.cb.onBumperHit(bm, i, b);
      }
    }

    for (let i = 0; i < this.geo.slingshots.length; i++) {
      const sl = this.geo.slingshots[i];
      const ke = sl.kickerEdge;
      // Front-face normal guard: only trigger solenoid kick when colliding from playfield center side
      const kickFace = sl.side === 'left' ? 1 : -1;
      const res = this._collideSegment(b, ke.ax, ke.az, ke.bx, ke.bz, 0.88, sl.kickSpeed, kickFace);
      if (res === 'kicked') {
        this.slingFlash[i] = 1.0;
        if (this.cb.onSlingshotHit) this.cb.onSlingshotHit(sl, i, b);
      }
      for (const pe of sl.passiveEdges) this._collideSegment(b, pe.ax, pe.az, pe.bx, pe.bz, 0.52, 0, 0);
    }

    for (let i = 0; i < this.dropStates.length; i++) {
      const ds = this.dropStates[i];
      if (ds.down || ds.cooldown > 0) continue;
      const d = ds.def;
      const dx = Math.cos(d.angle) * d.halfLen;
      const dz = Math.sin(d.angle) * d.halfLen;
      if (this._collideSegment(b, d.x - dx, d.z - dz, d.x + dx, d.z + dz, 0.72, 2.5)) {
        ds.down = true;
        ds.cooldown = 0.25;
        if (this.cb.onDropTargetHit) this.cb.onDropTargetHit(d, i, b);
      }
    }

    for (const fs of this.flipperStates) this._collideFlipper(b, fs);

    if (!b.inShooter) {
      for (const ro of this.geo.rollovers) {
        if (Math.hypot(b.x - ro.x, b.z - ro.z) < ro.radius) {
          const key = `${ro.id}:${b.id}`;
          if (!this.rolloverCooldowns.has(key)) {
            this.rolloverCooldowns.set(key, 0.55);
            if (this.cb.onRollover) this.cb.onRollover(ro, b);
          }
        }
      }
      const kb = this.geo.kickback;
      if (Math.hypot(b.x - kb.x, b.z - kb.z) < kb.radius && b.vz > 0 && this.cb.shouldKickback && this.cb.shouldKickback()) {
        b.vx = kb.kickVx; b.vz = kb.kickVz;
        if (this.cb.onKickbackFire) this.cb.onKickbackFire(b);
      }
      const sp = this.geo.spinner;
      if (Math.abs(b.x - sp.x) < sp.halfWidth && ((prevZ >= sp.z && b.z < sp.z) || (prevZ <= sp.z && b.z > sp.z))) {
        this.spinnerOmega = clamp(this.spinnerOmega + Math.abs(b.vz) * 2.2, 8, 55);
      }
      const sc = this.geo.lockScoop;
      if (!this.scoopHold && b.scoopCooldown <= 0 && Math.hypot(b.x - sc.x, b.z - sc.z) < sc.captureRadius && b.vz < 12.0) {
        b.captured = true; b.x = sc.x; b.z = sc.z; b.vx = 0; b.vz = 0;
        const releaseMode = this.cb.onScoopCapture ? this.cb.onScoopCapture(b) : 'eject';
        this.scoopHold = { ball: b, timer: 0.62, releaseMode };
        return;
      }
      if (b.rampCooldown <= 0) {
        for (const ramp of this.geo.ramps) {
          if (Math.hypot(b.x - ramp.entryX, b.z - ramp.entryZ) < ramp.entryRadius) {
            const along = b.vx * ramp.entryDirX + b.vz * ramp.entryDirZ;
            if (along >= ramp.minEntrySpeed) {
              b.ramp = { def: ramp, s: 0.25, speed: clamp(along * 1.05, 11.5, 22.0) };
              if (this.cb.onRampEnter) this.cb.onRampEnter(ramp, b);
              return;
            }
          }
        }
      }
    }

    if (b.x < D.playfieldMinX + R) { b.x = D.playfieldMinX + R; if (b.vx < 0) b.vx = -b.vx * 0.5; }
    if (b.x > D.shooterMaxX - R) { b.x = D.shooterMaxX - R; if (b.vx > 0) b.vx = -b.vx * 0.5; }
    if (b.z < D.topZ + R) { b.z = D.topZ + R; if (b.vz < 0) b.vz = -b.vz * 0.5; }
  }

  _collideSegment(b, ax, az, bx, bz, restitution, kickSpeed, kickFace = 0) {
    const R = this.ballRadius;
    const { cx, cz } = closestPointOnSegment(b.x, b.z, ax, az, bx, bz);
    const dx = b.x - cx;
    const dz = b.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq >= R * R || distSq < 1e-10) return false;
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const nz = dz / dist;
    b.x += nx * (R - dist);
    b.z += nz * (R - dist);
    const vn = b.vx * nx + b.vz * nz;
    if (vn < 0) {
      const allowKick = kickSpeed > 0 && (kickFace === 0 || (kickFace > 0 ? nx > 0.35 : nx < -0.35));
      const effRest = allowKick ? restitution : Math.min(restitution, 0.54);
      b.vx -= (1 + effRest) * vn * nx;
      b.vz -= (1 + effRest) * vn * nz;
      if (allowKick) {
        b.vx += nx * kickSpeed;
        b.vz += nz * kickSpeed;
        return 'kicked';
      }
      return true;
    }
    return false;
  }

  _collideCircle(b, cx, cz, radius, restitution, kickSpeed) {
    const minDist = this.ballRadius + radius;
    const dx = b.x - cx;
    const dz = b.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq >= minDist * minDist || distSq < 1e-10) return false;
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const nz = dz / dist;
    b.x = cx + nx * minDist;
    b.z = cz + nz * minDist;
    const vn = b.vx * nx + b.vz * nz;
    if (vn < 0 || kickSpeed > 0) {
      if (vn < 0) { b.vx -= (1 + restitution) * vn * nx; b.vz -= (1 + restitution) * vn * nz; }
      if (kickSpeed > 0) {
        const boost = Math.max(0, kickSpeed - (b.vx * nx + b.vz * nz));
        b.vx += nx * boost; b.vz += nz * boost;
      }
      return true;
    }
    return false;
  }

  _collideFlipper(b, fs) {
    const d = fs.def;
    const tipX = d.pivotX + Math.cos(fs.angle) * d.length;
    const tipZ = d.pivotZ + Math.sin(fs.angle) * d.length;
    const { cx, cz, t } = closestPointOnSegment(b.x, b.z, d.pivotX, d.pivotZ, tipX, tipZ);
    const minDist = this.ballRadius + d.baseRadius + (d.tipRadius - d.baseRadius) * t;
    const dx = b.x - cx;
    const dz = b.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq >= minDist * minDist || distSq < 1e-10) return false;
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const nz = dz / dist;
    b.x = cx + nx * (minDist + 0.002);
    b.z = cz + nz * (minDist + 0.002);

    const surfVx = -fs.omega * (cz - d.pivotZ);
    const surfVz = fs.omega * (cx - d.pivotX);
    const relVn = (b.vx - surfVx) * nx + (b.vz - surfVz) * nz;
    if (relVn < 0) {
      const activeSwing = Math.abs(fs.omega) > 2.5;
      const heldCradle = fs.pressed && Math.abs(fs.omega) < 0.8 && t < 0.65;
      const rest = activeSwing ? 0.58 : heldCradle ? 0.14 : 0.36;
      b.vx -= (1 + rest) * relVn * nx;
      b.vz -= (1 + rest) * relVn * nz;
      if (activeSwing) {
        const lever = 0.55 + t * 0.52;
        b.vx += surfVx * 0.24 * lever;
        b.vz += surfVz * 0.24 * lever;
        if (b.flipperImpactCooldown <= 0) {
          b.flipperImpactCooldown = 0.12;
          if (this.cb.onFlipperImpact) this.cb.onFlipperImpact(d, b, t);
        }
      } else if (heldCradle) {
        b.vx *= 0.84; b.vz *= 0.84;
      }
      return true;
    }
    return false;
  }

  _resolveBallBallCollisions() {
    const n = this.balls.length;
    if (n < 2) return;
    const minDist = this.ballRadius * 2;
    const minDistSq = minDist * minDist;
    for (let i = 0; i < n; i++) {
      const a = this.balls[i];
      if (a.captured || a.ramp) continue;
      for (let j = i + 1; j < n; j++) {
        const b = this.balls[j];
        if (b.captured || b.ramp || Math.abs(a.y - b.y) > minDist * 0.85) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const distSq = dx * dx + dz * dz;
        if (distSq >= minDistSq || distSq < 1e-10) continue;
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        const ov = (minDist - dist) * 0.5;
        a.x -= nx * ov; a.z -= nz * ov; b.x += nx * ov; b.z += nz * ov;
        const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (vn < 0) {
          const imp = -0.94 * vn;
          a.vx -= imp * nx; a.vz -= imp * nz; b.vx += imp * nx; b.vz += imp * nz;
          if (this.cb.onBallCollide) this.cb.onBallCollide(a, b);
        }
      }
    }
  }
}
