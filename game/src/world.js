// Tumbleworks: the world — bodies, tools, presets, challenges and score.
// A body is a bundle of engine particles and constraints with a kind and a
// colour; the engine owns the motion, this file owns what the player builds.
import { WORLD, GRID, FLAG, GAP, TOWER_SPOT, baseSegments } from './config.js';
import { createEngine } from './physics.js';

let nextBodyId = 1;

export function createWorld(audio) {
  const engine = createEngine(onConstraintBreak);
  for (const s of baseSegments()) engine.addSegment(s.x1, s.y1, s.x2, s.y2);

  const state = {
    bodies: [],
    effects: [],       // dust puffs, sparks, confetti
    bombs: [],         // {x, y, t}
    tool: 'block',
    rotate: 0,         // degrees, R cycles it
    paused: false,
    gravity: 1,
    challenge: 'flag',
    challengeDone: false,
    challengeText: '',
    score: 0,
    partsPlaced: 0,
    brokenCount: 0,
    placedConstraints: 0,
    bestHeight: 0,     // highest the gold ball ever got (px above ground)
    ballDistance: 0,   // furthest the gold ball has travelled right
    towerStart: [],    // starting spots of the red crates, for the topple %
    towerToppled: 0,
    bridgeCrossed: false,
    stars: 0,
    message: '',
    messageT: 0,
    time: 0,
    goldBall: null,
    mouseGrab: null,   // {particle, x, y}
  };

  function onConstraintBreak(c, x, y) {
    state.brokenCount += 1;
    state.effects.push({ kind: 'spark', x, y, t: 0, life: 0.5 });
    audio.snap();
  }

  function registerBody(kind, particles, constraints, extra = {}) {
    const body = { id: nextBodyId++, kind, particles, constraints, ...extra };
    for (const p of particles) p.group = body.id;
    state.bodies.push(body);
    return body;
  }

  function removeBody(body) {
    for (const c of body.constraints) engine.removeConstraint(c);
    for (const p of body.particles) {
      const i = engine.particles.indexOf(p);
      if (i >= 0) engine.particles.splice(i, 1);
    }
    const i = state.bodies.indexOf(body);
    if (i >= 0) state.bodies.splice(i, 1);
    if (state.goldBall === body) state.goldBall = null;
  }

  function addBox(cx, cy, w, h, angleDeg, opts = {}) {
    const a = (angleDeg * Math.PI) / 180;
    const hw = w / 2, hh = h / 2;
    const corners = [
      [-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh],
    ].map(([x, y]) => ({
      x: cx + x * Math.cos(a) - y * Math.sin(a),
      y: cy + x * Math.sin(a) + y * Math.cos(a),
    }));
    const ps = corners.map((c) => engine.addParticle(c.x, c.y, 7, opts.mass ?? 1));
    const cs = [];
    const link = (i, j, type, brk) => cs.push(engine.addConstraint(ps[i], ps[j], type, brk));
    link(0, 1, 'rod', 0.45); link(1, 2, 'rod', 0.45);
    link(2, 3, 'rod', 0.45); link(3, 0, 'rod', 0.45);
    link(0, 2, 'rod', 0.6); link(1, 3, 'rod', 0.6);
    state.placedConstraints += cs.length;
    return registerBody('box', ps, cs, {
      w, h, color: opts.color ?? '#c98f4e', label: opts.label ?? '',
      crate: !!opts.crate, startX: cx, startY: cy,
    });
  }

  function addBall(x, y, r, opts = {}) {
    const p = engine.addParticle(x, y, r, opts.mass ?? 1);
    const body = registerBody('ball', [p], [], {
      r, color: opts.color ?? '#7fb3d5', gold: !!opts.gold, label: opts.label ?? '',
    });
    if (opts.gold) state.goldBall = body;
    return body;
  }

  function addWheel(x, y) {
    const p = engine.addParticle(x, y, 18, 1.4);
    return registerBody('wheel', [p], [], { r: 18, color: '#3d3d4d' });
  }

  function addBeam(x1, y1, x2, y2) {
    const a = engine.addParticle(x1, y1, 6, 0.8);
    const b = engine.addParticle(x2, y2, 6, 0.8);
    const c = engine.addConstraint(a, b, 'rod', 0.22);
    state.placedConstraints += 1;
    return registerBody('beam', [a, b], [c], { color: '#8a5a2b' });
  }

  function addRope(x1, y1, x2, y2) {
    const a = engine.addParticle(x1, y1, 4, 0.2);
    const b = engine.addParticle(x2, y2, 4, 0.2);
    const c = engine.addConstraint(a, b, 'rope', 0.7);
    state.placedConstraints += 1;
    return registerBody('rope', [a, b], [c], { color: '#d8c690' });
  }

  function nearestParticle(x, y, maxD) {
    let best = null, bestD = maxD;
    for (const p of engine.particles) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function nearestBody(x, y, maxD) {
    let best = null, bestD = maxD;
    for (const b of state.bodies) {
      for (const p of b.particles) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = b; }
      }
    }
    return best;
  }

  function snap(v) { return Math.round(v / GRID) * GRID; }

  function placeAt(tool, x, y) {
    const sx = snap(x), sy = snap(y);
    let body = null;
    if (tool === 'block') body = addBox(sx, sy, 64, 40, state.rotate);
    else if (tool === 'ball') body = addBall(sx, sy, 16);
    else if (tool === 'wheel') body = addWheel(sx, sy);
    else if (tool === 'bomb') {
      state.bombs.push({ x: sx, y: sy, t: 1.0 });
      audio.place();
      return;
    }
    if (body) {
      state.partsPlaced += 1;
      state.score += 5;
      audio.place();
      puff(sx, sy);
    }
  }

  function puff(x, y) {
    state.effects.push({ kind: 'dust', x, y, t: 0, life: 0.6 });
  }

  function clearAll(keepScenery = true) {
    for (const b of [...state.bodies]) removeBody(b);
    state.bombs = [];
    state.effects = [];
    state.brokenCount = 0;
    state.placedConstraints = 0;
    state.partsPlaced = 0;
    state.challengeDone = false;
    state.stars = 0;
    state.bestHeight = 0;
    state.ballDistance = 0;
    state.towerToppled = 0;
    state.bridgeCrossed = false;
    state.towerStart = [];
    state.goldBall = null;
    state.score = 0;
    state.message = '';
    if (!keepScenery) return;
  }

  // ---- presets: one-button scenes the player can build on or break ----
  function presetTower() {
    clearAll();
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3 - (row % 2); col++) {
        const x = TOWER_SPOT.x - 40 + col * 46 + (row % 2) * 23;
        const y = TOWER_SPOT.y - 20 - row * 42;
        const b = addBox(x, y, 42, 38, 0, { color: '#c0392b', crate: true });
        state.towerStart.push({ body: b, x, y });
      }
    }
    addBall(200, 630, 16, { color: '#f1c40f', gold: true });
    setMessage('Tower built — knock it down or launch the gold ball!');
  }

  function presetCart() {
    clearAll();
    const w1 = addWheel(300, 620);
    const w2 = addWheel(380, 620);
    const beam = addBeam(280, 580, 400, 580);
    // Axles: tie each wheel to the beam above it.
    const c1 = engine.addConstraint(w1.particles[0], beam.particles[0], 'rod', 0.9);
    const c2 = engine.addConstraint(w2.particles[0], beam.particles[1], 'rod', 0.9);
    beam.constraints.push(c1, c2);
    state.placedConstraints += 2;
    const cargo = addBox(340, 545, 56, 34, 0, { color: '#2e86c1' });
    // Strap the cargo to the beam so the cart survives a launch.
    const s1 = engine.addConstraint(cargo.particles[3], beam.particles[0], 'rod', 0.7);
    const s2 = engine.addConstraint(cargo.particles[2], beam.particles[1], 'rod', 0.7);
    cargo.constraints.push(s1, s2);
    state.placedConstraints += 2;
    addBall(180, 630, 16, { color: '#f1c40f', gold: true });
    setMessage('Cart ready — grab it and fling it, or roll it at the tower!');
  }

  function presetBridge() {
    clearAll();
    // Planks across the gap, held by ropes from above.
    for (let i = 0; i < 5; i++) {
      const x = 540 + i * 46;
      addBox(x, 640, 44, 12, 0, { color: '#a67c52' });
    }
    addBall(200, 630, 16, { color: '#f1c40f', gold: true });
    setMessage('Bridge planks laid — roll the gold ball across the gap!');
  }

  function presetCatapult() {
    clearAll();
    addBox(200, 640, 90, 20, 0, { color: '#6c3483' }); // base
    const arm = addBeam(200, 620, 330, 540);
    const pivot = engine.addParticle(230, 615, 5, 1, true);
    const c = engine.addConstraint(arm.particles[0], pivot, 'rod', 0);
    arm.constraints.push(c);
    arm.particles.push(pivot);
    addBall(330, 520, 16, { color: '#f1c40f', gold: true });
    addBox(700, 620, 60, 36, 0, { color: '#c0392b', crate: true });
    setMessage('Catapult armed — grab the long end and pull it down, then let go!');
  }

  function setChallenge(id) {
    state.challenge = id;
    state.challengeDone = false;
    state.stars = 0;
    if (id === 'tower') presetTower();
    else if (id === 'bridge') presetBridge();
    else if (id === 'flag') {
      clearAll();
      addBall(200, 630, 16, { color: '#f1c40f', gold: true });
      setMessage('Reach the flag: build a ramp, tower or launcher to the high ledge!');
    }
  }

  function setMessage(text) {
    state.message = text;
    state.messageT = 4;
  }

  function announceGoal(text) {
    state.challengeDone = true;
    state.stars = 3;
    state.score += 500;
    setMessage(text);
    audio.goal();
    for (let i = 0; i < 40; i++) {
      state.effects.push({
        kind: 'confetti', x: 640 + (Math.random() - 0.5) * 500, y: 120 + Math.random() * 120,
        t: 0, life: 2.2, vx: (Math.random() - 0.5) * 120, vy: Math.random() * 60,
        color: ['#f1c40f', '#e74c3c', '#2ecc71', '#3498db'][i % 4],
      });
    }
  }

  function update(dt) {
    state.time += dt;
    if (state.messageT > 0) state.messageT -= dt;
    // Bombs tick and pop.
    for (let i = state.bombs.length - 1; i >= 0; i--) {
      const b = state.bombs[i];
      b.t -= dt;
      if (b.t <= 0) {
        state.bombs.splice(i, 1);
        engine.explode(b.x, b.y, 26, 190);
        state.effects.push({ kind: 'blast', x: b.x, y: b.y, t: 0, life: 0.45 });
        audio.pop();
        // Bombs snap nearby joints: the blast is the fun.
        for (let j = engine.constraints.length - 1; j >= 0; j--) {
          const c = engine.constraints[j];
          const mx = (c.a.x + c.b.x) / 2, my = (c.a.y + c.b.y) / 2;
          if (Math.hypot(mx - b.x, my - b.y) < 120 && c.breakStrain > 0) {
            c.broken = true;
            engine.constraints.splice(j, 1);
            state.brokenCount += 1;
            state.effects.push({ kind: 'spark', x: mx, y: my, t: 0, life: 0.5 });
          }
        }
      }
    }
    // Effects age.
    for (let i = state.effects.length - 1; i >= 0; i--) {
      const e = state.effects[i];
      e.t += dt;
      if (e.kind === 'confetti') { e.x += (e.vx ?? 0) * dt; e.y += (e.vy ?? 0) * dt + 40 * dt; }
      if (e.t >= e.life) state.effects.splice(i, 1);
    }
    // Track the gold ball: height, distance, and the three goals.
    const gold = state.goldBall;
    if (gold) {
      const p = gold.particles[0];
      const height = Math.max(0, Math.round((WORLD.groundY - p.y) / 10));
      if (height > state.bestHeight) state.bestHeight = height;
      const dist = Math.max(0, Math.round((p.x - 200) / 10));
      if (dist > state.ballDistance) state.ballDistance = dist;
      if (!state.challengeDone && state.challenge === 'flag') {
        if (p.x > FLAG.zone.x1 && p.x < FLAG.zone.x2 && p.y < FLAG.zone.y2 && p.y > FLAG.zone.y1) {
          announceGoal('GOAL! The gold ball reached the flag — 500 points!');
        }
      }
      if (!state.challengeDone && state.challenge === 'bridge') {
        if (p.x > 820 && p.y > 500) {
          state.bridgeCrossed = true;
          announceGoal('GOAL! The gold ball crossed the gap — 500 points!');
        }
      }
    }
    // Tower topple percentage.
    if (state.towerStart.length > 0) {
      let down = 0;
      for (const s of state.towerStart) {
        if (!state.bodies.includes(s.body)) { down += 1; continue; }
        const c = s.body.particles[0];
        if (Math.hypot(c.x - s.x, c.y - s.y) > 70 || c.y > 640) down += 1;
      }
      state.towerToppled = Math.round((down / state.towerStart.length) * 100);
      if (!state.challengeDone && state.challenge === 'tower' && state.towerToppled >= 70) {
        announceGoal(`GOAL! ${state.towerToppled}% of the tower is down — 500 points!`);
      }
    }
    // Impact thuds: fast particles hitting the ground.
    for (const p of engine.particles) {
      if (p.grounded && Math.abs(p.vy) > 260) audio.thud(Math.abs(p.vy));
    }
    // Mouse grab: drag the grabbed particle toward the cursor.
    if (state.mouseGrab) {
      const g = state.mouseGrab;
      const p = g.particle;
      p.x += (g.x - p.x) * 0.35;
      p.y += (g.y - p.y) * 0.35;
    }
  }

  function collapsePercent() {
    if (state.placedConstraints === 0) return 0;
    return Math.min(100, Math.round((state.brokenCount / state.placedConstraints) * 100));
  }

  return {
    state, engine,
    addBox, addBall, addWheel, addBeam, addRope, removeBody,
    nearestParticle, nearestBody, placeAt, clearAll,
    presetTower, presetCart, presetBridge, presetCatapult,
    setChallenge, setMessage, collapsePercent, update,
    snap,
  };
}
