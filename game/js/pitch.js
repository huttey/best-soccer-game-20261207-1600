// The lagoon ground: striped pitch, full markings, netted goals, crowd
// stands, corner flags and floodlight glow. Pure drawing, no game state.
export const FIELD = { x: 76, y: 122, w: 1128, h: 504 };
export const CENTRE = { x: FIELD.x + FIELD.w / 2, y: FIELD.y + FIELD.h / 2 };
export const GOAL_HALF = 58;
export const GOAL_DEPTH = 30;

export function seededDots(count, seed) {
  const dots = [];
  let s = seed >>> 0;
  for (let i = 0; i < count; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    dots.push(s / 4294967296);
  }
  return dots;
}

const CROWD = seededDots(2600, 20261207);
const CROWD_KIT = ['#ffd166', '#ef476f', '#8ecae6', '#f4f1de', '#06d6a0', '#e07a5f', '#cdb4db', '#ffffff'];

export function drawCrowdStands(ctx, excitement, tick) {
  for (const band of [{ y: 66, h: 48 }, { y: 634, h: 34 }]) {
    ctx.fillStyle = '#123a4a';
    ctx.fillRect(0, band.y, 1280, band.h);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, band.y, 1280, 3);
    for (let i = 0; i < 300; i++) {
      const r = CROWD[(i * 4 + (band.y > 200 ? 2 : 0)) % CROWD.length];
      const r2 = CROWD[(i * 4 + 1) % CROWD.length];
      const r3 = CROWD[(i * 4 + 3) % CROWD.length];
      const bounce = excitement > 0.4 ? Math.abs(Math.sin(tick * 0.25 + i)) * 5 * excitement : 0;
      const x = 8 + r * 1264;
      const y = band.y + 8 + r2 * (band.h - 14) - bounce;
      ctx.fillStyle = CROWD_KIT[Math.floor(r3 * CROWD_KIT.length)];
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      if (excitement > 0.55 && r3 > 0.55) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - 4, y - 6);
        ctx.lineTo(x, y - 1);
        ctx.lineTo(x + 4, y - 6);
        ctx.stroke();
      }
    }
  }
}

export function drawStripedPitch(ctx) {
  const bands = 14;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 ? '#1d9e63' : '#22b06e';
    ctx.fillRect(FIELD.x + (FIELD.w / bands) * i, FIELD.y, FIELD.w / bands + 1, FIELD.h);
  }
  ctx.fillStyle = 'rgba(255,255,210,0.07)';
  ctx.beginPath();
  ctx.ellipse(CENTRE.x, CENTRE.y, 430, 205, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPitchMarkings(ctx) {
  const { x, y, w, h } = FIELD;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(CENTRE.x, y);
  ctx.lineTo(CENTRE.x, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [0, 1]) {
    const gx = side ? x + w : x;
    const dir = side ? -1 : 1;
    ctx.strokeRect(side ? gx - 150 : gx, CENTRE.y - 150, 150, 300);
    ctx.strokeRect(side ? gx - 62 : gx, CENTRE.y - 82, 62, 164);
    const spotX = gx + dir * 104;
    ctx.beginPath();
    ctx.arc(spotX, CENTRE.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, CENTRE.y, 62, side ? Math.PI * 0.62 : -Math.PI * 0.38, side ? Math.PI * 1.38 : Math.PI * 0.38);
    ctx.stroke();
  }
  for (const [cx, cy, a0] of [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, Math.PI * 1.5]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, a0, a0 + Math.PI / 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - 20);
    ctx.stroke();
    ctx.fillStyle = '#ef476f';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 20);
    ctx.lineTo(cx + (cx < CENTRE.x ? 13 : -13), cy - 15);
    ctx.lineTo(cx, cy - 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 3;
  }
}

export function drawGoalWithNet(ctx, side) {
  const gx = side ? FIELD.x + FIELD.w : FIELD.x;
  const dir = side ? 1 : -1;
  const top = CENTRE.y - GOAL_HALF;
  const back = gx + dir * GOAL_DEPTH;
  ctx.fillStyle = 'rgba(240,248,255,0.20)';
  ctx.fillRect(Math.min(gx, back), top, GOAL_DEPTH, GOAL_HALF * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const nx = gx + dir * (GOAL_DEPTH / 5) * i;
    ctx.beginPath(); ctx.moveTo(nx, top); ctx.lineTo(nx, top + GOAL_HALF * 2); ctx.stroke();
  }
  for (let i = 1; i < 9; i++) {
    const ny = top + (GOAL_HALF * 2 / 9) * i;
    ctx.beginPath(); ctx.moveTo(gx, ny); ctx.lineTo(back, ny); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gx, top);
  ctx.lineTo(back, top);
  ctx.lineTo(back, top + GOAL_HALF * 2);
  ctx.lineTo(gx, top + GOAL_HALF * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (const py of [top, top + GOAL_HALF * 2]) {
    ctx.beginPath(); ctx.arc(gx, py, 5, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawFloodlightGlow(ctx) {
  for (const [lx, ly] of [[30, 40], [1250, 40], [30, 700], [1250, 700]]) {
    ctx.fillStyle = 'rgba(255,246,200,0.10)';
    ctx.beginPath(); ctx.arc(lx, ly, 150, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,200,0.12)';
    ctx.beginPath(); ctx.arc(lx, ly, 70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawGround(ctx, excitement, tick) {
  ctx.fillStyle = '#0a2e3d';
  ctx.fillRect(0, 0, 1280, 720);
  drawCrowdStands(ctx, excitement, tick);
  drawStripedPitch(ctx);
  drawPitchMarkings(ctx);
  drawGoalWithNet(ctx, 0);
  drawGoalWithNet(ctx, 1);
  drawFloodlightGlow(ctx);
}
