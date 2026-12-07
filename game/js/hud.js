// Broadcast HUD: scoreboard with clock, possession / shots / chance-quality
// panels, momentum bar, stamina, commentary ticker, banners, full-time table.
import { HOME_KIT, AWAY_KIT, roundRect } from './players.js';
import { latestLine } from './commentary.js';

export function formatMatchClock(elapsedSeconds) {
  const minute = Math.min(90, Math.floor(elapsedSeconds));
  const second = Math.floor((elapsedSeconds - Math.floor(elapsedSeconds)) * 60);
  return String(minute).padStart(2, '0') + ':' + String(second).padStart(2, '0');
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(4,26,36,' + (alpha || 0.86) + ')';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawScoreboard(ctx, G) {
  panel(ctx, 330, 8, 620, 54);
  ctx.textAlign = 'center';
  ctx.fillStyle = HOME_KIT.shirt;
  roundRect(ctx, 352, 20, 30, 30, 6); ctx.fill();
  ctx.fillStyle = AWAY_KIT.shirt;
  roundRect(ctx, 898, 20, 30, 30, 6); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(HOME_KIT.short, 452, 44);
  ctx.fillText(AWAY_KIT.short, 828, 44);
  ctx.font = '900 36px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(G.score[0] + ' – ' + G.score[1], 640, 52);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(formatMatchClock(G.clock) + '  ·  ' + (G.half === 1 ? '1ST HALF' : '2ND HALF'), 640, 24);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LAGOON LEAGUE', 18, 32);
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.fillText('Reef Rovers (you, teal) attack right · 2 × 45s halves', 18, 52);
}

export function drawStatPanels(ctx, G) {
  const possTotal = Math.max(1, G.stats.poss[0] + G.stats.poss[1]);
  const possHome = Math.round((G.stats.poss[0] / possTotal) * 100);
  panel(ctx, 968, 8, 296, 54);
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('POSSESSION', 982, 25);
  ctx.fillText('SHOTS  ' + G.stats.shots[0] + ' – ' + G.stats.shots[1], 1096, 25);
  ctx.fillText('xG  ' + G.stats.xg[0].toFixed(2) + ' – ' + G.stats.xg[1].toFixed(2), 1180, 25);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 982, 34, 268, 12, 6); ctx.fill();
  ctx.fillStyle = HOME_KIT.shirt;
  roundRect(ctx, 982, 34, Math.max(14, 268 * possHome / 100), 12, 6); ctx.fill();
  ctx.fillStyle = AWAY_KIT.shirt;
  const awayW = Math.max(14, 268 * (100 - possHome) / 100);
  roundRect(ctx, 982 + 268 - awayW, 34, awayW, 12, 6); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(possHome + '%', 988, 44);
  ctx.textAlign = 'right';
  ctx.fillText((100 - possHome) + '%', 1244, 44);
  // momentum bar riding over the top stand, clear of the pitch
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(4,26,36,0.85)';
  roundRect(ctx, 470, 70, 340, 20, 10); ctx.fill();
  const mid = 660;
  const swing = Math.max(-1, Math.min(1, G.momentum)) * 128;
  ctx.fillStyle = swing >= 0 ? HOME_KIT.shirt : AWAY_KIT.shirt;
  roundRect(ctx, swing >= 0 ? mid : mid + swing, 75, Math.abs(swing), 10, 5); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mid - 1, 72, 2, 16);
  ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('MOMENTUM', 482, 84);
}

export function drawBottomStrip(ctx, G) {
  panel(ctx, 10, 670, 1260, 42, 0.92);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('🎙 ' + latestLine(G.commentary), 24, 690);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WASD move · mouse aim · tap click/Space pass · hold = charged shot · Shift sprint · Q/E switch · F tackle', 24, 706);
  // stamina of the controlled player
  const p = G.controlled;
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText((p ? p.name.toUpperCase() : '') + ' STAMINA', 1256, 686);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 1056, 692, 200, 11, 6); ctx.fill();
  const stam = p ? p.stamina : 1;
  ctx.fillStyle = stam > 0.3 ? '#06d6a0' : '#ef476f';
  roundRect(ctx, 1056, 692, Math.max(8, 200 * stam), 11, 6); ctx.fill();
}

export function drawDecisionReadout(ctx, G) {
  panel(ctx, 10, 116, 470, 30, 0.78);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(G.decision, 22, 136);
  ctx.fillStyle = 'rgba(255,209,102,0.95)';
  ctx.font = 'italic bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Shape the move: switch play, stretch the press, through-ball beats the line', 1272, 136);
}

export function drawChargeMeter(ctx, G) {
  if (!G.charge) return;
  const p = G.ball.owner;
  if (!p) return;
  ctx.fillStyle = 'rgba(4,26,36,0.8)';
  roundRect(ctx, p.x - 42, p.y - 78, 84, 13, 7); ctx.fill();
  const grad = ctx.createLinearGradient(p.x - 42, 0, p.x + 42, 0);
  grad.addColorStop(0, '#06d6a0');
  grad.addColorStop(0.7, '#ffd166');
  grad.addColorStop(1, '#ef476f');
  ctx.fillStyle = grad;
  roundRect(ctx, p.x - 40, p.y - 76, 80 * G.charge, 9, 5); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHOT POWER', p.x, p.y - 84);
}

export function drawBigBanner(ctx, title, subtitle, colour) {
  ctx.fillStyle = 'rgba(3,20,28,0.45)';
  ctx.fillRect(0, 250, 1280, 190);
  ctx.textAlign = 'center';
  ctx.font = '900 104px "Segoe UI", system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(3,20,28,0.85)';
  ctx.strokeText(title, 640, 360);
  ctx.fillStyle = colour || '#ffd166';
  ctx.fillText(title, 640, 360);
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(subtitle, 640, 408);
}

export function drawConfetti(ctx, pieces) {
  for (const c of pieces) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.colour;
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
}

export function drawKickoffOverlay(ctx, G) {
  panel(ctx, 340, 150, 600, 118, 0.90);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 46px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LAGOON LEAGUE', 640, 202);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('REEF ROVERS  vs  ATOLL ATHLETIC', 640, 232);
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('Click or press Space to kick off · WASD move · mouse aim · hold for a charged shot', 640, 256);
}

export function drawFullTimeOverlay(ctx, G) {
  ctx.fillStyle = 'rgba(3,20,28,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 330, 128, 620, 430, 0.95);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FULL-TIME', 640, 192);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('REEF  ' + G.score[0] + ' – ' + G.score[1] + '  ATOLL', 640, 246);
  const possTotal = Math.max(1, G.stats.poss[0] + G.stats.poss[1]);
  const possHome = Math.round((G.stats.poss[0] / possTotal) * 100);
  const rows = [
    ['Possession', possHome + '%', (100 - possHome) + '%'],
    ['Shots', G.stats.shots[0], G.stats.shots[1]],
    ['Passes', G.stats.passes[0], G.stats.passes[1]],
    ['Chance quality (xG)', G.stats.xg[0].toFixed(2), G.stats.xg[1].toFixed(2)],
    ['Tackles won', G.stats.tackles[0], G.stats.tackles[1]],
  ];
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  rows.forEach((row, i) => {
    const y = 298 + i * 38;
    ctx.fillStyle = HOME_KIT.shirt;
    ctx.textAlign = 'right';
    ctx.fillText(String(row[1]), 520, y);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.textAlign = 'center';
    ctx.font = '17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(row[0], 640, y);
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = AWAY_KIT.shirt;
    ctx.textAlign = 'left';
    ctx.fillText(String(row[2]), 760, y);
  });
  const scorers = G.teams.flat().filter((p) => p.goals > 0)
    .sort((a, b) => b.goals - a.goals)
    .map((p) => p.name + ' ×' + p.goals).join('   ');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(scorers ? 'Scorers: ' + scorers : 'A goalless lagoon stalemate', 640, 506);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press R or click to play again', 640, 540);
}
