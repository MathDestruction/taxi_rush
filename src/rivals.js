import { clamp, limit } from "./course.js";
import { reach, relative, trafficX, widths } from "./traffic.js";

export function createRivals() {
  return [-1, 1].map((side) => ({
    d: 10 + side * 3,
    x: side * 4,
    target: side * 4,
    side,
    vx: 0,
    speed: 5,
    air: false,
    lift: 0,
    think: 0,
    charge: 0,
    active: false,
    hit: 0,
    contacts: new Set(),
  }));
}

// Show the next place to catch. In first, show how close the pursuer is.
export function raceGap(r) {
  let ahead, behind;
  for (const bot of r.rivals) {
    if (bot.d > r.d) {
      if (!ahead || bot.d < ahead.d) ahead = bot;
    } else if (!behind || bot.d > behind.d) behind = bot;
  }
  if (!ahead && !behind) return null;
  const place = r.rank === 3 ? "2nd" : "1st";
  if (ahead && ahead.d >= r.length) return { label: place, value: "Done" };
  const gap = Math.abs((ahead ?? behind).d - r.d);
  return {
    label: ahead ? "To " + place : "Lead",
    value: Math.round(gap) + " m",
  };
}

// Sample possible lines at 8 Hz. Predict where moving hazards will be when
// caught and leave enough time to move off the closing side of a taper.
function plan(b, r, other) {
  let best = Infinity,
    aim = b.x;
  const risks = [];
  for (const o of r.objects) {
    if (o.cool || o.out) continue;
    const z = relative(o.d, b.d, r.length);
    if (z < -reach(o) || z > 65) continue;
    const eta = Math.max(0, z - reach(o)) / Math.max(6, b.speed - o.v);
    if (eta > 1.7) continue;
    const x = trafficX(o, o.d + o.v * eta, r.length, r.time + eta);
    risks.push({ o, x, z, eta });
  }
  const available = (side) =>
    Math.min(...[0, 16, 33, 48].map((d) => limit(b.d + d, side, r.length))) -
    0.2;
  const min = -available(-1),
    max = available(1);
  for (let x = -6; x <= 6; x += 0.75) {
    if (x < min || x > max) continue;
    let cost =
      0.37 * Math.abs(b.x - x) +
      0.22 * Math.abs(b.target - x) +
      0.08 * Math.abs(x - b.side * 3);
    for (const risk of risks) {
      const { o, z, eta } = risk;
      const dx = Math.abs(x - risk.x);
      if (o.type === "charge") {
        if (z > 0 && dx < 1.35) cost -= 4.5 - dx;
      } else if (dx < widths[o.type] + 0.55) cost += 24 / (0.5 + eta);
    }
    for (const a of [r, other]) {
      if (!a || a.d - b.d < -14 || a.d - b.d > 18) continue;
      const predicted = a.x + clamp(a.vx * 0.24, -1.5, 1.5);
      if (Math.min(Math.abs(x - a.x), Math.abs(x - predicted)) < 2.65)
        cost += 16;
    }
    if (cost < best) {
      best = cost;
      aim = x;
    }
  }
  b.target = aim;
}

export function driveBot(b, r, other, dt) {
  if (b.d >= r.length) {
    b.d = Math.min(r.length + 50, b.d + b.speed * dt);
    return;
  }
  b.think -= dt;
  if (b.think <= 0) {
    plan(b, r, other);
    b.think = 0.125;
  }
  b.hit = Math.max(0, b.hit - dt);
  b.active = b.charge > 0 && !b.hit;
  if (b.active) b.charge -= dt;
  // Gold cruises at 102 km/h and violet at 109. Ease the pace when ahead
  // and let a pursuer recover a modest gap. Even at maximum catch-up the
  // driver still needs a pickup to reach boost speed.
  const pace = 29.3 + b.side * 0.9 + clamp((r.d - b.d) * 0.08, -1.8, 4.5);
  b.speed += ((b.active ? 36 : pace) - b.speed) * dt * (b.hit ? 0.65 : 2);
  b.d += b.speed * dt;
  b.vx += (clamp((b.target - b.x) * 4, -8, 8) - b.vx) * dt * 10;
  b.x = clamp(
    b.x + b.vx * dt,
    -limit(b.d, -1, r.length),
    limit(b.d, 1, r.length),
  );
}
