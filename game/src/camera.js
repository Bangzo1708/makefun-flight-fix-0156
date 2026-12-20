// Chase camera and world-to-screen projection.
// The camera trails behind and above the courier plane, easing after
// every bank so the horizon rolls gently instead of snapping.
import { clamp, wrapAngle } from './rng.js';

export class ChaseCamera {
  constructor() {
    this.x = 0; this.y = 340; this.z = -260;
    this.heading = 0; this.pitch = 0; this.roll = 0;
    this.focal = 800;
  }

  follow(plane, dt) {
    const back = 118;
    const wantedX = plane.x - Math.sin(plane.heading) * back;
    const wantedZ = plane.z - Math.cos(plane.heading) * back;
    const wantedY = plane.y + 42;
    const ease = dt <= 0 ? 1 : 1 - Math.exp(-dt * 4.2);
    this.x += (wantedX - this.x) * ease;
    this.y += (wantedY - this.y) * ease;
    this.z += (wantedZ - this.z) * ease;
    this.heading += wrapAngle(plane.heading - this.heading) * (dt <= 0 ? 1 : 1 - Math.exp(-dt * 5));
    this.pitch += (plane.pitch * 0.72 - this.pitch) * ease;
    this.roll += (plane.roll * 0.55 - this.roll) * ease;
  }

  snapTo(plane) {
    this.x = plane.x - Math.sin(plane.heading) * 118;
    this.y = plane.y + 42;
    this.z = plane.z - Math.cos(plane.heading) * 118;
    this.heading = plane.heading;
    this.pitch = plane.pitch * 0.72;
    this.roll = plane.roll * 0.55;
  }

  // Returns {x, y, depth, scale} in canvas pixels, or null behind us.
  project(wx, wy, wz, width, height) {
    const dx = wx - this.x;
    const dy = wy - this.y;
    const dz = wz - this.z;
    const cosH = Math.cos(-this.heading);
    const sinH = Math.sin(-this.heading);
    const side = dx * cosH - dz * sinH;
    let forward = dx * sinH + dz * cosH;
    const cosP = Math.cos(-this.pitch);
    const sinP = Math.sin(-this.pitch);
    const up = dy * cosP - forward * sinP;
    forward = dy * sinP + forward * cosP;
    if (forward < 14) return null;
    const scale = this.focal / forward;
    let sx = width / 2 + side * scale;
    let sy = height * 0.52 - up * scale;
    const cosR = Math.cos(this.roll);
    const sinR = Math.sin(this.roll);
    const ox = sx - width / 2;
    const oy = sy - height * 0.52;
    sx = width / 2 + ox * cosR - oy * sinR;
    sy = height * 0.52 + ox * sinR + oy * cosR;
    return { x: sx, y: sy, depth: forward, scale };
  }

  horizonY(height) {
    return height * 0.52 + Math.tan(this.pitch) * this.focal * 0.55;
  }
}

export function fogMix(depth, near = 900, far = 9500) {
  return clamp((depth - near) / (far - near), 0, 1);
}
