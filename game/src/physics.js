// Tumbleworks: a small verlet physics engine, written for this game.
// Particles carry position and previous position; constraints pull pairs of
// particles back to their rest length; static segments are the ground and
// ledges. Circles are single particles with a radius; boxes are four
// particles held by six constraints; beams and ropes are one constraint.
// Constraints can snap when stretched too far, which is what makes
// structures collapse instead of bending forever.
import { GRAVITY } from './config.js';

export function createEngine(onBreak) {
  const particles = [];
  const constraints = [];
  const segments = [];
  let nextParticleId = 1;
  let nextConstraintId = 1;

  function addParticle(x, y, radius, mass, fixed = false) {
    const p = {
      id: nextParticleId++, x, y, ox: x, oy: y, r: radius,
      inv: fixed ? 0 : 1 / mass, fixed, vx: 0, vy: 0,
      grounded: false, group: 0,
    };
    particles.push(p);
    return p;
  }

  function addConstraint(a, b, type, breakStrain) {
    const rest = Math.hypot(b.x - a.x, b.y - a.y);
    const c = { id: nextConstraintId++, a, b, rest, type, breakStrain, broken: false };
    constraints.push(c);
    return c;
  }

  function addSegment(x1, y1, x2, y2) {
    const s = { x1, y1, x2, y2 };
    segments.push(s);
    return s;
  }

  function removeConstraint(c) {
    const i = constraints.indexOf(c);
    if (i >= 0) constraints.splice(i, 1);
  }

  function explode(x, y, power, radius) {
    for (const p of particles) {
      if (p.inv === 0) continue;
      const dx = p.x - x, dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < radius) {
        const push = power * (1 - d / radius);
        p.ox -= (dx / d) * push;
        p.oy -= (dy / d) * push - push * 0.6;
      }
    }
  }

  // Closest points between the particle's swept path (previous position to
  // current position) and a static segment, so fast parts cannot tunnel
  // through a thin ledge in a single step.
  function sweptClosest(p, s) {
    const d1x = p.x - p.ox, d1y = p.y - p.oy;
    const d2x = s.x2 - s.x1, d2y = s.y2 - s.y1;
    const rx = p.ox - s.x1, ry = p.oy - s.y1;
    const a = d1x * d1x + d1y * d1y;
    const e = d2x * d2x + d2y * d2y;
    const f = d2x * rx + d2y * ry;
    let sc, tc;
    if (a <= 1e-9 && e <= 1e-9) { sc = 0; tc = 0; }
    else if (a <= 1e-9) { sc = 0; tc = Math.max(0, Math.min(1, f / e)); }
    else {
      const c = d1x * rx + d1y * ry;
      if (e <= 1e-9) { tc = 0; sc = Math.max(0, Math.min(1, -c / a)); }
      else {
        const b = d1x * d2x + d1y * d2y;
        const denom = a * e - b * b;
        sc = denom !== 0 ? Math.max(0, Math.min(1, (b * f - c * e) / denom)) : 0;
        tc = (b * sc + f) / e;
        if (tc < 0) { tc = 0; sc = Math.max(0, Math.min(1, -c / a)); }
        else if (tc > 1) { tc = 1; sc = Math.max(0, Math.min(1, (b - c) / a)); }
      }
    }
    const qx = p.ox + d1x * sc, qy = p.oy + d1y * sc;
    const cx = s.x1 + d2x * tc, cy = s.y1 + d2y * tc;
    return { dx: qx - cx, dy: qy - cy, d: Math.hypot(qx - cx, qy - cy) };
  }

  function collideParticleSegment(p) {
    for (const s of segments) {
      const hit = sweptClosest(p, s);
      if (hit.d >= p.r) continue;
      let nx = hit.dx, ny = hit.dy;
      if (hit.d === 0) { nx = 0; ny = -1; }
      else { nx /= hit.d; ny /= hit.d; }
      const push = p.r - hit.d;
      p.x += nx * push;
      p.y += ny * push;
      // Ground friction: scrub sideways speed while touching from above.
      if (ny < -0.5) {
        p.grounded = true;
        const vx = p.x - p.ox;
        p.ox = p.x - vx * 0.82;
      }
    }
  }

  function collideParticles() {
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        if (a.inv === 0 && b.inv === 0) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const overlap = (min - d) / d;
        const total = a.inv + b.inv;
        const ax = dx * overlap * (a.inv / total);
        const ay = dy * overlap * (a.inv / total);
        const bx = dx * overlap * (b.inv / total);
        const by = dy * overlap * (b.inv / total);
        a.x -= ax; a.y -= ay;
        b.x += bx; b.y += by;
      }
    }
  }

  function solveConstraints() {
    for (let i = constraints.length - 1; i >= 0; i--) {
      const c = constraints[i];
      const dx = c.b.x - c.a.x, dy = c.b.y - c.a.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      const strain = Math.abs(d - c.rest) / c.rest;
      if (c.breakStrain > 0 && strain > c.breakStrain) {
        constraints.splice(i, 1);
        c.broken = true;
        if (onBreak) onBreak(c, (c.a.x + c.b.x) / 2, (c.a.y + c.b.y) / 2);
        continue;
      }
      if (c.type === 'rope' && d <= c.rest) continue; // rope only pulls, never pushes
      const diff = (d - c.rest) / d;
      const total = c.a.inv + c.b.inv;
      if (total === 0) continue;
      const stiff = c.type === 'rod' ? 0.9 : 0.5;
      const ax = dx * diff * stiff * (c.a.inv / total);
      const ay = dy * diff * stiff * (c.a.inv / total);
      const bx = dx * diff * stiff * (c.b.inv / total);
      const by = dy * diff * stiff * (c.b.inv / total);
      c.a.x += ax; c.a.y += ay;
      c.b.x -= bx; c.b.y -= by;
    }
  }

  function step(dt, gravityScale = 1) {
    const g = GRAVITY * gravityScale * dt * dt;
    for (const p of particles) {
      if (p.inv === 0) continue;
      const vx = (p.x - p.ox) * 0.999;
      const vy = (p.y - p.oy) * 0.999;
      p.ox = p.x; p.oy = p.y;
      p.x += vx;
      p.y += vy + g;
      p.vx = vx / dt; p.vy = vy / dt;
      p.grounded = false;
    }
    for (let k = 0; k < 6; k++) solveConstraints();
    for (const p of particles) collideParticleSegment(p);
    collideParticles();
    // Keep everything inside the world.
    for (const p of particles) {
      if (p.x < p.r) p.x = p.r;
      if (p.x > 1280 - p.r) p.x = 1280 - p.r;
      if (p.y > 720 - p.r) { p.y = 720 - p.r; p.grounded = true; }
    }
  }

  return {
    particles, constraints, segments,
    addParticle, addConstraint, addSegment, removeConstraint, explode, step,
  };
}
