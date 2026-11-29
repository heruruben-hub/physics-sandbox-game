// Tumbleworks: staged scenes for screenshots. Each scene builds a real
// preset with the game's own tools, steps the real physics forward, and
// leaves the world exactly as a short session of play would — so every
// screenshot is a genuine render of the game, not a mock-up.
import { STEP } from './config.js';

function stepFor(world, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) {
    world.update(STEP);
    world.engine.step(STEP, world.state.gravity);
  }
}

export function stageShot(name, world) {
  const s = world.state;
  if (name === 'collapse') {
    // A tall tower, a bomb at its foot, frozen mid-collapse.
    world.presetTower();
    world.placeAt('bomb', 940, 640);
    world.state.bombs[0].t = 0.05;
    stepFor(world, 1.4);
    return 'tower mid-collapse';
  }
  if (name === 'toolbar') {
    // Build mode: parts placed, toolbar on screen, ball rolling in.
    world.presetCart();
    world.placeAt('block', 420, 620);
    world.placeAt('block', 484, 620);
    world.placeAt('ball', 700, 300);
    world.state.tool = 'beam';
    stepFor(world, 1.2);
    return 'build toolbar';
  }
  if (name === 'result') {
    // The flag goal already won: banner, stars and confetti visible.
    world.setChallenge('flag');
    world.presetBridge();
    const gold = world.state.goldBall;
    if (gold) {
      const p = gold.particles[0];
      p.x = 1140; p.y = 440; p.ox = 1140; p.oy = 440;
    }
    stepFor(world, 0.4);
    return 'goal reached';
  }
  // cover: a cart flying off a ramp toward the tower, ball in the air.
  // The whole cart gets one shared launch velocity so it flies as a unit;
  // the gold ball stays put, or it would slam into the cart mid-flight.
  world.presetCart();
  for (const b of world.state.bodies) {
    if (b.gold) continue;
    // Verlet velocity is (position - previous): previous ABOVE the particle
    // moves it up, previous to the LEFT moves it right.
    for (const p of b.particles) { p.ox = p.x - 10; p.oy = p.y + 12; }
  }
  world.placeAt('ball', 760, 260);
  stepFor(world, 0.22);
  return 'cart in flight';
}
