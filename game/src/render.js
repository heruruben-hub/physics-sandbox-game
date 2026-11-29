// Tumbleworks: everything the player sees — sky, hills, ledges, flag, bodies,
// joints, bombs and effects — drawn on one canvas with flat, chunky colours
// and soft shadows so every part reads its weight at a glance.
import { WORLD, FLAG, GAP } from './config.js';

function bodyCentre(body) {
  let x = 0, y = 0;
  for (const p of body.particles) { x += p.x; y += p.y; }
  return { x: x / body.particles.length, y: y / body.particles.length };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    g.addColorStop(0, '#8ec9ee');
    g.addColorStop(0.6, '#cfe8f7');
    g.addColorStop(1, '#f7e8c9');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    // Sun and drifting clouds.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(1120, 90, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, s] of [[220, 110, 1], [520, 70, 0.7], [820, 140, 0.9]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
      ctx.arc(cx + 28 * s, cy + 4, 20 * s, 0, Math.PI * 2);
      ctx.arc(cx - 28 * s, cy + 6, 18 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rolling hills.
    ctx.fillStyle = '#a8d08a';
    ctx.beginPath();
    ctx.moveTo(0, 620);
    ctx.quadraticCurveTo(320, 540, 640, 610);
    ctx.quadraticCurveTo(960, 660, 1280, 590);
    ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
    ctx.fill();
  }

  function drawScenery(engine) {
    for (const s of engine.segments) {
      const isGround = s.y1 === WORLD.groundY && s.y2 === WORLD.groundY;
      ctx.strokeStyle = isGround ? '#7a5230' : '#8d6e4a';
      ctx.lineWidth = isGround ? 14 : 10;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
      ctx.strokeStyle = isGround ? '#5da24a' : '#a08055';
      ctx.lineWidth = isGround ? 6 : 4;
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1 - 6); ctx.lineTo(s.x2, s.y2 - 6); ctx.stroke();
    }
    // The gap: warn the player with stripes and a sign.
    ctx.fillStyle = 'rgba(231,76,60,0.9)';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('! GAP !', (GAP.x1 + GAP.x2) / 2, WORLD.groundY + 34);
    // Flag on the high ledge.
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(FLAG.x, FLAG.y); ctx.lineTo(FLAG.x, FLAG.y - 78); ctx.stroke();
    const wave = Math.sin(Date.now() / 300) * 4;
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath();
    ctx.moveTo(FLAG.x, FLAG.y - 78);
    ctx.quadraticCurveTo(FLAG.x + 26, FLAG.y - 74 + wave, FLAG.x + 48, FLAG.y - 66);
    ctx.lineTo(FLAG.x, FLAG.y - 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f1c40f';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('FLAG', FLAG.x + 24, FLAG.y - 84);
  }

  function drawBody(body) {
    const ps = body.particles;
    if (body.kind === 'ball' || body.kind === 'wheel') {
      const p = ps[0];
      ctx.beginPath(); ctx.arc(p.x, p.y, body.r, 0, Math.PI * 2);
      ctx.fillStyle = body.color; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.stroke();
      if (body.kind === 'wheel') {
        ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#d5d8dc'; ctx.fill();
        ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + p.x * 0.01;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + Math.cos(a) * (body.r - 3), p.y + Math.sin(a) * (body.r - 3));
          ctx.stroke();
        }
      } else {
        // Shine dot so balls read as round and bouncy.
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.arc(p.x - body.r * 0.35, p.y - body.r * 0.35, body.r * 0.28, 0, Math.PI * 2); ctx.fill();
      }
      if (body.gold) {
        ctx.fillStyle = '#7d6608';
        ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('★', p.x, p.y + 6);
      }
      return;
    }
    if (body.kind === 'beam') {
      ctx.strokeStyle = body.color;
      ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ps[0].x, ps[0].y); ctx.lineTo(ps[1].x, ps[1].y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ps[0].x, ps[0].y - 3); ctx.lineTo(ps[1].x, ps[1].y - 3); ctx.stroke();
      return;
    }
    if (body.kind === 'rope') {
      ctx.strokeStyle = body.color;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ps[0].x, ps[0].y); ctx.lineTo(ps[1].x, ps[1].y); ctx.stroke();
      return;
    }
    // Box: polygon through its four corner particles — but only while its
    // frame is intact. Once a joint snaps, the box is debris: draw its four
    // corner particles as small chunks instead of a stretched sheet.
    const frameBroken = body.constraints.slice(0, 4).some((c) => c.broken);
    if (frameBroken) {
      ctx.fillStyle = body.color;
      for (const p of ps) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.x * 0.02);
        ctx.fillRect(-8, -8, 16, 16);
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.lineWidth = 2;
        ctx.strokeRect(-8, -8, 16, 16);
        ctx.restore();
      }
      return;
    }
    ctx.beginPath();
    ctx.moveTo(ps[0].x, ps[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(ps[i].x, ps[i].y);
    ctx.closePath();
    ctx.fillStyle = body.color; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.stroke();
    const c = bodyCentre(body);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ps[0].x, ps[0].y); ctx.lineTo(ps[2].x, ps[2].y); ctx.stroke();
    if (body.crate) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('✕', c.x, c.y + 5);
    }
    if (body.label) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(body.label, c.x, c.y + 4);
    }
  }

  function drawEffects(effects) {
    for (const e of effects) {
      const a = 1 - e.t / e.life;
      if (e.kind === 'dust') {
        ctx.fillStyle = `rgba(210,190,160,${0.7 * a})`;
        ctx.beginPath(); ctx.arc(e.x, e.y - 6 * e.t, 10 + e.t * 22, 0, Math.PI * 2); ctx.fill();
      } else if (e.kind === 'spark') {
        ctx.strokeStyle = `rgba(255,180,40,${a})`;
        ctx.lineWidth = 3;
        for (let i = 0; i < 5; i++) {
          const an = (i / 5) * Math.PI * 2 + e.t * 6;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x + Math.cos(an) * 16 * a, e.y + Math.sin(an) * 16 * a);
          ctx.stroke();
        }
      } else if (e.kind === 'blast') {
        ctx.fillStyle = `rgba(255,140,30,${0.8 * a})`;
        ctx.beginPath(); ctx.arc(e.x, e.y, 12 + e.t * 160, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(255,220,120,${a})`;
        ctx.beginPath(); ctx.arc(e.x, e.y, 8 + e.t * 90, 0, Math.PI * 2); ctx.fill();
      } else if (e.kind === 'confetti') {
        ctx.fillStyle = e.color;
        ctx.globalAlpha = a;
        ctx.fillRect(e.x - 4, e.y - 3, 8, 6);
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawBombs(bombs) {
    for (const b of bombs) {
      const blink = b.t < 0.35 && Math.floor(b.t * 12) % 2 === 0;
      ctx.fillStyle = blink ? '#e74c3c' : '#2c3e50';
      ctx.beginPath(); ctx.arc(b.x, b.y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f39c12'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.x, b.y - 13); ctx.quadraticCurveTo(b.x + 8, b.y - 24, b.x + 14, b.y - 20); ctx.stroke();
      ctx.fillStyle = '#f1c40f';
      ctx.beginPath(); ctx.arc(b.x + 14, b.y - 20, 3 + Math.random() * 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawGhost(ghost) {
    if (!ghost) return;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#3498db';
    ctx.strokeStyle = '#1a5276';
    ctx.lineWidth = 2;
    if (ghost.kind === 'block') {
      ctx.save();
      ctx.translate(ghost.x, ghost.y);
      ctx.rotate((ghost.angle * Math.PI) / 180);
      ctx.fillRect(-32, -20, 64, 40);
      ctx.strokeRect(-32, -20, 64, 40);
      ctx.restore();
    } else if (ghost.kind === 'beam') {
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ghost.x1, ghost.y1); ctx.lineTo(ghost.x2, ghost.y2); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(ghost.x, ghost.y, ghost.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function draw(world, ghost) {
    const { state, engine } = world;
    ctx.clearRect(0, 0, WORLD.width, WORLD.height);
    drawSky();
    drawScenery(engine);
    for (const b of state.bodies) drawBody(b);
    drawBombs(state.bombs);
    drawEffects(state.effects);
    drawGhost(ghost);
    // Goal banner.
    if (state.challengeDone) {
      ctx.fillStyle = 'rgba(46,204,113,0.92)';
      ctx.fillRect(340, 250, 600, 84);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('★ ★ ★ ' + state.message.split('—')[0], 640, 290);
      ctx.font = '18px sans-serif';
      ctx.fillText('Press C to clear and build it again — or try another challenge!', 640, 320);
    } else if (state.messageT > 0 && state.message) {
      ctx.fillStyle = 'rgba(44,62,80,0.85)';
      ctx.fillRect(240, 30, 800, 40);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(state.message, 640, 56);
    }
  }

  return { draw };
}
