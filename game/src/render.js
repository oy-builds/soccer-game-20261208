// Coral Coast Cup — canvas renderer: stands, pitch markings, players, HUD.

import { CONTROLS_TEXT, PITCH, PLAYER_RADIUS, TEAMS, VIEW_H, VIEW_W } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.crowd = [];
    // A fixed crowd: coloured dots in the stands, seeded once so every
    // frame (and every screenshot) shows the same supporters.
    let seed = 42;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const palette = ['#ffd166', '#ef476f', '#f8f4ec', '#06d6a0', '#118ab2', '#ffe8d6'];
    for (let i = 0; i < 620; i++) {
      this.crowd.push({
        x: 14 + rnd() * (VIEW_W - 28),
        y: 8 + rnd() * 62,
        c: palette[Math.floor(rnd() * palette.length)],
        ph: rnd() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 620; i++) {
      this.crowd.push({
        x: 14 + rnd() * (VIEW_W - 28),
        y: VIEW_H - 70 + rnd() * 62,
        c: palette[Math.floor(rnd() * palette.length)],
        ph: rnd() * Math.PI * 2,
      });
    }
  }

  draw(world) {
    const ctx = this.ctx;
    this.drawStands(world);
    this.drawPitch(ctx);
    this.drawGoals(ctx);
    this.drawBallTrail(ctx, world.ball);
    for (const p of world.players) this.drawPlayer(ctx, p, world);
    this.drawBall(ctx, world.ball);
    this.drawScoreboard(ctx, world);
    if (world.state === 'goal') this.drawBanner(ctx, world.banner, 'the crowd goes wild on the coast');
    if (world.state === 'fulltime') this.drawFullTime(ctx, world);
  }

  drawStands(world) {
    const ctx = this.ctx;
    ctx.fillStyle = '#0a2e3a';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const jump = world.crowdJump;
    for (const fan of this.crowd) {
      const bounce = jump > 0 ? Math.abs(Math.sin(world.time * 9 + fan.ph)) * 5 * jump : Math.sin(world.time * 2 + fan.ph) * 0.8;
      ctx.fillStyle = fan.c;
      ctx.beginPath();
      ctx.arc(fan.x, fan.y - bounce, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPitch(ctx) {
    const { left, top, right, bottom } = PITCH;
    // Striped mowing bands.
    const bands = 12;
    const bw = (right - left) / bands;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 ? '#2f9e4f' : '#35b558';
      ctx.fillRect(left + i * bw, top, bw + 1, bottom - top);
    }
    ctx.strokeStyle = 'rgba(255,255,255,.92)';
    ctx.lineWidth = 3;
    ctx.strokeRect(left, top, right - left, bottom - top);
    // Halfway line and centre circle.
    const midX = (left + right) / 2;
    const midY = (top + bottom) / 2;
    ctx.beginPath(); ctx.moveTo(midX, top); ctx.lineTo(midX, bottom); ctx.stroke();
    ctx.beginPath(); ctx.arc(midX, midY, 74, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(midX, midY, 4, 0, Math.PI * 2); ctx.fill();
    // Boxes, six-yard boxes, penalty spots and corner arcs, both ends.
    for (const dir of [1, -1]) {
      const gx = dir > 0 ? left : right;
      const boxX = dir > 0 ? left : right - PITCH.boxDepth;
      ctx.strokeRect(boxX, midY - PITCH.boxWidth / 2, PITCH.boxDepth, PITCH.boxWidth);
      const sixX = dir > 0 ? left : right - 44;
      ctx.strokeRect(sixX, midY - 100, 44, 200);
      ctx.beginPath();
      ctx.arc(gx + dir * PITCH.spotDist, midY, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Quarter-circle corner arcs, opening into the pitch.
    const corners = [
      { x: left, y: top, a0: 0 },
      { x: right, y: top, a0: Math.PI / 2 },
      { x: right, y: bottom, a0: Math.PI },
      { x: left, y: bottom, a0: Math.PI * 1.5 },
    ];
    for (const c of corners) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 16, c.a0, c.a0 + Math.PI / 2);
      ctx.stroke();
    }
  }

  drawGoals(ctx) {
    const midY = (PITCH.top + PITCH.bottom) / 2;
    for (const dir of [1, -1]) {
      const gx = dir > 0 ? PITCH.left : PITCH.right;
      const x0 = dir > 0 ? gx - PITCH.goalDepth : gx;
      ctx.fillStyle = 'rgba(240,248,255,.85)';
      ctx.fillRect(x0, midY - PITCH.goalWidth / 2, PITCH.goalDepth, PITCH.goalWidth);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeRect(x0, midY - PITCH.goalWidth / 2, PITCH.goalDepth, PITCH.goalWidth);
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        const y = midY - PITCH.goalWidth / 2 + (PITCH.goalWidth / 5) * i;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + PITCH.goalDepth, y); ctx.stroke();
      }
    }
  }

  drawBallTrail(ctx, ball) {
    ball.trail.forEach((t, i) => {
      const a = i / ball.trail.length;
      ctx.fillStyle = `rgba(255,255,255,${a * 0.20})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y - t.z * 0.4, 3 + a * 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawPlayer(ctx, p, world) {
    const bounce = p.celebrate > 0 ? Math.abs(Math.sin(world.time * 10 + p.seed)) * 7 : 0;
    const runBob = Math.hypot(p.vx, p.vy) > 20 ? Math.sin(world.time * 14 + p.seed * 3) * 1.6 : 0;
    const y = p.y - bounce + runBob;
    // Shadow, then boots, shirt disc and head.
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + PLAYER_RADIUS - 1, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.team.shirt;
    ctx.beginPath(); ctx.arc(p.x, y, PLAYER_RADIUS, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.team.trim;
    ctx.stroke();
    ctx.fillStyle = p.team.shorts;
    ctx.beginPath(); ctx.arc(p.x, y, 6.5, 0, Math.PI * 2); ctx.fill();
    // Direction tick toward facing.
    ctx.strokeStyle = p.team.trim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x, y);
    ctx.lineTo(p.x + p.faceX * (PLAYER_RADIUS + 3), y + p.faceY * (PLAYER_RADIUS + 3));
    ctx.stroke();
    if (p === world.controlled && world.state === 'play') {
      ctx.strokeStyle = '#ffe94a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y + 2, PLAYER_RADIUS + 6 + Math.sin(world.time * 5) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (p.role === 'gk') {
      ctx.fillStyle = '#22252a';
      ctx.fillRect(p.x - 8, y - PLAYER_RADIUS - 7, 16, 5);
    }
    // Stamina pip under the human's player.
    if (p === world.controlled) {
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.fillRect(p.x - 13, p.y + PLAYER_RADIUS + 6, 26, 4);
      ctx.fillStyle = p.stamina > 0.3 ? '#7bf1a8' : '#ff5964';
      ctx.fillRect(p.x - 13, p.y + PLAYER_RADIUS + 6, 26 * p.stamina, 4);
    }
  }

  drawBall(ctx, ball) {
    ctx.fillStyle = 'rgba(0,0,0,.30)';
    ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 6, 8, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    const r = 8 + ball.z * 0.03;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ball.x, ball.y - ball.z * 0.55, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#17301f';
    ctx.beginPath(); ctx.arc(ball.x, ball.y - ball.z * 0.55, r * 0.38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#17301f';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(ball.x, ball.y - ball.z * 0.55, r, 0, Math.PI * 2); ctx.stroke();
  }

  drawScoreboard(ctx, world) {
    const w = 640;
    const x = (VIEW_W - w) / 2;
    ctx.fillStyle = 'rgba(4,26,34,.88)';
    ctx.beginPath(); ctx.roundRect(x, 14, w, 58, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, 14, w, 58, 10); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 25px Georgia, serif';
    ctx.fillStyle = TEAMS[0].shirt;
    ctx.fillText(TEAMS[0].name, x + 78, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px Georgia, serif';
    ctx.fillText(`${world.score[0]}  –  ${world.score[1]}`, x + w / 2 - 30, 44);
    ctx.fillStyle = TEAMS[1].shirt;
    ctx.font = 'bold 25px Georgia, serif';
    ctx.fillText(TEAMS[1].name, x + w - 168, 44);
    // Clock on the far right of the board, clear of the team names.
    ctx.fillStyle = world.clock <= 10 && world.state === 'play' ? '#ff5964' : '#ffe94a';
    ctx.font = 'bold 24px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(world.clockText(), x + w - 16, 44);
    // Title above the pitch and the controls strip below it, on dark pills.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dff7ff';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('CORAL COAST CUP', VIEW_W / 2, 86);
    ctx.fillStyle = 'rgba(4,26,34,.72)';
    ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 330, VIEW_H - 34, 660, 24, 8); ctx.fill();
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = 'rgba(230,246,255,.92)';
    ctx.fillText(CONTROLS_TEXT, VIEW_W / 2, VIEW_H - 21);
  }

  drawBanner(ctx, text, sub) {
    ctx.fillStyle = 'rgba(4,26,34,.72)';
    ctx.fillRect(0, VIEW_H / 2 - 74, VIEW_W, 148);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe94a';
    ctx.font = 'bold 62px Georgia, serif';
    ctx.fillText(text, VIEW_W / 2, VIEW_H / 2 - 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillText(sub, VIEW_W / 2, VIEW_H / 2 + 38);
  }

  drawFullTime(ctx, world) {
    ctx.fillStyle = 'rgba(4,26,34,.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe94a';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText('FULL TIME', VIEW_W / 2, VIEW_H / 2 - 66);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText(`${TEAMS[0].fullName}  ${world.score[0]} – ${world.score[1]}  ${TEAMS[1].fullName}`, VIEW_W / 2, VIEW_H / 2);
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText(world.resultText(), VIEW_W / 2, VIEW_H / 2 + 48);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = 'rgba(230,246,255,.85)';
    ctx.fillText('Refresh the page to play the return match.', VIEW_W / 2, VIEW_H / 2 + 92);
  }
}
