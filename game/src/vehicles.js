// The 3 vehicles: Trail Cart (land, fastest on ink), River Skiff (water),
// Sky Glider (air, launches from Sunspire and lands wherever you press E).
import { VEHICLES } from './world-data.js';
import { canStand, inWater } from './terrain.js';

export function createVehicles() {
  return VEHICLES.map((v) => ({ ...v, angle: -Math.PI / 2, rider: false, altitude: 0 }));
}

export function nearestVehicle(vehicles, x, y, radius = 95) {
  let best = null;
  for (const v of vehicles) {
    const d = Math.hypot(v.x - x, v.y - y);
    if (d < radius && (!best || d < best.d)) best = { vehicle: v, d };
  }
  return best;
}

// Boarding rules keep every vehicle reachable and impossible to soft-lock:
// the skiff is boarded from the pier shore, the glider from its mesa pad.
export function canBoard(vehicle, player) {
  if (vehicle.kind === 'skiff') return Math.hypot(vehicle.x - player.x, vehicle.y - player.y) < 110;
  return Math.hypot(vehicle.x - player.x, vehicle.y - player.y) < 95;
}

// Where the rider steps off. Always finds land for cart/glider, shore for skiff.
export function dismountSpot(vehicle) {
  if (vehicle.kind === 'glider') return { x: vehicle.x, y: vehicle.y + 30 };
  for (let r = 46; r <= 150; r += 26)
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      const x = vehicle.x + Math.cos(a) * r, y = vehicle.y + Math.sin(a) * r;
      if (canStand(x, y, 'foot') && !inWater(x, y)) return { x, y };
    }
  return { x: vehicle.x + 50, y: vehicle.y };
}

export const vehicleMode = (v) => (v.kind === 'skiff' ? 'water' : v.kind === 'glider' ? 'air' : 'land');
