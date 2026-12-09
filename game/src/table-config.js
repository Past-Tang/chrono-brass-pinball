// Playfield geometry, physical constants, and scoring rules for Chrono-Brass.

export const TABLE_WIDTH = 560;
export const TABLE_HEIGHT = 800;
export const BALL_RADIUS = 11;

export const PHYSICS = {
  gravity: 615,
  subSteps: 10,
  dtFrame: 1 / 60,
  dragPerSubStep: 0.9994,
  maxSpeed: 1850,
  wallRestitution: 0.56,
  postRestitution: 0.82,
  flipperRestitution: 0.88,
  flipperUpAngle: -0.50,      // -28.6 deg
  flipperDownAngle: 0.47,     // +26.9 deg
  flipperUpSpeed: 18.5,       // rad/s
  flipperDownSpeed: 12.0,     // rad/s
  bumperImpulse: 640,
  slingshotImpulse: 560,
  plungerMaxImpulse: 1820,
  plungerMinImpulse: 960,
  nudgeImpulseX: 165,
  nudgeImpulseY: -125,
  tiltThreshold: 3.0,
  tiltDecayPerSec: 0.55,
};

export const SCORES = {
  bumper: 1250,
  slingshot: 600,
  rollover: 2000,
  rolloverBank: 15000,
  skillShot: 25000,
  dropTarget: 5000,
  dropBankBonus: 20000,
  standup: 3500,
  spinnerTick: 1500,
  rampShot: 25000,
  orbitLoop: 12000,
  vaultLock: 30000,
  multiballStart: 50000,
  jackpot: 50000,
  ballEndBonusBase: 2500,
};

// Build smooth elliptical dome arch from left wall (22, 215) to right shooter wall (538, 215).
function buildUpperDomeSegments() {
  const cx = 280;
  const cy = 215;
  const rx = 258;
  const ry = 193;
  const count = 28;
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
  // Outer left cabinet rail & drain apron
  { x1: 22, y1: 215, x2: 22, y2: 682, kind: 'rail' },
  { x1: 22, y1: 682, x2: 194, y2: 794, kind: 'apron' },
  // Outer right shooter wall & floor
  { x1: 538, y1: 215, x2: 538, y2: 760, kind: 'rail' },
  { x1: 500, y1: 760, x2: 538, y2: 760, kind: 'rail' },
  // Shooter divider & right drain apron
  { x1: 500, y1: 195, x2: 500, y2: 682, kind: 'divider' },
  { x1: 500, y1: 682, x2: 326, y2: 794, kind: 'apron' },

  // Top S-U-N lane guides
  { x1: 205, y1: 82, x2: 205, y2: 126, kind: 'lane-guide', radius: 5 },
  { x1: 248, y1: 82, x2: 248, y2: 126, kind: 'lane-guide', radius: 5 },
  { x1: 291, y1: 82, x2: 291, y2: 126, kind: 'lane-guide', radius: 5 },
  { x1: 334, y1: 82, x2: 334, y2: 126, kind: 'lane-guide', radius: 5 },

  // Upper shooter/orbit inner curve guiding balls across S-U-N
  { x1: 438, y1: 175, x2: 412, y2: 118, kind: 'guide' },
  { x1: 412, y1: 118, x2: 372, y2: 92, kind: 'guide' },

  // Comet Orbit inner channel divider
  { x1: 400, y1: 315, x2: 412, y2: 245, kind: 'guide' },
  { x1: 412, y1: 245, x2: 400, y2: 190, kind: 'guide' },

  // Eclipse Ramp right cheek guide (left side open so wall-rolling balls never wedge)
  { x1: 128, y1: 328, x2: 116, y2: 262, kind: 'guide' },

  // Left inlane divider & tangent flipper feed rail (zero step at flipper pivot)
  { x1: 58, y1: 542, x2: 58, y2: 632, kind: 'inlane' },
  { x1: 58, y1: 632, x2: 164, y2: 685.5, kind: 'inlane' },

  // Right inlane divider & tangent flipper feed rail (zero step at flipper pivot)
  { x1: 460, y1: 542, x2: 460, y2: 632, kind: 'inlane' },
  { x1: 460, y1: 632, x2: 356, y2: 685.5, kind: 'inlane' },

  // Left slingshot back/bottom walls
  { x1: 98, y1: 542, x2: 98, y2: 614, kind: 'sling-back' },
  { x1: 98, y1: 614, x2: 154, y2: 638, kind: 'sling-back' },

  // Right slingshot back/bottom walls
  { x1: 420, y1: 542, x2: 420, y2: 614, kind: 'sling-back' },
  { x1: 420, y1: 614, x2: 364, y2: 638, kind: 'sling-back' },
];

export const ONE_WAY_GATES = [
  // Shooter exit gate: blocks balls traveling right (vx > 0), allows exit left (vx < 0)
  { x1: 500, y1: 114, x2: 500, y2: 195, allowNx: -1, allowNy: 0 },
];

export const SLINGSHOTS = [
  { id: 'left', x1: 98, y1: 542, x2: 154, y2: 638, nx: 0.857, ny: -0.515 },
  { id: 'right', x1: 420, y1: 542, x2: 364, y2: 638, nx: -0.857, ny: -0.515 },
];

export const FLIPPERS = [
  { id: 'left', side: 1, x: 164, y: 694, length: 78, baseRadius: 11, tipRadius: 7 },
  { id: 'right', side: -1, x: 356, y: 694, length: 78, baseRadius: 11, tipRadius: 7 },
];

export const POP_BUMPERS = [
  { id: 'mercury', label: 'I', x: 258, y: 212, radius: 22, color: '#fbbf24' },
  { id: 'venus', label: 'II', x: 348, y: 228, radius: 22, color: '#10b981' },
  { id: 'mars', label: 'III', x: 296, y: 300, radius: 22, color: '#f43f5e' },
];

export const ROLLOVER_LANES = [
  { id: 'S', label: 'S', x: 226.5, y: 104, radius: 14 },
  { id: 'U', label: 'U', x: 269.5, y: 104, radius: 14 },
  { id: 'N', label: 'N', x: 312.5, y: 104, radius: 14 },
];

export const DROP_TARGETS = [
  { id: 'I', label: 'I', x1: 94, y1: 446, x2: 110, y2: 422, nx: 0.832, ny: 0.555 },
  { id: 'II', label: 'II', x1: 116, y1: 414, x2: 132, y2: 390, nx: 0.832, ny: 0.555 },
  { id: 'III', label: 'III', x1: 138, y1: 382, x2: 154, y2: 358, nx: 0.832, ny: 0.555 },
];

export const STANDUP_TARGETS = [
  { id: 'sol', label: 'SOL', x1: 28, y1: 472, x2: 36, y2: 432, nx: 0.98, ny: 0.196, color: '#fbbf24' },
  { id: 'luna', label: 'LUNA', x1: 492, y1: 462, x2: 484, y2: 422, nx: -0.98, ny: 0.196, color: '#10b981' },
];

export const VAULT_SCOOP = {
  x: 192,
  y: 238,
  radius: 20,
  ejectVx: -135,
  ejectVy: 460,
};

export const SPINNER = {
  x1: 414,
  y1: 282,
  x2: 492,
  y2: 282,
  cx: 453,
  cy: 282,
};

export const ORBIT_SENSOR = {
  x: 453,
  y: 225,
  radius: 26,
};

export const RAMP_TRIGGER = {
  x: 86,
  y: 296,
  radius: 28,
  minUpSpeed: 120,
};

// Elevated layer-1 brass wireform spline (zero self-crossing) returning into Left Inlane.
export const RAMP_SPLINE = [
  { x: 86, y: 288 },
  { x: 84, y: 196 },
  { x: 124, y: 118 },
  { x: 226, y: 74 },
  { x: 344, y: 88 },
  { x: 374, y: 150 },
  { x: 274, y: 174 },
  { x: 144, y: 192 },
  { x: 50, y: 258 },
  { x: 48, y: 418 },
  { x: 76, y: 542 },
];

export const POSTS = [
  { x: 58, y: 542, radius: 6, color: '#e6b85c' },
  { x: 460, y: 542, radius: 6, color: '#e6b85c' },
  { x: 98, y: 542, radius: 5, color: '#f59e0b' },
  { x: 420, y: 542, radius: 5, color: '#f59e0b' },
  { x: 128, y: 328, radius: 6, color: '#e6b85c' },
  { x: 400, y: 315, radius: 6, color: '#e6b85c' },
];

export const BALL_SAVE_POST = {
  x: 260,
  y: 764,
  radius: 9,
};

export const PLUNGER = {
  x: 519,
  restY: 726,
  maxPull: 56,
  ballSpawnX: 519,
  ballSpawnY: 710,
};
