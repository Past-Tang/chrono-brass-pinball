// Sub-stepped 600 Hz pinball physics engine for Chrono-Brass: Solaris Orrery.
// Simulates 3 tapered rotating flippers (including upper-right mini-flipper), dual elevated
// 3D ramp splines, 4 pop bumpers, drop & standup targets, Solar Kickback solenoid, and multiball.

import {
  BALL_RADIUS,
  BALL_SAVE_POST,
  COMET_RAMP_SPLINE,
  COMET_RAMP_TRIGGER,
  DROP_TARGETS,
  ECLIPSE_RAMP_SPLINE,
  ECLIPSE_RAMP_TRIGGER,
  FLIPPERS,
  ONE_WAY_GATES,
  ORBIT_SENSOR,
  PHYSICS,
  PLUNGER,
  POP_BUMPERS,
  POSTS,
  ROLLOVER_LANES,
  sampleCatmullRom3D,
  SLINGSHOTS,
  SOLAR_KICKBACK,
  SPINNER,
  STANDUP_TARGETS,
  STATIC_WALLS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  VAULT_SCOOP,
} from './table-geometry.js';

function clamp(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-8) return { x: x1, y: y1, t: 0 };
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  return { x: x1 + dx * t, y: y1 + dy * t, t };
}

function buildSplineData(controlPts) {
  const pts = sampleCatmullRom3D(controlPts, 6);
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1].x - pts[i].x;
    const dy = pts[i + 1].y - pts[i].y;
    const len = Math.hypot(dx, dy);
    segs.push({
      x1: pts[i].x,
      y1: pts[i].y,
      z1: pts[i].z ?? 0,
      x2: pts[i + 1].x,
      y2: pts[i + 1].y,
      z2: pts[i + 1].z ?? 0,
      len,
      start: total,
    });
    total += len;
  }
  return { segs, total };
}

const ECLIPSE_PATH = buildSplineData(ECLIPSE_RAMP_SPLINE);
const COMET_PATH = buildSplineData(COMET_RAMP_SPLINE);

export function sampleSpline(rampId, dist) {
  const path = rampId === 'comet' ? COMET_PATH : ECLIPSE_PATH;
  const d = clamp(dist, 0, path.total);
  for (const s of path.segs) {
    if (d <= s.start + s.len || s === path.segs[path.segs.length - 1]) {
      const localT = s.len > 0 ? clamp((d - s.start) / s.len, 0, 1) : 0;
      return {
        x: s.x1 + (s.x2 - s.x1) * localT,
        y: s.y1 + (s.y2 - s.y1) * localT,
        z: s.z1 + (s.z2 - s.z1) * localT,
        tx: s.len > 0 ? (s.x2 - s.x1) / s.len : 0,
        ty: s.len > 0 ? (s.y2 - s.y1) / s.len : 1,
        done: d >= path.total - 0.5,
      };
    }
  }
  return { x: 84, y: 578, z: 0, tx: 0, ty: 1, done: true };
}

export class PhysicsEngine {
  constructor() {
    this.balls = [];
    this.flippers = FLIPPERS.map((f) => {
      const down = f.upper ? PHYSICS.upperFlipperDownAngle : PHYSICS.flipperDownAngle;
      return {
        ...f,
        angle: f.side === 1 ? down : Math.PI - down,
        omega: 0,
        pressed: false,
      };
    });
    this.plungerPull = 0;
    this.plungerCharging = false;
    this.dropTargetsUp = DROP_TARGETS.map(() => true);
    this.bumperFlash = POP_BUMPERS.map(() => 0);
    this.slingFlash = SLINGSHOTS.map(() => 0);
    this.standupFlash = STANDUP_TARGETS.map(() => 0);
    this.kickbackFlash = 0;
    this.eclipseRampFlash = 0;
    this.cometRampFlash = 0;
    this.spinnerAngle = 0;
    this.spinnerVel = 0;
    this.spinnerTickAccum = 0;
    this.nextBallId = 1;
  }

  resetTableMechanisms() {
    this.dropTargetsUp = DROP_TARGETS.map(() => true);
    this.bumperFlash.fill(0);
    this.slingFlash.fill(0);
    this.standupFlash.fill(0);
    this.kickbackFlash = 0;
    this.eclipseRampFlash = 0;
    this.cometRampFlash = 0;
    this.plungerPull = 0;
    this.plungerCharging = false;
    this.spinnerVel = 0;
  }

  spawnBallInPlunger() {
    const ball = {
      id: this.nextBallId++,
      x: PLUNGER.ballSpawnX,
      y: PLUNGER.ballSpawnY,
      z: 0,
      vx: 0,
      vy: 0,
      spin: 0,
      layer: 0,
      rampId: null,
      rampDist: 0,
      rampSpeed: 0,
      inShooterLane: true,
      vaultTimer: 0,
      rolloverCooldown: {},
      rampCooldown: 0,
      orbitCooldown: 0,
      kickbackCooldown: 0,
      trail: [],
    };
    this.balls.push(ball);
    return ball;
  }

  spawnBallFromVault(vx = VAULT_SCOOP.ejectVx, vy = VAULT_SCOOP.ejectVy) {
    const ball = {
      id: this.nextBallId++,
      x: VAULT_SCOOP.x,
      y: VAULT_SCOOP.y + 18,
      z: 0,
      vx,
      vy,
      spin: 0,
      layer: 0,
      rampId: null,
      rampDist: 0,
      rampSpeed: 0,
      inShooterLane: false,
      vaultTimer: 0.5,
      rolloverCooldown: {},
      rampCooldown: 0,
      orbitCooldown: 0,
      kickbackCooldown: 0,
      trail: [],
    };
    this.balls.push(ball);
    return ball;
  }

  setFlipperInput(leftPressed, rightPressed, tilted = false) {
    this.flippers[0].pressed = !tilted && leftPressed;
    this.flippers[1].pressed = !tilted && rightPressed;
    this.flippers[2].pressed = !tilted && rightPressed;
  }

  releasePlunger(events) {
    if (!this.plungerCharging) return;
    const pull = this.plungerPull;
    this.plungerCharging = false;
    this.plungerPull = 0;
    if (pull < 0.06) return;

    const launchImpulse =
      PHYSICS.plungerMinImpulse +
      (PHYSICS.plungerMaxImpulse - PHYSICS.plungerMinImpulse) * Math.pow(pull, 0.88);

    let launched = false;
    for (const b of this.balls) {
      if (b.layer === 0 && b.x > 514 && b.y > 680) {
        b.vy = -launchImpulse;
        b.vx = -6;
        launched = true;
      }
    }
    if (launched) {
      events.push({ type: 'plunger', power: pull });
    }
  }

  nudge(dx, dy) {
    for (const b of this.balls) {
      if (b.layer === 0 && !b.inShooterLane) {
        b.vx += dx;
        b.vy += dy;
      }
    }
  }

  step(dt, options = {}) {
    const { ballSaveActive = false, lockLit = false, kickbackLit = false, tilted = false } = options;
    const events = [];
    const subSteps = PHYSICS.subSteps;
    const dtSub = dt / subSteps;

    for (let i = 0; i < this.bumperFlash.length; i++) {
      this.bumperFlash[i] = Math.max(0, this.bumperFlash[i] - dt * 4.8);
    }
    for (let i = 0; i < this.slingFlash.length; i++) {
      this.slingFlash[i] = Math.max(0, this.slingFlash[i] - dt * 5.2);
    }
    for (let i = 0; i < this.standupFlash.length; i++) {
      this.standupFlash[i] = Math.max(0, this.standupFlash[i] - dt * 4.2);
    }
    this.kickbackFlash = Math.max(0, this.kickbackFlash - dt * 3.4);
    this.eclipseRampFlash = Math.max(0, this.eclipseRampFlash - dt * 2.2);
    this.cometRampFlash = Math.max(0, this.cometRampFlash - dt * 2.2);

    if (this.plungerCharging) {
      this.plungerPull = clamp(this.plungerPull + dt * 1.15, 0, 1);
    }

    if (Math.abs(this.spinnerVel) > 0.2) {
      this.spinnerAngle += this.spinnerVel * dt;
      this.spinnerTickAccum += Math.abs(this.spinnerVel) * dt;
      while (this.spinnerTickAccum >= Math.PI) {
        this.spinnerTickAccum -= Math.PI;
        events.push({ type: 'spinner', x: SPINNER.cx, y: SPINNER.cy });
      }
      this.spinnerVel *= Math.pow(0.3, dt);
    } else {
      this.spinnerVel = 0;
    }

    for (let s = 0; s < subSteps; s++) {
      this.stepFlippers(dtSub);

      for (const b of this.balls) {
        if (b.vaultTimer > 0) b.vaultTimer = Math.max(0, b.vaultTimer - dtSub);
        if (b.rampCooldown > 0) b.rampCooldown = Math.max(0, b.rampCooldown - dtSub);
        if (b.orbitCooldown > 0) b.orbitCooldown = Math.max(0, b.orbitCooldown - dtSub);
        if (b.kickbackCooldown > 0) b.kickbackCooldown = Math.max(0, b.kickbackCooldown - dtSub);
        for (const key of Object.keys(b.rolloverCooldown)) {
          b.rolloverCooldown[key] -= dtSub;
          if (b.rolloverCooldown[key] <= 0) delete b.rolloverCooldown[key];
        }

        if (b.layer > 0) {
          this.stepRampBall(b, dtSub, events);
          continue;
        }

        b.z = 0;
        b.vy += PHYSICS.gravity * dtSub;
        b.vx *= PHYSICS.dragPerSubStep;
        b.vy *= PHYSICS.dragPerSubStep;

        const spd = Math.hypot(b.vx, b.vy);
        if (spd > PHYSICS.maxSpeed) {
          const scale = PHYSICS.maxSpeed / spd;
          b.vx *= scale;
          b.vy *= scale;
        }

        b.x += b.vx * dtSub;
        b.y += b.vy * dtSub;
        b.spin += (b.vx * 0.024 + b.vy * 0.008) * dtSub;

        b.inShooterLane = b.x > 515 && b.y > 200;
        if (b.inShooterLane) {
          const headY = PLUNGER.restY + this.plungerPull * PLUNGER.maxPull;
          if (b.y + BALL_RADIUS > headY) {
            b.y = headY - BALL_RADIUS;
            if (b.vy > 0) b.vy = -b.vy * 0.14;
            b.vx *= 0.9;
          }
        }

        this.collideStaticWalls(b);
        this.collideOneWayGates(b);
        this.collidePosts(b);
        if (ballSaveActive && !tilted) {
          this.collideCirclePost(b, BALL_SAVE_POST.x, BALL_SAVE_POST.y, BALL_SAVE_POST.radius, 0.92);
        }
        this.collideFlippers(b, events);
        if (!tilted) {
          this.collideSlingshots(b, events);
          this.collideBumpers(b, events);
          this.collideDropTargets(b, events);
          this.collideStandupTargets(b, events);
        } else {
          this.collideSlingshotsPassive(b);
        }

        this.checkSensors(b, lockLit, kickbackLit, tilted, events);
      }

      this.collideBalls();
    }

    for (const b of this.balls) {
      b.trail.push({ x: b.x, y: b.y, z: b.z, layer: b.layer });
      if (b.trail.length > 10) b.trail.shift();
    }

    const remaining = [];
    for (const b of this.balls) {
      if (b.layer === 0 && b.y - BALL_RADIUS > TABLE_HEIGHT + 12) {
        events.push({ type: 'drain', ballId: b.id, x: b.x });
      } else {
        remaining.push(b);
      }
    }
    this.balls = remaining;
    return events;
  }

  stepRampBall(b, dtSub, events) {
    b.rampSpeed = clamp(b.rampSpeed + 90 * dtSub, 500, 820);
    b.rampDist += b.rampSpeed * dtSub;
    const sample = sampleSpline(b.rampId, b.rampDist);
    b.x = sample.x;
    b.y = sample.y;
    b.z = sample.z;
    b.vx = sample.tx * b.rampSpeed;
    b.vy = sample.ty * b.rampSpeed;
    if (sample.done) {
      const isComet = b.rampId === 'comet';
      b.layer = 0;
      b.rampId = null;
      b.z = 0;
      b.x = isComet ? 456 : 84;
      b.y = 584;
      b.vx = 0;
      b.vy = 235;
      events.push({ type: 'ramp-exit', rampId: isComet ? 'comet' : 'eclipse', x: b.x, y: b.y });
    }
  }

  stepFlippers(dtSub) {
    for (const f of this.flippers) {
      const prev = f.angle;
      const up = f.upper ? PHYSICS.upperFlipperUpAngle : PHYSICS.flipperUpAngle;
      const down = f.upper ? PHYSICS.upperFlipperDownAngle : PHYSICS.flipperDownAngle;
      const target = f.side === 1 ? (f.pressed ? up : down) : f.pressed ? Math.PI - up : Math.PI - down;

      const diff = target - f.angle;
      const maxDelta = (f.pressed ? PHYSICS.flipperUpSpeed : PHYSICS.flipperDownSpeed) * dtSub;
      if (Math.abs(diff) <= maxDelta) {
        f.angle = target;
      } else {
        f.angle += Math.sign(diff) * maxDelta;
      }
      f.omega = (f.angle - prev) / dtSub;
    }
  }

  collideStaticWalls(b) {
    if (b.x - BALL_RADIUS < 18) {
      b.x = 18 + BALL_RADIUS;
      if (b.vx < 0) b.vx = -b.vx * PHYSICS.wallRestitution;
    }
    if (b.x + BALL_RADIUS > TABLE_WIDTH - 18) {
      b.x = TABLE_WIDTH - 18 - BALL_RADIUS;
      if (b.vx > 0) b.vx = -b.vx * PHYSICS.wallRestitution;
    }
    if (b.y - BALL_RADIUS < 16) {
      b.y = 16 + BALL_RADIUS;
      if (b.vy < 0) b.vy = -b.vy * PHYSICS.wallRestitution;
    }

    for (const seg of STATIC_WALLS) {
      const halfThick = seg.radius ?? 2.5;
      const cp = closestPointOnSegment(b.x, b.y, seg.x1, seg.y1, seg.x2, seg.y2);
      const dx = b.x - cp.x;
      const dy = b.y - cp.y;
      const dist = Math.hypot(dx, dy);
      const minDist = BALL_RADIUS + halfThick;
      if (dist < minDist && dist > 1e-6) {
        const nx = dx / dist;
        const ny = dy / dist;
        b.x += nx * (minDist - dist);
        b.y += ny * (minDist - dist);
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          const rest = seg.kind === 'apron' ? 0.35 : PHYSICS.wallRestitution;
          b.vx -= (1 + rest) * vn * nx;
          b.vy -= (1 + rest) * vn * ny;
        }
      }
    }
  }

  collideOneWayGates(b) {
    for (const g of ONE_WAY_GATES) {
      const cp = closestPointOnSegment(b.x, b.y, g.x1, g.y1, g.x2, g.y2);
      const dx = b.x - cp.x;
      const dy = b.y - cp.y;
      const dist = Math.hypot(dx, dy);
      const minDist = BALL_RADIUS + 3;
      if (dist < minDist && dist > 1e-6) {
        const nx = dx / dist;
        const ny = dy / dist;
        const approachingFromBlockedSide = nx * g.allowNx + ny * g.allowNy > 0.2 && b.vx > 0;
        if (approachingFromBlockedSide) {
          b.x += nx * (minDist - dist);
          b.y += ny * (minDist - dist);
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            b.vx -= (1 + PHYSICS.wallRestitution) * vn * nx;
            b.vy -= (1 + PHYSICS.wallRestitution) * vn * ny;
          }
        }
      }
    }
  }

  collidePosts(b) {
    for (const p of POSTS) {
      this.collideCirclePost(b, p.x, p.y, p.radius, PHYSICS.postRestitution);
    }
  }

  collideCirclePost(b, cx, cy, r, restitution) {
    const dx = b.x - cx;
    const dy = b.y - cy;
    const dist = Math.hypot(dx, dy);
    const minDist = BALL_RADIUS + r;
    if (dist < minDist && dist > 1e-6) {
      const nx = dx / dist;
      const ny = dy / dist;
      b.x += nx * (minDist - dist);
      b.y += ny * (minDist - dist);
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        b.vx -= (1 + restitution) * vn * nx;
        b.vy -= (1 + restitution) * vn * ny;
      }
    }
  }

  collideFlippers(b, events) {
    for (const f of this.flippers) {
      const tipX = f.x + Math.cos(f.angle) * f.length;
      const tipY = f.y + Math.sin(f.angle) * f.length;
      const cp = closestPointOnSegment(b.x, b.y, f.x, f.y, tipX, tipY);
      const localRadius = f.baseRadius + (f.tipRadius - f.baseRadius) * cp.t;
      const dx = b.x - cp.x;
      const dy = b.y - cp.y;
      const dist = Math.hypot(dx, dy);
      const minDist = BALL_RADIUS + localRadius;

      if (dist < minDist) {
        let nx;
        let ny;
        if (dist > 1e-5) {
          nx = dx / dist;
          ny = dy / dist;
        } else {
          nx = Math.sin(f.angle) * (f.side === 1 ? 1 : -1);
          ny = -Math.cos(f.angle) * (f.side === 1 ? 1 : -1);
        }

        b.x = cp.x + nx * minDist;
        b.y = cp.y + ny * minDist;

        const rx = cp.x - f.x;
        const ry = cp.y - f.y;
        const vFlipX = -f.omega * ry;
        const vFlipY = f.omega * rx;

        const relVx = b.vx - vFlipX;
        const relVy = b.vy - vFlipY;
        const relVn = relVx * nx + relVy * ny;

        if (relVn < 0) {
          const swingActive = Math.abs(f.omega) > 2.0;
          const rest = swingActive ? PHYSICS.flipperRestitution : 0.42;
          const newRelVn = -rest * relVn;
          const impulseN = newRelVn - relVn;
          b.vx = relVx + impulseN * nx + vFlipX;
          b.vy = relVy + impulseN * ny + vFlipY;

          if (swingActive && ny < -0.15) {
            b.vy -= (f.upper ? 95 : 140) * cp.t;
            if (f.upper) b.vx -= 145 * cp.t;
            events.push({ type: 'flipper-hit', side: f.id, x: cp.x, y: cp.y });
          } else if (!swingActive) {
            // Gentle rubber cradling friction when holding a flipper up to trap & aim a ball
            const tx = -ny;
            const ty = nx;
            const vt = b.vx * tx + b.vy * ty;
            b.vx -= vt * 0.14 * tx;
            b.vy -= vt * 0.14 * ty;
          }
        }
      }
    }
  }

  collideSlingshots(b, events) {
    for (let i = 0; i < SLINGSHOTS.length; i++) {
      const s = SLINGSHOTS[i];
      const cp = closestPointOnSegment(b.x, b.y, s.x1, s.y1, s.x2, s.y2);
      const dx = b.x - cp.x;
      const dy = b.y - cp.y;
      const dist = Math.hypot(dx, dy);
      const minDist = BALL_RADIUS + 3.5;
      if (dist < minDist && dist > 1e-6) {
        const nx = dx / dist;
        const ny = dy / dist;
        b.x += nx * (minDist - dist);
        b.y += ny * (minDist - dist);

        const facing = nx * s.nx + ny * s.ny > 0.35;
        if (facing) {
          const tangentKick = (b.vx * -s.ny + b.vy * s.nx) * 0.12;
          b.vx = s.nx * PHYSICS.slingshotImpulse - s.ny * tangentKick;
          b.vy = s.ny * PHYSICS.slingshotImpulse + s.nx * tangentKick;
          this.slingFlash[i] = 1.0;
          events.push({ type: 'slingshot', id: s.id, x: cp.x, y: cp.y });
        } else {
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            b.vx -= 1.5 * vn * nx;
            b.vy -= 1.5 * vn * ny;
          }
        }
      }
    }
  }

  collideSlingshotsPassive(b) {
    for (const s of SLINGSHOTS) {
      const cp = closestPointOnSegment(b.x, b.y, s.x1, s.y1, s.x2, s.y2);
      const dx = b.x - cp.x;
      const dy = b.y - cp.y;
      const dist = Math.hypot(dx, dy);
      const minDist = BALL_RADIUS + 3.5;
      if (dist < minDist && dist > 1e-6) {
        const nx = dx / dist;
        const ny = dy / dist;
        b.x += nx * (minDist - dist);
        b.y += ny * (minDist - dist);
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= 1.45 * vn * nx;
          b.vy -= 1.45 * vn * ny;
        }
      }
    }
  }

  collideBumpers(b, events) {
    for (let i = 0; i < POP_BUMPERS.length; i++) {
      const bmp = POP_BUMPERS[i];
      const dx = b.x - bmp.x;
      const dy = b.y - bmp.y;
      const dist = Math.hypot(dx, dy);
      const minDist = BALL_RADIUS + bmp.radius;
      if (dist < minDist && dist > 1e-6) {
        const nx = dx / dist;
        const ny = dy / dist;
        b.x = bmp.x + nx * minDist;
        b.y = bmp.y + ny * minDist;
        const kick = PHYSICS.bumperImpulse;
        const tangentVel = b.vx * -ny + b.vy * nx;
        b.vx = nx * kick - ny * tangentVel * 0.18;
        b.vy = ny * kick + nx * tangentVel * 0.18;
        this.bumperFlash[i] = 1.0;
        events.push({ type: 'bumper', index: i, id: bmp.id, x: bmp.x, y: bmp.y, color: bmp.color });
      }
    }
  }

  collideDropTargets(b, events) {
    for (let i = 0; i < DROP_TARGETS.length; i++) {
      if (!this.dropTargetsUp[i]) continue;
      const dt = DROP_TARGETS[i];
      const cp = closestPointOnSegment(b.x, b.y, dt.x1, dt.y1, dt.x2, dt.y2);
      const dx = b.x - cp.x;
      const dy = b.y - cp.y;
      const dist = Math.hypot(dx, dy);
      const minDist = BALL_RADIUS + 4.5;
      if (dist < minDist && dist > 1e-6) {
        const nx = dx / dist;
        const ny = dy / dist;
        b.x += nx * (minDist - dist);
        b.y += ny * (minDist - dist);
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= 1.65 * vn * nx;
          b.vy -= 1.65 * vn * ny;
        }
        this.dropTargetsUp[i] = false;
        events.push({ type: 'drop-target', index: i, label: dt.label, x: cp.x, y: cp.y });
      }
    }
  }

  collideStandupTargets(b, events) {
    for (let i = 0; i < STANDUP_TARGETS.length; i++) {
      const st = STANDUP_TARGETS[i];
      const cp = closestPointOnSegment(b.x, b.y, st.x1, st.y1, st.x2, st.y2);
      const dx = b.x - cp.x;
      const dy = b.y - cp.y;
      const dist = Math.hypot(dx, dy);
      const minDist = BALL_RADIUS + 5;
      if (dist < minDist && dist > 1e-6) {
        const nx = dx / dist;
        const ny = dy / dist;
        b.x += nx * (minDist - dist);
        b.y += ny * (minDist - dist);
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= 1.75 * vn * nx;
          b.vy -= 1.75 * vn * ny;
        }
        if (this.standupFlash[i] < 0.35) {
          this.standupFlash[i] = 1.0;
          events.push({ type: 'standup', id: st.id, label: st.label, x: cp.x, y: cp.y, color: st.color });
        }
      }
    }
  }

  collideBalls() {
    for (let i = 0; i < this.balls.length; i++) {
      const a = this.balls[i];
      if (a.layer !== 0) continue;
      for (let j = i + 1; j < this.balls.length; j++) {
        const b = this.balls[j];
        if (b.layer !== 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = BALL_RADIUS * 2;
        if (dist < minDist && dist > 1e-6) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const dvx = b.vx - a.vx;
          const dvy = b.vy - a.vy;
          const relVn = dvx * nx + dvy * ny;
          if (relVn < 0) {
            const impulse = -(1 + 0.89) * relVn * 0.5;
            a.vx -= impulse * nx;
            a.vy -= impulse * ny;
            b.vx += impulse * nx;
            b.vy += impulse * ny;
          }
        }
      }
    }
  }

  checkSensors(b, lockLit, kickbackLit, tilted, events) {
    if (tilted) return;

    // 1. Solar Kickback solenoid in left outlane
    if (
      kickbackLit &&
      b.kickbackCooldown <= 0 &&
      b.vy > 40 &&
      Math.hypot(b.x - SOLAR_KICKBACK.x, b.y - SOLAR_KICKBACK.y) < SOLAR_KICKBACK.radius + BALL_RADIUS * 0.4
    ) {
      b.kickbackCooldown = 1.2;
      b.vy = PHYSICS.kickbackImpulseY;
      b.vx = PHYSICS.kickbackImpulseX;
      this.kickbackFlash = 1.0;
      events.push({ type: 'kickback', x: SOLAR_KICKBACK.x, y: SOLAR_KICKBACK.y });
      return;
    }

    // 2. Top S-U-N rollover lanes
    for (let i = 0; i < ROLLOVER_LANES.length; i++) {
      const lane = ROLLOVER_LANES[i];
      if (!b.rolloverCooldown[lane.id]) {
        const d = Math.hypot(b.x - lane.x, b.y - lane.y);
        if (d < lane.radius + BALL_RADIUS * 0.4) {
          b.rolloverCooldown[lane.id] = 0.55;
          events.push({ type: 'rollover', index: i, id: lane.id, x: lane.x, y: lane.y });
        }
      }
    }

    // 3. Left Eclipse Wireform Ramp capture
    if (
      b.rampCooldown <= 0 &&
      b.vy < -ECLIPSE_RAMP_TRIGGER.minUpSpeed &&
      Math.hypot(b.x - ECLIPSE_RAMP_TRIGGER.x, b.y - ECLIPSE_RAMP_TRIGGER.y) < ECLIPSE_RAMP_TRIGGER.radius
    ) {
      b.rampCooldown = 1.2;
      b.layer = 1;
      b.rampId = 'eclipse';
      b.rampDist = 0;
      b.rampSpeed = clamp(Math.hypot(b.vx, b.vy) * 0.94, 540, 800);
      this.eclipseRampFlash = 1.0;
      events.push({ type: 'ramp-enter', rampId: 'eclipse', x: ECLIPSE_RAMP_TRIGGER.x, y: ECLIPSE_RAMP_TRIGGER.y });
      return;
    }

    // 4. Right Brass Turbine Spinner
    if (b.x > SPINNER.x1 && b.x < SPINNER.x2 && Math.abs(b.y - SPINNER.cy) < 11 && b.vy < -170) {
      const speedKick = clamp(Math.abs(b.vy) * 0.048, 12, 52);
      if (Math.abs(this.spinnerVel) < speedKick) {
        this.spinnerVel = speedKick;
      }
    }

    // 5. Right Comet Sapphire Ramp (below ORBIT_SENSOR, dedicated cooldown — never locked out!)
    if (
      b.rampCooldown <= 0 &&
      b.vy < -COMET_RAMP_TRIGGER.minUpSpeed &&
      Math.hypot(b.x - COMET_RAMP_TRIGGER.x, b.y - COMET_RAMP_TRIGGER.y) < COMET_RAMP_TRIGGER.radius
    ) {
      b.rampCooldown = 1.3;
      b.orbitCooldown = 1.3;
      b.layer = 2;
      b.rampId = 'comet';
      b.rampDist = 0;
      b.rampSpeed = clamp(Math.hypot(b.vx, b.vy) * 0.92, 560, 820);
      this.cometRampFlash = 1.0;
      events.push({ type: 'ramp-enter', rampId: 'comet', x: COMET_RAMP_TRIGGER.x, y: COMET_RAMP_TRIGGER.y });
      return;
    }

    // 6. Upper-right Comet Orbit Loop sensor (triggered by mid-speed shots curving around top arch)
    if (b.orbitCooldown <= 0 && b.vy < -180 && Math.hypot(b.x - ORBIT_SENSOR.x, b.y - ORBIT_SENSOR.y) < ORBIT_SENSOR.radius) {
      b.orbitCooldown = 1.4;
      events.push({ type: 'orbit', x: ORBIT_SENSOR.x, y: ORBIT_SENSOR.y });
    }

    // 6. Orrery Vault Scoop
    if (b.vaultTimer <= 0 && Math.hypot(b.x - VAULT_SCOOP.x, b.y - VAULT_SCOOP.y) < VAULT_SCOOP.radius) {
      b.vaultTimer = 0.95;
      b.x = VAULT_SCOOP.x;
      b.y = VAULT_SCOOP.y;
      b.vx = VAULT_SCOOP.ejectVx;
      b.vy = VAULT_SCOOP.ejectVy;
      events.push({ type: 'vault', lockLit, x: VAULT_SCOOP.x, y: VAULT_SCOOP.y });
    }
  }
}
