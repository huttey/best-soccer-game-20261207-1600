// Lagoon League match engine: phases (kickoff, play, goal, half-time,
// full-time), human control, pass / charged shot / tackle actions, ball
// pickups, keeper saves, post bounces, restarts, and screenshot scenes.
import { FIELD, CENTRE, GOAL_HALF, drawGround, seededDots } from './pitch.js';
import { makeTeams, resetKickoffPositions, drawPlayer, HOME_KIT, AWAY_KIT } from './players.js';
import { makeBall, stepBallPhysics, strikeBall, drawBall } from './ball.js';
import { updateAiPlayers, integratePlayer, steerPlayer, dist, pressReadout } from './ai.js';
import { makeInput, moveVector, sprintHeld } from './input.js';
import { makeCommentary, pushCommentary, CALLS } from './commentary.js';
import { drawScoreboard, drawStatPanels, drawBottomStrip, drawDecisionReadout, drawChargeMeter, drawBigBanner, drawConfetti, drawKickoffOverlay, drawFullTimeOverlay } from './hud.js';
import { startAudioOnFirstInput, setCrowdExcitement, whistleBlast, kickThump, crowdRoar } from './audio.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const HALF_SECONDS = 45;

const G = {
  teams: makeTeams(),
  ball: makeBall(),
  score: [0, 0],
  clock: 0,
  half: 1,
  phase: 'menu',
  phaseT: 0,
  tick: 0,
  controlled: null,
  stats: { poss: [1, 1], shots: [0, 0], passes: [0, 0], xg: [0, 0], tackles: [0, 0] },
  momentum: 0,
  excitement: 0.25,
  commentary: makeCommentary(),
  decision: 'PRESS: MID · switch play to stretch them',
  charge: 0,
  confetti: [],
  passTarget: null,
  pickupLock: 0,
  lastScorer: null,
  decisionT: 0,
};

function teamName(team) {
  return team ? AWAY_KIT.name : HOME_KIT.name;
}

function kickoff(kickingTeam, announce) {
  const taker = resetKickoffPositions(G.teams, kickingTeam);
  G.ball.x = CENTRE.x;
  G.ball.y = CENTRE.y;
  G.ball.vx = 0; G.ball.vy = 0; G.ball.z = 0; G.ball.vz = 0;
  G.ball.owner = taker;
  G.ball.lastTouch = kickingTeam;
  G.passTarget = null;
  G.controlled = kickingTeam ? nearestHomeToBall() : taker;
  if (announce) pushCommentary(G.commentary, CALLS.kickoff(teamName(kickingTeam)));
}

function nearestHomeToBall() {
  return G.teams[0].filter((p) => p.role !== 'GK')
    .sort((a, b) => dist(a, G.ball) - dist(b, G.ball))[0];
}

function startMatch() {
  G.score = [0, 0];
  G.clock = 0;
  G.half = 1;
  G.stats = { poss: [1, 1], shots: [0, 0], passes: [0, 0], xg: [0, 0], tackles: [0, 0] };
  G.momentum = 0;
  G.teams.flat().forEach((p) => { p.goals = 0; p.stamina = 1; });
  kickoff(0, true);
  G.phase = 'play';
  whistleBlast(1);
}

function bestPassTarget(passer, aimX, aimY) {
  const aimAngle = Math.atan2(aimY - passer.y, aimX - passer.x);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of G.teams[passer.team]) {
    if (mate === passer) continue;
    const angle = Math.atan2(mate.y - passer.y, mate.x - passer.x);
    let diff = Math.abs(angle - aimAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const forward = passer.team ? passer.x - mate.x : mate.x - passer.x;
    const score = Math.cos(diff) * 2.2 + forward / 420 - dist(passer, mate) / 1100
      - (mate.role === 'GK' ? 1.4 : 0);
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

function playPass(passer, aimX, aimY) {
  const target = bestPassTarget(passer, aimX, aimY);
  if (!target) return;
  const lastLineX = Math.min(...G.teams[1 - passer.team]
    .filter((p) => p.role === 'DF').map((p) => p.x));
  const through = passer.team === 0 && target.x > lastLineX - 70 && aimX > target.x + 30;
  const leadX = through ? target.x + 105 : target.x + target.vx * 0.35;
  const leadY = through ? target.y + (CENTRE.y - target.y) * 0.25 : target.y + target.vy * 0.35;
  const angle = Math.atan2(leadY - passer.y, leadX - passer.x);
  const distance = Math.hypot(leadX - passer.x, leadY - passer.y);
  passer.face = angle;
  G.ball.lastTouch = passer.team;
  G.passTarget = target;
  G.pickupLock = 0.22;
  strikeBall(G.ball, angle, Math.min(760, 300 + distance * 1.55), through ? 55 : 0);
  G.stats.passes[passer.team] += 1;
  G.momentum += passer.team ? -0.03 : 0.03;
  kickThump(300);
  if (through) pushCommentary(G.commentary, CALLS.throughBall(passer.name));
  else if (Math.abs(target.y - passer.y) > 270) pushCommentary(G.commentary, CALLS.switchPlay(passer.name));
  else if (passer.team === 0) pushCommentary(G.commentary, CALLS.pass(passer.name));
}

function playShot(shooter, power01, aimX, aimY) {
  const goalX = shooter.team ? FIELD.x : FIELD.x + FIELD.w;
  const keeper = G.teams[1 - shooter.team][0];
  const cornerY = CENTRE.y + (keeper.y < CENTRE.y ? GOAL_HALF - 14 : -GOAL_HALF + 14);
  const tx = aimX === undefined ? goalX : aimX;
  const ty = aimY === undefined ? cornerY : aimY;
  const angle = Math.atan2(ty - shooter.y, tx - shooter.x);
  const distance = Math.hypot(goalX - shooter.x, CENTRE.y - shooter.y);
  const xg = Math.max(0.03, Math.min(0.82, 0.86 - distance / 640 - Math.abs(shooter.y - CENTRE.y) / 900));
  shooter.face = angle;
  G.ball.lastTouch = shooter.team;
  G.passTarget = null;
  G.pickupLock = 0.3;
  strikeBall(G.ball, angle, 560 + power01 * 520, 90 + power01 * 260);
  G.stats.shots[shooter.team] += 1;
  G.stats.xg[shooter.team] += xg;
  G.momentum += shooter.team ? -0.22 : 0.22;
  G.excitement = Math.min(1, G.excitement + 0.35);
  kickThump(560 + power01 * 520);
  pushCommentary(G.commentary, CALLS.shot(shooter.name));
}

function attemptTackle(p) {
  const carrier = G.ball.owner;
  if (!carrier || carrier.team === p.team || p.lunge > 0) return;
  p.lunge = 0.55;
  if (dist(p, carrier) < 44) {
    const success = 0.55 + p.stamina * 0.3 - Math.hypot(carrier.vx, carrier.vy) / 900;
    if (Math.random() < success) {
      G.ball.owner = p;
      G.ball.lastTouch = p.team;
      G.passTarget = null;
      G.stats.tackles[p.team] += 1;
      G.momentum += p.team ? -0.14 : 0.14;
      if (p.team === 0) G.controlled = p;
      pushCommentary(G.commentary, CALLS.tackle(p.name));
      return;
    }
    carrier.vx += (carrier.x - p.x) * 2.2;
    carrier.vy += (carrier.y - p.y) * 2.2;
  }
}

const aiActions = {
  pass: (p) => {
    const goalX = p.team ? FIELD.x : FIELD.x + FIELD.w;
    playPass(p, goalX, CENTRE.y + (p.y < CENTRE.y ? 120 : -120));
  },
  shoot: (p) => playShot(p, 0.55 + Math.random() * 0.35),
  tackle: (p) => attemptTackle(p),
};

function updateHuman(dt) {
  const p = G.controlled;
  if (!p) return;
  const move = moveVector(input);
  const sprinting = sprintHeld(input) && p.stamina > 0.04 && (move.x || move.y);
  const speed = sprinting ? 308 : 218;
  if (sprinting) p.stamina = Math.max(0, p.stamina - dt * 0.30);
  else p.stamina = Math.min(1, p.stamina + dt * 0.14);
  const blend = Math.min(1, dt * 10);
  p.vx += (move.x * speed - p.vx) * blend;
  p.vy += (move.y * speed - p.vy) * blend;
  if (G.ball.owner === p) {
    p.face = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);
    if (move.x || move.y) p.face = Math.atan2(move.y, move.x) * 0.35 + p.face * 0.65;
  } else if (move.x || move.y) {
    p.face = Math.atan2(move.y, move.x);
  }
  if (input.holding && G.ball.owner === p) {
    input.holdTime += dt;
    G.charge = Math.min(1, input.holdTime / 0.85);
  } else {
    G.charge = 0;
    if (input.holding) input.holdTime += dt;
  }
  if (input.passQueued) {
    input.passQueued = false;
    if (G.ball.owner === p) playPass(p, input.mouseX, input.mouseY);
  }
  if (input.shotQueued) {
    const power = input.shotQueued;
    input.shotQueued = 0;
    if (G.ball.owner === p) playShot(p, power, input.mouseX, input.mouseY);
  }
  if (input.tackleQueued) {
    input.tackleQueued = false;
    attemptTackle(p);
  }
  if (input.switchQueued) {
    const dir = input.switchQueued > 0 ? 1 : -1;
    input.switchQueued = 0;
    const squad = G.teams[0].filter((q) => q.role !== 'GK')
      .sort((a, b) => dist(a, G.ball) - dist(b, G.ball));
    const at = squad.indexOf(p);
    G.controlled = squad[(at + dir + squad.length) % squad.length];
  }
}

function looseBallPickups(dt) {
  const ball = G.ball;
  if (ball.owner || G.pickupLock > 0) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  const candidates = G.teams.flat()
    .map((p) => ({ p, d: dist(p, ball) }))
    .sort((a, b) => a.d - b.d);
  for (const { p, d } of candidates) {
    const reach = p === G.passTarget ? 34 : 25;
    const controlLimit = p === G.passTarget ? 820 : 430;
    if (d < reach && speed < controlLimit && ball.z < 46) {
      ball.owner = p;
      ball.lastTouch = p.team;
      G.passTarget = null;
      if (p.team === 0 && p.role !== 'GK') G.controlled = p;
      if (p.role === 'GK') pushCommentary(G.commentary, CALLS.save(p.name));
      return;
    }
  }
  // Keeper dive save: fast ball near the keeper gets palmed away.
  for (const keeper of [G.teams[0][0], G.teams[1][0]]) {
    const headingIn = keeper.team ? ball.vx > 240 : ball.vx < -240;
    if (headingIn && dist(keeper, ball) < 52 && ball.z < 105) {
      keeper.dive = 0.7;
      keeper.vy = (ball.y < keeper.y ? -1 : 1) * 260;
      ball.vx = -ball.vx * 0.38;
      ball.vy = (ball.y < CENTRE.y ? -1 : 1) * (190 + Math.abs(ball.vy) * 0.3);
      ball.vz = 130;
      ball.lastTouch = keeper.team;
      G.excitement = Math.min(1, G.excitement + 0.4);
      G.momentum += keeper.team ? 0.12 : -0.12;
      pushCommentary(G.commentary, CALLS.save(keeper.name));
      return;
    }
  }
}

function postBounces() {
  const ball = G.ball;
  if (ball.owner) return;
  for (const gx of [FIELD.x, FIELD.x + FIELD.w]) {
    for (const py of [CENTRE.y - GOAL_HALF, CENTRE.y + GOAL_HALF]) {
      const d = Math.hypot(ball.x - gx, ball.y - py);
      if (d < 13 && ball.z < 120) {
        const nx = (ball.x - gx) / (d || 1);
        const ny = (ball.y - py) / (d || 1);
        const dot = ball.vx * nx + ball.vy * ny;
        ball.vx = (ball.vx - 2 * dot * nx) * 0.72;
        ball.vy = (ball.vy - 2 * dot * ny) * 0.72;
        ball.x = gx + nx * 14;
        ball.y = py + ny * 14;
        G.excitement = Math.min(1, G.excitement + 0.3);
        pushCommentary(G.commentary, CALLS.post());
      }
    }
  }
}

function spawnConfetti() {
  const r = seededDots(220, 777 + G.score[0] * 31 + G.score[1] * 17);
  const colours = ['#ffd166', '#06d6a0', '#ef476f', '#8ecae6', '#ffffff'];
  G.confetti = [];
  for (let i = 0; i < 110; i++) {
    G.confetti.push({
      x: 120 + r[i * 2] * 1040,
      y: 90 + r[(i * 2 + 1) % r.length] * 330,
      vx: (r[(i * 3) % r.length] - 0.5) * 70,
      vy: 55 + r[(i * 5) % r.length] * 85,
      rot: r[(i * 7) % r.length] * Math.PI,
      colour: colours[i % colours.length],
    });
  }
}

function goalScored(scoringTeam) {
  G.score[scoringTeam] += 1;
  const scorer = G.lastScorer && G.lastScorer.team === scoringTeam
    ? G.lastScorer
    : G.teams[scoringTeam][5];
  scorer.goals += 1;
  G.teams[scoringTeam].forEach((p) => { p.celebrate = 2.6; });
  G.phase = 'goal';
  G.phaseT = 2.8;
  G.excitement = 1;
  G.momentum = scoringTeam ? -0.85 : 0.85;
  spawnConfetti();
  crowdRoar();
  whistleBlast(1);
  pushCommentary(G.commentary, CALLS.goal(scorer.name, teamName(scoringTeam)));
  G.goalTeam = scoringTeam;
  G.goalScorer = scorer;
}

function restartBall(team, x, y, line) {
  const taker = G.teams[team].filter((p) => p.role !== 'GK')
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  taker.x = x;
  taker.y = y;
  taker.vx = 0; taker.vy = 0;
  G.ball.x = x; G.ball.y = y;
  G.ball.vx = 0; G.ball.vy = 0; G.ball.z = 0; G.ball.vz = 0;
  G.ball.owner = taker;
  G.ball.lastTouch = team;
  G.passTarget = null;
  if (team === 0) G.controlled = taker;
  pushCommentary(G.commentary, line);
}

function checkBallOut() {
  const ball = G.ball;
  if (ball.owner) return;
  const inMouth = Math.abs(ball.y - CENTRE.y) < GOAL_HALF - 2;
  if (ball.x > FIELD.x + FIELD.w + 6 && inMouth && ball.z < 115) return goalScored(0);
  if (ball.x < FIELD.x - 6 && inMouth && ball.z < 115) return goalScored(1);
  if (ball.x > FIELD.x + FIELD.w + 16) {
    if (ball.lastTouch === 1) {
      restartBall(0, FIELD.x + FIELD.w - 26, ball.y < CENTRE.y ? FIELD.y + 26 : FIELD.y + FIELD.h - 26,
        CALLS.corner(teamName(0)));
    } else {
      restartBall(1, FIELD.x + FIELD.w - 70, CENTRE.y, CALLS.goalKick(teamName(1)));
    }
  } else if (ball.x < FIELD.x - 16) {
    if (ball.lastTouch === 0) {
      restartBall(1, FIELD.x + 26, ball.y < CENTRE.y ? FIELD.y + 26 : FIELD.y + FIELD.h - 26,
        CALLS.corner(teamName(1)));
    } else {
      restartBall(0, FIELD.x + 70, CENTRE.y, CALLS.goalKick(teamName(0)));
    }
  } else if (ball.y < FIELD.y - 14 || ball.y > FIELD.y + FIELD.h + 14) {
    const team = 1 - ball.lastTouch;
    const y = ball.y < CENTRE.y ? FIELD.y + 20 : FIELD.y + FIELD.h - 20;
    restartBall(team, Math.max(FIELD.x + 40, Math.min(FIELD.x + FIELD.w - 40, ball.x)), y,
      CALLS.throwIn(teamName(team)));
  }
}

function updateMatch(dt) {
  G.tick += 1;
  if (input.anyInput) startAudioOnFirstInput();
  G.excitement = Math.max(0.22, G.excitement - dt * 0.22);
  setCrowdExcitement(G.excitement);
  G.momentum *= Math.max(0, 1 - dt * 0.10);
  if (G.pickupLock > 0) G.pickupLock -= dt;
  G.confetti.forEach((c) => { c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 4; });
  G.confetti = G.confetti.filter((c) => c.y < 680);

  if (G.phase === 'menu') {
    if (input.passQueued || input.shotQueued || input.keys.has(' ')) {
      input.passQueued = false; input.shotQueued = 0;
      startMatch();
    }
    return;
  }
  if (G.phase === 'fulltime') {
    if (input.restartQueued || input.passQueued) {
      input.restartQueued = false; input.passQueued = false;
      startMatch();
    }
    G.teams.flat().forEach((p) => integratePlayer(p, dt));
    return;
  }
  if (G.phase === 'goal' || G.phase === 'halftime') {
    G.phaseT -= dt;
    G.teams.flat().forEach((p) => {
      if (p.celebrate > 0) steerPlayer(p, p.x, p.y, 0, dt);
      integratePlayer(p, dt);
    });
    stepBallPhysics(G.ball, dt);
    if (G.phaseT <= 0) {
      if (G.phase === 'halftime') {
        G.half = 2;
        kickoff(1, true);
      } else {
        kickoff(1 - G.goalTeam, true);
      }
      G.phase = 'play';
      whistleBlast(1);
    }
    return;
  }

  // Live play.
  G.clock += dt;
  if (G.ball.owner) G.stats.poss[G.ball.owner.team] += dt;
  updateHuman(dt);
  updateAiPlayers(G, dt, aiActions);
  G.teams.flat().forEach((p) => {
    integratePlayer(p, dt);
    if (p !== G.controlled) p.stamina = Math.min(1, p.stamina + dt * 0.05);
  });
  const shooterBefore = G.ball.owner;
  if (shooterBefore) G.lastScorer = shooterBefore;
  stepBallPhysics(G.ball, dt);
  postBounces();
  looseBallPickups(dt);
  checkBallOut();

  G.decisionT -= dt;
  if (G.decisionT <= 0) {
    G.decisionT = 0.3;
    G.decision = pressReadout(G);
  }

  if (G.half === 1 && G.clock >= HALF_SECONDS) {
    G.clock = HALF_SECONDS;
    G.phase = 'halftime';
    G.phaseT = 2.6;
    whistleBlast(2);
    pushCommentary(G.commentary, CALLS.halfTime());
  } else if (G.half === 2 && G.clock >= HALF_SECONDS * 2) {
    G.clock = HALF_SECONDS * 2;
    G.phase = 'fulltime';
    whistleBlast(3);
    pushCommentary(G.commentary, CALLS.fullTime());
  }
}

function drawAimGuide() {
  if (!G.charge || !G.ball.owner || G.ball.owner.team !== 0) return;
  const p = G.ball.owner;
  ctx.strokeStyle = 'rgba(255,209,102,0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 8]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(input.mouseX, input.mouseY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(input.mouseX, input.mouseY, 13, 0, Math.PI * 2);
  ctx.stroke();
}

function render() {
  drawGround(ctx, G.excitement, G.tick);
  drawAimGuide();
  const sorted = G.teams.flat().slice().sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    drawPlayer(ctx, p, p === G.controlled && G.phase === 'play', G.ball.owner === p, G.tick);
  }
  drawBall(ctx, G.ball);
  drawConfetti(ctx, G.confetti);
  drawScoreboard(ctx, G);
  drawStatPanels(ctx, G);
  drawDecisionReadout(ctx, G);
  drawChargeMeter(ctx, G);
  drawBottomStrip(ctx, G);
  if (G.phase === 'menu') drawKickoffOverlay(ctx, G);
  if (G.phase === 'goal') {
    drawBigBanner(ctx, 'GOAL!', G.goalScorer.name + ' scores for ' + teamName(G.goalTeam)
      + '  ·  REEF ' + G.score[0] + ' – ' + G.score[1] + ' ATOLL',
      G.goalTeam ? '#ff8fab' : '#ffd166');
  }
  if (G.phase === 'halftime') {
    drawBigBanner(ctx, 'HALF-TIME', 'REEF ' + G.score[0] + ' – ' + G.score[1] + ' ATOLL · second half next', '#8ecae6');
  }
  if (G.phase === 'fulltime') drawFullTimeOverlay(ctx, G);
}

// Frozen, deterministic scenes for screenshots: ?shot=1..4 renders one exact
// frame of the real game with no input and no wall-clock randomness.
function place(team, index, x, y, face) {
  const p = G.teams[team][index];
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  p.face = face === undefined ? (team ? Math.PI : 0) : face;
  return p;
}

function seedStats(poss, shots, passes, xg, tackles) {
  G.stats = { poss, shots, passes, xg, tackles };
}

function shotScene(n) {
  G.tick = 420;
  if (n === 3) {
    kickoff(0, false);
    G.phase = 'menu';
    G.score = [0, 0];
    G.clock = 0;
    seedStats([1, 1], [0, 0], [0, 0], [0, 0], [0, 0]);
    pushCommentary(G.commentary, 'Kickoff on the lagoon — Reef Rovers to get us under way.');
    return;
  }
  if (n === 1) {
    G.phase = 'play';
    G.score = [2, 1];
    G.clock = 67.4;
    G.half = 2;
    G.momentum = 0.55;
    G.excitement = 0.62;
    seedStats([39, 28], [9, 6], [148, 121], [1.84, 0.97], [11, 9]);
    place(0, 0, 128, 374); place(0, 1, 330, 250); place(0, 2, 360, 520);
    place(0, 3, 795, 235, -0.4); place(0, 4, 735, 505, 0.3);
    const carrier = place(0, 5, 918, 338, -0.12);
    place(0, 6, 1006, 478, -0.5);
    place(1, 0, 1166, 356, Math.PI); place(1, 1, 1028, 300, Math.PI);
    place(1, 2, 1052, 452, Math.PI); place(1, 3, 862, 428, 2.7);
    place(1, 4, 690, 300, Math.PI); place(1, 5, 560, 470, Math.PI);
    place(1, 6, 610, 215, Math.PI);
    G.ball.owner = carrier;
    G.ball.x = carrier.x + 21; G.ball.y = carrier.y + 6;
    G.controlled = carrier;
    carrier.stamina = 0.72;
    G.charge = 0.62;
    input.mouseX = 1196; input.mouseY = 330;
    G.decision = 'PRESS: HIGH · space behind: 14 m — play the through-ball';
    pushCommentary(G.commentary, 'Through-ball from Fini — Nalu is in behind the last line!');
    return;
  }
  if (n === 2) {
    G.phase = 'goal';
    G.score = [3, 1];
    G.clock = 78.25;
    G.half = 2;
    G.momentum = 0.85;
    G.excitement = 1;
    seedStats([45, 33], [11, 7], [172, 139], [2.31, 1.05], [13, 10]);
    place(0, 0, 150, 374); place(0, 1, 420, 260); place(0, 2, 450, 510);
    place(0, 3, 880, 250); place(0, 4, 820, 500);
    const scorer = place(0, 5, 1064, 306, -0.6);
    place(0, 6, 990, 452);
    place(1, 0, 1148, 438, Math.PI); place(1, 1, 1040, 392, Math.PI);
    place(1, 2, 1078, 486, Math.PI); place(1, 3, 760, 330, Math.PI);
    place(1, 4, 700, 480, Math.PI); place(1, 5, 560, 300, Math.PI);
    place(1, 6, 620, 520, Math.PI);
    G.teams[0].forEach((p) => { p.celebrate = 2.4; });
    G.teams[1][0].dive = 0.6;
    scorer.goals = 2;
    G.goalTeam = 0;
    G.goalScorer = scorer;
    G.controlled = scorer;
    G.ball.owner = null;
    G.ball.x = FIELD.x + FIELD.w + 17;
    G.ball.y = CENTRE.y - 26;
    G.ball.z = 26;
    G.ball.trail = [
      { x: 1120, y: 322, z: 30 }, { x: 1152, y: 334, z: 29 },
      { x: 1180, y: 342, z: 28 }, { x: 1200, y: 346, z: 27 },
    ];
    spawnConfetti();
    G.decision = 'PRESS: HIGH · space behind: 14 m — the through-ball did it';
    pushCommentary(G.commentary, CALLS.goal('Nalu', HOME_KIT.name));
    return;
  }
  // Full-time.
  G.phase = 'fulltime';
  G.score = [3, 2];
  G.clock = 90;
  G.half = 2;
  G.momentum = 0.3;
  G.excitement = 0.8;
  seedStats([52, 38], [13, 10], [204, 168], [2.64, 1.58], [15, 12]);
  kickoff(0, false);
  G.phase = 'fulltime';
  G.teams[0][5].goals = 2;
  G.teams[0][6].goals = 1;
  G.teams[1][5].goals = 1;
  G.teams[1][6].goals = 1;
  G.teams[0].forEach((p) => { p.celebrate = 2; });
  spawnConfetti();
  G.decision = 'PRESS: MID · full-time on the lagoon';
  pushCommentary(G.commentary, CALLS.fullTime());
}

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) {
  shotScene(Number(shotParam));
  render();
} else {
  kickoff(0, false);
  G.phase = 'menu';
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    updateMatch(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
