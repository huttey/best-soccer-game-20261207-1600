// Ball flight: friction, rising shots (height, scale, shadow), post bounces,
// and the trail that lets the ball read at speed.
export function makeBall() {
  return { x: 640, y: 374, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, spin: 0, trail: [] };
}

export function stepBallPhysics(ball, dt) {
  if (ball.owner) {
    const p = ball.owner;
    const lead = 20;
    ball.x = p.x + Math.cos(p.face) * lead;
    ball.y = p.y + Math.sin(p.face) * lead + 8;
    ball.vx = p.vx; ball.vy = p.vy;
    ball.z = 0; ball.vz = 0;
    ball.trail.length = 0;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 900 * dt;
  if (ball.z < 0) { ball.z = 0; ball.vz = Math.abs(ball.vz) > 120 ? -ball.vz * 0.42 : 0; }
  const drag = ball.z > 2 ? 0.35 : 1.15;
  const keep = Math.max(0, 1 - drag * dt);
  ball.vx *= keep;
  ball.vy *= keep;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.045;
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();
}

export function strikeBall(ball, angle, power, lift) {
  ball.owner = null;
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.vz = lift;
  ball.trail.length = 0;
}

export function drawBallTrail(ctx, ball) {
  ball.trail.forEach((t, i) => {
    const a = (i / ball.trail.length) * 0.30;
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z * 0.55, 3 + i * 0.35, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function drawBall(ctx, ball) {
  drawBallTrail(ctx, ball);
  const lift = ball.z * 0.55;
  const r = 9 + ball.z * 0.045;
  ctx.fillStyle = 'rgba(0,30,15,' + Math.max(0.12, 0.38 - ball.z * 0.002).toFixed(3) + ')';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3 + ball.z * 0.12, ball.y + 7, r * 0.95, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  const cy = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#123a4a';
  for (let i = 0; i < 5; i++) {
    const a = ball.spin + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(ball.x, cy, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
}
