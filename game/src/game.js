// Flight model and sortie rules: throttle, bank, stall, fuel, damage,
// ring scoring with combos, bird strikes and the runway landing.
import { buildCourse, buildScenery, terrainHeight, WORLD } from './world.js';
import { clamp, wrapAngle } from './rng.js';

export function newSortie(seed, level) {
  return {
    seed,
    level,
    phase: 'title',
    time: 0,
    timeLeft: 165 + level * 12,
    score: 0,
    combo: 0,
    bestCombo: 0,
    nextRing: 0,
    rings: buildCourse(seed, level),
    scenery: buildScenery(seed),
    popup: null,
    warning: null,
    endReason: '',
    aurora: 0.55,
    plane: {
      x: 0, y: 330, z: 120,
      heading: 0, pitch: 0.02, roll: 0, rollInput: 0,
      speed: 88, throttle: 0.62, fuel: 1, damage: 0,
      gearDown: false, verticalSpeed: 0,
    },
  };
}

export function startFlying(state) {
  state.phase = 'flying';
  state.popup = { text: 'Follow the gold rings!', life: 1.6 };
}

export function updateFlight(state, input, dt, audio) {
  const plane = state.plane;
  state.time += dt;
  if (state.popup) {
    state.popup.life -= dt * 0.55;
    if (state.popup.life <= 0) state.popup = null;
  }
  if (state.phase !== 'flying') return;

  state.timeLeft -= dt;
  if (state.timeLeft <= 0) return endSortie(state, 'Night fell over the valley.', audio);

  const rollTarget = input.roll * 1.05;
  plane.rollInput += (input.roll - plane.rollInput) * Math.min(1, dt * 7);
  plane.roll += (rollTarget - plane.roll) * Math.min(1, dt * 3.4);
  plane.pitch = clamp(plane.pitch + input.pitch * dt * 0.85, -0.62, 0.62);
  if (!input.pitch) plane.pitch += (0.015 - plane.pitch) * Math.min(1, dt * 0.7);
  plane.heading = wrapAngle(plane.heading + Math.sin(plane.roll) * dt * 0.52 * clamp(plane.speed / 95, 0.55, 1.35));

  plane.throttle = clamp(plane.throttle + input.throttle * dt * 0.55, 0, 1);
  const thrust = plane.throttle * 62;
  const drag = plane.speed * 0.34 + Math.abs(plane.roll) * 9 + (plane.gearDown ? 7 : 0);
  const gravityAlongPath = -Math.sin(plane.pitch) * 46;
  plane.speed = clamp(plane.speed + (thrust - drag + gravityAlongPath) * dt, 18, 196);

  plane.fuel = clamp(plane.fuel - dt * (0.0016 + plane.throttle * 0.0042), 0, 1);
  if (plane.fuel <= 0) plane.throttle = 0;

  const stalled = plane.speed < 46 && plane.pitch > 0.16;
  const liftSink = stalled ? -34 : 0;
  plane.verticalSpeed = Math.sin(plane.pitch) * plane.speed + liftSink;
  plane.x += Math.sin(plane.heading) * Math.cos(plane.pitch) * plane.speed * dt;
  plane.z += Math.cos(plane.heading) * Math.cos(plane.pitch) * plane.speed * dt;
  plane.y += plane.verticalSpeed * dt;
  plane.y = Math.min(plane.y, 1250);

  state.warning = stalled ? 'STALL — nose down, add throttle'
    : plane.fuel < 0.16 ? 'LOW FUEL — land soon'
    : plane.y < terrainHeight(plane.x, plane.z, state.seed) + 95 ? 'TERRAIN — climb!'
    : null;
  if (stalled) audio.stallAlarm(state.time);
  audio.setEngine(plane.throttle, plane.speed);

  checkRing(state, audio);
  checkBirds(state, audio);
  checkGround(state, audio);
}

function checkRing(state, audio) {
  const ring = state.rings[state.nextRing];
  if (!ring) return;
  const plane = state.plane;
  const distance = Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
  if (distance < ring.radius * 0.92) {
    ring.taken = true;
    state.nextRing += 1;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const points = 250 * state.combo + Math.round(plane.speed);
    state.score += points;
    state.timeLeft += 6;
    state.popup = { text: `◎ Ring ${state.nextRing}! +${points}`, life: 1.5 };
    audio.ringChime(state.combo);
  } else if (plane.z > ring.z + 420 && Math.abs(plane.x - ring.x) > ring.radius) {
    state.combo = 0;
    state.popup = { text: 'Missed the ring — turn back!', life: 1.4 };
  }
}

function checkBirds(state, audio) {
  const plane = state.plane;
  for (const bird of state.scenery.birds) {
    const bx = bird.x + Math.sin(state.time * 0.14 + bird.phase) * 160;
    const bz = bird.z + ((state.time * bird.speed + bird.phase * 300) % 900) - 450;
    if (Math.hypot(plane.x - bx, plane.y - bird.y, plane.z - bz) < 30) {
      plane.damage = clamp(plane.damage + 0.16, 0, 1);
      bird.z += 2600;
      state.popup = { text: 'Bird strike! Hull damaged', life: 1.5 };
      audio.thud();
      if (plane.damage >= 1) endSortie(state, 'The courier came apart over the pines.', audio);
      return;
    }
  }
}

function checkGround(state, audio) {
  const plane = state.plane;
  const ground = terrainHeight(plane.x, plane.z, state.seed);
  const runway = WORLD.runway;
  const overRunway = Math.abs(plane.x - runway.x) < runway.width / 2 + 26
    && Math.abs(plane.z - runway.z) < runway.length / 2;
  if (plane.y > ground + 16) return;
  const gentle = plane.verticalSpeed > -26 && Math.abs(plane.roll) < 0.34 && plane.speed < 128;
  if (overRunway && plane.gearDown && gentle && state.nextRing >= state.rings.length) {
    const bonus = 1500 + Math.round(plane.fuel * 900) + Math.round(state.timeLeft) * 8;
    state.score += bonus;
    state.phase = 'landed';
    state.endReason = `A greased landing at dusk. Landing bonus +${bonus}.`;
    audio.fanfare();
  } else if (overRunway && gentle && state.nextRing < state.rings.length) {
    state.popup = { text: 'Too soon — rings first, then land!', life: 1.6 };
    plane.y = ground + 60;
    plane.pitch = 0.3;
    plane.speed = Math.max(plane.speed, 92);
  } else {
    endSortie(state, overRunway && !plane.gearDown
      ? 'Belly landing — the mail got wet. Press G for gear.'
      : 'You clipped the valley floor.', audio);
  }
}

function endSortie(state, reason, audio) {
  if (state.phase !== 'flying') return;
  state.phase = 'over';
  state.endReason = reason;
  state.warning = null;
  audio.thud();
}
