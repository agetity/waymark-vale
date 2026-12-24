// Drawing the Vale: pre-rendered terrain, inked gold roads, landmarks with
// name pills, the traveller, 3 vehicles, villagers, dusk light and fog.
import { WORLD, DISTRICTS, LANDMARKS, RIVER, CHANNEL, LAKES, WAYSTONES } from './world-data.js';
import { DECOR, BRIDGES, ROAD_SEGMENTS, makeRng } from './terrain.js';
import { uninkedRoadAlpha } from './route-ink.js';

const TAU = Math.PI * 2;
let terrainCanvas = null;

function buildTerrainCanvas() {
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const g = c.getContext('2d');
  const rng = makeRng(WORLD.seed ^ 0x77aa);
  for (const d of DISTRICTS) {
    g.fillStyle = d.ground; g.fillRect(d.x, d.y, d.w, d.h);
    for (let i = 0; i < 260; i++) { // mottled ground patches
      g.fillStyle = rng() < 0.5 ? d.ground2 : d.accent;
      g.globalAlpha = 0.10 + rng() * 0.14;
      g.beginPath();
      g.ellipse(d.x + rng() * d.w, d.y + rng() * d.h, 40 + rng() * 150, 26 + rng() * 90, rng() * 3, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  // Farm field stripes and mesa strata give districts a readable pattern.
  g.globalAlpha = 0.10; g.fillStyle = '#e8d27a';
  for (let x = 1180; x < 2120; x += 92) g.fillRect(x, 1180, 40, 1190);
  g.fillStyle = '#8a4f24';
  for (let y = 60; y < 1230; y += 86) g.fillRect(2260, y, 930, 22);
  g.globalAlpha = 1;
  // Water: banks first, then the river, channel, lakes and bay.
  const waterPath = (line, width, color) => {
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  };
  waterPath(RIVER, 124, '#a8c8b8'); waterPath(RIVER, 104, '#3f8fb5'); waterPath(RIVER, 74, '#57a8cc');
  waterPath(CHANNEL, 96, '#a8c8b8'); waterPath(CHANNEL, 78, '#3f8fb5'); waterPath(CHANNEL, 52, '#57a8cc');
  for (const l of LAKES) {
    g.fillStyle = '#a8c8b8'; g.beginPath(); g.ellipse(l.x, l.y, l.rx + 14, l.ry + 14, 0, 0, TAU); g.fill();
    g.fillStyle = '#3f8fb5'; g.beginPath(); g.ellipse(l.x, l.y, l.rx, l.ry, 0, 0, TAU); g.fill();
    g.fillStyle = '#57a8cc'; g.beginPath(); g.ellipse(l.x - 20, l.y - 14, l.rx * 0.72, l.ry * 0.68, 0, 0, TAU); g.fill();
  }
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3;
  for (let i = 0; i < 130; i++) { // sparkle strokes on the water
    const l = LAKES[Math.floor(rng() * LAKES.length)];
    const x = l.x + (rng() - 0.5) * l.rx * 1.5, y = l.y + (rng() - 0.5) * l.ry * 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16 + rng() * 26, y); g.stroke();
  }
  // Bridges where roads cross water.
  for (const b of BRIDGES) {
    g.save(); g.translate(b.x, b.y); g.rotate(b.angle);
    g.fillStyle = '#7a5230'; g.fillRect(-72, -26, 144, 52);
    g.fillStyle = '#96683e';
    for (let x = -68; x < 70; x += 17) g.fillRect(x, -24, 12, 48);
    g.fillStyle = '#5e3d22'; g.fillRect(-72, -30, 144, 7); g.fillRect(-72, 23, 144, 7);
    g.restore();
  }
  // District name painted on the land itself, like a traveller's chart.
  g.textAlign = 'center';
  for (const d of DISTRICTS) {
    g.font = '700 44px Georgia, serif'; g.fillStyle = d.label; g.globalAlpha = 0.34;
    g.fillText(d.name.toUpperCase(), d.x + d.w / 2, d.y + 74);
    g.globalAlpha = 1;
  }
  return c;
}

function drawDecor(g, item, time) {
  const { kind, x, y, s, v } = item;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (kind === 'pine' || kind === 'snowpine') {
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(6, 4, 20, 8, 0, 0, TAU); g.fill();
    g.fillStyle = '#5e4028'; g.fillRect(-3, -6, 6, 14);
    const greens = kind === 'pine' ? ['#234d2e', '#2c5f3a', '#38754a'] : ['#3a5f57', '#4a7568', '#e8f2f6'];
    greens.forEach((col, i) => {
      g.fillStyle = col; g.beginPath();
      g.moveTo(0, -58 + i * 17); g.lineTo(24 - i * 5, -12 + i * 13); g.lineTo(-24 + i * 5, -12 + i * 13);
      g.closePath(); g.fill();
    });
  } else if (kind === 'rock' || kind === 'mesa' || kind === 'ice') {
    g.fillStyle = kind === 'ice' ? '#cfe8f4' : kind === 'mesa' ? '#b06a34' : '#7d7d84';
    g.beginPath(); g.moveTo(-22, 8); g.lineTo(-12, -16 - v * 12); g.lineTo(10, -22 - v * 10); g.lineTo(24, 8); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(-12, -16 - v * 12); g.lineTo(10, -22 - v * 10); g.lineTo(4, 2); g.closePath(); g.fill();
  } else if (kind === 'cactus') {
    g.fillStyle = '#3f7a4a';
    g.fillRect(-5, -38, 10, 44); g.fillRect(-16, -26, 8, 16); g.fillRect(9, -32, 8, 20);
    g.fillStyle = '#e86a8a'; g.beginPath(); g.arc(0, -40, 4, 0, TAU); g.fill();
  } else if (kind === 'cottage') {
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.beginPath(); g.ellipse(4, 16, 34, 10, 0, 0, TAU); g.fill();
    g.fillStyle = ['#f0e2c8', '#e8d8b8', '#dfe8ee'][Math.floor(v * 3)]; g.fillRect(-26, -14, 52, 32);
    g.fillStyle = ['#b5522e', '#2b6b7a', '#8a4a6b'][Math.floor(v * 3)];
    g.beginPath(); g.moveTo(-32, -14); g.lineTo(0, -38); g.lineTo(32, -14); g.closePath(); g.fill();
    g.fillStyle = '#5e4028'; g.fillRect(-6, -2, 12, 20);
    g.fillStyle = '#ffd97a'; g.fillRect(-20, -8, 9, 9); g.fillRect(12, -8, 9, 9);
  } else if (kind === 'crop' || kind === 'hay' || kind === 'fence') {
    g.strokeStyle = kind === 'fence' ? '#8a6a42' : '#d8b84a'; g.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 9, 8); g.lineTo(i * 9 + (v - 0.5) * 6, -14); g.stroke(); }
    if (kind === 'hay') { g.fillStyle = '#e0c05e'; g.beginPath(); g.ellipse(0, 2, 17, 12, 0, 0, TAU); g.fill(); }
  } else if (kind === 'apple' || kind === 'willow') {
    g.fillStyle = '#5e4028'; g.fillRect(-4, -8, 8, 18);
    g.fillStyle = kind === 'apple' ? '#4a8a3c' : '#6a9a72';
    g.beginPath(); g.arc(0, -30, 26, 0, TAU); g.arc(-18, -18, 17, 0, TAU); g.arc(18, -18, 17, 0, TAU); g.fill();
    if (kind === 'apple') { g.fillStyle = '#d83a3a'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(Math.cos(i * 2.4) * 18, -30 + Math.sin(i * 2.4) * 15, 3.4, 0, TAU); g.fill(); } }
  } else if (kind === 'reed') {
    g.strokeStyle = '#4a7a52'; g.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      const sway = Math.sin(time * 1.4 + x * 0.05 + i) * 3;
      g.beginPath(); g.moveTo(i * 6, 8); g.quadraticCurveTo(i * 6 + sway, -12, i * 7 + sway * 2, -30 - Math.abs(i) * -3); g.stroke();
    }
  } else if (kind === 'lamp') {
    g.fillStyle = '#3a3a42'; g.fillRect(-2, -34, 4, 40);
    g.fillStyle = '#ffd97a'; g.beginPath(); g.arc(0, -38, 7, 0, TAU); g.fill();
  } else if (kind === 'crate') {
    g.fillStyle = '#a97a48'; g.fillRect(-14, -14, 28, 24);
    g.strokeStyle = '#7a5230'; g.lineWidth = 3; g.strokeRect(-14, -14, 28, 24);
    g.beginPath(); g.moveTo(-14, -14); g.lineTo(14, 10); g.moveTo(14, -14); g.lineTo(-14, 10); g.stroke();
  } else if (kind === 'bones') {
    g.strokeStyle = '#efe6d4'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-18, 4); g.quadraticCurveTo(0, -18, 20, 2); g.stroke();
  } else { // stump
    g.fillStyle = '#8a6a42'; g.beginPath(); g.ellipse(0, 0, 14, 9, 0, 0, TAU); g.fill();
    g.fillStyle = '#c8a878'; g.beginPath(); g.ellipse(0, -3, 12, 7, 0, 0, TAU); g.fill();
  }
  g.restore();
}

// Each landmark gets its own silhouette so it pulls you forward from afar.
function drawLandmark(g, l, time, discovered) {
  const { x, y, kind } = l;
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,0.20)'; g.beginPath(); g.ellipse(8, 14, 46, 15, 0, 0, TAU); g.fill();
  const wall = '#f2e6cc', roof = '#b5522e', wood = '#7a5230', stone = '#9a948a';
  if (kind === 'tower' || kind === 'lighthouse') {
    g.fillStyle = kind === 'lighthouse' ? '#f4f0e6' : stone;
    g.beginPath(); g.moveTo(-20, 16); g.lineTo(-13, -86); g.lineTo(13, -86); g.lineTo(20, 16); g.closePath(); g.fill();
    if (kind === 'lighthouse') { g.fillStyle = '#c43a3a'; g.fillRect(-16, -62, 32, 15); g.fillRect(-18, -32, 36, 15); }
    g.fillStyle = '#ffd97a'; g.fillRect(-9, -102, 18, 17);
    g.fillStyle = roof; g.beginPath(); g.moveTo(-17, -102); g.lineTo(0, -124); g.lineTo(17, -102); g.closePath(); g.fill();
    const glow = 0.16 + 0.08 * Math.sin(time * 2);
    g.fillStyle = `rgba(255,217,122,${glow})`; g.beginPath(); g.arc(0, -94, 52, 0, TAU); g.fill();
  } else if (kind === 'mill') {
    g.fillStyle = wall; g.beginPath(); g.moveTo(-24, 18); g.lineTo(-15, -64); g.lineTo(15, -64); g.lineTo(24, 18); g.closePath(); g.fill();
    g.fillStyle = roof; g.beginPath(); g.moveTo(-20, -64); g.lineTo(0, -86); g.lineTo(20, -64); g.closePath(); g.fill();
    g.save(); g.translate(0, -58); g.rotate(time * 0.55);
    g.strokeStyle = '#efe6d4'; g.lineWidth = 7; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -52); g.stroke(); }
    g.restore();
    g.fillStyle = wood; g.fillRect(-8, -6, 16, 24);
  } else if (kind === 'chapel' || kind === 'hall' || kind === 'farm' || kind === 'quay') {
    g.fillStyle = wall; g.fillRect(-40, -34, 80, 52);
    g.fillStyle = kind === 'chapel' ? '#5a7a94' : roof;
    g.beginPath(); g.moveTo(-48, -34); g.lineTo(0, -72); g.lineTo(48, -34); g.closePath(); g.fill();
    if (kind === 'chapel') { g.fillStyle = '#e8c85a'; g.fillRect(-3, -96, 6, 26); g.fillRect(-10, -88, 20, 6); }
    g.fillStyle = wood; g.fillRect(-9, -12, 18, 30);
    g.fillStyle = '#ffd97a'; g.fillRect(-30, -24, 13, 15); g.fillRect(18, -24, 13, 15);
    if (kind === 'quay') { g.fillStyle = wood; g.fillRect(-58, 18, 116, 10); for (let i = -50; i <= 50; i += 25) g.fillRect(i, 18, 7, 26); }
  } else if (kind === 'shrine' || kind === 'gate' || kind === 'arch') {
    g.fillStyle = kind === 'arch' ? '#6a8a7d' : stone;
    g.fillRect(-38, -58, 15, 76); g.fillRect(23, -58, 15, 76); g.fillRect(-46, -76, 92, 17);
    g.fillStyle = kind === 'shrine' ? '#4a7a4a' : '#8a8478'; g.fillRect(-52, -88, 104, 13);
    g.fillStyle = '#ffd97a'; g.beginPath(); g.arc(0, -34, 8 + Math.sin(time * 3) * 1.5, 0, TAU); g.fill();
  } else if (kind === 'camp' || kind === 'yard' || kind === 'roost') {
    for (const dx of [-34, 26]) {
      g.fillStyle = kind === 'yard' ? '#e8dcc0' : '#c46a3a';
      g.beginPath(); g.moveTo(dx - 26, 16); g.lineTo(dx, -34); g.lineTo(dx + 26, 16); g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(dx - 8, 16); g.lineTo(dx, -12); g.lineTo(dx + 8, 16); g.closePath(); g.fill();
    }
    g.fillStyle = '#ff9a3c'; g.beginPath(); g.arc(0, 6, 9 + Math.sin(time * 9) * 2, 0, TAU); g.fill();
    g.fillStyle = '#ffd97a'; g.beginPath(); g.arc(0, 4, 5, 0, TAU); g.fill();
  } else if (kind === 'ruin') {
    g.fillStyle = '#c8a878';
    g.fillRect(-42, -52, 16, 70); g.fillRect(26, -70, 16, 88); g.fillRect(-42, -70, 58, 14);
    g.fillRect(-8, -30, 14, 48); g.fillRect(-50, 8, 100, 12);
    g.fillStyle = '#a97a48'; g.fillRect(26, -84, 16, 14);
  } else if (kind === 'cairn' || kind === 'well') {
    g.fillStyle = stone;
    [[0, 8, 34], [0, -12, 26], [0, -30, 18], [0, -46, 11]].forEach(([cx, cy, r]) => { g.beginPath(); g.ellipse(cx, cy, r, r * 0.62, 0, 0, TAU); g.fill(); });
    g.fillStyle = kind === 'cairn' ? '#7ae8c8' : '#57a8cc';
    g.beginPath(); g.arc(0, -58, 7 + Math.sin(time * 2.4) * 1.6, 0, TAU); g.fill();
  } else if (kind === 'orchard') {
    for (const [dx, dy] of [[-38, 0], [0, -16], [38, 0], [-18, 16], [20, 16]]) {
      g.fillStyle = '#5e4028'; g.fillRect(dx - 3, dy - 6, 6, 20);
      g.fillStyle = '#4a8a3c'; g.beginPath(); g.arc(dx, dy - 26, 24, 0, TAU); g.fill();
      g.fillStyle = '#d83a3a';
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(dx + Math.cos(i * 2.5 + dx) * 15, dy - 26 + Math.sin(i * 2.5) * 13, 3.6, 0, TAU); g.fill(); }
    }
    g.fillStyle = '#e8c85a'; g.beginPath(); g.arc(0, -78, 11, 0, TAU); g.fill(); g.fillRect(-3, -94, 6, 8);
  } else if (kind === 'pier') {
    g.fillStyle = wood; g.fillRect(-14, -6, 28, 96);
    for (let y2 = 0; y2 < 92; y2 += 16) { g.fillStyle = '#96683e'; g.fillRect(-16, y2, 32, 11); }
    for (const dy of [8, 44, 80]) {
      g.fillStyle = '#3a3a42'; g.fillRect(12, dy - 30, 4, 34);
      g.fillStyle = '#ffd97a'; g.beginPath(); g.arc(14, dy - 34, 7, 0, TAU); g.fill();
    }
    g.fillStyle = wall; g.fillRect(-44, -44, 62, 40);
    g.fillStyle = '#2b6b7a'; g.beginPath(); g.moveTo(-50, -44); g.lineTo(-13, -72); g.lineTo(24, -44); g.closePath(); g.fill();
  }
  g.restore();
  // Name pill — readable at judge-sheet size, gold once discovered.
  g.font = '700 19px system-ui, sans-serif';
  const w = g.measureText(l.name).width + 22;
  g.fillStyle = discovered ? 'rgba(46,32,10,0.82)' : 'rgba(20,26,22,0.72)';
  g.beginPath(); g.roundRect(x - w / 2, y - 152, w, 30, 15); g.fill();
  g.strokeStyle = discovered ? '#e8c85a' : 'rgba(255,255,255,0.4)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = discovered ? '#ffe9a8' : '#f2f2ea'; g.textAlign = 'center';
  g.fillText(l.name, x, y - 130);
}

export function drawTraveller(g, x, y, angle, walkPhase, moving, scale = 1) {
  g.save(); g.translate(x, y); g.scale(scale, scale);
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(0, 16, 17, 7, 0, 0, TAU); g.fill();
  const step = moving ? Math.sin(walkPhase) * 9 : 0;
  g.strokeStyle = '#3a3a5e'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 2); g.lineTo(-6 + step, 17); g.moveTo(0, 2); g.lineTo(6 - step, 17); g.stroke();
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 2.5 : Math.sin(walkPhase) * 0.8;
  g.fillStyle = '#14707a'; // teal travelling cloak
  g.beginPath(); g.moveTo(-13, 10 - bob); g.quadraticCurveTo(-15, -16 - bob, 0, -20 - bob);
  g.quadraticCurveTo(15, -16 - bob, 13, 10 - bob); g.quadraticCurveTo(0, 16 - bob, -13, 10 - bob); g.fill();
  g.fillStyle = '#0e5560'; g.fillRect(-13, -2 - bob, 26, 5);
  g.fillStyle = '#e8c85a'; g.fillRect(-3, -2 - bob, 7, 5); // belt buckle
  g.fillStyle = '#a97a48'; g.fillRect(9, -8 - bob, 11, 13); // satchel
  g.fillStyle = '#f2c89b'; g.beginPath(); g.arc(0, -27 - bob, 10.5, 0, TAU); g.fill(); // face
  g.fillStyle = '#0e5560'; // hood
  g.beginPath(); g.arc(0, -29 - bob, 12.5, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  g.fillRect(-12.5, -31 - bob, 5, 12); g.fillRect(7.5, -31 - bob, 5, 12);
  g.fillStyle = '#d84a3a'; g.fillRect(-8, -18 - bob, 16, 6); // red scarf
  const sway = Math.sin(walkPhase * 0.9) * 3;
  g.fillStyle = '#b53a2e'; g.beginPath();
  g.moveTo(6, -14 - bob); g.lineTo(20 + sway, -6 - bob); g.lineTo(8, -4 - bob); g.closePath(); g.fill();
  g.fillStyle = '#2b2b33';
  const look = Math.cos(angle) * 2.5;
  g.beginPath(); g.arc(-3.5 + look, -27 - bob, 1.7, 0, TAU); g.arc(3.5 + look, -27 - bob, 1.7, 0, TAU); g.fill();
  g.restore();
}

function drawVehicle(g, v, time) {
  g.save(); g.translate(v.x, v.y);
  if (v.kind === 'glider') {
    const alt = v.altitude, lift = alt * 64;
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(10, 18, 44 - alt * 12, 13, 0, 0, TAU); g.fill();
    g.translate(0, -lift);
    g.rotate(Math.sin(time * 1.7) * 0.05);
    g.scale(1.45, 1.45);
    g.fillStyle = '#d84a3a';
    g.beginPath(); g.moveTo(-58, 6); g.quadraticCurveTo(0, -26, 58, 6); g.quadraticCurveTo(0, -6, -58, 6); g.fill();
    g.fillStyle = '#f2e6cc';
    g.beginPath(); g.moveTo(-40, 2); g.quadraticCurveTo(0, -18, 40, 2); g.quadraticCurveTo(0, -4, -40, 2); g.fill();
    g.strokeStyle = '#5e4028'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-30, 0); g.lineTo(-8, 22); g.moveTo(30, 0); g.lineTo(8, 22); g.moveTo(0, -8); g.lineTo(0, 22); g.stroke();
    g.fillStyle = '#7a5230'; g.fillRect(-13, 20, 26, 9);
  } else if (v.kind === 'cart') {
    g.rotate(v.angle + Math.PI / 2);
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(4, 8, 30, 38, 0, 0, TAU); g.fill();
    g.fillStyle = '#8a5a34'; g.fillRect(-24, -34, 48, 62);
    g.fillStyle = '#a97a48'; g.fillRect(-20, -30, 40, 54);
    g.fillStyle = '#e8dcc0'; g.beginPath(); g.ellipse(0, -6, 19, 26, 0, 0, TAU); g.fill(); // canvas cover
    g.strokeStyle = '#c8b088'; g.lineWidth = 3;
    for (const yy of [-22, -6, 10]) { g.beginPath(); g.moveTo(-18, yy); g.quadraticCurveTo(0, yy + 7, 18, yy); g.stroke(); }
    for (const [wx, wy] of [[-27, 18], [27, 18], [-27, -24], [27, -24]]) {
      g.fillStyle = '#4a3420'; g.beginPath(); g.arc(wx, wy, 10, 0, TAU); g.fill();
      g.fillStyle = '#c8a878'; g.beginPath(); g.arc(wx, wy, 4, 0, TAU); g.fill();
    }
    g.strokeStyle = '#7a5230'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-12, -34); g.lineTo(-16, -56); g.moveTo(12, -34); g.lineTo(16, -56); g.stroke();
  } else { // skiff
    g.rotate(v.angle + Math.PI / 2);
    const bob = Math.sin(time * 2.2) * 2;
    g.translate(0, bob);
    g.fillStyle = 'rgba(20,60,80,0.35)'; g.beginPath(); g.ellipse(0, 6, 24, 44, 0, 0, TAU); g.fill();
    g.fillStyle = '#7a4a2e';
    g.beginPath(); g.moveTo(0, -46); g.quadraticCurveTo(22, -18, 18, 30); g.lineTo(-18, 30); g.quadraticCurveTo(-22, -18, 0, -46); g.fill();
    g.fillStyle = '#a97a48';
    g.beginPath(); g.moveTo(0, -38); g.quadraticCurveTo(16, -14, 13, 24); g.lineTo(-13, 24); g.quadraticCurveTo(-16, -14, 0, -38); g.fill();
    g.fillStyle = '#f2e6cc';
    g.beginPath(); g.moveTo(0, -34); g.lineTo(0, 6); g.lineTo(20, 4); g.closePath(); g.fill(); // sail
    g.strokeStyle = '#5e4028'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(0, -38); g.lineTo(0, 12); g.stroke();
    g.fillStyle = '#d84a3a'; g.beginPath(); g.moveTo(0, -38); g.lineTo(13, -33); g.lineTo(0, -28); g.closePath(); g.fill();
  }
  g.restore();
  // Name tag so the vehicle reads at a glance.
  g.font = '700 16px system-ui, sans-serif';
  const w = g.measureText(v.name).width + 18;
  g.fillStyle = 'rgba(20,26,22,0.75)';
  g.beginPath(); g.roundRect(v.x - w / 2, v.y + 46 - v.altitude * 64, w, 25, 12); g.fill();
  g.fillStyle = '#ffe9a8'; g.textAlign = 'center';
  g.fillText(v.name, v.x, v.y + 64 - v.altitude * 64);
}

export function drawWorld(ctx, game) {
  if (!terrainCanvas) terrainCanvas = buildTerrainCanvas();
  const { camera, player: p, time } = game;
  const z = camera.zoom, vw = 1280 / z, vh = 720 / z;
  const left = camera.x - vw / 2, top = camera.y - vh / 2;
  ctx.fillStyle = '#2c4f33'; ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.scale(z, z); ctx.translate(-left, -top);
  ctx.drawImage(terrainCanvas, 0, 0);

  // Roads: uninked pale (fading at dusk), inked permanent gold.
  const fade = uninkedRoadAlpha(game.dayPhase);
  ctx.lineCap = 'round';
  for (const s of ROAD_SEGMENTS) {
    if (s.bx < left - 60 || s.ax > left + vw + 60 || s.by < top - 60 || s.ay > top + vh + 60) continue;
    const inked = game.ink.inked.has(s.id);
    ctx.strokeStyle = inked ? 'rgba(120,72,10,0.55)' : `rgba(90,74,52,${0.35 * fade + 0.1})`;
    ctx.lineWidth = inked ? 30 : 26;
    ctx.beginPath(); ctx.moveTo(s.ax, s.ay); ctx.lineTo(s.bx, s.by); ctx.stroke();
    ctx.strokeStyle = inked ? '#f4b83c' : `rgba(232,220,192,${fade})`;
    ctx.lineWidth = inked ? 21 : 18;
    ctx.beginPath(); ctx.moveTo(s.ax, s.ay); ctx.lineTo(s.bx, s.by); ctx.stroke();
    if (inked) {
      ctx.strokeStyle = 'rgba(255,233,168,0.9)'; ctx.lineWidth = 4; ctx.setLineDash([10, 14]);
      ctx.beginPath(); ctx.moveTo(s.ax, s.ay); ctx.lineTo(s.bx, s.by); ctx.stroke(); ctx.setLineDash([]);
    }
  }

  // Planned route: dashed gold line to the task / waypoint.
  if (game.route && game.route.points.length > 1) {
    ctx.strokeStyle = 'rgba(60,36,4,0.6)'; ctx.lineWidth = 9; ctx.setLineDash([16, 13]);
    ctx.lineDashOffset = -time * 46;
    ctx.beginPath();
    game.route.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 5; ctx.stroke();
    ctx.setLineDash([]);
    const [ex, ey] = game.route.points[game.route.points.length - 1];
    ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(ex, ey, 30 + Math.sin(time * 4) * 6, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,225,74,0.16)';
    ctx.fillRect(ex - 13, ey - 260, 26, 260); // beacon pillar
  }
  if (game.waypoint) {
    const w = game.waypoint;
    ctx.fillStyle = '#d84a3a';
    ctx.beginPath(); ctx.moveTo(w.x, w.y - 44); ctx.lineTo(w.x + 26, w.y - 34); ctx.lineTo(w.x, w.y - 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a3a42'; ctx.fillRect(w.x - 2, w.y - 46, 4, 48);
  }

  // Waystones: lit gold once collected, dim stone before.
  WAYSTONES.forEach(([x, y], i) => {
    const lit = game.waystones.has(i);
    ctx.fillStyle = lit ? '#e8c85a' : '#8a948a';
    ctx.beginPath(); ctx.moveTo(x - 11, y + 14); ctx.lineTo(x - 6, y - 26); ctx.lineTo(x + 7, y - 30); ctx.lineTo(x + 12, y + 14); ctx.closePath(); ctx.fill();
    if (lit) { ctx.fillStyle = 'rgba(255,217,122,0.35)'; ctx.beginPath(); ctx.arc(x, y - 12, 30, 0, TAU); ctx.fill(); }
  });

  // Depth-sorted scene: decor, landmarks, villagers, vehicles, traveller.
  const drawables = [];
  for (const item of DECOR)
    if (item.x > left - 80 && item.x < left + vw + 80 && item.y > top - 110 && item.y < top + vh + 80)
      drawables.push({ y: item.y, draw: () => drawDecor(ctx, item, time) });
  for (const l of LANDMARKS)
    if (l.x > left - 160 && l.x < left + vw + 160 && l.y > top - 220 && l.y < top + vh + 160)
      drawables.push({ y: l.y + 10, draw: () => drawLandmark(ctx, l, time, game.discovered.has(l.id)) });
  for (const n of game.npcs)
    drawables.push({
      y: n.y, draw: () => {
        drawTraveller(ctx, n.x, n.y, 0, n.walkPhase, true, 0.82);
        ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(20,26,22,0.66)';
        const w = ctx.measureText(n.name).width + 14;
        ctx.beginPath(); ctx.roundRect(n.x - w / 2, n.y - 62, w, 20, 10); ctx.fill();
        ctx.fillStyle = '#f2f2ea'; ctx.fillText(n.name, n.x, n.y - 48);
      },
    });
  for (const v of game.vehicles) drawables.push({ y: v.y + (v.kind === 'glider' ? 400 : 6), draw: () => drawVehicle(ctx, v, time) });
  drawables.push({
    y: p.y + (p.vehicle?.kind === 'glider' ? 401 : 8),
    draw: () => drawTraveller(ctx, p.x, p.y - (p.vehicle?.kind === 'glider' ? p.vehicle.altitude * 64 - 18 : p.vehicle ? 16 : 0), p.angle, p.walkPhase, p.moving && !p.vehicle, 1.38),
  });
  drawables.sort((a, b) => a.y - b.y).forEach((d) => d.draw());

  // Marsh fog + dusk: uninked country dims, inked gold and lanterns hold.
  const dusk = game.dayPhase > 0.66 ? Math.min(1, (game.dayPhase - 0.66) / 0.2) : 0;
  if (dusk > 0) {
    ctx.fillStyle = `rgba(38,32,74,${0.34 * dusk})`;
    ctx.fillRect(left, top, vw, vh);
    for (const l of LANDMARKS) {
      const grad = ctx.createRadialGradient(l.x, l.y - 40, 8, l.x, l.y - 40, 190);
      grad.addColorStop(0, `rgba(255,196,92,${0.4 * dusk})`); grad.addColorStop(1, 'rgba(255,196,92,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(l.x, l.y - 40, 190, 0, TAU); ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(240,246,240,0.10)';
  for (let i = 0; i < 5; i++) {
    const fx = 2150 + ((time * 14 + i * 260) % 1150), fy = 1400 + i * 190;
    ctx.beginPath(); ctx.ellipse(fx, fy, 300, 44, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();

  // Soft vignette frames the distance.
  const vg = ctx.createRadialGradient(640, 340, 380, 640, 360, 820);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,16,12,0.30)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, 1280, 720);
}
