// Coral Coast Cup — deterministic screenshot scenes, selected with ?shot=.
// Used only to take the entry's screenshots: each scene parks the match in a
// readable moment (kick-off, open play, a goal celebration, full time).

import { PITCH, TEAMS } from './config.js';

export function applyShotScene(world, name) {
  const midY = (PITCH.top + PITCH.bottom) / 2;
  const byRole = (team, role) => world.players.find((p) => p.team === team && p.role === role);

  if (name === 'play') {
    world.clock = 47;
    world.score = [1, 0];
    const fw = byRole(TEAMS[0], 'fw');
    const mf = byRole(TEAMS[0], 'mf');
    fw.x = 830; fw.y = midY - 60;
    mf.x = 640; mf.y = midY + 90;
    world.controlled = fw;
    world.ball.owner = null;
    world.ball.x = 742; world.ball.y = midY - 12;
    world.ball.vx = 210; world.ball.vy = -60;
    world.ball.trail = [];
    for (let i = 0; i < 10; i++) {
      world.ball.trail.push({ x: 742 - i * 13, y: midY - 12 + i * 5, z: 0 });
    }
    const crab = byRole(TEAMS[1], 'mf');
    crab.x = 905; crab.y = midY - 30;
    const crabFw = byRole(TEAMS[1], 'fw');
    crabFw.x = 990; crabFw.y = midY + 70;
  }

  if (name === 'goal') {
    world.clock = 23;
    world.score = [2, 1];
    world.state = 'goal';
    world.stateTimer = 99;
    world.banner = `GOAL! ${TEAMS[0].fullName}`;
    world.lastScorer = TEAMS[0];
    world.crowdJump = 1;
    const fw = byRole(TEAMS[0], 'fw');
    fw.x = 1120; fw.y = midY - 20; fw.celebrate = 9;
    const mf = byRole(TEAMS[0], 'mf');
    mf.x = 1040; mf.y = midY + 66; mf.celebrate = 9;
    for (const p of world.players) if (p.team === TEAMS[0]) p.celebrate = 9;
    world.ball.owner = null;
    world.ball.x = PITCH.right - 8;
    world.ball.y = midY + 8;
    world.ball.vx = 0; world.ball.vy = 0;
  }

  if (name === 'end') {
    world.clock = 0;
    world.score = [2, 1];
    world.state = 'fulltime';
  }
}
