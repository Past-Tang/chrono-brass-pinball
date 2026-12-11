// Chrono-Brass: Solaris Orrery 3D — Widebody Pinball Table Geometry (1:1 Three.js world space)

export const TABLE_DIMS = Object.freeze({
  playfieldMinX: -6.50,
  playfieldMaxX: 6.50,
  dividerX: 6.62,
  shooterMinX: 6.74,
  shooterMaxX: 7.90,
  shooterCenterX: 7.32,
  topZ: -13.00,
  bottomZ: 13.00,
  drainZ: 11.60,
  plungerRestZ: 10.65,
  ballRadius: 0.43,
  archCenterX: 0.70,
  archCenterZ: -6.60,
  archRadiusX: 7.20,
  archRadiusZ: 6.40,
});

export function sampleEllipticalArc(cx, cz, rx, rz, startAngle, endAngle, segments) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = startAngle + (endAngle - startAngle) * (i / segments);
    pts.push({ x: cx + Math.cos(a) * rx, z: cz - Math.sin(a) * rz });
  }
  return pts;
}

export function polylineToSegments(points, tag = 'wall', restitution = 0.56) {
  const segs = [];
  for (let i = 0; i < points.length - 1; i++) {
    segs.push({ ax: points[i].x, az: points[i].z, bx: points[i + 1].x, bz: points[i + 1].z, tag, restitution });
  }
  return segs;
}

export function buildRampSpline(controlPoints, samples = 96) {
  const pts = controlPoints;
  const n = pts.length;
  const cr = (v0, v1, v2, v3, t, t2, t3) =>
    0.5 * ((2 * v1) + (-v0 + v2) * t + (2 * v0 - 5 * v1 + 4 * v2 - v3) * t2 + (-v0 + 3 * v1 - 3 * v2 + v3) * t3);
  const sampled = [];
  const cumLen = [0];
  let totalLength = 0;

  for (let i = 0; i <= samples; i++) {
    const scaled = Math.max(0, Math.min(n - 1 - 1e-6, (i / samples) * (n - 1)));
    const i1 = Math.floor(scaled);
    const t = scaled - i1;
    const t2 = t * t;
    const t3 = t2 * t;
    const p0 = pts[Math.max(0, i1 - 1)];
    const p1 = pts[i1];
    const p2 = pts[Math.min(n - 1, i1 + 1)];
    const p3 = pts[Math.min(n - 1, i1 + 2)];
    const p = {
      x: cr(p0.x, p1.x, p2.x, p3.x, t, t2, t3),
      y: cr(p0.y, p1.y, p2.y, p3.y, t, t2, t3),
      z: cr(p0.z, p1.z, p2.z, p3.z, t, t2, t3),
    };
    sampled.push(p);
    if (i > 0) {
      const prev = sampled[i - 1];
      totalLength += Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z);
      cumLen.push(totalLength);
    }
  }

  function sampleAtDistance(s) {
    const c = Math.max(0, Math.min(totalLength, s));
    let lo = 0;
    let hi = samples;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cumLen[mid] <= c) lo = mid;
      else hi = mid;
    }
    const segLen = Math.max(1e-6, cumLen[hi] - cumLen[lo]);
    const frac = (c - cumLen[lo]) / segLen;
    const a = sampled[lo];
    const b = sampled[hi];
    return {
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      z: a.z + (b.z - a.z) * frac,
      tx: (b.x - a.x) / segLen,
      ty: (b.y - a.y) / segLen,
      tz: (b.z - a.z) / segLen,
      t: c / totalLength,
    };
  }

  return { controlPoints, sampled, totalLength, sampleAtDistance };
}

export function createTableGeometry() {
  const D = TABLE_DIMS;
  const walls = [
    ...polylineToSegments(sampleEllipticalArc(D.archCenterX, D.archCenterZ, D.archRadiusX, D.archRadiusZ, 0, Math.PI, 36), 'outer-arch', 0.52),
    ...polylineToSegments([{ x: -6.50, z: -6.60 }, { x: -6.50, z: 9.45 }, { x: -1.85, z: 12.15 }, { x: -1.85, z: 12.90 }], 'outer-left', 0.50),
    ...polylineToSegments([{ x: 7.90, z: -6.60 }, { x: 7.90, z: 12.25 }, { x: 6.72, z: 12.25 }], 'shooter-outer', 0.42),
    ...polylineToSegments([{ x: 5.65, z: -8.35 }, { x: 6.24, z: -7.55 }, { x: 6.56, z: -6.15 }, { x: 6.56, z: 9.45 }, { x: 1.85, z: 12.15 }, { x: 1.85, z: 12.90 }], 'shooter-divider', 0.52),
    ...polylineToSegments([{ x: 6.74, z: 12.25 }, { x: 6.74, z: -6.20 }, { x: 6.38, z: -7.55 }, { x: 5.80, z: -8.35 }], 'shooter-inner', 0.40),
    ...polylineToSegments([{ x: 6.54, z: -1.05 }, { x: 5.45, z: 0.35 }], 'upper-feeder', 0.42),
    ...polylineToSegments([{ x: -5.28, z: 5.20 }, { x: -5.28, z: 8.20 }, { x: -3.20, z: 9.60 }], 'left-inlane-rail', 0.46),
    ...polylineToSegments([{ x: 5.28, z: 5.20 }, { x: 5.28, z: 8.20 }, { x: 3.20, z: 9.60 }], 'right-inlane-rail', 0.46),
    ...[-3.30, -1.10, 1.10, 3.30].map((fx) => ({ ax: fx, az: -10.85, bx: fx, bz: -9.15, tag: 'rollover-fin', restitution: 0.55 })),
    ...polylineToSegments(sampleEllipticalArc(-2.05, -5.00, 0.96, 0.90, 0.12, Math.PI - 0.12, 10), 'scoop-hood', 0.36),
  ];

  // Angled one-way gate at shooter throat: weak plunges roll cleanly back down to plunger;
  // launched balls clearing the gate enter play and any bounce back slides smoothly down-left!
  const oneWayGates = [{ id: 'shooter-exit-gate', ax: 5.65, az: -8.35, bx: 6.95, bz: -10.25, allowNx: -0.825, allowNz: -0.565 }];

  const slingshots = [
    {
      id: 'sling-left', side: 'left',
      points: [{ x: -3.92, z: 5.50 }, { x: -3.92, z: 7.65 }, { x: -2.52, z: 8.38 }],
      kickerEdge: { ax: -3.92, az: 5.50, bx: -2.52, bz: 8.38 },
      kickSpeed: 19.5,
      passiveEdges: [{ ax: -3.92, az: 5.50, bx: -3.92, bz: 7.65 }, { ax: -3.92, az: 7.65, bx: -2.52, bz: 8.38 }],
    },
    {
      id: 'sling-right', side: 'right',
      points: [{ x: 3.92, z: 5.50 }, { x: 3.92, z: 7.65 }, { x: 2.52, z: 8.38 }],
      kickerEdge: { ax: 2.52, az: 8.38, bx: 3.92, bz: 5.50 },
      kickSpeed: 19.5,
      passiveEdges: [{ ax: 3.92, az: 5.50, bx: 3.92, bz: 7.65 }, { ax: 3.92, az: 7.65, bx: 2.52, bz: 8.38 }],
    },
  ];

  const bumpers = [
    { id: 'bumper-ruby', label: 'RUBY', x: 1.15, z: -7.40, radius: 0.90, kickSpeed: 21.5, color: 0xd90429, points: 1000 },
    { id: 'bumper-amber', label: 'AMBER', x: 3.75, z: -6.15, radius: 0.90, kickSpeed: 21.5, color: 0xe67e00, points: 1000 },
    { id: 'bumper-emerald', label: 'EMERALD', x: 1.55, z: -4.40, radius: 0.90, kickSpeed: 21.5, color: 0x00a87e, points: 1000 },
  ];

  const posts = [
    { x: -5.28, z: 5.20, radius: 0.14, restitution: 0.72 },
    { x: 5.28, z: 5.20, radius: 0.14, restitution: 0.72 },
    { x: -3.92, z: 5.50, radius: 0.14, restitution: 0.72 },
    { x: -2.52, z: 8.38, radius: 0.15, restitution: 0.72 },
    { x: 3.92, z: 5.50, radius: 0.14, restitution: 0.72 },
    { x: 2.52, z: 8.38, radius: 0.15, restitution: 0.72 },
    { x: -3.30, z: -9.15, radius: 0.16, restitution: 0.65 },
    { x: -1.10, z: -9.15, radius: 0.16, restitution: 0.65 },
    { x: 1.10, z: -9.15, radius: 0.16, restitution: 0.65 },
    { x: 3.30, z: -9.15, radius: 0.16, restitution: 0.65 },
    { x: -5.32, z: -4.25, radius: 0.16, restitution: 0.68 },
    { x: -3.52, z: -3.90, radius: 0.18, restitution: 0.68 },
    { x: 3.30, z: -3.75, radius: 0.18, restitution: 0.68 },
    { x: 5.38, z: -4.15, radius: 0.16, restitution: 0.68 },
    { x: -2.05, z: -6.15, radius: 0.32, restitution: 0.68 },
  ];

  // Unobstructed 4 Planetary Drop Targets along mid-left inner bank (clear of Left Sky-Ramp!)
  const dropTargets = [
    { id: 'drop-0', numeral: 'I', planet: 'MERCURY', x: -5.05, z: -0.25, angle: 1.38, halfLen: 0.44, color: 0xffc857 },
    { id: 'drop-1', numeral: 'II', planet: 'VENUS', x: -4.88, z: 0.82, angle: 1.38, halfLen: 0.44, color: 0x38e8ff },
    { id: 'drop-2', numeral: 'III', planet: 'MARS', x: -4.71, z: 1.89, angle: 1.38, halfLen: 0.44, color: 0xff4d6d },
    { id: 'drop-3', numeral: 'IV', planet: 'SATURN', x: -4.54, z: 2.96, angle: 1.38, halfLen: 0.44, color: 0xc084fc },
  ];

  const flippers = [
    { id: 'flipper-left', side: 'left', pivotX: -3.15, pivotZ: 9.65, length: 2.45, baseRadius: 0.28, tipRadius: 0.17, restAngle: 0.44, upAngle: -0.50, upSpeed: 28.0, downSpeed: 19.0 },
    { id: 'flipper-right', side: 'right', pivotX: 3.15, pivotZ: 9.65, length: 2.45, baseRadius: 0.28, tipRadius: 0.17, restAngle: Math.PI - 0.44, upAngle: Math.PI + 0.50, upSpeed: 28.0, downSpeed: 19.0 },
    { id: 'flipper-upper', side: 'right', pivotX: 5.35, pivotZ: 0.45, length: 1.82, baseRadius: 0.23, tipRadius: 0.14, restAngle: Math.PI - 0.56, upAngle: Math.PI + 0.42, upSpeed: 30.0, downSpeed: 20.0 },
  ];

  const rollovers = [
    { id: 'roll-S', letter: 'S', group: 'top', x: -2.20, z: -10.00, radius: 0.58 },
    { id: 'roll-O', letter: 'O', group: 'top', x: 0.00, z: -10.10, radius: 0.58 },
    { id: 'roll-L', letter: 'L', group: 'top', x: 2.20, z: -10.00, radius: 0.58 },
    { id: 'lane-left-out', letter: 'K', group: 'outlane', x: -5.88, z: 6.80, radius: 0.48 },
    { id: 'lane-left-in', letter: 'L', group: 'inlane', x: -4.60, z: 6.80, radius: 0.48 },
    { id: 'lane-right-in', letter: 'R', group: 'inlane', x: 4.60, z: 6.80, radius: 0.48 },
    { id: 'lane-right-out', letter: 'X', group: 'outlane', x: 5.88, z: 6.80, radius: 0.48 },
  ];

  const kickback = { id: 'solar-kickback', x: -5.88, z: 8.15, radius: 0.52, kickVx: 1.8, kickVz: -27.5 };
  const spinner = { id: 'orbit-spinner', x: -5.95, z: -3.10, halfWidth: 0.55 };
  const lockScoop = { id: 'orrery-lock-scoop', x: -2.05, z: -4.85, captureRadius: 0.74, ejectVx: 4.6, ejectVz: 13.5, orreryCenter: { x: -2.05, y: 2.15, z: -5.55 } };

  // Smooth wide-radius elevated Sky-Ramps (crests soar cleanly below DMD; return rails stay inside [-5.78, +5.76]!)
  const leftRampSpline = buildRampSpline([
    { x: -4.45, y: 0.43, z: -4.05 },
    { x: -4.40, y: 1.22, z: -6.25 },
    { x: -3.72, y: 2.08, z: -8.30 },
    { x: -3.45, y: 2.60, z: -9.65 },
    { x: -4.55, y: 2.72, z: -10.05 },
    { x: -5.62, y: 2.46, z: -8.95 },
    { x: -5.78, y: 1.94, z: -5.00 },
    { x: -5.72, y: 1.38, z: 0.40 },
    { x: -5.05, y: 0.80, z: 4.65 },
    { x: -4.60, y: 0.43, z: 6.45 },
  ], 108);

  const rightRampSpline = buildRampSpline([
    { x: 4.30, y: 0.43, z: -3.95 },
    { x: 4.30, y: 1.25, z: -6.20 },
    { x: 3.62, y: 2.12, z: -8.25 },
    { x: 3.35, y: 2.66, z: -9.65 },
    { x: 4.50, y: 2.78, z: -10.05 },
    { x: 5.60, y: 2.48, z: -8.90 },
    { x: 5.76, y: 1.94, z: -4.75 },
    { x: 5.68, y: 1.36, z: 0.55 },
    { x: 5.02, y: 0.78, z: 4.65 },
    { x: 4.60, y: 0.43, z: 6.45 },
  ], 108);

  const ramps = [
    { id: 'ramp-eclipse', name: 'ECLIPSE SKY-RAMP', side: 'left', color: 0x38e2ff, accent: 0xffd166, entryX: -4.45, entryZ: -4.05, entryRadius: 0.98, minEntrySpeed: 7.8, entryDirX: -0.10, entryDirZ: -0.995, exitVx: 0.35, exitVz: 7.4, spline: leftRampSpline },
    { id: 'ramp-solstice', name: 'SOLSTICE SKY-RAMP', side: 'right', color: 0xffa62b, accent: 0xff4d6d, entryX: 4.30, entryZ: -3.95, entryRadius: 0.98, minEntrySpeed: 7.8, entryDirX: 0.10, entryDirZ: -0.995, exitVx: -0.35, exitVz: 7.4, spline: rightRampSpline },
  ];

  const inserts = [
    { id: 'mult-2x', label: '2X', x: -1.80, z: 5.95, radius: 0.56, shape: 'diamond', color: 0xffd166 },
    { id: 'mult-4x', label: '4X', x: -0.60, z: 5.50, radius: 0.56, shape: 'diamond', color: 0xff9f1c },
    { id: 'mult-6x', label: '6X', x: 0.60, z: 5.50, radius: 0.56, shape: 'diamond', color: 0xff595e },
    { id: 'mult-8x', label: '8X', x: 1.80, z: 5.95, radius: 0.56, shape: 'diamond', color: 0xc77dff },
    { id: 'sol-0', label: 'S', x: -2.85, z: 2.35, radius: 0.47, shape: 'circle', color: 0xffd166 },
    { id: 'sol-1', label: 'O', x: -1.95, z: 1.35, radius: 0.47, shape: 'circle', color: 0xffbe0b },
    { id: 'sol-2', label: 'L', x: -0.98, z: 0.72, radius: 0.47, shape: 'circle', color: 0xff9f1c },
    { id: 'sol-3', label: 'A', x: 0.00, z: 0.50, radius: 0.51, shape: 'circle', color: 0xff595e },
    { id: 'sol-4', label: 'R', x: 0.98, z: 0.72, radius: 0.47, shape: 'circle', color: 0x38e2ff },
    { id: 'sol-5', label: 'I', x: 1.95, z: 1.35, radius: 0.47, shape: 'circle', color: 0x18e0b5 },
    { id: 'sol-6', label: 'S', x: 2.85, z: 2.35, radius: 0.47, shape: 'circle', color: 0xc77dff },
    { id: 'l-arrow-0', label: '', x: -3.50, z: -0.35, radius: 0.48, shape: 'arrow', angle: -0.28, color: 0x38e2ff },
    { id: 'l-arrow-1', label: '', x: -3.88, z: -1.42, radius: 0.48, shape: 'arrow', angle: -0.24, color: 0x38e2ff },
    { id: 'l-arrow-2', label: '', x: -4.18, z: -2.48, radius: 0.50, shape: 'arrow', angle: -0.18, color: 0xffd166 },
    { id: 'r-arrow-0', label: '', x: 3.35, z: -0.35, radius: 0.48, shape: 'arrow', angle: 0.28, color: 0xff9e2c },
    { id: 'r-arrow-1', label: '', x: 3.72, z: -1.42, radius: 0.48, shape: 'arrow', angle: 0.24, color: 0xff9e2c },
    { id: 'r-arrow-2', label: '', x: 4.02, z: -2.48, radius: 0.50, shape: 'arrow', angle: 0.18, color: 0xff4d6d },
    { id: 'lock-arrow', label: 'LOCK', x: -1.80, z: -2.42, radius: 0.54, shape: 'arrow', angle: -0.10, color: 0x18e0b5 },
    { id: 'lock-1', label: 'L1', x: -2.55, z: -1.25, radius: 0.40, shape: 'circle', color: 0x18e0b5 },
    { id: 'lock-2', label: 'L2', x: -1.55, z: -1.25, radius: 0.40, shape: 'circle', color: 0xffd166 },
    { id: 'ball-save', label: 'SAVE', x: 0.00, z: 8.55, radius: 0.74, shape: 'diamond', color: 0xff4d6d },
    { id: 'kickback-lit', label: 'KICK', x: -5.96, z: 7.55, radius: 0.44, shape: 'circle', color: 0x38e2ff },
    { id: 'surge-lit', label: 'SURGE', x: 0.00, z: 3.65, radius: 0.62, shape: 'circle', color: 0xffae2b },
    { id: 'top-S', label: 'S', x: -2.20, z: -10.00, radius: 0.46, shape: 'circle', color: 0xffd166 },
    { id: 'top-O', label: 'O', x: 0.00, z: -10.10, radius: 0.46, shape: 'circle', color: 0xffd166 },
    { id: 'top-L', label: 'L', x: 2.20, z: -10.00, radius: 0.46, shape: 'circle', color: 0xffd166 },
    { id: 'drop-lit-0', label: 'I', x: -4.22, z: -0.12, radius: 0.34, shape: 'circle', color: 0xffc857 },
    { id: 'drop-lit-1', label: 'II', x: -4.05, z: 0.95, radius: 0.34, shape: 'circle', color: 0x38e8ff },
    { id: 'drop-lit-2', label: 'III', x: -3.88, z: 2.02, radius: 0.34, shape: 'circle', color: 0xff4d6d },
    { id: 'drop-lit-3', label: 'IV', x: -3.71, z: 3.09, radius: 0.34, shape: 'circle', color: 0xc084fc },
  ];

  return { dims: D, walls, oneWayGates, slingshots, bumpers, posts, dropTargets, flippers, rollovers, kickback, spinner, lockScoop, ramps, inserts };
}
