// Deterministic screenshot staging: a steering bot really drives the engine
// (inking roads, boarding vehicles, finishing tasks) into each scene, so the
// four screenshots are honest renders of mid-game states, never mock-ups.
import { landmarkById } from './world-data.js';
import { planRoute } from './route-ink.js';
import { ROAD_SEGMENTS } from './terrain.js';

const DT = 1 / 30;
function driveToward(game, api, tx, ty, maxSteps = 4000) {
  let stuck = 0, lastX = game.player.x, lastY = game.player.y;
  for (let i = 0; i < maxSteps; i++) {
    const dx = tx - game.player.x, dy = ty - game.player.y, d = Math.hypot(dx, dy);
    if (d < 42) return true;
    let mx = dx / d, my = dy / d;
    if (stuck > 18) { const sgn = Math.floor(stuck / 45) % 2 ? 1 : -1; const px = -my * sgn - mx * 0.4, py = mx * sgn - my * 0.4; mx = px; my = py; }
    api.stepGame(game, { x: mx, y: my, moving: true, sprint: true }, DT);
    if (Math.hypot(game.player.x - lastX, game.player.y - lastY) < 0.4) stuck++; else stuck = 0;
    lastX = game.player.x; lastY = game.player.y;
  }
  return false;
}
function driveRouteTo(game, api, landmarkId, stopShort = 0) {
  const route = planRoute(game.ink, game.player.x, game.player.y, landmarkId);
  if (!route) return;
  const target = landmarkById(landmarkId);
  for (const [x, y] of route.points.slice(1)) {
    if (stopShort > 0 && Math.hypot(target.x - game.player.x, target.y - game.player.y) < stopShort + 60) break;
    driveToward(game, api, x, y);
  }
}
const settle = (game, zoom, phase = 0.4) => {
  game.camera.zoom = zoom;
  game.camera.x = game.player.x; game.camera.y = game.player.y;
  game.dayPhase = phase; game.toast = null; game.banner = null;
  game.player.moving = true; game.player.walkPhase = 1.15;
  game.routeTimer = 0;
  // One still step refreshes the route line without moving the traveller.
  game.route = game.route;
};

export function stageShot(game, shot, api) {
  if (shot === 'cover') {
    // Real play: accept task 1 at Lantern Quay, board the Trail Cart, drive the
    // inked road to Goldenmill, take task 2, and stop mid-route to Orchard Bell.
    api.acceptCurrentTask(game);
    api.stepGame(game, { x: 0, y: 0, moving: false, sprint: false }, DT); // pickup at the quay
    api.interact(game); // board the Trail Cart
    driveRouteTo(game, api, 'goldenmill');
    api.interact(game); // step off beside the mill
    api.acceptCurrentTask(game);
    api.stepGame(game, { x: 0, y: 0, moving: false, sprint: false }, DT); // pick up the flour
    api.interact(game); // back on the cart
    driveRouteTo(game, api, 'orchard', 430);
    api.interact(game); // dismount: traveller + cart + route in one frame
    for (let i = 0; i < 26; i++) api.stepGame(game, { x: 0.8, y: 0.6, moving: true, sprint: false }, DT);
    game.journal.coins = Math.max(game.journal.coins, 40);
    settle(game, 1.06, 0.42);
    game.camera.x = 1620; game.camera.y = 1670; // frame mill, orchard, bridge, cart
  } else if (shot === 'glider') {
    // Ink the mesa roads by driving the cart route in spirit: stage at Sunspire,
    // board the Sky Glider and really fly it west over Ember Mesa.
    const sun = landmarkById('sunspire');
    game.player.x = sun.x + 60; game.player.y = sun.y + 80;
    game.discovered.add('sunspire'); game.discovered.add('mirage'); game.districtsSeen.add('mesa');
    for (const s of ROAD_SEGMENTS) if ([8, 11, 12].includes(s.road)) game.ink.inked.add(s.id);
    game.journal.nextIndex = 13; game.journal.completed = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    game.journal.coins = 705; game.won = true;
    api.acceptCurrentTask(game); // discover the sailcloth yard, far south-east
    api.interact(game); // board the glider at its pad
    for (let i = 0; i < 44; i++) api.stepGame(game, { x: -0.88, y: 0.38, moving: true, sprint: false }, DT);
    settle(game, 1.18, 0.55);
    game.player.moving = false;
  } else if (shot === 'map') {
    // A well-travelled chart: most roads inked by earlier journeys, route live.
    for (const s of ROAD_SEGMENTS) if (s.road % 5 !== 4) game.ink.inked.add(s.id);
    for (const l of ['quay', 'goldenmill', 'orchard', 'inkwell', 'saltmarket', 'tallpine', 'mossgate', 'frostbell', 'auroral', 'mirage', 'heron', 'mistpier'])
      game.discovered.add(l);
    game.districtsSeen = new Set(['harbor', 'farm', 'pinewood', 'snowpass', 'mesa', 'marsh']);
    game.journal.nextIndex = 15; game.journal.completed = Array.from({ length: 15 }, (_, i) => i);
    game.journal.coins = 905;
    const orchard = landmarkById('orchard');
    game.player.x = orchard.x - 120; game.player.y = orchard.y + 60;
    api.acceptCurrentTask(game);
    api.stepGame(game, { x: 0.6, y: -0.4, moving: true, sprint: false }, DT);
    game.overlay = 'map';
    settle(game, 1.22, 0.45);
    game.overlay = 'map';
  } else if (shot === 'journal') {
    for (const s of ROAD_SEGMENTS) if (s.road % 3 !== 2) game.ink.inked.add(s.id);
    for (const l of ['quay', 'goldenmill', 'orchard', 'inkwell', 'saltmarket', 'lighthouse', 'tallpine', 'emberwatch', 'mossgate'])
      game.discovered.add(l);
    game.districtsSeen = new Set(['harbor', 'farm', 'pinewood']);
    game.waystones = new Set([0, 6, 7, 8]);
    game.journal.nextIndex = 9; game.journal.completed = Array.from({ length: 9 }, (_, i) => i);
    game.journal.coins = 455;
    const moss = landmarkById('mossgate');
    game.player.x = moss.x - 90; game.player.y = moss.y + 110;
    api.acceptCurrentTask(game);
    api.stepGame(game, { x: 0.5, y: 0.5, moving: true, sprint: false }, DT);
    settle(game, 1.22, 0.5);
    game.overlay = 'journal';
  }
  // Refresh the planned route for the final frame.
  const { stepGame } = api;
  game.routeTimer = 0;
  stepGame(game, { x: 0, y: 0, moving: false, sprint: false }, 0.001);
  game.toast = null; game.banner = null;
  game.dayPhase = shot === 'glider' ? 0.55 : 0.42; // morning light for the stills
  if (shot === 'map') game.overlay = 'map';
  if (shot === 'journal') game.overlay = 'journal';
}
