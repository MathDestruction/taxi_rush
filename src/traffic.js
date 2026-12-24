import {
  bypass,
  clamp,
  edge,
  flyover,
  keepClear,
  limit,
  smooth,
} from "./course.js";

export function relative(a, b, length) {
  return a - b - Math.round((a - b) / length) * length;
}

// Distances between centres at first contact with the player minibus.
export const widths = {
  car: 2.15,
  bakkie: 2.2,
  bus: 2.2,
  bike: 1.55,
  hole: 1.38,
  crate: 2,
  charge: 1.8,
};
const depths = { car: 4.2, bakkie: 4.7, bus: 6.8, bike: 3.1, crate: 2.8 };
export const reach = (o) => depths[o.type] ?? 1.6;

// The same timing drives the light, the path and the rivals' prediction.
// Buses pull in to the left kerb, then indicate before returning to traffic.
const weave = { period: 12, start: 2.5, back: 8.5, duration: 1.7 };
const merge = { period: 16, start: 3, back: 11, duration: 2.4 };
const pullIn = { period: 24, start: 5, back: 13, duration: 3.3 };
function manoeuvre(o) {
  if (o.type === "bike") return weave;
  if (o.type === "car" && o.base) return merge;
  if (o.type === "bus" && o.base <= 0) return pullIn;
}
function signal(o, move, t) {
  if (!move) return 0;
  const side = move === pullIn ? -1 : -Math.sign(o.base);
  if (t >= move.start - 1 && t < move.start + move.duration) return side;
  if (t >= move.back - 1 && t < move.back + move.duration) return -side;
  return 0;
}

function usesCentre(o) {
  return (
    o.type === "bike" ||
    (o.type === "car" && o.base !== 0) ||
    (o.type === "bus" && !o.base)
  );
}

// The rivals use the same path prediction as the moving vehicles.
export function trafficX(o, d, length, time) {
  if (!o.cruise) return o.x;
  let x = o.base;
  const move = manoeuvre(o);
  if (move) {
    const t = (time + o.phase) % move.period;
    const f =
      smooth((t - move.start) / move.duration) -
      smooth((t - move.back) / move.duration);
    const delta = move === pullIn ? -6.15 - x : -Math.sign(x) * 3.3;
    x += f * delta;
  }
  x = keepClear(x, d, length);
  const offset = bypass(d - flyover(length));
  if (offset) return x - (15 + x * 0.15) * offset;
  const left = limit(d, -1, length),
    right = limit(d, 1, length);
  return (right - left) / 2 + x * ((right + left) / (2 * edge));
}

export function advanceTraffic(r, dt) {
  const moving = (r.traffic ??= []);
  moving.length = 0;
  for (const o of r.objects) {
    if (o.out) continue;
    if (o.cruise) {
      moving.push(o);
    } else {
      o.d += o.v * dt;
      o.cool = Math.max(0, o.cool - dt);
    }
  }
  for (const o of moving) {
    const move = manoeuvre(o);
    const t = (r.time + o.phase) % (move?.period ?? 16);
    const slow = o.type === "car" && t >= 6 && t < 9;
    const stop = move === pullIn && t >= 5 && t < 12;
    o.braking = slow || stop;
    o.signal = signal(o, move, t);
    let target =
      stop && t > 6.7 ? 5 : slow && t > 6.65 ? o.cruise - 6 : o.cruise;
    // Follow slower vehicles instead of passing through their tailgates.
    for (const lead of moving) {
      if (lead === o) continue;
      const z = relative(lead.d, o.d, r.length);
      if (z <= 0 || z > 30) continue;
      // Leave room to pass a bus pulling over to the left. Reserving the
      // middle of the road here can create a queue across all three lanes.
      const merging =
        Math.abs(o.base - lead.base) < 5 && (usesCentre(o) || usesCentre(lead));
      if (!merging && Math.abs(o.x - lead.x) > 2.5) continue;
      const clearance = z - (reach(o) + reach(lead) - 4.6);
      target = Math.min(target, lead.v + (clearance - 5) * 0.7);
    }
    if (target < o.v - 0.5) o.braking = true;
    o.v = Math.max(0, o.v + clamp(target - o.v, -6 * dt, 3.5 * dt));
    o.d = (o.d + o.v * dt) % r.length;
    // Fade out displacement when a taxi squeezed against a wall has cleared.
    o.yieldX = (o.yieldX ?? 0) * (1 - 3 * dt);
    const x = trafficX(o, o.d, r.length, r.time) + o.yieldX;
    o.yaw = Math.atan2(x - o.x, Math.max(4, o.v) * dt);
    o.x = x;
  }
}
