// Dusk sky: sunset gradient, first stars, aurora ribbons, sun glow,
// drifting clouds and distant birds — the backdrop every frame shares.
import { wrapAngle, clamp } from './rng.js';

export function drawSky(ctx, width, height, camera, scenery, time, auroraStrength) {
  const horizon = camera.horizonY(height);
  const gradient = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  gradient.addColorStop(0, '#141b4d');
  gradient.addColorStop(0.34, '#3a2a6e');
  gradient.addColorStop(0.62, '#8a3f7d');
  gradient.addColorStop(0.85, '#e0664f');
  gradient.addColorStop(1, '#ffb45e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  drawStars(ctx, width, height, camera, scenery.stars, time);
  if (auroraStrength > 0.02) drawAurora(ctx, width, camera, time, auroraStrength);
  drawSun(ctx, width, height, camera, horizon);
}

function drawStars(ctx, width, height, camera, stars, time) {
  for (const star of stars) {
    const relative = wrapAngle(star.azimuth - camera.heading);
    if (Math.abs(relative) > 1.25) continue;
    const x = width / 2 + Math.tan(relative) * camera.focal;
    const y = height * 0.52 - Math.tan(star.elevation - camera.pitch) * camera.focal;
    if (y < 0 || y > height * 0.62) continue;
    const alpha = clamp(0.25 + star.elevation * 0.55, 0, 0.9) * (0.72 + 0.28 * Math.sin(time * 2 + star.twinkle));
    ctx.fillStyle = `rgba(235,240,255,${alpha.toFixed(3)})`;
    const size = star.elevation > 0.9 ? 2.2 : 1.4;
    ctx.fillRect(x, y, size, size);
  }
}

function drawAurora(ctx, width, camera, time, strength) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let band = 0; band < 3; band++) {
    const baseY = 46 + band * 44 - camera.pitch * 300;
    ctx.beginPath();
    for (let x = -40; x <= width + 40; x += 26) {
      const wave = Math.sin(x * 0.0042 + time * 0.32 + band * 1.7) * 34
        + Math.sin(x * 0.011 - time * 0.18 + band) * 13;
      const y = baseY + wave + Math.sin((x / width) * Math.PI) * -26;
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = width + 40; x >= -40; x -= 26) {
      const wave = Math.sin(x * 0.0042 + time * 0.32 + band * 1.7) * 34
        + Math.sin(x * 0.011 - time * 0.18 + band) * 13;
      ctx.lineTo(x, baseY + wave + 74 + band * 20);
    }
    ctx.closePath();
    const glow = ctx.createLinearGradient(0, baseY - 30, 0, baseY + 130);
    const hue = band === 1 ? '120,255,190' : '70,230,170';
    glow.addColorStop(0, `rgba(${hue},${(0.20 * strength).toFixed(3)})`);
    glow.addColorStop(1, `rgba(90,120,255,0)`);
    ctx.fillStyle = glow;
    ctx.fill();
  }
  ctx.restore();
}

function drawSun(ctx, width, height, camera, horizon) {
  const relative = wrapAngle(0.62 - camera.heading);
  if (Math.abs(relative) > 1.35) return;
  const x = width / 2 + Math.tan(relative) * camera.focal;
  const y = horizon - 46 + camera.pitch * 120;
  const halo = ctx.createRadialGradient(x, y, 8, x, y, 330);
  halo.addColorStop(0, 'rgba(255,214,140,0.95)');
  halo.addColorStop(0.16, 'rgba(255,150,80,0.55)');
  halo.addColorStop(1, 'rgba(255,110,70,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 330, y - 330, 660, 660);
  ctx.beginPath();
  ctx.arc(x, y, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe3a3';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 44, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,170,90,0.8)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function drawClouds(ctx, width, height, camera, clouds, time) {
  const sorted = clouds
    .map((cloud) => ({ cloud, p: camera.project(cloud.x + time * cloud.drift, cloud.y, cloud.z, width, height) }))
    .filter((entry) => entry.p && entry.p.depth < 11000)
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { cloud, p } of sorted) {
    const w = cloud.size * p.scale * 0.72;
    if (w < 26 || p.x < -w || p.x > width + w) continue;
    const alpha = clamp(1.0 - p.depth / 9000, 0.14, 0.62);
    ctx.fillStyle = `rgba(255,183,165,${(alpha * 0.5).toFixed(3)})`;
    puff(ctx, p.x, p.y + w * 0.06, w * 0.5, w * 0.13);
    ctx.fillStyle = `rgba(255,224,205,${alpha.toFixed(3)})`;
    puff(ctx, p.x - w * 0.3, p.y + w * 0.02, w * 0.26, w * 0.12);
    puff(ctx, p.x - w * 0.08, p.y - w * 0.06, w * 0.3, w * 0.16);
    puff(ctx, p.x + w * 0.18, p.y - w * 0.03, w * 0.32, w * 0.14);
    puff(ctx, p.x + w * 0.4, p.y + w * 0.03, w * 0.22, w * 0.1);
  }
}

function puff(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBirdFlock(ctx, width, height, camera, birds, time) {
  ctx.strokeStyle = 'rgba(30,24,52,0.85)';
  ctx.lineCap = 'round';
  for (const bird of birds) {
    const bx = bird.x + Math.sin(time * 0.14 + bird.phase) * 160;
    const by = bird.y + Math.sin(time * 0.9 + bird.phase) * 9;
    const bz = bird.z + ((time * bird.speed + bird.phase * 300) % 900) - 450;
    const p = camera.project(bx, by, bz, width, height);
    if (!p || p.depth > 5200) continue;
    const size = clamp(13 * p.scale, 2, 17);
    const flap = Math.sin(time * 11 + bird.phase) * size * 0.55;
    ctx.lineWidth = Math.max(1.2, size * 0.16);
    ctx.beginPath();
    ctx.moveTo(p.x - size, p.y - flap);
    ctx.quadraticCurveTo(p.x - size * 0.3, p.y + size * 0.18, p.x, p.y);
    ctx.quadraticCurveTo(p.x + size * 0.3, p.y + size * 0.18, p.x + size, p.y - flap);
    ctx.stroke();
  }
}
