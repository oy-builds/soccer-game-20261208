// Coral Coast Cup — team-mate and opponent AI: hold shape, press, support.

import { PITCH } from './config.js';
import { clamp, dist } from './physics.js';

// Where a player wants to be when their team does NOT have the ball:
// their formation spot, shifted a little toward the ball's line.
export function homeTarget(player, ball) {
  const shiftX = (ball.x - player.homeX) * 0.16;
  const shiftY = (ball.y - player.homeY) * 0.22;
  return { x: player.homeX + shiftX, y: player.homeY + shiftY };
}

// The AI brain for one non-human player. Returns a desired velocity and
// may set player.wantKick = {tx, ty, power, lift} for the world to apply.
export function thinkAI(player, world, dt) {
  const ball = world.ball;
  const team = player.team;
  const mates = world.players.filter((p) => p.team === team);
  const owner = ball.owner;
  const weHave = owner && owner.team === team;
  const theyHave = owner && owner.team !== team;
  const goalX = team.dir > 0 ? PITCH.right + 20 : PITCH.left - 20;
  const midY = (PITCH.top + PITCH.bottom) / 2;

  player.wantKick = null;

  if (player.role === 'gk') {
    // Keeper tracks the ball's height on his line and rushes loose balls close in.
    const lineX = team.dir > 0 ? PITCH.left + 26 : PITCH.right - 26;
    let tx = lineX;
    let ty = clamp(ball.y, midY - 90, midY + 90);
    if (!owner && dist(player.x, player.y, ball.x, ball.y) < 110) { tx = ball.x; ty = ball.y; }
    if (owner === player) {
      // Boot it upfield toward the far winger.
      player.wantKick = { tx: player.x + team.dir * 500, ty: midY + (player.y < midY ? 130 : -130), power: 560, lift: 210 };
    }
    return steer(player, tx, ty, 235, dt);
  }

  if (owner === player) {
    // Carrier: drive at goal, shoot in range, else lay it off under pressure.
    const dGoal = dist(player.x, player.y, goalX, midY);
    const pressure = nearestOpponentDist(player, world);
    if (dGoal < 250) {
      player.wantKick = { tx: goalX, ty: midY + (Math.random() * 70 - 35), power: 620, lift: 150 };
    } else if (pressure < 52 && Math.random() < 0.05) {
      const mate = bestPassTarget(player, mates, world);
      if (mate) player.wantKick = { tx: mate.x, ty: mate.y, power: 380, lift: 0 };
    }
    return steer(player, goalX, midY + Math.sin(world.time * 1.3 + player.seed) * 60, 252, dt);
  }

  if (weHave) {
    // Support: spread ahead of the carrier, offer a lane toward goal.
    const t = homeTarget(player, ball);
    const tx = t.x + team.dir * 60;
    return steer(player, tx, t.y, 205, dt);
  }

  if (theyHave) {
    // Press: the nearest two chase the carrier, the rest fall back into shape.
    const chasers = mates
      .filter((p) => p.role !== 'gk')
      .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
    if (chasers[0] === player || chasers[1] === player) {
      return steer(player, owner.x, owner.y, 262, dt);
    }
    const t = homeTarget(player, ball);
    return steer(player, t.x, t.y, 215, dt);
  }

  // Loose ball: the closest outfield player of each team goes for it.
  const outfield = mates.filter((p) => p.role !== 'gk');
  const closest = outfield.reduce((a, b) => (dist(a.x, a.y, ball.x, ball.y) < dist(b.x, b.y, ball.x, ball.y) ? a : b));
  if (closest === player) return steer(player, ball.x, ball.y, 258, dt);
  const t = homeTarget(player, ball);
  return steer(player, t.x, t.y, 200, dt);
}

function nearestOpponentDist(player, world) {
  let best = Infinity;
  for (const p of world.players) {
    if (p.team !== player.team) best = Math.min(best, dist(player.x, player.y, p.x, p.y));
  }
  return best;
}

export function bestPassTarget(carrier, mates, world) {
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    if (m === carrier || m.role === 'gk') continue;
    const forward = (m.x - carrier.x) * carrier.team.dir;
    const lane = nearestOpponentDist(m, world);
    const score = forward * 1.4 + lane - dist(carrier.x, carrier.y, m.x, m.y) * 0.35;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

export function steer(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) return { x: 0, y: 0 };
  const s = Math.min(speed, (d / Math.max(dt, 0.001)) * 0.9);
  return { x: (dx / d) * s, y: (dy / d) * s };
}
