// Keyboard + mouse input, kept apart from the game so the screenshot
// stager can drive the same fields with an autopilot instead.
import { VIEW } from './config.js';
export class Input {
  constructor() {
    this.mouseX = VIEW.width / 2;
    this.mouseY = 120;
    this.mouseDown = false;
    this.keys = new Set();
    this.anyKey = false; // set on the next keydown, cleared by the game
    this.clicked = false; // set on the next mousedown, cleared by the game
  }
  attach(canvas) {
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * VIEW.width;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * VIEW.height;
    });
    canvas.addEventListener('mousedown', (event) => {
      this.mouseDown = true;
      this.clicked = true;
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * VIEW.width;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * VIEW.height;
    });
    window.addEventListener('mouseup', () => { this.mouseDown = false; });
    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
      this.keys.add(event.code);
      this.anyKey = true;
    });
    window.addEventListener('keyup', (event) => { this.keys.delete(event.code); });
    window.addEventListener('blur', () => { this.keys.clear(); this.mouseDown = false; });
  }
  moveDir() {
    let dir = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dir -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dir += 1;
    return dir;
  }
  fireHeld() {
    return this.mouseDown || this.keys.has('Space');
  }
  /** Turret angle in radians from a pivot: 0 is straight up, clamped so the
   * cannon can only aim into the upper half of the screen. */
  aimAngle(fromX, fromY) {
    const dx = this.mouseX - fromX;
    const dy = this.mouseY - fromY;
    let angle = Math.atan2(dx, -dy);
    const limit = Math.PI / 2 - 0.08;
    if (angle > limit) angle = limit;
    if (angle < -limit) angle = -limit;
    return angle;
  }
}
