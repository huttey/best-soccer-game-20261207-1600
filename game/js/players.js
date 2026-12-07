// The two island squads: formations, kits, names, and player drawing.
// Reef Rovers wear lagoon teal and attack right; Atoll Athletic wear coral.
import { FIELD, CENTRE } from './pitch.js';

export const HOME_KIT = { shirt: '#0e9594', trim: '#f4f1de', shorts: '#073b4c', socks: '#0e9594', name: 'REEF ROVERS', short: 'REEF' };
export const AWAY_KIT = { shirt: '#ef476f', trim: '#ffffff', shorts: '#5c164e', socks: '#ef476f', name: 'ATOLL ATHLETIC', short: 'ATOLL' };

// Formation slots as pitch fractions for a team attacking right.
const SLOTS = [
  { role: 'GK', fx: 0.035, fy: 0.50, name: 'Maa', num: 1 },
  { role: 'DF', fx: 0.20, fy: 0.26, name: 'Kuda', num: 4 },
  { role: 'DF', fx: 0.20, fy: 0.74, name: 'Thila', num: 5 },
  { role: 'MF', fx: 0.38, fy: 0.30, name: 'Fini', num: 8 },
  { role: 'MF', fx: 0.38, fy: 0.70, name: 'Raa', num: 10 },
  { role: 'FW', fx: 0.47, fy: 0.38, name: 'Nalu', num: 9 },
  { role: 'FW', fx: 0.47, fy: 0.62, name: 'Velu', num: 11 },
];
const AWAY_NAMES = ['Bodu', 'Fen', 'Koli', 'Iru', 'Aari', 'Sera', 'Dhon'];

export function homeSlot(slot) {
  return { x: FIELD.x + slot.fx * FIELD.w, y: FIELD.y + slot.fy * FIELD.h };
}
export function awaySlot(slot) {
  return { x: FIELD.x + (1 - slot.fx) * FIELD.w, y: FIELD.y + slot.fy * FIELD.h };
}

export function makeTeams() {
  const home = SLOTS.map((slot, i) => makePlayer(0, i, slot, slot.name, homeSlot(slot)));
  const away = SLOTS.map((slot, i) => makePlayer(1, i, slot, AWAY_NAMES[i], awaySlot(slot)));
  return [home, away];
}

function makePlayer(team, index, slot, name, at) {
  return {
    team, index, role: slot.role, name, num: slot.num,
    x: at.x, y: at.y, vx: 0, vy: 0, face: team ? Math.PI : 0,
    homeX: at.x, homeY: at.y, stamina: 1, stride: index * 1.7,
    celebrate: 0, dive: 0, lunge: 0, goals: 0,
  };
}

export function resetKickoffPositions(teams, kickingTeam) {
  teams.forEach((squad, team) => {
    squad.forEach((p, i) => {
      const at = team ? awaySlot(SLOTS[i]) : homeSlot(SLOTS[i]);
      p.x = at.x; p.y = at.y; p.vx = 0; p.vy = 0;
      p.face = team ? Math.PI : 0;
      p.celebrate = 0; p.dive = 0; p.lunge = 0;
    });
  });
  const taker = teams[kickingTeam][5];
  taker.x = CENTRE.x + (kickingTeam ? 26 : -26);
  taker.y = CENTRE.y;
  return taker;
}

export function drawPlayerShadow(ctx, p) {
  ctx.fillStyle = 'rgba(0,30,15,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x + 4, p.y + 15, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlayer(ctx, p, isControlled, hasBall, tick) {
  const kit = p.team ? AWAY_KIT : HOME_KIT;
  const speed = Math.hypot(p.vx, p.vy);
  const bob = speed > 12 ? Math.sin(tick * 0.55 + p.stride * 4) * 1.8 : 0;
  const jump = p.celebrate > 0 ? Math.abs(Math.sin(tick * 0.3 + p.stride)) * 9 : 0;
  const y = p.y + bob - jump;
  drawPlayerShadow(ctx, p);
  if (isControlled) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 14, 21, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(p.x - 7, y - 40);
    ctx.lineTo(p.x + 7, y - 40);
    ctx.lineTo(p.x, y - 30);
    ctx.closePath();
    ctx.fill();
  }
  if (hasBall) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 14, 17, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const lean = p.dive > 0 ? (p.vy >= 0 ? 0.9 : -0.9) : Math.max(-0.25, Math.min(0.25, p.vy * 0.0012));
  ctx.save();
  ctx.translate(p.x, y);
  ctx.rotate(lean);
  // legs with stride swing
  const swing = speed > 12 ? Math.sin(tick * 0.55 + p.stride * 4) * 8 : 3;
  ctx.strokeStyle = kit.socks;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 8); ctx.lineTo(-4 + swing * 0.5, 17);
  ctx.moveTo(4, 8); ctx.lineTo(4 - swing * 0.5, 17);
  ctx.stroke();
  // shorts, shirt, trim sash
  ctx.fillStyle = kit.shorts;
  roundRect(ctx, -10, 2, 20, 10, 4); ctx.fill();
  ctx.fillStyle = kit.shirt;
  roundRect(ctx, -12, -14, 24, 19, 7); ctx.fill();
  ctx.fillStyle = kit.trim;
  ctx.fillRect(-12, -4, 24, 4);
  // arms: up when celebrating, stretched when diving
  ctx.strokeStyle = kit.shirt;
  ctx.lineWidth = 5;
  const armY = p.celebrate > 0 ? -26 : p.dive > 0 ? -20 : 2;
  ctx.beginPath();
  ctx.moveTo(-11, -10); ctx.lineTo(-18, armY);
  ctx.moveTo(11, -10); ctx.lineTo(18, armY);
  ctx.stroke();
  // head + number
  ctx.fillStyle = '#8d5a3b';
  ctx.beginPath(); ctx.arc(0, -20, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath(); ctx.arc(0, -22.5, 7.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(p.num), 0, -5);
  ctx.restore();
  if (isControlled || hasBall) {
    ctx.fillStyle = 'rgba(3,20,28,0.72)';
    const label = p.name.toUpperCase();
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(label).width + 12;
    roundRect(ctx, p.x - w / 2, y - 58, w, 16, 8); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(label, p.x, y - 46);
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
