// Terrain rendering: a projected patchwork valley floor, snow peaks,
// pine forest, the lamplit town, glowing target rings and the runway.
import { terrainHeight, biomeAt, WORLD } from './world.js';
import { fogMix } from './camera.js';
import { clamp, hash2 } from './rng.js';

const BIOME_COLORS = {
  river: [64, 128, 196],
  lake: [52, 110, 188],
  snow: [238, 240, 250],
  rock: [116, 102, 118],
  forest: [38, 92, 66],
  'field-gold': [206, 158, 62],
  'field-green': [92, 158, 74],
  meadow: [124, 178, 92],
  orchard: [158, 122, 70],
};
const DUSK_FOG = [196, 116, 110];

function shaded(biome, depth, jitter) {
  const base = BIOME_COLORS[biome] || BIOME_COLORS.meadow;
  const fog = fogMix(depth);
  const light = 0.9 + jitter * 0.18;
  const r = Math.round((base[0] * light) * (1 - fog) + DUSK_FOG[0] * fog);
  const g = Math.round((base[1] * light) * (1 - fog) + DUSK_FOG[1] * fog);
  const b = Math.round((base[2] * light) * (1 - fog) + DUSK_FOG[2] * fog);
  return `rgb(${r},${g},${b})`;
}

export function drawGround(ctx, width, height, camera, seed) {
  const rows = 30;
  const cols = 22;
  const spanX = 5600;
  const startZ = Math.max(-400, camera.z - 500);
  const stepZ = 430;
  const stepX = spanX / cols;
  const centerX = Math.round(camera.x / stepX) * stepX;
  const grid = [];
  for (let r = 0; r <= rows; r++) {
    grid.push([]);
    for (let c = 0; c <= cols; c++) {
      const wx = centerX - spanX / 2 + c * stepX;
      const wz = startZ + r * stepZ;
      grid[r].push(camera.project(wx, terrainHeight(wx, wz, seed), wz, width, height));
    }
  }
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = 0; c < cols; c++) {
      const a = grid[r][c]; const b = grid[r][c + 1];
      const d = grid[r + 1][c]; const e = grid[r + 1][c + 1];
      if (!a || !b || !d || !e) continue;
      const wx = centerX - spanX / 2 + (c + 0.5) * stepX;
      const wz = startZ + (r + 0.5) * stepZ;
      const biome = biomeAt(wx, wz, seed);
      ctx.fillStyle = shaded(biome, a.depth, hash2(c, Math.floor(wz / stepZ), seed));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(e.x, e.y); ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
      if (biome === 'river' || biome === 'lake') {
        ctx.fillStyle = 'rgba(255,190,120,0.20)';
        ctx.fill();
      }
    }
  }
}

export function drawPeaks(ctx, width, height, camera, peaks) {
  const sorted = peaks
    .map((peak) => ({ peak, p: camera.project(peak.x, 0, peak.z, width, height) }))
    .filter((entry) => entry.p && entry.p.depth < 13000)
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { peak, p } of sorted) {
    const left = camera.project(peak.x - peak.radius, 0, peak.z, width, height);
    const right = camera.project(peak.x + peak.radius, 0, peak.z, width, height);
    const top = camera.project(peak.x, peak.height, peak.z, width, height);
    if (!left || !right || !top) continue;
    const fog = fogMix(p.depth, 1500, 12000);
    ctx.fillStyle = `rgb(${Math.round(88 + fog * 110)},${Math.round(76 + fog * 44)},${Math.round(118 + fog * 20)})`;
    ctx.beginPath();
    ctx.moveTo(left.x, left.y); ctx.lineTo(top.x, top.y); ctx.lineTo(right.x, right.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(70,58,104,${(0.55 * (1 - fog)).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y); ctx.lineTo(right.x, right.y); ctx.lineTo(p.x, p.y);
    ctx.closePath(); ctx.fill();
    const snowY = top.y + (p.y - top.y) * 0.30;
    const snowHalf = (right.x - left.x) * 0.15;
    ctx.fillStyle = `rgba(245,246,255,${(0.96 - fog * 0.5).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(top.x + snowHalf, snowY);
    ctx.lineTo(top.x + snowHalf * 0.35, snowY - (snowY - top.y) * 0.22);
    ctx.lineTo(top.x - snowHalf * 0.3, snowY - (snowY - top.y) * 0.1);
    ctx.lineTo(top.x - snowHalf, snowY);
    ctx.closePath(); ctx.fill();
  }
}

export function drawPinesAndTown(ctx, width, height, camera, scenery, seed, time) {
  const items = [];
  for (const pine of scenery.pines) {
    const p = camera.project(pine.x, terrainHeight(pine.x, pine.z, seed), pine.z, width, height);
    if (p && p.depth < 4200 && p.x > -30 && p.x < width + 30) items.push({ kind: 'pine', pine, p });
  }
  for (const building of scenery.town) {
    const p = camera.project(building.x, terrainHeight(building.x, building.z, seed), building.z, width, height);
    if (p && p.depth < 9000 && p.x > -80 && p.x < width + 80) items.push({ kind: 'town', building, p });
  }
  items.sort((a, b) => b.p.depth - a.p.depth);
  for (const item of items) {
    if (item.kind === 'pine') drawPine(ctx, item.p, item.pine.size);
    else drawBuilding(ctx, item.p, item.building, time);
  }
}

function drawPine(ctx, p, size) {
  const h = size * p.scale;
  if (h < 3) return;
  const w = h * 0.42;
  ctx.fillStyle = '#4a3226';
  ctx.fillRect(p.x - w * 0.06, p.y - h * 0.16, w * 0.12, h * 0.16);
  ctx.fillStyle = '#1e4d38';
  for (let tier = 0; tier < 3; tier++) {
    const tierY = p.y - h * (0.14 + tier * 0.27);
    const tierW = w * (1 - tier * 0.26);
    ctx.beginPath();
    ctx.moveTo(p.x - tierW / 2, tierY);
    ctx.lineTo(p.x, tierY - h * 0.4);
    ctx.lineTo(p.x + tierW / 2, tierY);
    ctx.closePath(); ctx.fill();
  }
}

function drawBuilding(ctx, p, building, time) {
  const w = building.width * p.scale;
  const h = building.height * p.scale;
  if (w < 2 || h < 3) return;
  ctx.fillStyle = '#2c2a4e';
  ctx.fillRect(p.x - w / 2, p.y - h, w, h);
  ctx.fillStyle = '#3d3966';
  ctx.fillRect(p.x - w / 2, p.y - h, w * 0.32, h);
  const cols = Math.max(1, Math.floor(w / 9));
  const rows = Math.max(1, Math.floor(h / 12));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (hash2(c * 7 + Math.floor(building.x), r * 13 + Math.floor(building.z), 5) > building.lit) continue;
      ctx.fillStyle = (r + c) % 3 === 0 ? 'rgba(255,214,140,0.95)' : 'rgba(255,176,92,0.85)';
      ctx.fillRect(p.x - w / 2 + 3 + c * (w - 6) / cols, p.y - h + 4 + r * (h - 8) / rows, Math.max(1.6, w / cols * 0.42), Math.max(1.6, h / rows * 0.42));
    }
  }
  if (building.height > 150) {
    const blink = Math.sin(time * 3.2 + building.x) > 0.35;
    ctx.fillStyle = blink ? '#ff5252' : 'rgba(255,82,82,0.25)';
    ctx.beginPath(); ctx.arc(p.x, p.y - h - 3, Math.max(1.6, w * 0.06), 0, Math.PI * 2); ctx.fill();
  }
}

export function drawRunway(ctx, width, height, camera, time, active) {
  const { x, z, width: rw, length } = WORLD.runway;
  const corners = [
    [x - rw / 2, z - length / 2], [x + rw / 2, z - length / 2],
    [x + rw / 2, z + length / 2], [x - rw / 2, z + length / 2],
  ].map(([wx, wz]) => camera.project(wx, 8, wz, width, height));
  if (corners.some((p) => !p)) return;
  ctx.fillStyle = '#33364a';
  ctx.beginPath();
  corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const wz = z - length / 2 + 60 + i * (length - 120) / 8;
    const a = camera.project(x, 9, wz - 26, width, height);
    const b = camera.project(x, 9, wz + 26, width, height);
    if (!a || !b) continue;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = clamp(7 * a.scale, 1, 7);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (let i = 0; i <= 10; i++) {
    const wz = z - length / 2 + i * length / 10;
    for (const side of [-1, 1]) {
      const p = camera.project(x + side * (rw / 2 + 14), 12, wz, width, height);
      if (!p) continue;
      const pulse = 0.65 + 0.35 * Math.sin(time * 4 - i * 0.7);
      ctx.fillStyle = active ? `rgba(120,255,170,${pulse.toFixed(3)})` : `rgba(255,205,110,${pulse.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(5 * p.scale, 1.4, 6), 0, Math.PI * 2); ctx.fill();
    }
  }
  const beacon = camera.project(x + 150, 130, z, width, height);
  if (beacon) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sweep = Math.sin(time * 1.4) * 0.9;
    ctx.fillStyle = 'rgba(140,255,200,0.16)';
    ctx.beginPath();
    ctx.moveTo(beacon.x, beacon.y);
    ctx.lineTo(beacon.x + Math.sin(sweep) * 340 - 60, beacon.y - 130);
    ctx.lineTo(beacon.x + Math.sin(sweep) * 340 + 60, beacon.y - 130);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

export function drawRings(ctx, width, height, camera, rings, nextIndex, time) {
  const order = rings
    .map((ring, index) => ({ ring, index, p: camera.project(ring.x, ring.y, ring.z, width, height) }))
    .filter((entry) => entry.p && !entry.ring.taken && entry.p.depth < 12000)
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { ring, index, p } of order) {
    const radius = ring.radius * p.scale;
    if (radius < 3) continue;
    const isNext = index === nextIndex;
    const pulse = isNext ? 1 + Math.sin(time * 5) * 0.045 : 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(pulse, pulse * 0.94);
    if (isNext) {
      ctx.shadowColor = 'rgba(255,190,60,0.95)';
      ctx.shadowBlur = 26;
    }
    ctx.strokeStyle = isNext ? '#ffd24d' : 'rgba(255,190,90,0.62)';
    ctx.lineWidth = clamp(radius * 0.085, 2, 13);
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = isNext ? 'rgba(255,246,200,0.95)' : 'rgba(255,226,170,0.5)';
    ctx.lineWidth = clamp(radius * 0.03, 1, 4);
    ctx.beginPath(); ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + time * (isNext ? 0.9 : 0.25);
      ctx.fillStyle = isNext ? '#fff3b0' : 'rgba(255,220,150,0.7)';
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * radius, Math.sin(angle) * radius, clamp(radius * 0.045, 1.2, 5), 0, Math.PI * 2);
      ctx.fill();
    }
    if (isNext && radius > 26) {
      ctx.fillStyle = '#fff7d6';
      ctx.font = `700 ${clamp(radius * 0.34, 13, 34)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(String(index + 1), 0, radius * 0.12);
    }
    ctx.restore();
  }
}
