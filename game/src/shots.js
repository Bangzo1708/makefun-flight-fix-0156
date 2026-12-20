// Screenshot scenes: ?shot=start|play|end|aurora freezes a rich,
// deterministic moment of the real game so covers show every system.
export function applyShotScene(state, shot) {
  const plane = state.plane;
  state.time = 15.1;
  if (shot === 'start') {
    state.phase = 'title';
    Object.assign(plane, { x: -180, y: 372, z: 2350, heading: 0.10, pitch: 0.05, roll: -0.22, rollInput: -0.4, speed: 104, throttle: 0.72, fuel: 0.86, gearDown: false });
    state.score = 1250; state.combo = 2; state.bestCombo = 2;
    state.nextRing = 1; state.rings[0].taken = true;
    state.timeLeft = 118;
    state.popup = null;
    state.aurora = 0.6;
  } else if (shot === 'play') {
    state.phase = 'flying';
    const ring = state.rings[3];
    Object.assign(plane, {
      x: ring.x - 90, y: ring.y + 30, z: ring.z - 1180,
      heading: 0.07, pitch: 0.07, roll: 0.44, rollInput: 0.7,
      speed: 122, throttle: 0.84, fuel: 0.64, gearDown: false,
    });
    state.score = 4875; state.combo = 4; state.bestCombo = 4;
    state.nextRing = 3;
    state.rings.slice(0, 3).forEach((r) => { r.taken = true; });
    state.timeLeft = 86;
    state.popup = { text: '◎ Ring 3! +1,118  COMBO ×4', life: 1.5 };
    state.aurora = 0.75;
  } else if (shot === 'end') {
    state.phase = 'landed';
    Object.assign(plane, { x: 330, y: 215, z: 12350, heading: -0.16, pitch: -0.03, roll: -0.14, rollInput: -0.2, speed: 74, throttle: 0.3, fuel: 0.41, gearDown: true, damage: 0.12 });
    state.score = 9640; state.combo = 0; state.bestCombo = 6;
    state.nextRing = state.rings.length;
    state.rings.forEach((r) => { r.taken = true; });
    state.timeLeft = 41;
    state.endReason = 'A greased landing at dusk. Landing bonus +2,197.';
    state.aurora = 0.9;
  } else if (shot === 'aurora') {
    state.phase = 'flying';
    Object.assign(plane, { x: 420, y: 640, z: 8200, heading: 0.38, pitch: 0.12, roll: -0.38, rollInput: -0.6, speed: 116, throttle: 0.78, fuel: 0.52, gearDown: false });
    state.score = 6930; state.combo = 5; state.bestCombo = 5;
    state.nextRing = 5;
    state.rings.slice(0, 5).forEach((r) => { r.taken = true; });
    state.timeLeft = 63;
    state.popup = { text: '✦ Aurora over the valley', life: 1.4 };
    state.aurora = 1.5;
  }
  return state;
}
