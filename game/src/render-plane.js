// The courier plane, drawn as a big hand-built vector aircraft:
// cream fuselage, teal wings, glowing cockpit, spinning propeller,
// navigation lights and twin contrails streaming off the wingtips.
import { clamp } from './rng.js';

export function drawContrails(ctx, plane, screenX, screenY, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      const x = screenX + side * (150 - t * 46) + Math.sin(time * 6 + i + side) * 4 * t;
      const y = screenY + 16 + t * 128;
      const radius = 5 + t * 30;
      ctx.fillStyle = `rgba(255,235,220,${(0.16 * (1 - t)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, radius * 0.55, radius, side * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawCourierPlane(ctx, plane, screenX, screenY, time) {
  const bank = clamp(plane.roll, -1.15, 1.15);
  const pitchTilt = clamp(plane.pitch, -0.7, 0.7) * 26;
  ctx.save();
  ctx.translate(screenX, screenY + pitchTilt * 0.4);
  ctx.rotate(bank * 0.82);
  ctx.scale(1, 1 - Math.abs(pitchTilt) * 0.0022);

  drawTailplane(ctx);
  drawWings(ctx, plane, time);
  drawFuselage(ctx, plane, time);
  drawFin(ctx);
  drawPropeller(ctx, plane, time);
  drawNavigationLights(ctx, time);
  ctx.restore();
}

function drawTailplane(ctx) {
  ctx.fillStyle = '#0f7d84';
  ctx.beginPath();
  ctx.moveTo(-18, 52); ctx.lineTo(-112, 88); ctx.lineTo(-102, 104); ctx.lineTo(-12, 76);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, 52); ctx.lineTo(112, 88); ctx.lineTo(102, 104); ctx.lineTo(12, 76);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffb45e';
  ctx.fillRect(-112, 86, 12, 16);
  ctx.fillRect(100, 86, 12, 16);
}

function drawFin(ctx) {
  // The fin rises from the rear fuselage, nearest the chase camera.
  const fin = ctx.createLinearGradient(0, 6, 0, 96);
  fin.addColorStop(0, '#ffb45e');
  fin.addColorStop(1, '#e0664f');
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-9, 96); ctx.lineTo(-6, 22); ctx.quadraticCurveTo(0, 4, 12, 16);
  ctx.lineTo(16, 92); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,52,40,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦', 3, 52);
}

function drawWings(ctx, plane, time) {
  const flex = Math.sin(time * 7) * 2.2 + plane.speed * 0.008;
  for (const side of [-1, 1]) {
    const wing = ctx.createLinearGradient(side * 24, 0, side * 212, 0);
    wing.addColorStop(0, '#12939b');
    wing.addColorStop(0.7, '#0d6e7c');
    wing.addColorStop(1, '#ffb45e');
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(side * 22, -16);
    ctx.lineTo(side * 208, 20 + flex);
    ctx.quadraticCurveTo(side * 222, 24 + flex, side * 214, 36 + flex);
    ctx.lineTo(side * 34, 34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,214,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(side * 60, -4);
    ctx.lineTo(side * 196, 26 + flex);
    ctx.stroke();
    ctx.fillStyle = 'rgba(16,42,66,0.35)';
    for (let i = 0; i < 4; i++) {
      const x = side * (84 + i * 34);
      ctx.fillRect(x - 2, 2 + i * 4.6 + flex * 0.6, 4, 20);
    }
    // Aileron deflection shows the roll input on the trailing edge.
    const deflect = clamp(plane.rollInput * side, -1, 1) * 9;
    ctx.fillStyle = '#0a5560';
    ctx.beginPath();
    ctx.moveTo(side * 128, 30 + flex);
    ctx.lineTo(side * 206, 34 + flex + deflect);
    ctx.lineTo(side * 206, 42 + flex + deflect);
    ctx.lineTo(side * 128, 38 + flex);
    ctx.closePath(); ctx.fill();
  }
}

function drawFuselage(ctx, plane, time) {
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#d9c9a8');
  body.addColorStop(0.32, '#fff3d6');
  body.addColorStop(0.62, '#f4dfba');
  body.addColorStop(1, '#c9ae84');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.quadraticCurveTo(50, -86, 56, -28);
  ctx.quadraticCurveTo(58, 34, 38, 76);
  ctx.quadraticCurveTo(20, 100, 0, 102);
  ctx.quadraticCurveTo(-20, 100, -38, 76);
  ctx.quadraticCurveTo(-58, 34, -56, -28);
  ctx.quadraticCurveTo(-50, -86, 0, -96);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,84,52,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Sunset cheatline running the length of the hull.
  ctx.strokeStyle = '#e0664f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-54, -6); ctx.quadraticCurveTo(0, 12, 54, -6);
  ctx.stroke();
  ctx.strokeStyle = '#12939b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-55, 8); ctx.quadraticCurveTo(0, 26, 55, 8);
  ctx.stroke();

  // Glowing cockpit canopy with the pilot's silhouette inside.
  const canopy = ctx.createRadialGradient(-8, -66, 4, 0, -52, 52);
  canopy.addColorStop(0, '#ffe9b0');
  canopy.addColorStop(0.55, '#ffb45e');
  canopy.addColorStop(1, '#7a4a63');
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.ellipse(0, -52, 27, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,52,40,0.8)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(52,34,52,0.88)';
  ctx.beginPath(); ctx.arc(0, -58, 10, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -36, 14, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-18, -78); ctx.quadraticCurveTo(-24, -52, -14, -30);
  ctx.stroke();

  // Cabin windows, lit warm against the dusk.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath();
      ctx.ellipse(side * 44, 2 + i * 24, 6.5, 8.5, side * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,52,40,0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  // Cargo pod slung under the belly — this courier carries the mail.
  ctx.fillStyle = '#0d6e7c';
  ctx.beginPath();
  ctx.ellipse(0, 66, 25, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(-118, 26);
  ctx.rotate(0.16);
  ctx.fillStyle = 'rgba(255,243,214,0.92)';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MAIL', 0, 0);
  ctx.restore();

  if (plane.gearDown) drawLandingGear(ctx);
  if (plane.damage > 0.45 && Math.sin(time * 9) > 0.2) {
    ctx.fillStyle = 'rgba(90,90,100,0.4)';
    ctx.beginPath(); ctx.ellipse(16, -84, 15, 22, 0.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawLandingGear(ctx) {
  ctx.strokeStyle = '#3a3f55';
  ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 24, 52);
    ctx.lineTo(side * 44, 96);
    ctx.stroke();
    ctx.fillStyle = '#22263a';
    ctx.beginPath(); ctx.ellipse(side * 46, 104, 10, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cfd8ff';
    ctx.beginPath(); ctx.arc(side * 46, 104, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPropeller(ctx, plane, time) {
  const spin = time * (14 + plane.throttle * 46);
  ctx.save();
  ctx.translate(0, -92);
  ctx.fillStyle = 'rgba(255,240,210,0.13)';
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 15, 0, 0, Math.PI * 2); ctx.fill();
  for (let blade = 0; blade < 3; blade++) {
    const angle = spin + blade * (Math.PI * 2 / 3);
    const bx = Math.cos(angle) * 66;
    const by = Math.sin(angle) * 13;
    ctx.strokeStyle = 'rgba(58,40,34,0.72)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#ffb45e';
    ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
  }
  const spinner = ctx.createRadialGradient(-3, -3, 1, 0, 0, 13);
  spinner.addColorStop(0, '#fff3d6');
  spinner.addColorStop(1, '#e0664f');
  ctx.fillStyle = spinner;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawNavigationLights(ctx, time) {
  const strobe = Math.sin(time * 6.4) > 0.86;
  const lights = [
    { x: -214, y: 30, color: '#ff4040' },
    { x: 214, y: 30, color: '#39ff88' },
    { x: 0, y: 104, color: strobe ? '#ffffff' : 'rgba(255,255,255,0.35)' },
  ];
  for (const light of lights) {
    ctx.save();
    ctx.shadowColor = light.color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = light.color;
    ctx.beginPath(); ctx.arc(light.x, light.y, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
