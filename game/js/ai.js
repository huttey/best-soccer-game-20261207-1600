// Team brains: formation shape, support runs, the press, carrier decisions
// (dribble, pass under pressure, shoot in range) and goalkeeper positioning.
import { FIELD, CENTRE, GOAL_HALF } from './pitch.js';

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function steerPlayer(p, tx, ty, maxSpeed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const want = d > 6 ? Math.min(maxSpeed, d * 4.2) : 0;
  const wx = d ? (dx / d) * want : 0;
  const wy = d ? (dy / d) * want : 0;
  const blend = Math.min(1, dt * 7);
  p.vx += (wx - p.vx) * blend;
  p.vy += (wy - p.vy) * blend;
  if (Math.hypot(p.vx, p.vy) > 18) p.face = Math.atan2(p.vy, p.vx);
}

export function integratePlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(FIELD.x - 24, Math.min(FIELD.x + FIELD.w + 24, p.x));
  p.y = Math.max(FIELD.y - 16, Math.min(FIELD.y + FIELD.h + 16, p.y));
  p.stride += Math.hypot(p.vx, p.vy) * dt * 0.055;
  if (p.celebrate > 0) p.celebrate -= dt;
  if (p.dive > 0) p.dive -= dt;
  if (p.lunge > 0) p.lunge -= dt;
}

function formationSpot(p, ball) {
  const shiftX = (ball.x - CENTRE.x) * 0.20;
  const squeezeY = (ball.y - CENTRE.y) * 0.16;
  return { x: p.homeX + shiftX, y: p.homeY + squeezeY };
}

function nearestOpponents(G, team, count) {
  const carrier = G.ball.owner;
  if (!carrier) return [];
  return G.teams[team]
    .filter((p) => p.role !== 'GK')
    .sort((a, b) => dist(a, carrier) - dist(b, carrier))
    .slice(0, count);
}

export function goalkeeperBrain(G, keeper, dt) {
  const ownGoalX = keeper.team ? FIELD.x + FIELD.w : FIELD.x;
  const dir = keeper.team ? -1 : 1;
  const ballDist = Math.abs(G.ball.x - ownGoalX);
  const comeOut = G.ball.owner && G.ball.owner.team !== keeper.team && ballDist < 210 ? 46 : 22;
  const tx = ownGoalX + dir * comeOut;
  const ty = Math.max(CENTRE.y - GOAL_HALF - 26, Math.min(CENTRE.y + GOAL_HALF + 26,
    CENTRE.y + (G.ball.y - CENTRE.y) * 0.62));
  steerPlayer(keeper, tx, ty, 235, dt);
  keeper.face = Math.atan2(G.ball.y - keeper.y, G.ball.x - keeper.x);
}

function carrierBrain(G, p, dt, actions) {
  const attackX = p.team ? FIELD.x : FIELD.x + FIELD.w;
  const goal = { x: attackX, y: CENTRE.y };
  const pressers = G.teams[1 - p.team].filter((o) => o.role !== 'GK')
    .sort((a, b) => dist(a, p) - dist(b, p));
  const pressure = pressers.length ? dist(pressers[0], p) : 999;
  p.think = (p.think || 0) - dt;
  if (dist(p, goal) < 315 && Math.abs(p.y - CENTRE.y) < 210 && p.think <= 0) {
    actions.shoot(p);
    p.think = 1.2;
    return;
  }
  if (pressure < 92 && p.think <= 0) {
    actions.pass(p);
    p.think = 0.9;
    return;
  }
  let tx = goal.x;
  let ty = CENTRE.y + Math.sin(G.tick * 0.02 + p.index * 2.1) * 90;
  if (pressure < 150 && pressers[0]) {
    tx = p.x + (p.x - pressers[0].x) * 1.4 + (p.team ? -120 : 120);
    ty = p.y + (p.y - pressers[0].y) * 1.6;
  }
  steerPlayer(p, tx, ty, 205, dt);
  p.face = Math.atan2(ty - p.y, tx - p.x);
}

export function updateAiPlayers(G, dt, actions) {
  const ball = G.ball;
  const ownerTeam = ball.owner ? ball.owner.team : -1;
  for (const squad of G.teams) {
    for (const p of squad) {
      if (p === G.controlled && G.phase === 'play') continue;
      if (p.role === 'GK') { goalkeeperBrain(G, p, dt); continue; }
      if (ball.owner === p) {
        if (p.team === 1) carrierBrain(G, p, dt, actions);
        else steerPlayer(p, p.x + 60, p.y, 120, dt);
        continue;
      }
      const spot = formationSpot(p, ball);
      let tx = spot.x;
      let ty = spot.y;
      let speed = 168;
      if (ownerTeam === p.team) {
        // Support the move: forwards and mids run beyond the ball.
        if (p.role === 'FW' || p.role === 'MF') {
          tx += (p.team ? -1 : 1) * (p.role === 'FW' ? 150 : 80);
          ty += (p.y < CENTRE.y ? -46 : 46);
          speed = 198;
        }
      } else if (ownerTeam === 1 - p.team) {
        const pressers = nearestOpponents(G, p.team, p.team ? 2 : 1);
        if (pressers.includes(p) && ball.owner) {
          tx = ball.owner.x;
          ty = ball.owner.y;
          speed = p.team ? 222 : 208;
          if (dist(p, ball.owner) < 34) actions.tackle(p);
        } else {
          // Goal-side marking: drop between ball and own goal.
          const ownGoalX = p.team ? FIELD.x + FIELD.w : FIELD.x;
          tx = spot.x * 0.55 + ownGoalX * 0.45;
          ty = spot.y * 0.7 + ball.y * 0.3;
        }
      } else if (!ball.owner) {
        const chasers = G.teams[p.team].filter((q) => q.role !== 'GK')
          .sort((a, b) => dist(a, ball) - dist(b, ball));
        if (chasers[0] === p) { tx = ball.x; ty = ball.y; speed = 215; }
      }
      steerPlayer(p, tx, ty, speed, dt);
    }
  }
}

export function pressReadout(G) {
  const away = G.teams[1].filter((p) => p.role !== 'DF' && p.role !== 'GK');
  const lineX = Math.min(...G.teams[1].filter((p) => p.role === 'DF').map((p) => p.x));
  const spaceBehind = Math.max(0, Math.round((FIELD.x + FIELD.w - lineX) / 11));
  const pressHeight = away.reduce((sum, p) => sum + p.x, 0) / away.length;
  const label = pressHeight < CENTRE.x - 60 ? 'HIGH' : pressHeight < CENTRE.x + 130 ? 'MID' : 'LOW BLOCK';
  const advice = spaceBehind >= 12
    ? 'space behind: ' + spaceBehind + ' m — play the through-ball'
    : 'space behind: ' + spaceBehind + ' m — switch play to stretch them';
  return 'PRESS: ' + label + ' · ' + advice;
}
