// Waymark Vale engine: one traveller, one ink rule, a whole vale to cross.
// Roads you travel ink themselves permanent and fast; uninked routes fade at dusk.
import { WORLD, LANDMARKS, WAYSTONES, NPCS, landmarkById, districtAt } from './world-data.js';
import { canStand, groundSpeedFactor, inWater, makeRng } from './terrain.js';
import { createInkState, inkRoadUnder, isInkedUnder, inkPercent, planRoute, nearestLandmark } from './route-ink.js';
import { createJournal, offeredTask, acceptTask, arriveAtLandmark, taskTargetId, taskHeadline } from './tasks.js';
import { createVehicles, nearestVehicle, canBoard, dismountSpot, vehicleMode } from './vehicles.js';
import { drawWorld } from './render-world.js';
import { drawHud } from './render-hud.js';
import { createInput, readMoveVector, isSprinting } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

export function createGame() {
  const rng = makeRng(WORLD.seed ^ 0x51ab);
  const start = landmarkById('quay');
  return {
    time: 0, dayPhase: 0.34, overlay: null, won: false, paused: false,
    player: { x: start.x + 60, y: start.y + 70, angle: -0.6, walkPhase: 0, stamina: 1, vehicle: null, moving: false },
    ink: createInkState(), journal: createJournal(), vehicles: createVehicles(),
    npcs: NPCS.map(([name, home, color]) => {
      const h = landmarkById(home);
      return { name, home, color, x: h.x + (rng() - 0.5) * 220, y: h.y + (rng() - 0.5) * 220, tx: h.x, ty: h.y, t: rng() * 4, walkPhase: rng() * 6 };
    }),
    discovered: new Set(['quay']), districtsSeen: new Set(['harbor']), waystones: new Set(),
    camera: { x: start.x, y: start.y, zoom: 1.22 },
    waypoint: null, route: null, routeTimer: 0, toast: null, banner: null,
    stats: { distance: 0, inkLaid: 0, steps: 0 }, events: [],
  };
}

const say = (game, text, secs = 4) => { game.toast = { text, until: game.time + secs }; };
export const currentDistrict = (game) => districtAt(game.player.x, game.player.y);
export { inkPercent };

export function acceptCurrentTask(game) {
  const t = acceptTask(game.journal);
  if (t) { say(game, taskHeadline(t), 5); game.events.push('accept'); }
  return t;
}

export function interact(game) {
  const p = game.player;
  if (p.vehicle) {
    const v = p.vehicle, spot = dismountSpot(v);
    if (v.kind === 'glider' && inWater(spot.x, spot.y)) { say(game, 'No safe landing over water — glide to shore first.'); return 'blocked'; }
    p.vehicle = null; v.rider = false; v.altitude = 0;
    p.x = spot.x; p.y = spot.y;
    say(game, `Stepped off the ${v.name}.`);
    game.events.push('dismount');
    return 'dismount';
  }
  const near = nearestVehicle(game.vehicles, p.x, p.y, 120);
  if (near && canBoard(near.vehicle, p)) {
    p.vehicle = near.vehicle; near.vehicle.rider = true;
    p.x = near.vehicle.x; p.y = near.vehicle.y;
    say(game, `Riding the ${near.vehicle.name} — ${near.vehicle.blurb}. E to step off.`, 5);
    game.events.push('board');
    return 'board';
  }
  const offer = offeredTask(game.journal);
  if (offer && !game.journal.active) {
    const from = landmarkById(offer.from);
    if (Math.hypot(from.x - p.x, from.y - p.y) < 150) return acceptCurrentTask(game) ? 'accept' : null;
  }
  const npc = game.npcs.find((n) => Math.hypot(n.x - p.x, n.y - p.y) < 70);
  if (npc) { say(game, `${npc.name}: "Ink the road you love, traveller. Dusk takes the rest."`, 5); return 'talk'; }
  return null;
}

export function respawn(game) {
  const p = game.player;
  if (p.vehicle) { p.vehicle.rider = false; p.vehicle.altitude = 0; p.vehicle = null; }
  const home = nearestLandmark(p.x, p.y).landmark;
  p.x = home.x + 55; p.y = home.y + 65;
  say(game, `Back on the road at ${home.name}.`);
}

export function setWaypoint(game, x, y) {
  game.waypoint = { x: Math.max(30, Math.min(WORLD.w - 30, x)), y: Math.max(30, Math.min(WORLD.h - 30, y)) };
  game.routeTimer = 0;
}

export function stepGame(game, input, dt) {
  if (game.paused) return;
  game.time += dt;
  game.dayPhase = (0.34 + game.time / 300) % 1; // a five-minute day; dusk fades uninked roads
  const p = game.player, v = p.vehicle;
  const sprinting = input.sprint && p.stamina > 0.02 && !v;
  p.stamina = Math.max(0, Math.min(1, p.stamina + (sprinting && input.moving ? -dt * 0.32 : dt * 0.22)));
  let speed = v ? v.speed : 218 * (sprinting ? 1.48 : 1);
  if (!v || v.kind === 'cart') speed *= groundSpeedFactor(p.x, p.y, isInkedUnder(game.ink, p.x, p.y));
  p.moving = input.moving;
  if (input.moving) {
    p.angle = Math.atan2(input.y, input.x);
    const mode = v ? vehicleMode(v) : 'foot';
    const nx = p.x + input.x * speed * dt, ny = p.y + input.y * speed * dt;
    let moved = 0;
    if (canStand(nx, p.y, mode)) { moved += Math.abs(nx - p.x); p.x = nx; }
    if (canStand(p.x, ny, mode)) { moved += Math.abs(ny - p.y); p.y = ny; }
    game.stats.distance += moved;
    p.walkPhase += dt * (v ? 4 : sprinting ? 13 : 9.5);
    if (v) { v.x = p.x; v.y = p.y; v.angle = p.angle; }
    if ((!v || v.kind === 'cart') && inkRoadUnder(game.ink, p.x, p.y)) {
      game.stats.inkLaid++;
      if (game.stats.inkLaid % 12 === 0) game.events.push('ink');
    }
  }
  if (v && v.kind === 'glider') v.altitude = Math.min(1, v.altitude + dt * 0.8);

  // Discovery, waystones, district journal.
  for (const l of LANDMARKS)
    if (!game.discovered.has(l.id) && Math.hypot(l.x - p.x, l.y - p.y) < 150) {
      game.discovered.add(l.id);
      game.banner = { title: l.name, sub: `${districtAt(l.x, l.y).name} · landmark ${game.discovered.size} of 18`, until: game.time + 3.2 };
      game.events.push('discover');
    }
  game.districtsSeen.add(districtAt(p.x, p.y).id);
  WAYSTONES.forEach(([x, y], i) => {
    if (!game.waystones.has(i) && Math.hypot(x - p.x, y - p.y) < 46) {
      game.waystones.add(i); game.journal.coins += 25;
      say(game, `Waystone ${game.waystones.size} of 12 lit. +25 coins`);
      game.events.push('waystone');
    }
  });

  // Task arrivals.
  const targetId = taskTargetId(game.journal);
  if (game.journal.active && targetId) {
    const t = landmarkById(targetId);
    if (Math.hypot(t.x - p.x, t.y - p.y) < 135) {
      const ev = arriveAtLandmark(game.journal, targetId);
      if (ev) {
        say(game, ev.text, 5.5);
        game.events.push(ev.type);
        if (ev.won && !game.won) { game.won = true; game.overlay = 'win'; game.events.push('win'); }
        if (ev.allDone) say(game, 'All 24 tasks done. Every road in the Vale remembers you.', 7);
      }
    }
  }
  if (game.waypoint && Math.hypot(game.waypoint.x - p.x, game.waypoint.y - p.y) < 40) game.waypoint = null;

  // Villagers wander around their landmark.
  for (const n of game.npcs) {
    n.t -= dt;
    if (n.t <= 0) {
      const h = landmarkById(n.home), rng = Math.random;
      n.tx = h.x + (rng() - 0.5) * 300; n.ty = h.y + (rng() - 0.5) * 300; n.t = 3 + rng() * 5;
    }
    const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
    if (d > 8 && canStand(n.x + (dx / d) * 42 * dt, n.y + (dy / d) * 42 * dt, 'foot')) {
      n.x += (dx / d) * 42 * dt; n.y += (dy / d) * 42 * dt; n.walkPhase += dt * 7;
    }
  }

  // Route planner refresh (inked roads preferred; only ink + route on the map).
  game.routeTimer -= dt;
  if (game.routeTimer <= 0) {
    game.routeTimer = 0.6;
    if (game.waypoint) {
      const near = nearestLandmark(game.waypoint.x, game.waypoint.y);
      game.route = near.d < 220 ? planRoute(game.ink, p.x, p.y, near.landmark.id)
        : { points: [[p.x, p.y], [game.waypoint.x, game.waypoint.y]], distance: Math.round(Math.hypot(game.waypoint.x - p.x, game.waypoint.y - p.y)) };
    } else if (targetId) game.route = planRoute(game.ink, p.x, p.y, targetId);
    else game.route = null;
  }

  // Camera: follow with a lookahead toward travel.
  const look = input.moving ? 90 : 0;
  const tx = p.x + input.x * look, ty = p.y + input.y * look;
  game.camera.x += (tx - game.camera.x) * Math.min(1, dt * 4.5);
  game.camera.y += (ty - game.camera.y) * Math.min(1, dt * 4.5);
  const vw = 1280 / game.camera.zoom, vh = 720 / game.camera.zoom;
  game.camera.x = Math.max(vw / 2 - 160, Math.min(WORLD.w - vw / 2 + 160, game.camera.x));
  game.camera.y = Math.max(vh / 2 - 120, Math.min(WORLD.h - vh / 2 + 120, game.camera.y));
  game.stats.steps++;
}

// ---- browser boot (skipped under Node, where the bot playtest imports the engine) ----
if (typeof document !== 'undefined') {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const game = createGame();
  const audio = createAudio();
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const render = () => { drawWorld(ctx, game); drawHud(ctx, game); };
  if (shot) {
    stageShot(game, shot, { stepGame, interact, acceptCurrentTask, setWaypoint });
    render();
    window.__shotReady = true;
  } else {
    say(game, 'Waymark Vale: press T to take a task, E to ride, M for the map. Roads you travel ink gold.', 8);
    const input = createInput(canvas, (action, mouse) => {
      audio.unlock();
      if (action === 'interact') { const r = interact(game); if (r === 'board' || r === 'dismount') audio.board(); }
      if (action === 'accept') acceptCurrentTask(game);
      if (action === 'respawn') respawn(game);
      if (action === 'mute') say(game, audio.toggleMute() ? 'Sound off.' : 'Sound on.');
      if (action === 'map') game.overlay = game.overlay === 'map' ? null : 'map';
      if (action === 'journal') game.overlay = game.overlay === 'journal' ? null : 'journal';
      if (action === 'help') game.overlay = game.overlay === 'help' ? null : 'help';
      if (action === 'pause') { if (game.overlay) game.overlay = null; else game.paused = !game.paused; }
      if (action === 'click') {
        if (game.overlay) { game.overlay = null; return; }
        const z = game.camera.zoom;
        setWaypoint(game, game.camera.x + (mouse.x - 640) / z, game.camera.y + (mouse.y - 360) / z);
      }
    });
    let last = performance.now(), stepSound = 0;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const move = readMoveVector(input.keys);
      if (!game.overlay) stepGame(game, { ...move, sprint: isSprinting(input.keys) }, dt);
      for (const ev of game.events.splice(0)) {
        if (ev === 'completed') audio.complete();
        if (ev === 'picked-up') audio.pickup();
        if (ev === 'waystone') audio.waystone();
        if (ev === 'ink') audio.ink();
        if (ev === 'win') audio.win();
      }
      stepSound -= dt;
      if (game.player.moving && !game.player.vehicle && stepSound <= 0) { audio.step(); stepSound = 0.34; }
      render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
