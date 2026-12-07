// Coral Coast Cup — ball physics: friction, height on shots, bounces, walls.

import { PITCH, BALL_RADIUS } from './config.js';

export class Ball {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = (PITCH.left + PITCH.right) / 2;
    this.y = (PITCH.top + PITCH.bottom) / 2;
    this.vx = 0;
    this.vy = 0;
    this.z = 0;      // height above the turf, for rising shots
    this.vz = 0;
    this.owner = null; // player currently dribbling, or null when loose
    this.trail = [];
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }

  kickToward(tx, ty, power, lift = 0) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const len = Math.hypot(dx, dy) || 1;
    this.vx = (dx / len) * power;
    this.vy = (dy / len) * power;
    this.vz = lift;
    this.owner = null;
  }

  // Returns 'left-goal' | 'right-goal' | null after moving one step.
  step(dt) {
    if (this.owner) {
      // Glued loosely to the dribbler's feet, a touch ahead of them.
      const o = this.owner;
      this.x = o.x + o.faceX * (BALL_RADIUS + 12);
      this.y = o.y + o.faceY * (BALL_RADIUS + 12);
      this.vx = o.vx;
      this.vy = o.vy;
      this.z = 0;
      this.vz = 0;
      this.pushTrail();
      return null;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const friction = Math.pow(0.12, dt); // strong grass drag per second
    this.vx *= friction;
    this.vy *= friction;
    if (this.speed() < 4) { this.vx = 0; this.vy = 0; }

    if (this.z > 0 || this.vz > 0) {
      this.vz -= 900 * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = Math.abs(this.vz) > 120 ? -this.vz * 0.35 : 0;
      }
    }
    this.pushTrail();

    const midY = (PITCH.top + PITCH.bottom) / 2;
    const inMouth = Math.abs(this.y - midY) < PITCH.goalWidth / 2;

    if (this.x < PITCH.left - BALL_RADIUS) {
      if (inMouth && this.z < 46) return 'left-goal';
      this.x = PITCH.left - BALL_RADIUS;
      this.vx = Math.abs(this.vx) * 0.4;
    }
    if (this.x > PITCH.right + BALL_RADIUS) {
      if (inMouth && this.z < 46) return 'right-goal';
      this.x = PITCH.right + BALL_RADIUS;
      this.vx = -Math.abs(this.vx) * 0.4;
    }
    if (this.y < PITCH.top + BALL_RADIUS) {
      this.y = PITCH.top + BALL_RADIUS;
      this.vy = Math.abs(this.vy) * 0.55;
    }
    if (this.y > PITCH.bottom - BALL_RADIUS) {
      this.y = PITCH.bottom - BALL_RADIUS;
      this.vy = -Math.abs(this.vy) * 0.55;
    }
    return null;
  }

  pushTrail() {
    this.trail.push({ x: this.x, y: this.y, z: this.z });
    if (this.trail.length > 14) this.trail.shift();
  }
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
