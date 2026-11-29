// Tumbleworks: mouse and keyboard input, translated into world coordinates.
// The canvas is drawn at a fixed 1280x720 logical size and scaled to fit the
// window; this file undoes that scale so a click lands where the player
// aimed. It owns the drag state for beams, ropes and grabbing.
import { WORLD } from './config.js';

export function createInput(canvas, world, audio) {
  const mouse = { x: 0, y: 0, down: false };
  let dragStart = null;   // {x, y} where a beam/rope drag began
  let beamFrom = null;

  function toWorld(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * WORLD.width,
      y: ((e.clientY - r.top) / r.height) * WORLD.height,
    };
  }

  function ghostFor(tool, x, y) {
    const s = world.state;
    if (tool === 'block') return { kind: 'block', x, y, angle: s.rotate };
    if (tool === 'beam' && beamFrom) return { kind: 'beam', x1: beamFrom.x, y1: beamFrom.y, x2: x, y2: y };
    if (tool === 'wheel') return { kind: 'wheel', x, y, r: 18 };
    if (tool === 'ball') return { kind: 'ball', x, y, r: 16 };
    if (tool === 'bomb') return { kind: 'ball', x, y, r: 14 };
    return null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    const p = toWorld(e);
    mouse.x = p.x; mouse.y = p.y; mouse.down = true;
    const tool = world.state.tool;
    if (tool === 'beam' || tool === 'rope') {
      dragStart = p;
      beamFrom = p;
    } else if (tool === 'grab') {
      const part = world.nearestParticle(p.x, p.y, 60);
      if (part) world.state.mouseGrab = { particle: part, x: p.x, y: p.y };
    } else if (tool === 'erase') {
      const body = world.nearestBody(p.x, p.y, 60);
      if (body) { world.removeBody(body); audio.click(); }
    } else {
      world.placeAt(tool, p.x, p.y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = toWorld(e);
    mouse.x = p.x; mouse.y = p.y;
    if (world.state.mouseGrab) {
      world.state.mouseGrab.x = p.x;
      world.state.mouseGrab.y = p.y;
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    const p = toWorld(e);
    mouse.down = false;
    const tool = world.state.tool;
    if (tool === 'beam' && dragStart) {
      if (Math.hypot(p.x - dragStart.x, p.y - dragStart.y) > 30) {
        world.addBeam(dragStart.x, dragStart.y, p.x, p.y);
        world.state.partsPlaced += 1;
        world.state.score += 5;
        audio.place();
      }
    } else if (tool === 'rope' && dragStart) {
      if (Math.hypot(p.x - dragStart.x, p.y - dragStart.y) > 30) {
        world.addRope(dragStart.x, dragStart.y, p.x, p.y);
        world.state.partsPlaced += 1;
        world.state.score += 5;
        audio.place();
      }
    }
    dragStart = null;
    beamFrom = null;
    world.state.mouseGrab = null;
  });

  canvas.addEventListener('pointerleave', () => {
    mouse.down = false;
    world.state.mouseGrab = null;
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const s = world.state;
    const tools = ['block', 'beam', 'wheel', 'ball', 'rope', 'bomb', 'grab', 'erase'];
    const idx = ['1', '2', '3', '4', '5', '6', '7', '8'].indexOf(e.key);
    if (idx >= 0) { s.tool = tools[idx]; audio.click(); return; }
    if (e.key === ' ' || e.key === 'p' || e.key === 'P') { s.paused = !s.paused; e.preventDefault(); }
    else if (e.key === 'r' || e.key === 'R') { s.rotate = (s.rotate + 15) % 180; }
    else if (e.key === 'c' || e.key === 'C') { world.clearAll(); }
    else if (e.key === 'g' || e.key === 'G') { s.gravity = s.gravity === 1 ? -1 : 1; }
    else if (e.key === 'm' || e.key === 'M') { audio.toggleMute(); }
  });

  return { mouse, ghostFor, get beamFrom() { return beamFrom; } };
}
