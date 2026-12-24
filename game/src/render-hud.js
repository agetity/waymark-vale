// HUD: title/district/coins/ink panel, the ink-only minimap with route,
// the task card, stamina, toasts, and map / journal / help / win overlays.
import { WORLD, DISTRICTS, LANDMARKS, TASKS, landmarkById, districtAt } from './world-data.js';
import { ROAD_SEGMENTS } from './terrain.js';
import { inkPercent } from './route-ink.js';
import { offeredTask, taskHeadline, journalProgress } from './tasks.js';

const TAU = Math.PI * 2;
function panel(g, x, y, w, h, r = 16) {
  g.fillStyle = 'rgba(18,26,20,0.84)';
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
  g.strokeStyle = 'rgba(232,200,90,0.75)'; g.lineWidth = 2.5; g.stroke();
}
function fitText(g, str, x, y, maxWidth, size, color) {
  let s = size;
  g.font = `800 ${s}px system-ui, sans-serif`;
  while (g.measureText(str).width > maxWidth && s > 13) { s -= 1; g.font = `800 ${s}px system-ui, sans-serif`; }
  g.fillStyle = color; g.textAlign = 'left'; g.fillText(str, x, y);
}
function text(g, str, x, y, size, color = '#f4f1e4', weight = 700, align = 'left') {
  g.font = `${weight} ${size}px system-ui, sans-serif`;
  g.fillStyle = color; g.textAlign = align; g.fillText(str, x, y);
}
const clockLabel = (phase) => phase < 0.2 ? 'Dawn' : phase < 0.62 ? 'Day' : phase < 0.82 ? 'Dusk — uninked roads fade' : 'Night';

// The chart only shows what you have inked, plus your planned route and target.
export function drawChart(g, game, x, y, w, h, big = false) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  g.save();
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.clip();
  for (const d of DISTRICTS) { g.fillStyle = d.ground; g.fillRect(x + d.x * sx, y + d.y * sy, d.w * sx, d.h * sy); }
  g.fillStyle = 'rgba(63,143,181,0.85)';
  g.beginPath(); g.ellipse(x + 2920 * sx, y + 2260 * sy, 270 * sx, 150 * sy, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(x + 40 * sx, y + 1920 * sy, 300 * sx, 360 * sy, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(63,143,181,0.9)'; g.lineWidth = big ? 13 : 6; g.lineCap = 'round';
  g.beginPath();
  [[2060, 0], [1920, 300], [1760, 650], [1830, 1000], [1690, 1350], [1760, 1700], [1610, 2050], [1520, 2400]]
    .forEach(([px, py], i) => (i ? g.lineTo(x + px * sx, y + py * sy) : g.moveTo(x + px * sx, y + py * sy)));
  g.stroke();
  for (const s of ROAD_SEGMENTS) { // inked roads only — the rule made visible
    if (!game.ink.inked.has(s.id)) continue;
    g.strokeStyle = '#f4b83c'; g.lineWidth = big ? 6 : 3.4;
    g.beginPath(); g.moveTo(x + s.ax * sx, y + s.ay * sy); g.lineTo(x + s.bx * sx, y + s.by * sy); g.stroke();
  }
  if (game.route) {
    g.strokeStyle = '#ffe14a'; g.lineWidth = big ? 6 : 3.6; g.setLineDash([big ? 14 : 8, big ? 10 : 6]);
    g.lineDashOffset = -game.time * 30;
    g.beginPath();
    game.route.points.forEach(([px, py], i) => (i ? g.lineTo(x + px * sx, y + py * sy) : g.moveTo(x + px * sx, y + py * sy)));
    g.stroke(); g.setLineDash([]);
    const [ex, ey] = game.route.points[game.route.points.length - 1];
    g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(x + ex * sx, y + ey * sy, big ? 11 : 6.5, 0, TAU); g.fill();
    g.strokeStyle = '#7a4a00'; g.lineWidth = 2.5; g.stroke();
  }
  for (const l of LANDMARKS) {
    const seen = game.discovered.has(l.id);
    g.fillStyle = seen ? '#fff6d8' : 'rgba(255,255,255,0.55)';
    g.beginPath(); g.arc(x + l.x * sx, y + l.y * sy, big ? 7 : 4.2, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(30,30,20,0.7)'; g.lineWidth = 1.6; g.stroke();
    if (big) text(g, l.name, x + l.x * sx + (l.x > 2620 ? -12 : 12), y + l.y * sy + 6, 19, '#1d2a1c', 700, l.x > 2620 ? 'right' : 'left');
  }
  for (const v of game.vehicles) {
    g.fillStyle = '#d84a3a';
    g.beginPath(); g.arc(x + v.x * sx, y + v.y * sy, big ? 8 : 5, 0, TAU); g.fill();
    if (big) text(g, v.name, x + v.x * sx + (v.x > 2620 ? -13 : 13), y + v.y * sy + 24, 18, '#7a1e12', 800, v.x > 2620 ? 'right' : 'left');
  }
  if (big) for (const d of DISTRICTS)
    text(g, d.name.toUpperCase(), x + (d.x + d.w / 2) * sx, y + (d.y + 120) * sy, 21, d.label, 800, 'center');
  const p = game.player;
  g.save(); g.translate(x + p.x * sx, y + p.y * sy); g.rotate(p.angle);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#14707a'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(big ? 17 : 11, 0); g.lineTo(big ? -12 : -8, big ? 10 : 6.5); g.lineTo(big ? -12 : -8, big ? -10 : -6.5); g.closePath();
  g.fill(); g.stroke(); g.restore();
  g.restore();
  g.strokeStyle = 'rgba(232,200,90,0.9)'; g.lineWidth = 3;
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.stroke();
}

export function drawHud(g, game) {
  const p = game.player, j = game.journal, prog = journalProgress(j);
  // Top-left: title, district, coins, ink.
  panel(g, 18, 16, 392, 118);
  text(g, 'WAYMARK VALE', 38, 52, 31, '#ffe9a8', 900);
  text(g, districtAt(p.x, p.y).name, 38, 82, 21, '#cfe8c8', 700);
  text(g, `Coins ${j.coins}   Ink ${inkPercent(game.ink)}%   Tasks ${prog.done}/24`, 38, 112, 20, '#f4f1e4', 800);
  text(g, clockLabel(game.dayPhase), 392, 82, 16, '#ffd97a', 700, 'right');
  // Stamina under the panel.
  g.fillStyle = 'rgba(18,26,20,0.7)'; g.beginPath(); g.roundRect(18, 142, 220, 14, 7); g.fill();
  g.fillStyle = p.stamina > 0.25 ? '#7ae8a8' : '#e86a5a';
  g.beginPath(); g.roundRect(20, 144, 216 * p.stamina, 10, 5); g.fill();
  text(g, 'stamina (Shift sprint)', 246, 155, 15, 'rgba(255,255,255,0.85)', 600);

  // Top-right minimap: inked roads + route only.
  panel(g, 1280 - 342, 16, 324, 268);
  text(g, 'MAP · inked roads + route', 1280 - 180, 46, 17, '#ffe9a8', 800, 'center');
  drawChart(g, game, 1280 - 330, 56, 300, 216);

  // Bottom-left task card.
  const active = j.active, offer = offeredTask(j);
  panel(g, 18, 720 - 128, 640, 110);
  if (active) {
    const phase = j.phase === 'pickup' ? `Pick up at ${landmarkById(active.from).name}` : `Go to ${landmarkById(active.to).name}`;
    fitText(g, taskHeadline(active), 38, 720 - 88, 600, 21, '#ffe14a');
    text(g, `${phase} · reward ${active.coins} coins · route ${game.route ? game.route.distance : '—'} paces`, 38, 720 - 54, 19, '#f4f1e4', 600);
    text(g, `Journal ${prog.done}/24 · win at ${prog.winAt} · landmarks ${game.discovered.size}/18 · districts ${game.districtsSeen.size}/6 · waystones ${game.waystones.size}/12`, 38, 720 - 26, 17, '#cfe8c8', 600);
  } else if (offer) {
    fitText(g, `Next: ${taskHeadline(offer)}`, 38, 720 - 88, 600, 20, '#ffe14a');
    text(g, `Press T (or E at ${landmarkById(offer.from).name}) to accept · reward ${offer.coins} coins`, 38, 720 - 54, 19, '#f4f1e4', 600);
    text(g, `Journal ${prog.done}/24 · landmarks ${game.discovered.size}/18 · districts ${game.districtsSeen.size}/6 · waystones ${game.waystones.size}/12`, 38, 720 - 26, 17, '#cfe8c8', 600);
  } else {
    text(g, 'All 24 tasks complete — the Vale is inked in gold.', 38, 720 - 80, 22, '#ffe14a', 800);
    text(g, `Coins ${j.coins} · ink ${inkPercent(game.ink)}% · free roam`, 38, 720 - 46, 19, '#f4f1e4', 600);
  }

  // Bottom-right controls.
  panel(g, 1280 - 342, 720 - 128, 324, 110);
  text(g, 'WASD move · Shift sprint · E ride', 1280 - 322, 720 - 92, 16.5, '#f4f1e4', 600);
  text(g, 'Click waypoint · T task · M map', 1280 - 322, 720 - 62, 16.5, '#f4f1e4', 600);
  text(g, 'J journal · H help · R respawn', 1280 - 322, 720 - 32, 16.5, '#f4f1e4', 600);
  if (p.vehicle) { panel(g, 470, 548, 340, 42, 21); text(g, `Riding: ${p.vehicle.name} (E to step off)`, 640, 576, 18, '#ffe9a8', 800, 'center'); }

  // Discovery banner + toast.
  if (game.banner && game.time < game.banner.until) {
    panel(g, 390, 26, 500, 86);
    text(g, game.banner.title, 640, 68, 32, '#ffe9a8', 900, 'center');
    text(g, game.banner.sub, 640, 98, 18, '#cfe8c8', 600, 'center');
  }
  if (game.toast && game.time < game.toast.until) {
    g.font = '700 20px system-ui, sans-serif';
    const w = Math.min(980, g.measureText(game.toast.text).width + 48);
    panel(g, 640 - w / 2, 150, w, 46, 23);
    text(g, game.toast.text, 640, 180, 20, '#fff6d8', 700, 'center');
  }
  if (game.paused) { panel(g, 490, 300, 300, 110); text(g, 'PAUSED', 640, 352, 38, '#ffe9a8', 900, 'center'); text(g, 'P to resume', 640, 386, 18, '#f4f1e4', 600, 'center'); }

  if (game.overlay === 'map') drawFullMap(g, game);
  if (game.overlay === 'journal') drawJournal(g, game);
  if (game.overlay === 'help') drawHelp(g, game);
  if (game.overlay === 'win') drawWin(g, game);
}

function dim(g) { g.fillStyle = 'rgba(10,16,12,0.55)'; g.fillRect(0, 0, 1280, 720); }

function drawFullMap(g, game) {
  dim(g); panel(g, 90, 40, 1100, 640);
  text(g, 'WAYMARK VALE — 6 districts · 18 landmarks · inked roads gold, route dashed', 640, 84, 25, '#ffe9a8', 900, 'center');
  drawChart(g, game, 140, 104, 1000, 520, true);
  text(g, `Ink ${inkPercent(game.ink)}% of all roads · uninked roads are not charted — travel them to ink them · M to close`, 640, 658, 19, '#cfe8c8', 700, 'center');
}

function drawJournal(g, game) {
  dim(g); panel(g, 240, 50, 800, 620);
  const j = game.journal;
  text(g, `TASK JOURNAL — ${j.completed.length} of 24 done · ${j.coins} coins`, 640, 102, 27, '#ffe9a8', 900, 'center');
  TASKS.forEach((t, i) => {
    const col = i < 12 ? 0 : 1, row = i % 12;
    const x = 290 + col * 390, y = 142 + row * 40;
    const done = j.completed.includes(i), current = j.active?.index === i || (!j.active && j.nextIndex === i);
    text(g, done ? '✓' : current ? '▶' : '·', x, y, 20, done ? '#7ae8a8' : '#ffe14a', 900);
    const label = t.kind === 'deliver'
      ? `${landmarkById(t.from).name} → ${landmarkById(t.to).name}`
      : `Discover ${landmarkById(t.to).name}`;
    text(g, label, x + 30, y, 17.5, done ? '#9ab89a' : current ? '#ffe14a' : '#e8e4d4', current ? 800 : 600);
  });
  text(g, `Landmarks ${game.discovered.size}/18 · districts ${game.districtsSeen.size}/6 · waystones ${game.waystones.size}/12 · ink ${inkPercent(game.ink)}% · J to close`, 640, 644, 18, '#cfe8c8', 700, 'center');
}

function drawHelp(g, game) {
  dim(g); panel(g, 290, 90, 700, 540);
  text(g, 'HOW TO PLAY WAYMARK VALE', 640, 146, 29, '#ffe9a8', 900, 'center');
  const lines = [
    'One rule: roads you travel ink themselves permanent',
    'and fast (gold, +50% speed). Uninked routes fade at',
    'dusk and never appear on your map — only ink + route.',
    '',
    'WASD / arrows — travel        Shift — sprint',
    'E — ride cart, skiff or glider; talk; accept task',
    'T — accept next task          Click — set waypoint',
    'M — full map    J — journal    R — respawn',
    'H — help        P — pause      N — mute',
    '',
    'Cross 6 districts, find 18 landmarks, finish 12 of',
    '24 tasks to restore the Vale. Light 12 waystones.',
  ];
  lines.forEach((line, i) => text(g, line, 640, 196 + i * 34, 21, '#f4f1e4', 600, 'center'));
}

function drawWin(g, game) {
  dim(g); panel(g, 300, 150, 680, 420);
  text(g, 'THE VALE IS RESTORED', 640, 232, 42, '#ffe14a', 900, 'center');
  text(g, `${game.journal.completed.length} tasks done · ${game.journal.coins} coins earned`, 640, 292, 24, '#f4f1e4', 700, 'center');
  text(g, `Roads inked ${inkPercent(game.ink)}% · landmarks ${game.discovered.size}/18`, 640, 336, 22, '#cfe8c8', 600, 'center');
  text(g, `Districts ${game.districtsSeen.size}/6 · waystones ${game.waystones.size}/12`, 640, 376, 22, '#cfe8c8', 600, 'center');
  text(g, 'The gold roads will remember every journey.', 640, 436, 21, '#ffe9a8', 600, 'center');
  text(g, 'Click or press P to keep roaming — 24 tasks await.', 640, 500, 19, '#f4f1e4', 600, 'center');
}
