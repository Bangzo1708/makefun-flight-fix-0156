// Cockpit HUD: compass ribbon, altitude and speed tapes, attitude ball,
// throttle and fuel gauges, mission card, minimap and warning lamps —
// every instrument lit, readable at a glance.
import { clamp } from './rng.js';
import { WORLD } from './world.js';

const PANEL = 'rgba(13,18,44,0.66)';
const EDGE = 'rgba(150,190,255,0.55)';
const INK = '#eaf2ff';
const DIM = '#9fb4dd';
const GOLD = '#ffd24d';

function panel(ctx, x, y, w, h, radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function label(ctx, text, x, y, size = 12, color = DIM, align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, width, height, state) {
  const { plane } = state;
  drawCompass(ctx, width, plane);
  const climbFpm = Math.round(Math.sin(plane.pitch) * plane.speed * 196);
  drawTape(ctx, 18, height * 0.30, plane.y * 3.28, 'ALT ft', 500, '#7ee2a8',
    `${climbFpm >= 0 ? '▲' : '▼'} ${Math.abs(climbFpm)} fpm`);
  drawTape(ctx, width - 96, height * 0.30, plane.speed * 1.94, 'SPD kt', 20, GOLD,
    plane.speed < 50 ? '⚠ slow' : '● cruise');
  drawMissionCard(ctx, state);
  drawGauges(ctx, height, state);
  drawAttitudeBall(ctx, 216, height - 86, plane);
  drawMinimap(ctx, width - 196, height - 196, 178, 178, state);
  drawCenterReticle(ctx, width, height, state);
  if (state.popup) drawPopup(ctx, width, height, state.popup);
  if (state.warning) drawWarning(ctx, width, state.warning, state.time);
}

function drawCompass(ctx, width, plane) {
  const w = 430;
  const x = width / 2 - w / 2;
  panel(ctx, x, 14, w, 52, 14);
  const headingDeg = ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 6, 18, w - 12, 44, 10); ctx.clip();
  for (let deg = -60; deg <= 60; deg += 5) {
    const value = Math.round((headingDeg + deg) / 5) * 5;
    const offset = ((value - headingDeg + 540) % 360) - 180;
    const px = width / 2 + offset * 3.4;
    const shown = ((value % 360) + 360) % 360;
    if (shown % 45 === 0) {
      label(ctx, names[shown], px, 42, 17, shown === 0 ? '#ff8a7a' : INK, 'center', 800);
    } else if (shown % 30 === 0) {
      label(ctx, String(shown / 10).padStart(2, '0'), px, 42, 12, DIM, 'center', 700);
    }
    ctx.fillStyle = shown % 15 === 0 ? INK : 'rgba(159,180,221,0.6)';
    ctx.fillRect(px - 1, 50, 2, shown % 15 === 0 ? 10 : 6);
  }
  ctx.restore();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 8, 14); ctx.lineTo(width / 2 + 8, 14); ctx.lineTo(width / 2, 26);
  ctx.closePath(); ctx.fill();
  label(ctx, `HDG ${String(Math.round(headingDeg)).padStart(3, '0')}°`, width / 2, 82, 13, GOLD, 'center', 800);
}

function drawTape(ctx, x, y, value, title, step, color, footer) {
  const w = 78;
  const h = 252;
  panel(ctx, x, y, w, h, 14);
  label(ctx, title, x + w / 2, y + 22, 12, DIM, 'center', 800);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 30, w - 8, h - 66, 8); ctx.clip();
  const first = Math.floor((value - step * 3) / step) * step;
  for (let v = first; v < value + step * 3.4; v += step) {
    const py = y + h / 2 - (v - value) / step * 30;
    ctx.fillStyle = 'rgba(234,242,255,0.75)';
    ctx.fillRect(x + 8, py, 14, 2);
    if (Math.abs(py - (y + h / 2)) > 26) {
      label(ctx, String(Math.round(v)), x + w - 8, py + 4, 12, INK, 'right', 700);
    }
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(10,14,34,0.92)';
  ctx.beginPath(); ctx.roundRect(x + 6, y + h / 2 - 17, w - 12, 34, 8); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
  label(ctx, String(Math.round(value)), x + w / 2, y + h / 2 + 7, 21, color, 'center', 800);
  label(ctx, footer, x + w / 2, y + h - 12, 11, DIM, 'center', 600);
}

function drawMissionCard(ctx, state) {
  panel(ctx, 18, 14, 300, 118, 14);
  label(ctx, '✦ AURORA RUNWAY', 34, 40, 17, GOLD, 'left', 800);
  label(ctx, `Sortie ${state.level} · Dusk Courier`, 34, 60, 12.5, DIM);
  const ringText = state.nextRing < state.rings.length
    ? `Ring ${state.nextRing + 1} of ${state.rings.length} — fly the gold gate`
    : 'All rings clear — land on the green runway';
  label(ctx, ringText, 34, 82, 13.5, INK, 'left', 700);
  label(ctx, `Score ${state.score.toLocaleString('en-US')}`, 34, 106, 15, '#7ee2a8', 'left', 800);
  if (state.combo > 1) label(ctx, `COMBO ×${state.combo}`, 190, 106, 15, GOLD, 'left', 800);
  const minutes = Math.floor(state.timeLeft / 60);
  const seconds = Math.floor(state.timeLeft % 60);
  label(ctx, `⏱ ${minutes}:${String(seconds).padStart(2, '0')}`, 302, 40, 15, state.timeLeft < 30 ? '#ff8a7a' : INK, 'right', 800);
}

function drawGauges(ctx, height, state) {
  const { plane } = state;
  const x = 18;
  const y = height - 132;
  panel(ctx, x, y, 148, 114, 14);
  gauge(ctx, x + 16, y + 30, 116, plane.throttle, 'THROTTLE', GOLD);
  gauge(ctx, x + 16, y + 66, 116, plane.fuel, 'FUEL', plane.fuel < 0.22 ? '#ff6b5e' : '#7ee2a8');
  label(ctx, `HULL ${Math.round((1 - plane.damage) * 100)}%`, x + 16, y + 102, 11.5, plane.damage > 0.5 ? '#ff8a7a' : INK, 'left', 800);
  label(ctx, plane.gearDown ? 'GEAR ▼' : 'GEAR ▲', x + 132, y + 102, 11.5, plane.gearDown ? '#7ee2a8' : DIM, 'right', 800);
}

function gauge(ctx, x, y, w, fraction, title, color) {
  label(ctx, title, x, y - 6, 10.5, DIM, 'left', 800);
  ctx.fillStyle = 'rgba(234,242,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 10, 5); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(6, w * clamp(fraction, 0, 1)), 10, 5); ctx.fill();
}

function drawAttitudeBall(ctx, cx, cy, plane) {
  const radius = 52;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.roll);
  const pitchOffset = clamp(plane.pitch, -0.7, 0.7) * 64;
  ctx.fillStyle = '#3a6fd8';
  ctx.fillRect(-radius - 8, -radius - 8 + pitchOffset, radius * 2 + 16, radius + 8);
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(-radius - 8, pitchOffset, radius * 2 + 16, radius + 8);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-radius, pitchOffset); ctx.lineTo(radius, pitchOffset); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.6;
  for (const rung of [-32, -16, 16, 32]) {
    const w = Math.abs(rung) === 16 ? 26 : 15;
    ctx.beginPath();
    ctx.moveTo(-w, pitchOffset + rung); ctx.lineTo(w, pitchOffset + rung);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 10, cy); ctx.lineTo(cx - 10, cy + 8);
  ctx.moveTo(cx + 34, cy); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx + 10, cy + 8);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(cx, cy, 3.6, 0, Math.PI * 2); ctx.fill();
  label(ctx, 'ATTITUDE', cx, cy + radius + 16, 10.5, DIM, 'center', 800);
}

function drawMinimap(ctx, x, y, w, h, state) {
  panel(ctx, x, y, w, h, 14);
  label(ctx, 'VALLEY MAP', x + 14, y + 20, 11, DIM, 'left', 800);
  const toMap = (wx, wz) => [
    x + w / 2 + (wx / 3000) * (w / 2 - 12),
    y + h - 14 - (wz / WORLD.courseLength) * (h - 44),
  ];
  ctx.strokeStyle = 'rgba(90,160,255,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let z = 0; z <= WORLD.courseLength; z += 700) {
    const [mx, my] = toMap(Math.sin(z * 0.00042) * 620 + Math.sin(z * 0.0013 + 1.7) * 180, z);
    if (z === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
  }
  ctx.stroke();
  const [rx, ry] = toMap(WORLD.runway.x, WORLD.runway.z);
  ctx.fillStyle = '#7ee2a8';
  ctx.fillRect(rx - 4, ry - 12, 8, 24);
  label(ctx, 'RWY', rx + 9, ry + 4, 10, '#7ee2a8', 'left', 800);
  state.rings.forEach((ring, index) => {
    const [mx, my] = toMap(ring.x, ring.z);
    ctx.strokeStyle = ring.taken ? 'rgba(126,226,168,0.75)' : index === state.nextRing ? GOLD : 'rgba(255,210,77,0.45)';
    ctx.lineWidth = index === state.nextRing ? 3 : 2;
    ctx.beginPath(); ctx.arc(mx, my, index === state.nextRing ? 7 : 5, 0, Math.PI * 2); ctx.stroke();
    if (ring.taken) label(ctx, '✓', mx, my + 3.5, 9, '#7ee2a8', 'center', 800);
  });
  const [px, py] = toMap(state.plane.x, state.plane.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(state.plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  label(ctx, 'N ↑', x + w - 14, y + 20, 11, INK, 'right', 800);
}

function drawCenterReticle(ctx, width, height, state) {
  const cx = width / 2;
  const cy = height * 0.44;
  ctx.strokeStyle = 'rgba(255,210,77,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 20, cy);
  ctx.moveTo(cx + 20, cy); ctx.lineTo(cx + 30, cy);
  ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy - 20);
  ctx.moveTo(cx, cy + 20); ctx.lineTo(cx, cy + 30);
  ctx.stroke();
  const target = state.rings[state.nextRing];
  if (target) {
    const distance = Math.round(Math.hypot(target.x - state.plane.x, target.z - state.plane.z));
    label(ctx, `◎ ${distance} m`, cx, cy + 46, 13, GOLD, 'center', 800);
  } else {
    label(ctx, '▼ LAND ON THE RUNWAY', cx, cy + 46, 13, '#7ee2a8', 'center', 800);
  }
}

function drawPopup(ctx, width, height, popup) {
  ctx.save();
  ctx.globalAlpha = clamp(popup.life, 0, 1);
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,16,48,0.55)';
  ctx.fillText(popup.text, width / 2 + 2, height * 0.30 + 2);
  ctx.fillStyle = GOLD;
  ctx.fillText(popup.text, width / 2, height * 0.30);
  ctx.restore();
}

function drawWarning(ctx, width, warning, time) {
  if (Math.sin(time * 9) < -0.25) return;
  const w = 330;
  ctx.fillStyle = 'rgba(120,18,24,0.82)';
  ctx.beginPath(); ctx.roundRect(width / 2 - w / 2, 96, w, 40, 10); ctx.fill();
  ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 1.6; ctx.stroke();
  label(ctx, `⚠ ${warning}`, width / 2, 122, 17, '#ffe2dc', 'center', 800);
}

export function drawTitleOverlay(ctx, width, height, state) {
  ctx.fillStyle = 'rgba(10,12,36,0.20)';
  ctx.fillRect(0, 0, width, height);
  label(ctx, 'AURORA RUNWAY', width / 2, 138, 56, '#fff3d6', 'center', 900);
  label(ctx, 'D U S K   C O U R I E R', width / 2, 172, 20, GOLD, 'center', 800);
  label(ctx, 'Thread the gold rings over the valley, then land before dark.', width / 2, 202, 16.5, INK, 'center', 600);
  panel(ctx, width / 2 - 330, height - 118, 660, 104, 16);
  const lines = [
    '← → / A D  bank and turn      ↑ ↓  climb and dive      Shift / Ctrl  throttle',
    'G  landing gear      P  pause      R  restart      mouse drag also steers',
  ];
  lines.forEach((line, i) => label(ctx, line, width / 2, height - 82 + i * 26, 15, INK, 'center', 600));
  if (Math.sin(state.time * 3.4) > -0.95) {
    label(ctx, 'PRESS ENTER TO FLY', width / 2, height - 28, 19, GOLD, 'center', 900);
  }
}

export function drawPauseOverlay(ctx, width, height) {
  ctx.fillStyle = 'rgba(10,12,36,0.55)';
  ctx.fillRect(0, 0, width, height);
  label(ctx, 'PAUSED', width / 2, height / 2 - 8, 52, '#fff3d6', 'center', 900);
  label(ctx, 'Press P to keep flying', width / 2, height / 2 + 34, 17, INK, 'center', 600);
}

export function drawEndOverlay(ctx, width, height, state) {
  ctx.fillStyle = 'rgba(10,12,36,0.46)';
  ctx.fillRect(0, 0, width, height);
  const won = state.phase === 'landed';
  label(ctx, won ? 'MAIL DELIVERED! ✦' : 'SORTIE OVER', width / 2, 168, 56, won ? '#7ee2a8' : '#ffb0a0', 'center', 900);
  label(ctx, state.endReason, width / 2, 206, 18, INK, 'center', 600);
  const rows = [
    ['Rings threaded', `${state.rings.filter((r) => r.taken).length} / ${state.rings.length}`],
    ['Best combo', `×${Math.max(1, state.bestCombo)}`],
    ['Hull remaining', `${Math.round((1 - state.plane.damage) * 100)}%`],
    ['Fuel remaining', `${Math.round(state.plane.fuel * 100)}%`],
    ['FINAL SCORE', state.score.toLocaleString('en-US')],
  ];
  panel(ctx, width / 2 - 210, 226, 420, 188, 16);
  rows.forEach(([name, value], i) => {
    const y = 262 + i * 34;
    const last = i === rows.length - 1;
    label(ctx, name, width / 2 - 176, y, last ? 17 : 15, last ? GOLD : DIM, 'left', last ? 800 : 600);
    label(ctx, value, width / 2 + 176, y, last ? 21 : 16, last ? GOLD : INK, 'right', 800);
  });
  label(ctx, won ? 'Press Enter for the next sortie — tighter rings, less light.' : 'Press Enter to fly again.', width / 2, 486, 16.5, INK, 'center', 700);
}
