// Keyboard and 2.5D pointer/mouse input controller for Chrono-Brass pinball.

import { unprojectPoint, VIEW_HEIGHT, VIEW_WIDTH } from './camera-projection.js';
import { TABLE_HEIGHT, TABLE_WIDTH } from './table-geometry.js';

export class InputController {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.leftFlipper = false;
    this.rightFlipper = false;
    this.plungerHeld = false;
    this.activePointers = new Map();
    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this.onPointerUp(e));
  }

  onKeyDown(e) {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (e.repeat) return;

    if (code === 'ArrowLeft' || code === 'KeyZ' || code === 'KeyA') {
      if (!this.leftFlipper) {
        this.leftFlipper = true;
        this.callbacks.onFlipperPress(-1);
      }
    } else if (code === 'ArrowRight' || code === 'Slash' || code === 'KeyD') {
      if (!this.rightFlipper) {
        this.rightFlipper = true;
        this.callbacks.onFlipperPress(1);
      }
    } else if (code === 'Space' || code === 'ArrowDown' || code === 'Enter') {
      this.plungerHeld = true;
      this.callbacks.onPlungerStart();
    } else if (code === 'ShiftLeft' || code === 'KeyQ') {
      this.callbacks.onNudge(0.9, 0.7);
    } else if (code === 'ShiftRight' || code === 'KeyE') {
      this.callbacks.onNudge(-0.9, 0.7);
    } else if (code === 'KeyW' || code === 'ArrowUp') {
      this.callbacks.onNudge(0, 1);
    } else if (code === 'KeyP') {
      this.callbacks.onTogglePause();
    } else if (code === 'KeyR') {
      this.callbacks.onRestart();
    } else if (code === 'KeyM') {
      this.callbacks.onToggleMute();
    }
  }

  onKeyUp(e) {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyZ' || code === 'KeyA') {
      this.leftFlipper = false;
    } else if (code === 'ArrowRight' || code === 'Slash' || code === 'KeyD') {
      this.rightFlipper = false;
    } else if (code === 'Space' || code === 'ArrowDown' || code === 'Enter') {
      if (this.plungerHeld) {
        this.plungerHeld = false;
        this.callbacks.onPlungerRelease();
      }
    }
  }

  onPointerDown(e) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * VIEW_WIDTH;
    const sy = ((e.clientY - rect.top) / rect.height) * VIEW_HEIGHT;
    const tablePt = unprojectPoint(sx, sy);

    if (tablePt.x > TABLE_WIDTH * 0.85 && tablePt.y > TABLE_HEIGHT * 0.65) {
      this.activePointers.set(e.pointerId, 'plunger');
      this.callbacks.onPlungerStart();
    } else if (tablePt.x < TABLE_WIDTH * 0.48) {
      this.activePointers.set(e.pointerId, 'left');
      this.leftFlipper = true;
      this.callbacks.onFlipperPress(-1);
    } else {
      this.activePointers.set(e.pointerId, 'right');
      this.rightFlipper = true;
      this.callbacks.onFlipperPress(1);
    }
  }

  onPointerUp(e) {
    const role = this.activePointers.get(e.pointerId);
    if (!role) return;
    this.activePointers.delete(e.pointerId);

    if (role === 'plunger') {
      this.callbacks.onPlungerRelease();
    } else if (role === 'left') {
      this.leftFlipper = Array.from(this.activePointers.values()).includes('left');
    } else if (role === 'right') {
      this.rightFlipper = Array.from(this.activePointers.values()).includes('right');
    }
  }
}
