// Sub-stepped 2D pinball physics engine (600 Hz internal resolution).
// Handles tapered rotating flippers with angular velocity transfer, static rails,
// one-way gates, slingshots, pop bumpers, drop/standup targets, multiball, and layer-1 ramp splines.

import {
  BALL_RADIUS,
  BALL_SAVE_POST,
  DROP_TARGETS,
  FLIPPERS,
  ONE_WAY_GATES,
  ORBIT_SENSOR,
  PHYSICS,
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

function buildSplineLengths(pts) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1].x - pts[i].x;
    const dy = pts[i + 1].y - pts[i].y;
    const len = Math.hypot(dx, dy);
    segs.push({ x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y, len, start: total });
    total += len;
  }
  return { segs, total };
}

const RAMP_PATH = buildSplineLengths(RAMP_SPLINE);

export function sampleRampSpline(dist) {
  const d = clamp(dist, 0, RAMP_PATH.total);
  for (const s of RAMP_PATH.segs) {
    if (d <= s.start + s.len || s === RAMP_PATH.segs[RAMP_PATH.segs.length - 1]) {
      const localT = s.len > 0 ? clamp((d - s.start) / s.len, 0, 1) : 0;
      return {
        x: s.x1 + (s.x2 - s.x1) * localT,
        y: s.y1 + (s.y2 - s.y1) * localT,
        tx: s.len > 0 ? (s.x2 - s.x1) / s.len : 0,
        ty: s.len > 0 ? (s.y2 - s.y1) / s.len : 1,
        done: d >= RAMP_PATH.total - 0.5,
      };
    }
  }
  return { x: 76, y: 542, tx: 0, ty: 1, done: true };
}

export class PhysicsWorld {
  constructor() {
    this.balls = [];
    this.flippers = FLIPPERS.map((f) => ({
      ...f,
      angle: f.side === 1 ? PHYSICS.flipperDownAngle : Math.PI - PHYSICS.flipperDownAngle,
      omega: 0,
      pressed: false,
    }));
    this.plungerPull = 0;
    this.plungerCharging = false;
    this.plungerReleaseSpeed = 0;
    this.dropTargetsUp = DROP_TARGETS.map(() => true);
    this.bumperFlash = POP_BUMPERS.map(() => 0);
    this.slingFlash = SLINGSHOTS.map(() => 0);
    this.standupFlash = STANDUP_TARGETS.map(() => 0);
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
    this.plungerPull = 0;
    this.plungerCharging = false;
    this.spinnerVel = 0;
  }

  spawnBallInPlunger() {
    const ball = {
      id: this.nextBallId++,
      x: PLUNGER.ballSpawnX,
      y: PLUNGER.ballSpawnY,
      vx: 0,
      vy: 0,
      spin: 0,
      layer: 0, // 0 = main playfield, 1 = elevated wireform ramp
      rampDist: 0,
      rampSpeed: 0,
      inShooterLane: true,
      vaultTimer: 0,
      rolloverCooldown: {},
      orbitCooldown: 0,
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
      vx,
      vy,
      spin: 0,
      layer: 0,
      rampDist: 0,
      rampSpeed: 0,
      inShooterLane: false,
      vaultTimer: 0.45,
      rolloverCooldown: {},
      orbitCooldown: 0,
      trail: [],
    };
    this.balls.push(ball);
    return ball;
  }

  setFlipperInput(leftPressed, rightPressed, tilted = false) {
    this.flippers[0].pressed = !tilted && leftPressed;
    this.flippers[1].pressed = !tilted && rightPressed;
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
      if (b.layer === 0 && b.x > 498 && b.y > 650) {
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
    const { ballSaveActive = false, lockLit = false, tilted = false } = options;
    const events = [];
    const subSteps = PHYSICS.subSteps;
    const dtSub = dt / subSteps;

    // Decay visual flashes & spinner momentum
    for (let i = 0; i < this.bumperFlash.length; i++) {
      this.bumperFlash[i] = Math.max(0, this.bumperFlash[i] - dt * 5.5);
    }
    for (let i = 0; i < this.slingFlash.length; i++) {
      this.slingFlash[i] = Math.max(0, this.slingFlash[i] - dt * 6.0);
    }
    for (let i = 0; i < this.standupFlash.length; i++) {
      this.standupFlash[i] = Math.max(0, this.standupFlash[i] - dt * 4.5);
    }

    if (this.plungerCharging) {
      this.plungerPull = clamp(this.plungerPull + dt * 1.18, 0, 1);
    }

    if (Math.abs(this.spinnerVel) > 0.2) {
      this.spinnerAngle += this.spinnerVel * dt;
      this.spinnerTickAccum += Math.abs(this.spinnerVel) * dt;
      while (this.spinnerTickAccum >= Math.PI) {
        this.spinnerTickAccum -= Math.PI;
        events.push({ type: 'spinner', x: SPINNER.cx, y: SPINNER.cy });
      }
      this.spinnerVel *= Math.pow(0.28, dt);
    } else {
      this.spinnerVel = 0;
    }

    for (let s = 0; s < subSteps; s++) {
      this.stepFlippers(dtSub);

      for (const b of this.balls) {
        if (b.vaultTimer > 0) b.vaultTimer = Math.max(0, b.vaultTimer - dtSub);
        if (b.orbitCooldown > 0) b.orbitCooldown = Math.max(0, b.orbitCooldown - dtSub);
        for (const key of Object.keys(b.rolloverCooldown)) {
          b.rolloverCooldown[key] -= dtSub;
          if (b.rolloverCooldown[key] <= 0) delete b.rolloverCooldown[key];
        }

        if (b.layer === 1) {
          this.stepRampBall(b, dtSub, events);
          continue;
        }

        // Apply gravity & slight felt drag
        b.vy += PHYSICS.gravity * dtSub;
        b.vx *= PHYSICS.dragPerSubStep;
        b.vy *= PHYSICS.dragPerSubStep;

        // Clamp speed to guarantee zero tunneling
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > PHYSICS.maxSpeed) {
          const scale = PHYSICS.maxSpeed / spd;
          b.vx *= scale;
          b.vy *= scale;
        }

        b.x += b.vx * dtSub;
        b.y += b.vy * dtSub;
        b.spin += (b.vx * 0.025 + b.vy * 0.008) * dtSub;

        // Shooter lane plunger seat
        b.inShooterLane = b.x > 499 && b.y > 195;
        if (b.inShooterLane) {
          const headY = PLUNGER.restY + this.plungerPull * PLUNGER.maxPull;
          if (b.y + BALL_RADIUS > headY) {
            b.y = headY - BALL_RADIUS;
            if (b.vy > 0) b.vy = -b.vy * 0.15;
            b.vx *= 0.9;
          }
        }

        // Collide against static playfield geometry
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

        // Sensors (only when active)
        this.checkSensors(b, dtSub, lockLit, tilted, events);
      }

      // Ball-to-ball collisions during multiball
      this.collideBalls();
    }

    // Record short trail for visual speed polish
    for (const b of this.balls) {
      b.trail.push({ x: b.x, y: b.y, layer: b.layer });
      if (b.trail.length > 7) b.trail.shift();
    }

    // Detect drained balls
    const remaining = [];
    for (const b of this.balls) {
      if (b.layer === 0 && b.y - BALL_RADIUS > TABLE_HEIGHT + 10) {
        events.push({ type: 'drain', ballId: b.id, x: b.x });
      } else {
        remaining.push(b);
      }
    }
    this.balls = remaining;

    return events;
  }

  stepRampBall(b, dtSub, events) {
    b.rampSpeed = clamp(b.rampSpeed + 80 * dtSub, 460, 780);
    b.rampDist += b.rampSpeed * dtSub;
    const sample = sampleRampSpline(b.rampDist);
    b.x = sample.x;
    b.y = sample.y;
    b.vx = sample.tx * b.rampSpeed;
    b.vy = sample.ty * b.rampSpeed;
    if (sample.done) {
      b.layer = 0;
      b.x = 76;
      b.y = 548;
      b.vx = 0;
      b.vy = 220;
      events.push({ type: 'ramp-exit', x: b.x, y: b.y });
    }
  }

  stepFlippers(dtSub) {
    for (const f of this.flippers) {
      const prev = f.angle;
      const target =
        f.side === 1
          ? f.pressed
            ? PHYSICS.flipperUpAngle
            : PHYSICS.flipperDownAngle
          : f.pressed
            ? Math.PI - PHYSICS.flipperUpAngle
            : Math.PI - PHYSICS.flipperDownAngle;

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
    // Keep strictly inside outer bounding box safety
    if (b.x - BALL_RADIUS < 16) {
      b.x = 16 + BALL_RADIUS;
      if (b.vx < 0) b.vx = -b.vx * PHYSICS.wallRestitution;
    }
    if (b.x + BALL_RADIUS > TABLE_WIDTH - 16) {
      b.x = TABLE_WIDTH - 16 - BALL_RADIUS;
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
        // If ball approaches from left/playfield moving right (dot(nx, allowNx) < 0), block it!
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
          // Fallback outward normal perpendicular to flipper spine
          nx = Math.sin(f.angle) * (f.side === 1 ? 1 : -1);
          ny = -Math.cos(f.angle) * (f.side === 1 ? 1 : -1);
        }

        // Push ball cleanly out of capsule overlap
        b.x = cp.x + nx * minDist;
        b.y = cp.y + ny * minDist;

        // Instantaneous linear velocity of flipper contact point: v = omega x r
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
            // Crisp solenoid energy transfer up the playfield
            b.vy -= 130 * cp.t;
            events.push({ type: 'flipper-hit', side: f.id, x: cp.x, y: cp.y });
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

        // Kick strongly if hitting the inner facing rubber face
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
        events.push({ type: 'bumper', id: bmp.id, x: bmp.x, y: bmp.y, color: bmp.color });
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
            const impulse = -(1 + 0.88) * relVn * 0.5;
            a.vx -= impulse * nx;
            a.vy -= impulse * ny;
            b.vx += impulse * nx;
            b.vy += impulse * ny;
          }
        }
      }
    }
  }

  checkSensors(b, dtSub, lockLit, tilted, events) {
    if (tilted) return;

    // 1. Top S-U-N rollover lanes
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

    // 2. Eclipse Wireform Ramp capture (moving upward into left ramp mouth)
    if (
      b.vy < -RAMP_TRIGGER.minUpSpeed &&
      Math.hypot(b.x - RAMP_TRIGGER.x, b.y - RAMP_TRIGGER.y) < RAMP_TRIGGER.radius
    ) {
      b.layer = 1;
      b.rampDist = 0;
      b.rampSpeed = clamp(Math.hypot(b.vx, b.vy) * 0.92, 520, 760);
      events.push({ type: 'ramp-enter', x: RAMP_TRIGGER.x, y: RAMP_TRIGGER.y });
      return;
    }

    // 3. Brass Spinner trigger (moving through right Comet lane)
    if (b.x > SPINNER.x1 && b.x < SPINNER.x2 && Math.abs(b.y - SPINNER.cy) < 10 && b.vy < -180) {
      const speedKick = clamp(Math.abs(b.vy) * 0.045, 10, 48);
      if (Math.abs(this.spinnerVel) < speedKick) {
        this.spinnerVel = speedKick;
      }
    }

    // 4. Comet Orbit Loop sensor
    if (b.orbitCooldown <= 0 && b.vy < -220 && Math.hypot(b.x - ORBIT_SENSOR.x, b.y - ORBIT_SENSOR.y) < ORBIT_SENSOR.radius) {
      b.orbitCooldown = 1.4;
      events.push({ type: 'orbit', x: ORBIT_SENSOR.x, y: ORBIT_SENSOR.y });
    }

    // 5. Orrery Vault Scoop capture
    if (b.vaultTimer <= 0 && Math.hypot(b.x - VAULT_SCOOP.x, b.y - VAULT_SCOOP.y) < VAULT_SCOOP.radius) {
      b.vaultTimer = 0.9;
      b.x = VAULT_SCOOP.x;
      b.y = VAULT_SCOOP.y;
      b.vx = VAULT_SCOOP.ejectVx;
      b.vy = VAULT_SCOOP.ejectVy;
      events.push({ type: 'vault', lockLit, x: VAULT_SCOOP.x, y: VAULT_SCOOP.y });
    }
  }
}
