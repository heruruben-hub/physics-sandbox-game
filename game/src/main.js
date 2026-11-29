// Tumbleworks: boot and the one loop. The world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), the renderer paints
// what is there, and the DOM toolbar and score panel are kept in step.
// ?shot=cover|collapse|toolbar|result stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP, TOOLS, CHALLENGES, PRESETS, WORLD } from './config.js';
import { createWorld } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const audio = createAudio();
const world = createWorld(audio);
window.__world = world; // for debugging and automated checks
const renderer = createRenderer(canvas);
const input = createInput(canvas, world, audio);

const MAX_FRAME = 0.25;

// ---- HUD: toolbar buttons, challenge buttons, presets, score panel ----
const toolbarEl = document.getElementById('toolbar');
for (const t of TOOLS) {
  const b = document.createElement('button');
  b.className = 'tool';
  b.dataset.tool = t.id;
  b.title = `${t.name} (${t.key}) — ${t.hint}`;
  b.innerHTML = `<span class="key">${t.key}</span> ${t.name}`;
  b.addEventListener('click', () => { world.state.tool = t.id; audio.unlock(); audio.click(); refreshToolbar(); });
  toolbarEl.appendChild(b);
}

const challengeEl = document.getElementById('challenges');
for (const c of CHALLENGES) {
  const b = document.createElement('button');
  b.className = 'challenge';
  b.dataset.challenge = c.id;
  b.title = c.goal;
  b.textContent = c.name;
  b.addEventListener('click', () => { world.setChallenge(c.id); audio.click(); refreshChallenges(); });
  challengeEl.appendChild(b);
}

const presetEl = document.getElementById('presets');
for (const p of PRESETS) {
  const b = document.createElement('button');
  b.className = 'preset';
  b.textContent = p.name;
  b.addEventListener('click', () => {
    ({ tower: world.presetTower, cart: world.presetCart, bridge: world.presetBridge, catapult: world.presetCatapult })[p.id]();
    audio.click();
  });
  presetEl.appendChild(b);
}

document.getElementById('btn-pause').addEventListener('click', () => { world.state.paused = !world.state.paused; });
document.getElementById('btn-clear').addEventListener('click', () => { world.clearAll(); });
document.getElementById('btn-gravity').addEventListener('click', () => { world.state.gravity = world.state.gravity === 1 ? -1 : 1; });
document.getElementById('btn-sound').addEventListener('click', (e) => { e.target.textContent = audio.toggleMute() ? '🔇 Sound off' : '🔊 Sound on'; });

function refreshToolbar() {
  for (const b of toolbarEl.querySelectorAll('.tool')) {
    b.classList.toggle('active', b.dataset.tool === world.state.tool);
  }
}
function refreshChallenges() {
  for (const b of challengeEl.querySelectorAll('.challenge')) {
    b.classList.toggle('active', b.dataset.challenge === world.state.challenge);
  }
}

const scoreEl = document.getElementById('score');
const goalEl = document.getElementById('goal-line');
const statsEl = document.getElementById('stats');
const hintEl = document.getElementById('hint');
const pauseEl = document.getElementById('pause-label');

function refreshHud() {
  const s = world.state;
  scoreEl.textContent = `Score ${s.score}`;
  const challenge = CHALLENGES.find((c) => c.id === s.challenge);
  let goal = challenge ? challenge.goal : '';
  if (s.challenge === 'tower') goal += ` — toppled ${s.towerToppled}%`;
  if (s.challengeDone) goal = '★ ★ ★ Goal complete! ' + s.message;
  goalEl.textContent = goal;
  statsEl.textContent =
    `Parts ${s.partsPlaced} · Broken ${s.brokenCount} (${world.collapsePercent()}% collapse) · ` +
    `Best height ${s.bestHeight} m · Ball distance ${s.ballDistance} m`;
  const tool = TOOLS.find((t) => t.id === s.tool);
  hintEl.textContent = tool ? tool.hint : '';
  pauseEl.textContent = s.paused ? '⏸ Paused — Space to resume' : '';
  document.getElementById('btn-pause').textContent = s.paused ? '▶ Play' : '⏸ Pause';
  document.getElementById('btn-gravity').textContent = s.gravity === 1 ? '⬇ Gravity' : '⬆ Gravity';
}

function resize() {
  const availH = Math.max(320, window.innerHeight - 184);
  const scale = Math.min(window.innerWidth / WORLD.width, availH / WORLD.height);
  canvas.width = WORLD.width;
  canvas.height = WORLD.height;
  canvas.style.width = `${Math.floor(WORLD.width * scale)}px`;
  canvas.style.height = `${Math.floor(WORLD.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

// Start with the flag challenge and a gold ball waiting to be launched.
world.setChallenge('flag');
refreshToolbar();
refreshChallenges();

function ghost() {
  const tool = world.state.tool;
  const m = input.mouse;
  return input.ghostFor(tool, m.x, m.y);
}

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(MAX_FRAME, (now - last) / 1000);
  last = now;
  if (!world.state.paused) {
    acc += dt;
    while (acc >= STEP) {
      world.update(STEP);
      world.engine.step(STEP, world.state.gravity);
      acc -= STEP;
    }
  }
  renderer.draw(world, ghost());
  refreshHud();
  requestAnimationFrame(frame);
}

if (shot) {
  stageShot(shot, world);
  refreshToolbar();
  refreshChallenges();
  let painted = 0;
  function paintShot() {
    renderer.draw(world, null);
    refreshHud();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintShot);
} else {
  requestAnimationFrame(frame);
}
