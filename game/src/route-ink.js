// The one rule of Waymark Vale: roads you travel ink themselves permanent and
// fast; uninked routes fade at dusk. Ink lives here, plus the route planner
// (Dijkstra over the road graph) that only ever draws inked roads + your route.
import { LANDMARKS, landmarkById } from './world-data.js';
import { ROAD_LINES, ROAD_SEGMENTS, nearestRoadSegment } from './terrain.js';

export function createInkState() {
  return { inked: new Set(), total: ROAD_SEGMENTS.length };
}
export const inkPercent = (ink) => Math.round((ink.inked.size / ink.total) * 100);

// Travelling near a road segment inks it. Returns true when new ink was laid.
export function inkRoadUnder(ink, x, y) {
  const near = nearestRoadSegment(x, y);
  if (near.d < 34 && !ink.inked.has(near.seg.id)) { ink.inked.add(near.seg.id); return true; }
  return false;
}
export function isInkedUnder(ink, x, y) {
  const near = nearestRoadSegment(x, y);
  return near.d < 34 && ink.inked.has(near.seg.id);
}

// At dusk uninked roads fade: their draw alpha sinks, inked gold stays bright.
export function uninkedRoadAlpha(dayPhase) {
  // dayPhase 0..1 (0 dawn, 0.5 noon, 0.78 dusk, 1 night)
  if (dayPhase < 0.68) return 0.85;
  if (dayPhase < 0.86) return 0.85 - ((dayPhase - 0.68) / 0.18) * 0.62;
  return 0.23;
}

const adjacency = new Map(LANDMARKS.map((l) => [l.id, []]));
for (const road of ROAD_LINES) {
  adjacency.get(road.a).push({ to: road.b, road });
  adjacency.get(road.b).push({ to: road.a, road });
}

export function nearestLandmark(x, y) {
  let best = null;
  for (const l of LANDMARKS) {
    const d = Math.hypot(l.x - x, l.y - y);
    if (!best || d < best.d) best = { landmark: l, d };
  }
  return best;
}

// Shortest road route from a point to a landmark, as world-space waypoints.
// Inked segments cost less, so the planner prefers roads you have made fast.
export function planRoute(ink, fromX, fromY, targetId) {
  const start = nearestLandmark(fromX, fromY).landmark.id;
  const dist = new Map([[start, 0]]), prev = new Map(), queue = [start];
  while (queue.length) {
    queue.sort((a, b) => (dist.get(a) ?? 1e9) - (dist.get(b) ?? 1e9));
    const cur = queue.shift();
    if (cur === targetId) break;
    for (const edge of adjacency.get(cur)) {
      const w = edge.road.length * (roadInkFraction(ink, edge.road) > 0.6 ? 0.72 : 1);
      if ((dist.get(cur) ?? 1e9) + w < (dist.get(edge.to) ?? 1e9)) {
        dist.set(edge.to, dist.get(cur) + w);
        prev.set(edge.to, { from: cur, road: edge.road });
        queue.push(edge.to);
      }
    }
  }
  if (!dist.has(targetId)) return null;
  const hops = [];
  let cur = targetId;
  while (cur !== start) { const p = prev.get(cur); if (!p) break; hops.unshift(p); cur = p.from; }
  const points = [[fromX, fromY]];
  let at = start;
  for (const hop of hops) {
    const pts = hop.road.a === at ? hop.road.points : [...hop.road.points].reverse();
    // Densify along the road so the dashed route hugs it (and its bridges).
    for (let p = 0; p < 2; p++) {
      const [ax, ay] = pts[p], [bx, by] = pts[p + 1];
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 95));
      for (let i = 1; i <= n; i++) points.push([ax + (bx - ax) * (i / n), ay + (by - ay) * (i / n)]);
    }
    at = hop.road.a === at ? hop.road.b : hop.road.a;
  }
  const target = landmarkById(targetId);
  points.push([target.x, target.y]);
  return { points, distance: Math.round(dist.get(targetId)) };
}

export function roadInkFraction(ink, road) {
  const segs = ROAD_SEGMENTS.filter((s) => ROAD_LINES[s.road] === road);
  if (!segs.length) return 0;
  return segs.filter((s) => ink.inked.has(s.id)).length / segs.length;
}
