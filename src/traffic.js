import { bypass, clamp, edge, flyover, limit, smooth } from "./course.js";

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
  charge: 1.8,
};
const depths = { car: 4.2, bakkie: 4.7, bus: 6.8, bike: 3.1 };
export const reach = (o) => depths[o.type] ?? 1.6;

function riderSignal(o, time) {
  const t = (time + o.phase) % 12;
  const side = Math.sign(o.base);
  if (t >= 1.5 && t < 4.2) return -side;
  if (t >= 7.5 && t < 10.2) return side;
  return 0;
}

// Use the same prediction for rivals and actual traffic. Keep the rider's
// manoeuvre continuous in time so it never jumps when the frame rate drops.
export function trafficX(o, d, length, time) {
  if (!o.cruise) return o.x;
  let x = o.base;
  if (o.type === "bike") {
    const t = (time + o.phase) % 12;
    const inward = smooth((t - 2.5) / 1.7) - smooth((t - 8.5) / 1.7);
    x -= Math.sign(x) * inward * 3.3;
  }
  const offset = bypass(d - flyover(length));
  if (offset) return x - (15 + x * 0.15) * offset;
  const left = limit(d, -1, length),
    right = limit(d, 1, length);
  return (right - left) / 2 + x * ((right + left) / (2 * edge));
}

export function advanceTraffic(r, dt) {
  for (const o of r.objects) {
    if (!o.cruise) {
      o.d += o.v * dt;
      o.cool = Math.max(0, o.cool - dt);
      continue;
    }
    const t = (r.time + o.phase) % 16;
    const stop = o.type === "car" && t >= 6 && t < 9;
    o.braking = stop;
    o.signal = o.type === "bike" ? riderSignal(o, r.time) : 0;
    let target = stop && t > 6.65 ? o.cruise - 6 : o.cruise;
    // Follow slower vehicles instead of passing through their tailgates.
    for (const lead of r.objects) {
      if (!lead.cruise || lead === o) continue;
      const z = relative(lead.d, o.d, r.length);
      if (z <= 0 || z > 30) continue;
      // A rider reserves space along the whole indicated manoeuvre.
      const merging =
        (o.type === "bike" || lead.type === "bike") &&
        Math.abs(o.base - lead.base) < 5;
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
