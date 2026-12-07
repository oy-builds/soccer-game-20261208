// Coral Coast Cup — match world: players, possession, goals, clock, stamina.

import { FORMATION, MATCH_SECONDS, PITCH, PLAYER_RADIUS, TEAMS } from './config.js';
import { Ball, clamp, dist } from './physics.js';
import { bestPassTarget, steer, thinkAI } from './ai.js';

export class Player {
  constructor(team, spot, index) {
    this.team = team;
    this.role = spot.role;
    this.index = index;
    this.seed = index * 1.7 + (team.dir > 0 ? 0 : 3.1);
    const w = PITCH.right - PITCH.left;
    const h = PITCH.bottom - PITCH.top;
    // Mirror the formation for the team defending the right goal.
    const fx = team.dir > 0 ? spot.x : 1 - spot.x;
    this.homeX = PITCH.left + fx * w;
    this.homeY = PITCH.top + spot.y * h;
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0;
    this.vy = 0;
    this.faceX = team.dir;
    this.faceY = 0;
    this.stamina = 1;
    this.wantKick = null;
    this.kickCooldown = 0;
    this.celebrate = 0;
  }
}

export class World {
  constructor(sound) {
    this.sound = sound;
    this.ball = new Ball();
    this.players = [];
    for (const team of TEAMS) {
      FORMATION.forEach((spot, i) => this.players.push(new Player(team, spot, i)));
    }
    this.score = [0, 0];
    this.clock = MATCH_SECONDS;
    this.time = 0;
    this.state = 'play'; // play | goal | fulltime
    this.stateTimer = 0;
    this.lastScorer = null;
    this.banner = '';
    this.crowdJump = 0;
    this.controlled = this.players.find((p) => p.team === TEAMS[0] && p.role === 'fw');
    this.kickoff(TEAMS[0]);
  }

  kickoff(kickTeam) {
    for (const p of this.players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.stamina = Math.min(1, p.stamina + 0.35);
    }
    this.ball.reset();
    const fw = this.players.find((p) => p.team === kickTeam && p.role === 'fw');
    this.ball.owner = fw;
    this.controlled = this.players.find((p) => p.team === TEAMS[0] && p.role === 'fw');
  }

  nearestControlled() {
    // The human steers the Lagoon player nearest the ball (keepers excluded).
    let best = null;
    let bd = Infinity;
    for (const p of this.players) {
      if (p.team !== TEAMS[0] || p.role === 'gk') continue;
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  switchControlled() {
    const options = this.players.filter((p) => p.team === TEAMS[0] && p.role !== 'gk' && p !== this.controlled);
    options.sort((a, b) => dist(a.x, a.y, this.ball.x, this.ball.y) - dist(b.x, b.y, this.ball.x, this.ball.y));
    if (options[0]) this.controlled = options[0];
  }

  update(dt, input, actions) {
    this.time += dt;
    if (this.crowdJump > 0) this.crowdJump = Math.max(0, this.crowdJump - dt * 0.7);

    if (this.state === 'goal') {
      this.stateTimer -= dt;
      for (const p of this.players) if (p.celebrate > 0) p.celebrate -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'play';
        this.kickoff(this.lastScorer === TEAMS[0] ? TEAMS[1] : TEAMS[0]);
      }
      return;
    }
    if (this.state === 'fulltime') return;

    this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = 0;
      this.state = 'fulltime';
      this.sound.whistle(3);
      return;
    }

    if (actions.switchPlayer) this.switchControlled();
    if (!this.ball.owner || this.ball.owner.team !== TEAMS[0]) {
      const near = this.nearestControlled();
      if (near && near !== this.controlled && this.ball.owner) this.controlled = near;
    }

    for (const p of this.players) this.updatePlayer(p, dt, input, actions);
    this.separatePlayers();

    const goal = this.ball.step(dt);
    if (goal === 'right-goal') this.onGoal(TEAMS[0]);
    if (goal === 'left-goal') this.onGoal(TEAMS[1]);

    // Pickups: a loose, low ball at a player's feet becomes theirs.
    if (!this.ball.owner && this.ball.z < 20) {
      for (const p of this.players) {
        if (p.kickCooldown > 0) continue;
        if (dist(p.x, p.y, this.ball.x, this.ball.y) < PLAYER_RADIUS + 10) {
          this.ball.owner = p;
          if (p.team === TEAMS[0]) this.controlled = p;
          break;
        }
      }
    }
    for (const p of this.players) p.kickCooldown = Math.max(0, p.kickCooldown - dt);
  }

  updatePlayer(p, dt, input, actions) {
    let want = { x: 0, y: 0 };
    const isHuman = p === this.controlled;

    if (isHuman) {
      const mv = input.moveVector();
      const sprint = input.sprinting() && p.stamina > 0.05;
      const speed = (mv.active ? (sprint ? 308 : 232) : 0);
      want = { x: mv.x * speed, y: mv.y * speed };
      p.stamina = clamp(p.stamina + ((sprint && mv.active) ? -dt * 0.30 : dt * 0.11), 0, 1);

      if (this.ball.owner === p) {
        if (actions.pass || actions.click) {
          let tx;
          let ty;
          if (actions.click) { tx = input.mouse.x; ty = input.mouse.y; }
          else {
            const mate = bestPassTarget(p, this.players.filter((q) => q.team === p.team), this);
            tx = mate ? mate.x : p.x + p.faceX * 200;
            ty = mate ? mate.y : p.y + p.faceY * 200;
          }
          this.ball.kickToward(tx, ty, 430, 0);
          p.kickCooldown = 0.35;
          this.sound.kick(0.4);
        } else if (actions.shoot) {
          const goalX = PITCH.right + 20;
          const midY = (PITCH.top + PITCH.bottom) / 2;
          this.ball.kickToward(goalX, midY + input.mouse.y * 0.06 - 20, 660, 190);
          p.kickCooldown = 0.4;
          this.sound.kick(1);
        }
      } else if (actions.pass) {
        // Off the ball, a pass press calls for the ball: nearest mate checks back.
        want = steer(p, this.ball.x, this.ball.y, 240, dt);
      }
    } else {
      want = thinkAI(p, this, dt);
      const tired = 0.72 + p.stamina * 0.28;
      want.x *= tired;
      want.y *= tired;
      p.stamina = clamp(p.stamina + (Math.hypot(want.x, want.y) > 230 ? -dt * 0.05 : dt * 0.07), 0.25, 1);
      if (p.wantKick && this.ball.owner === p) {
        const k = p.wantKick;
        this.ball.kickToward(k.tx, k.ty, k.power, k.lift);
        p.kickCooldown = 0.5;
        this.sound.kick(k.power / 700);
      }
    }

    p.vx = want.x;
    p.vy = want.y;
    p.x = clamp(p.x + p.vx * dt, PITCH.left + 8, PITCH.right - 8);
    p.y = clamp(p.y + p.vy * dt, PITCH.top + 8, PITCH.bottom - 8);
    if (Math.hypot(p.vx, p.vy) > 12) {
      const len = Math.hypot(p.vx, p.vy);
      p.faceX = p.vx / len;
      p.faceY = p.vy / len;
    }
  }

  separatePlayers() {
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const b = this.players[j];
        const d = dist(a.x, a.y, b.x, b.y);
        const min = PLAYER_RADIUS * 2 - 2;
        if (d > 0 && d < min) {
          // Tackle: a defender arriving at speed can nick a loose dribble free.
          if (this.ball.owner === a && b.team !== a.team && Math.hypot(b.vx, b.vy) > 200 && Math.random() < 0.012) {
            this.ball.owner = null;
            this.ball.vx = b.vx * 0.6;
            this.ball.vy = b.vy * 0.6;
            a.kickCooldown = 0.4;
          }
          const push = ((min - d) / 2) + 0.1;
          const ux = (b.x - a.x) / d;
          const uy = (b.y - a.y) / d;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
        }
      }
    }
  }

  onGoal(team) {
    const idx = team === TEAMS[0] ? 0 : 1;
    this.score[idx] += 1;
    this.lastScorer = team;
    this.banner = `GOAL! ${team.fullName}`;
    this.state = 'goal';
    this.stateTimer = 2.6;
    this.crowdJump = 1;
    for (const p of this.players) if (p.team === team) p.celebrate = 2.4;
    this.sound.whistle(1);
    this.sound.crowdSwell();
  }

  clockText() {
    const s = Math.max(0, Math.ceil(this.clock));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  resultText() {
    if (this.score[0] > this.score[1]) return `${TEAMS[0].fullName} win the Coral Coast Cup!`;
    if (this.score[1] > this.score[0]) return `${TEAMS[1].fullName} win the Coral Coast Cup!`;
    return 'Honours shared on the coast — a draw!';
  }
}
