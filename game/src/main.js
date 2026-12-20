// Aurora Runway: Dusk Courier — entry point.
// Wires the flight model, chase camera, layered renderer, HUD,
// input and procedural audio into one offline browser game.
import { newSortie, startFlying, updateFlight } from './game.js';
import { ChaseCamera } from './camera.js';
import { drawSky, drawClouds, drawBirdFlock } from './render-sky.js';
import { drawGround, drawPeaks, drawPinesAndTown, drawRunway, drawRings } from './render-terrain.js';
import { drawCourierPlane, drawContrails } from './render-plane.js';
import { drawHud, drawTitleOverlay, drawPauseOverlay, drawEndOverlay } from './hud.js';
import { FlightInput } from './input.js';
import { CockpitAudio } from './audio.js';
import { applyShotScene } from './shots.js';

const canvas = document.getElementById('sky-canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

let state = newSortie(seed, 1);
if (shot) applyShotScene(state, shot);
const camera = new ChaseCamera();
camera.snapTo(state.plane);
const audio = new CockpitAudio();
let paused = false;

function handleAction(key) {
  if (key === 'enter') {
    if (state.phase === 'title') startFlying(state);
    else if (state.phase === 'landed') {
      state = newSortie(seed, state.level + 1);
      camera.snapTo(state.plane);
      startFlying(state);
    } else if (state.phase === 'over') {
      state = newSortie(seed, state.level);
      camera.snapTo(state.plane);
      startFlying(state);
    }
  }
  if (key === 'p' && state.phase === 'flying') paused = !paused;
  if (key === 'g' && state.phase === 'flying') {
    state.plane.gearDown = !state.plane.gearDown;
    state.popup = { text: state.plane.gearDown ? 'Gear down ▼' : 'Gear up ▲', life: 1.1 };
  }
  if (key === 'r') {
    state = newSortie(seed, state.level);
    camera.snapTo(state.plane);
    paused = false;
  }
}

const input = new FlightInput(canvas, () => audio.startOnFirstInput(), handleAction);

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
}
window.addEventListener('resize', resizeCanvas);
if (!shot) resizeCanvas();

function drawDistantTraffic(width, height) {
  const other = camera.project(
    state.plane.x + 1500 + Math.sin(state.time * 0.05) * 300,
    state.plane.y + 190,
    state.plane.z + 3600,
    width, height,
  );
  if (!other) return;
  ctx.save();
  ctx.translate(other.x, other.y);
  ctx.fillStyle = 'rgba(38,30,64,0.85)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 6, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, 0); ctx.lineTo(-30, -13); ctx.lineTo(-24, 2); ctx.lineTo(8, 3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = Math.sin(state.time * 7) > 0.7 ? '#ffffff' : 'rgba(255,90,90,0.9)';
  ctx.beginPath(); ctx.arc(-28, -12, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function renderFrame() {
  const width = canvas.width;
  const height = canvas.height;
  const scaleX = width / 1280;
  const scaleY = height / 720;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  const viewW = 1280;
  const viewH = 720;
  drawSky(ctx, viewW, viewH, camera, state.scenery, state.time, state.aurora);
  drawPeaks(ctx, viewW, viewH, camera, state.scenery.peaks);
  drawGround(ctx, viewW, viewH, camera, state.seed);
  drawRunway(ctx, viewW, viewH, camera, state.time, state.nextRing >= state.rings.length);
  drawPinesAndTown(ctx, viewW, viewH, camera, state.scenery, state.seed, state.time);
  drawRings(ctx, viewW, viewH, camera, state.rings, state.nextRing, state.time);
  drawClouds(ctx, viewW, viewH, camera, state.scenery.clouds, state.time);
  drawBirdFlock(ctx, viewW, viewH, camera, state.scenery.birds, state.time);
  drawDistantTraffic(viewW, viewH);
  const planeX = viewW / 2 - state.plane.roll * 46;
  const planeY = viewH * 0.685 - state.plane.pitch * 54;
  drawContrails(ctx, state.plane, planeX, planeY, state.time);
  drawCourierPlane(ctx, state.plane, planeX, planeY, state.time);
  drawHud(ctx, viewW, viewH, state);
  if (state.phase === 'title') drawTitleOverlay(ctx, viewW, viewH, state);
  if (paused) drawPauseOverlay(ctx, viewW, viewH);
  if (state.phase === 'landed' || state.phase === 'over') drawEndOverlay(ctx, viewW, viewH, state);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

let lastStamp = performance.now();
function frameLoop(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!shot && !paused) {
    if (state.phase === 'title') state.time += dt;
    else updateFlight(state, input.read(), dt, audio);
    camera.follow(state.plane, dt);
  }
  renderFrame();
  requestAnimationFrame(frameLoop);
}
requestAnimationFrame(frameLoop);
