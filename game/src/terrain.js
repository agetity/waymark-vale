// Deterministic terrain: seeded decor, road polylines, water, bridges, collision.
import { WORLD, DISTRICTS, LANDMARKS, ROADS, RIVER, CHANNEL, LAKES, VEHICLES, WAYSTONES, landmarkById, districtAt } from './world-data.js';

export function makeRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const distToSegment = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  const cx = ax + t * dx, cy = ay + t * dy;
  return { d: Math.hypot(px - cx, py - cy), t, cx, cy };
};

// Each road is a 3-point polyline; the bend is seeded so every run draws the same Vale.
export function buildRoadPolylines() {
  const rng = makeRng(WORLD.seed ^ 0x9e37);
  return ROADS.map(([a, b]) => {
    const A = landmarkById(a), B = landmarkById(b);
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
    const bend = (rng() - 0.5) * Math.min(260, len * 0.36);
    const mid = [mx - (dy / len) * bend, my + (dx / len) * bend];
    return { a, b, points: [[A.x, A.y], mid, [B.x, B.y]], length: len };
  });
}
export const ROAD_LINES = buildRoadPolylines();

// Roads are inked in ~85px segments: travelling a segment inks it gold forever.
export const SEG_LEN = 85;
export function buildRoadSegments() {
  const segs = [];
  ROAD_LINES.forEach((road, ri) => {
    for (let p = 0; p < 2; p++) {
      const [ax, ay] = road.points[p], [bx, by] = road.points[p + 1];
      const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / SEG_LEN));
      for (let i = 0; i < n; i++) {
        segs.push({
          id: segs.length, road: ri,
          ax: ax + (bx - ax) * (i / n), ay: ay + (by - ay) * (i / n),
          bx: ax + (bx - ax) * ((i + 1) / n), by: ay + (by - ay) * ((i + 1) / n),
        });
      }
    }
  });
  return segs;
}
export const ROAD_SEGMENTS = buildRoadSegments();

// Spatial grid over road segments so per-step ink/speed checks stay cheap.
const SEG_GRID = new Map();
for (const s of ROAD_SEGMENTS) {
  const key = `${Math.floor(((s.ax + s.bx) / 2) / 240)},${Math.floor(((s.ay + s.by) / 2) / 240)}`;
  if (!SEG_GRID.has(key)) SEG_GRID.set(key, []);
  SEG_GRID.get(key).push(s);
}
export function nearestRoadSegment(x, y) {
  let best = null;
  const gx = Math.floor(x / 240), gy = Math.floor(y / 240);
  for (let ring = 1; ring <= 3 && (!best || best.d > 130); ring++)
    for (let ix = gx - ring; ix <= gx + ring; ix++)
      for (let iy = gy - ring; iy <= gy + ring; iy++)
        for (const s of SEG_GRID.get(`${ix},${iy}`) ?? []) {
          const r = distToSegment(x, y, s.ax, s.ay, s.bx, s.by);
          if (!best || r.d < best.d) best = { seg: s, d: r.d, cx: r.cx, cy: r.cy };
        }
  if (!best) for (const s of ROAD_SEGMENTS) {
    const r = distToSegment(x, y, s.ax, s.ay, s.bx, s.by);
    if (!best || r.d < best.d) best = { seg: s, d: r.d, cx: r.cx, cy: r.cy };
  }
  return best;
}

function nearPolyline(x, y, line, halfWidth) {
  for (let i = 0; i < line.length - 1; i++)
    if (distToSegment(x, y, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]).d < halfWidth) return true;
  return false;
}
export function inWater(x, y) {
  if (nearPolyline(x, y, RIVER, 52) || nearPolyline(x, y, CHANNEL, 40)) return true;
  return LAKES.some((l) => ((x - l.x) / l.rx) ** 2 + ((y - l.y) / l.ry) ** 2 < 1);
}

// Where a road crosses water, a plank bridge carries it over.
export function buildBridges() {
  const bridges = [];
  for (const s of ROAD_SEGMENTS) {
    const mx = (s.ax + s.bx) / 2, my = (s.ay + s.by) / 2;
    if (inWater(mx, my) && !bridges.some((b) => Math.hypot(b.x - mx, b.y - my) < 150))
      bridges.push({ x: mx, y: my, angle: Math.atan2(s.by - s.ay, s.bx - s.ax) });
  }
  return bridges;
}
export const BRIDGES = buildBridges();
export const onBridge = (x, y) => BRIDGES.some((b) => Math.hypot(b.x - x, b.y - y) < 78);

// Seeded decoration per district: pines, cacti, reeds, rocks, cottages, field rows.
export function buildDecor() {
  const rng = makeRng(WORLD.seed);
  const decor = [], colliders = [];
  const kinds = {
    pinewood: ['pine', 'pine', 'pine', 'rock', 'stump'],
    snowpass: ['snowpine', 'rock', 'snowpine', 'ice'],
    mesa: ['cactus', 'rock', 'mesa', 'cactus', 'bones'],
    harbor: ['cottage', 'crate', 'lamp', 'cottage'],
    farm: ['crop', 'hay', 'fence', 'apple'],
    marsh: ['reed', 'reed', 'willow', 'rock'],
  };
  for (const d of DISTRICTS) {
    const n = Math.round((d.w * d.h) / 9000);
    for (let i = 0; i < n; i++) {
      const x = d.x + 40 + rng() * (d.w - 80), y = d.y + 40 + rng() * (d.h - 80);
      if (inWater(x, y)) continue;
      if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 95)) continue;
      if (VEHICLES.some((v) => Math.hypot(v.x - x, v.y - y) < 110)) continue; // keep spawns clear
      if (WAYSTONES.some(([wx, wy]) => Math.hypot(wx - x, wy - y) < 70)) continue;
      if (nearestRoadSegment(x, y).d < 56) continue;
      const kind = kinds[d.id][Math.floor(rng() * kinds[d.id].length)];
      const item = { kind, x, y, s: 0.8 + rng() * 0.55, v: rng() };
      decor.push(item);
      if (['pine', 'snowpine', 'rock', 'mesa', 'cottage', 'willow', 'apple'].includes(kind))
        colliders.push({ x, y, r: kind === 'cottage' ? 26 : kind === 'mesa' ? 30 : 14 });
    }
  }
  return { decor, colliders };
}
const built = buildDecor();
export const DECOR = built.decor;
export const COLLIDERS = built.colliders;

// Can a traveller stand here? mode: 'foot' | 'land' | 'water' | 'air'.
export function canStand(x, y, mode) {
  if (x < 26 || y < 26 || x > WORLD.w - 26 || y > WORLD.h - 26) return false;
  if (mode === 'air') return true;
  const water = inWater(x, y);
  if (mode === 'water') return water || onBridge(x, y);
  if (water && !onBridge(x, y)) return false;
  for (const c of COLLIDERS) if (Math.hypot(c.x - x, c.y - y) < c.r + 9) return false;
  for (const l of LANDMARKS) if (Math.hypot(l.x - x, l.y - y) < 34) return false;
  return true;
}

export function groundSpeedFactor(x, y, inkedHere) {
  if (inkedHere) return 1.5;                       // inked road: permanent and fast
  const road = nearestRoadSegment(x, y);
  if (road.d < 30) return 1.0;                     // uninked road
  const d = districtAt(x, y).id;
  if (d === 'marsh') return 0.62;
  if (d === 'snowpass') return 0.74;
  if (d === 'pinewood') return 0.8;
  return 0.86;                                     // open country
}
