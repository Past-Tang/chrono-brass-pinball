// 2.5D tilted arcade cabinet perspective projection and inverse screen-to-table unprojection.
// Gives the playfield authentic physical depth: wider near the player's flippers, receding gently
// toward the upper dome, with real z-elevation lift for ramps, bumpers, and airborne balls.

import { TABLE_HEIGHT, TABLE_WIDTH } from './table-geometry.js';

export const VIEW_WIDTH = 860;
export const VIEW_HEIGHT = 800;

const CENTER_X = VIEW_WIDTH * 0.5;
const TOP_MARGIN = 22;
const PLAYFIELD_SPAN_Y = 758;
const SCALE_TOP = 0.86;
const SCALE_BOTTOM = 1.15;
const BASE_X_STRETCH = 1.17;
const PERSP_STRENGTH = 0.24;

function verticalWarp(v) {
  // Subtle perspective compression at the far top dome and expansion near the flippers
  return (v * (1 + PERSP_STRENGTH * v)) / (1 + PERSP_STRENGTH);
}

function inverseVerticalWarp(u) {
  const k = PERSP_STRENGTH;
  const target = u * (1 + k);
  const disc = 1 + 4 * k * target;
  return (-1 + Math.sqrt(Math.max(0, disc))) / (2 * k);
}

export function depthScale(y) {
  const v = Math.max(-0.1, Math.min(1.1, y / TABLE_HEIGHT));
  return SCALE_TOP + (SCALE_BOTTOM - SCALE_TOP) * v;
}

export function projectPoint(x, y, z = 0) {
  const v = y / TABLE_HEIGHT;
  const scale = SCALE_TOP + (SCALE_BOTTOM - SCALE_TOP) * v;
  const u = verticalWarp(Math.max(-0.08, Math.min(1.08, v)));
  const sx = CENTER_X + (x - TABLE_WIDTH * 0.5) * scale * BASE_X_STRETCH;
  const sy = TOP_MARGIN + u * PLAYFIELD_SPAN_Y - z * scale * 0.92;
  return { x: sx, y: sy, scale };
}

export function projectRadius(y, r) {
  return r * depthScale(y) * 1.03;
}

export function unprojectPoint(sx, sy) {
  const u = Math.max(0, Math.min(1, (sy - TOP_MARGIN) / PLAYFIELD_SPAN_Y));
  const v = inverseVerticalWarp(u);
  const y = v * TABLE_HEIGHT;
  const scale = SCALE_TOP + (SCALE_BOTTOM - SCALE_TOP) * v;
  const x = TABLE_WIDTH * 0.5 + (sx - CENTER_X) / (scale * BASE_X_STRETCH);
  return { x, y };
}
