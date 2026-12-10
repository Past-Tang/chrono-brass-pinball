// Playfield geometry, physical constants, ramps, and scoring tables for Chrono-Brass: Solaris Orrery.

export const TABLE_WIDTH = 580;
export const TABLE_HEIGHT = 860;
export const BALL_RADIUS = 11.5;

export const PHYSICS = {
  gravity: 635,
  subSteps: 10,
  dtFrame: 1 / 60,
  dragPerSubStep: 0.99945,
  maxSpeed: 1920,
  wallRestitution: 0.56,
  postRestitution: 0.84,
  flipperRestitution: 0.89,
  flipperUpAngle: -0.52,
  flipperDownAngle: 0.46,
  upperFlipperUpAngle: -0.44,
  upperFlipperDownAngle: 0.54,
  flipperUpSpeed: 19.5,
  flipperDownSpeed: 12.5,
  bumperImpulse: 675,
  slingshotImpulse: 590,
  kickbackImpulseY: -1020,
  kickbackImpulseX: 115,
  plungerMaxImpulse: 1900,
  plungerMinImpulse: 980,
  nudgeImpulseX: 170,
  nudgeImpulseY: -130,
  tiltThreshold: 3.0,
  tiltDecayPerSec: 0.52,
};

export const SCORES = {
  bumper: 1500,
  slingshot: 750,
  rollover: 2500,
  rolloverBank: 18000,
  skillShot: 30000,
  dropTarget: 6000,
  dropBankBonus: 25000,
  standup: 4000,
  spinnerTick: 1800,
  eclipseRamp: 28000,
  cometRamp: 32000,
  orbitLoop: 14000,
  vaultLock: 35000,
  multiballStart: 60000,
  jackpot: 75000,
  superJackpot: 150000,
  kickbackSave: 10000,
  ballEndBonusBase: 3000,
};

function buildUpperDomeSegments() {
  const cx = 290;
  const cy = 215;
  const rx = 266;
  const ry = 195;
  const count = 32;
  const segs = [];
  for (let i = 0; i < count; i++) {
    const a0 = Math.PI + (Math.PI * i) / count;
    const a1 = Math.PI + (Math.PI * (i + 1)) / count;
    segs.push({
      x1: cx + Math.cos(a0) * rx,
      y1: cy + Math.sin(a0) * ry,
      x2: cx + Math.cos(a1) * rx,
      y2: cy + Math.sin(a1) * ry,
      kind: 'rail',
    });
  }
  return segs;
}

export const STATIC_WALLS = [
  ...buildUpperDomeSegments(),
  // Left outer wall and drain apron
  { x1: 24, y1: 215, x2: 24, y2: 728, kind: 'rail' },
  { x1: 24, y1: 728, x2: 202, y2: 850, kind: 'apron' },
  // Right outer shooter wall and plunger floor
  { x1: 556, y1: 215, x2: 556, y2: 822, kind: 'rail' },
  { x1: 516, y1: 822, x2: 556, y2: 822, kind: 'rail' },
  // Shooter lane divider and right drain apron
  { x1: 516, y1: 200, x2: 516, y2: 728, kind: 'divider' },
  { x1: 516, y1: 728, x2: 338, y2: 850, kind: 'apron' },

  // Top S-U-N rollover lane guides
  { x1: 202, y1: 78, x2: 202, y2: 126, kind: 'lane-guide', radius: 5 },
  { x1: 246, y1: 78, x2: 246, y2: 126, kind: 'lane-guide', radius: 5 },
  { x1: 290, y1: 78, x2: 290, y2: 126, kind: 'lane-guide', radius: 5 },
  { x1: 334, y1: 78, x2: 334, y2: 126, kind: 'lane-guide', radius: 5 },

  // Upper shooter arch inner deflector toward S-U-N lanes
  { x1: 452, y1: 174, x2: 422, y2: 114, kind: 'guide' },
  { x1: 422, y1: 114, x2: 378, y2: 88, kind: 'guide' },

  // Comet Orbit inner cheek wall
  { x1: 412, y1: 330, x2: 422, y2: 256, kind: 'guide' },
  { x1: 422, y1: 256, x2: 412, y2: 196, kind: 'guide' },

  // Eclipse Ramp right cheek guide
  { x1: 128, y1: 344, x2: 116, y2: 274, kind: 'guide' },

  // Upper-right mini-flipper smooth feed guide
  { x1: 514, y1: 374, x2: 494, y2: 436, kind: 'inlane' },

  // Left inlane divider and tangent flipper feed rail
  { x1: 64, y1: 580, x2: 64, y2: 678, kind: 'inlane' },
  { x1: 64, y1: 678, x2: 170, y2: 735.5, kind: 'inlane' },

  // Right inlane divider and tangent flipper feed rail
  { x1: 476, y1: 580, x2: 476, y2: 678, kind: 'inlane' },
  { x1: 476, y1: 678, x2: 370, y2: 735.5, kind: 'inlane' },

  // Left slingshot housing back walls
  { x1: 104, y1: 578, x2: 104, y2: 654, kind: 'sling-back' },
  { x1: 104, y1: 654, x2: 158, y2: 678, kind: 'sling-back' },

  // Right slingshot housing back walls
  { x1: 436, y1: 578, x2: 436, y2: 654, kind: 'sling-back' },
  { x1: 436, y1: 654, x2: 382, y2: 678, kind: 'sling-back' },
];

export const ONE_WAY_GATES = [
  { x1: 516, y1: 112, x2: 516, y2: 200, allowNx: -1, allowNy: 0 },
];

export const SLINGSHOTS = [
  { id: 'left', x1: 104, y1: 578, x2: 158, y2: 678, bx: 104, by: 654, nx: 0.88, ny: -0.475 },
  { id: 'right', x1: 436, y1: 578, x2: 382, y2: 678, bx: 436, by: 654, nx: -0.88, ny: -0.475 },
];

export const FLIPPERS = [
  { id: 'left', side: 1, x: 170, y: 744, length: 82, baseRadius: 11.5, tipRadius: 7.5, upper: false },
  { id: 'right', side: -1, x: 370, y: 744, length: 82, baseRadius: 11.5, tipRadius: 7.5, upper: false },
  { id: 'upper-right', side: -1, x: 494, y: 444, length: 54, baseRadius: 9, tipRadius: 6, upper: true },
];

export const POP_BUMPERS = [
  { id: 'solis', label: 'I', name: 'SOLIS', x: 258, y: 222, radius: 23, color: '#fbbf24', glow: '#f59e0b' },
  { id: 'veridis', label: 'II', name: 'VERIDIS', x: 352, y: 236, radius: 23, color: '#10b981', glow: '#34d399' },
  { id: 'ignis', label: 'III', name: 'IGNIS', x: 298, y: 306, radius: 23, color: '#f43f5e', glow: '#fb7185' },
  { id: 'aether', label: 'IV', name: 'AETHER', x: 226, y: 302, radius: 20, color: '#38bdf8', glow: '#7dd3fc' },
];

export const ROLLOVER_LANES = [
  { id: 'S', label: 'S', x: 224, y: 102, radius: 14 },
  { id: 'U', label: 'U', x: 268, y: 102, radius: 14 },
  { id: 'N', label: 'N', x: 312, y: 102, radius: 14 },
];

export const DROP_TARGETS = [
  { id: 'I', label: 'I', x1: 96, y1: 476, x2: 112, y2: 448, nx: 0.868, ny: 0.496 },
  { id: 'II', label: 'II', x1: 118, y1: 438, x2: 134, y2: 410, nx: 0.868, ny: 0.496 },
  { id: 'III', label: 'III', x1: 140, y1: 400, x2: 156, y2: 372, nx: 0.868, ny: 0.496 },
];

export const STANDUP_TARGETS = [
  { id: 'sol', label: 'SOL', x1: 30, y1: 504, x2: 38, y2: 462, nx: 0.98, ny: 0.19, color: '#fbbf24' },
  { id: 'luna', label: 'LUNA', x1: 508, y1: 530, x2: 500, y2: 488, nx: -0.98, ny: 0.19, color: '#34d399' },
];

export const VAULT_SCOOP = {
  x: 178,
  y: 224,
  radius: 21,
  ejectVx: -135,
  ejectVy: 485,
};

export const SPINNER = {
  x1: 422,
  y1: 296,
  x2: 512,
  y2: 296,
  cx: 467,
  cy: 296,
};

export const ORBIT_SENSOR = {
  x: 452,
  y: 150,
  radius: 30,
};

export const ECLIPSE_RAMP_TRIGGER = {
  x: 84,
  y: 316,
  radius: 30,
  minUpSpeed: 115,
};

// Positioned below ORBIT_SENSOR so fast right-lane shots enter Comet Ramp without being locked out.
export const COMET_RAMP_TRIGGER = {
  x: 467,
  y: 244,
  radius: 34,
  minUpSpeed: 240,
};

export const SOLAR_KICKBACK = {
  x: 44,
  y: 688,
  radius: 18,
};

// Elevated Left Eclipse Brass Wireform Ramp: zero self-crossing, clear of S-U-N lanes & drop bank.
export const ECLIPSE_RAMP_SPLINE = [
  { x: 84, y: 314, z: 2 },
  { x: 96, y: 222, z: 18 },
  { x: 118, y: 142, z: 32 },
  { x: 162, y: 74, z: 42 },
  { x: 122, y: 54, z: 44 },
  { x: 64, y: 108, z: 40 },
  { x: 42, y: 214, z: 34 },
  { x: 42, y: 368, z: 24 },
  { x: 52, y: 492, z: 12 },
  { x: 82, y: 576, z: 2 },
];

// Elevated Right Comet Sapphire Glass Ramp: wide top arch, clear of S-U-N, upper flipper & slingshot.
export const COMET_RAMP_SPLINE = [
  { x: 467, y: 238, z: 2 },
  { x: 468, y: 156, z: 22 },
  { x: 440, y: 86, z: 38 },
  { x: 386, y: 76, z: 42 },
  { x: 368, y: 136, z: 38 },
  { x: 406, y: 248, z: 30 },
  { x: 416, y: 404, z: 20 },
  { x: 456, y: 512, z: 10 },
  { x: 456, y: 576, z: 2 },
];

// Shared 3D Catmull-Rom spline sampler used by both PhysicsEngine and TableRenderer.
export function sampleCatmullRom3D(controlPts, subdivisions = 7) {
  const out = [];
  for (let i = 0; i < controlPts.length - 1; i++) {
    const p0 = controlPts[Math.max(0, i - 1)];
    const p1 = controlPts[i];
    const p2 = controlPts[i + 1];
    const p3 = controlPts[Math.min(controlPts.length - 1, i + 2)];
    for (let s = 0; s < subdivisions; s++) {
      const t = s / subdivisions;
      const t2 = t * t;
      const t3 = t2 * t;
      const interp = (a, b, c, d) =>
        0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({
        x: interp(p0.x, p1.x, p2.x, p3.x),
        y: interp(p0.y, p1.y, p2.y, p3.y),
        z: Math.max(0, interp(p0.z ?? 0, p1.z ?? 0, p2.z ?? 0, p3.z ?? 0)),
      });
    }
  }
  out.push(controlPts[controlPts.length - 1]);
  return out;
}

export const POSTS = [
  { x: 64, y: 580, radius: 6.5, color: '#fbbf24' },
  { x: 476, y: 580, radius: 6.5, color: '#fbbf24' },
  { x: 104, y: 578, radius: 5.5, color: '#f59e0b' },
  { x: 436, y: 578, radius: 5.5, color: '#f59e0b' },
  { x: 128, y: 344, radius: 6.5, color: '#e6b85c' },
  { x: 412, y: 330, radius: 6.5, color: '#38bdf8' },
  { x: 514, y: 374, radius: 5.5, color: '#e6b85c' },
];

export const BALL_SAVE_POST = {
  x: 270,
  y: 816,
  radius: 9.5,
};

export const PLUNGER = {
  x: 536,
  restY: 774,
  maxPull: 60,
  ballSpawnX: 536,
  ballSpawnY: 758,
};
