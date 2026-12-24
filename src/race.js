import {
  bays,
  clamp,
  edge,
  flyover,
  gap,
  height,
  limit,
  ramp,
  roadObjects,
} from "./course.js";
import {
  advanceTraffic,
  reach,
  relative,
  trafficX,
  widths,
} from "./traffic.js";
import { createRivals, driveBot } from "./rivals.js";
import { serveFare } from "./fares.js";

export { clamp, edge, gap, ramp, height } from "./course.js";
export const step = 1 / 120;

export function createRace(length, curvature = () => 0) {
  const objects = roadObjects(length);
  for (const o of objects) o.x = trafficX(o, o.d, length, 0);
  return {
    length,
    curvature,
    objects,
    stops: bays.map(({ at, side }) => ({ d: at * length, side, taken: false })),
    fares: 0,
    fareFlash: 0,
    rivals: createRivals(),
    roll: 0,
    pitch: 0,
    bounce: 0,
    rollV: 0,
    pitchV: 0,
    bounceV: 0,
    cameraX: 0,
    thrust: 0,
    shock: 0,
    air: false,
    events: [],
    stats: { pickups: 0, passes: 0, impacts: 0 },
    lift: 0,
    steer: 0,
    time: 0,
    remainder: 0,
    d: 0,
    x: 0,
    vx: 0,
    speed: 0,
    charge: 0.65,
    contacts: new Set(),
    hit: 0,
    glow: 0,
    near: 0,
    rank: 3,
    blocked: 0,
    active: false,
    braking: false,
    empty: false,
    done: false,
  };
}

function spring(r, key, target, k, damping) {
  const velocity = key + "V";
  r[velocity] += ((target - r[key]) * k - r[velocity] * damping) * step;
  r[key] += r[velocity] * step;
}

function impact(r, kind, side, loss, label = kind) {
  if (r.hit) return;
  r.hit = 0.52;
  r.speed *= 1 - loss;
  r.vx = side * 5 + r.vx * 0.25;
  if (!r.events) return; // Bots share contact response but not player feedback.
  r.stats.impacts++;
  r.hitKind = label;
  r.strike = {
    time: r.time,
    d: r.d + 2.25,
    x: r.x - Math.sign(side) * 0.95,
    speed: r.speed,
    kind: label,
  };
  r.shock = 1;
  r.rollV += side * 1.6;
  r.bounceV = kind === "hole" ? 3.6 : 1.6;
  r.events.push(kind);
}

function walls(r) {
  const side = Math.sign(r.x);
  const bound = limit(r.d, side, r.length);
  if (Math.abs(r.x) < bound - 0.35) r.wall = null;
  if (Math.abs(r.x) <= bound) return;
  const wall = side * (bound < edge ? 2 : 1);
  if (!r.air && r.wall !== wall && (bound < edge || Math.abs(r.vx) > 4)) {
    impact(
      r,
      bound < edge ? "barrier" : "scrape",
      -side,
      bound < edge ? 0.17 : 0.08,
    );
  }
  r.wall = wall;
  r.x = side * bound;
  r.vx = -side * Math.min(2, Math.abs(r.vx) * 0.35);
}

// Resolve the shallowest overlap. The contact latch outlasts the impact
// animation so a long scrape or following a bus only costs speed once.
function contact(a, o, z, width, depth, length) {
  const dx = a.x - o.x,
    lateral = width - Math.abs(dx),
    forward = depth - Math.abs(z);
  if (lateral < -0.2 || forward < -0.35) a.contacts.delete(o);
  if (forward <= 0 || lateral <= 0) return;
  if (a.air || o.air) {
    const start = flyover(length);
    const dy =
      height(a.d - start) + a.lift - (height(o.d - start) + (o.lift ?? 0));
    // Only the solid cab and chassis count, excluding space under the wheels.
    if (Math.abs(dy) > 2.05) return;
  }
  const side = Math.sign(dx) || (a.x > 0 ? -1 : 1);
  const bound = limit(a.d, side, length);
  const pinched = side * o.x + width > bound;
  const bumper =
    (forward < lateral && lateral > 0.5) || (pinched && forward < 0.3);
  if (bumper && z < 0) {
    // A follower catching the taxi from behind must queue, without an
    // off-screen steering kick or an impact on the leading driver's record.
    o.d -= forward;
    if (o.speed != null) o.speed = Math.min(o.speed, a.speed);
    else o.v = Math.min(o.v, a.speed);
    return;
  }
  if (!a.contacts.has(o)) {
    // Fast, square hits send light traffic spinning clear. A side scrape,
    // a slow touch or a heavier vehicle still uses ordinary contact.
    const boosted = a.active && a.speed >= 31;
    if (
      a.events &&
      !a.hit &&
      bumper &&
      a.speed - o.v >= 9 &&
      (o.type === "bike" || (boosted && o.type === "car"))
    ) {
      o.out = { time: a.time, side: -side, speed: a.speed };
      impact(a, "crash", side, boosted ? 0.12 : 0.28, "spin");
      return;
    }
    impact(
      a,
      bumper ? "crash" : "scrape",
      side,
      z < 0 ? 0 : bumper ? 0.18 : 0.08,
    );
    a.contacts.add(o);
  }
  if (bumper) {
    a.d -= forward;
    a.speed = Math.min(a.speed, o.v ?? o.speed);
    a.following = true;
    return;
  }
  // The corners of the bumpers are bevelled. A glancing hit slides the
  // taxi aside over several ticks instead of instantly moving it half a metre.
  const separation = width - Math.max(0, 0.55 - forward * 0.55);
  if (side * dx < separation) {
    a.x = side * Math.min(bound, side * o.x + separation);
    if (a.vx * side < 0) a.vx = 0;
    if (pinched) {
      const offset = a.x - side * separation - o.x;
      o.x += offset;
      if (o.cruise) o.yieldX = (o.yieldX ?? 0) + offset;
    }
  }
}

function pass(r, o, z, width, depth) {
  // A clean pass must stay clear until the tail has left the vehicle.
  if (z > depth) o.passing = false;
  if (Math.abs(z) <= depth) {
    const clearance = Math.abs(r.x - o.x) - width;
    if (clearance < 0 || r.hit) o.passing = "scraped";
    else if (
      !o.passing &&
      Math.abs(z) < 1 &&
      clearance < 0.55 &&
      r.speed > o.v + 4
    )
      o.passing = "close";
  } else if (z < -depth && o.passing === "close") {
    o.passing = false;
    const previous = r.charge;
    r.charge = Math.min(1, r.charge + 0.1);
    r.passGain = Math.round((r.charge - previous) * 100);
    r.stats.passes++;
    r.near = 0.7;
    r.events.push("near");
  }
}

function encounters(a, r) {
  for (const o of r.objects) {
    if (o.out) continue;
    const z = relative(o.d, a.d, r.length);
    if (o.cruise || o.v) {
      const width = widths[o.type],
        depth = reach(o);
      if (a === r) pass(r, o, z, width, depth);
      contact(a, o, z, width, depth, r.length);
      continue;
    }
    if (Math.abs(z) > reach(o) || Math.abs(o.x - a.x) > widths[o.type]) {
      a.contacts.delete(o);
      continue;
    }
    if (o.cool || a.contacts.has(o)) continue;
    a.contacts.add(o);
    if (o.type === "charge") {
      o.cool = 2;
      if (a === r) {
        r.charge = Math.min(1, r.charge + 0.38);
        r.stats.pickups++;
        r.glow = 0.5;
        r.events.push("charge");
      } else a.charge = 1.05;
    } else if (o.type === "crate" && !a.air) {
      const side = Math.sign(a.x - o.x) || -Math.sign(o.x);
      o.out = { time: r.time, side: -side, speed: a.speed };
      impact(a, "crash", side * 0.6, a.active ? 0.06 : 0.24, "crate");
    } else if (!a.air) {
      impact(a, "hole", Math.sign(a.x - o.x) * 0.45, 0.25);
    }
  }
}

function fly(r, length) {
  const fromLip = r.d - flyover(length) - ramp;
  if (!r.air && fromLip >= 0 && fromLip < gap) {
    r.air = true;
    r.speed = Math.max(26, r.speed);
    r.launch = r.speed;
    r.events?.push("jump");
  }
  if (r.air && fromLip >= gap) {
    r.air = false;
    if (r.events) {
      r.bounceV = -3.8;
      r.pitchV = -1;
      r.shock = 0.48;
      r.events.push("land");
    }
  }
  const t = clamp(fromLip / gap, 0, 1);
  r.lift = r.air ? 4 * t * (1 - t) * (r.launch * 0.14 - 3) : 0;
}

// Sample steering on every fixed physics step, including when several
// steps share one display frame. Discard long stalls on mobile.
export function advanceFrame(r, read, seconds) {
  r.remainder += clamp(seconds, 0, 0.2);
  // Two batches ending at the same millisecond can differ by a tiny
  // rounding error. Don't defer a whole braking tick to the next input.
  while (r.remainder >= step - 1e-10 && !r.done) {
    const { axis, boost, brake } = read(r);
    update(r, axis, boost, brake);
    r.remainder -= step;
  }
  if (r.remainder < 0) r.remainder = 0;
}

export function update(r, axis, boost, brake = false) {
  if (r.done) return;
  const dt = step;
  r.time += dt;
  r.hit = Math.max(0, r.hit - dt);
  r.glow = Math.max(0, r.glow - dt);
  r.near = Math.max(0, r.near - dt);
  r.shock *= 0.956;
  const bend = clamp((r.curvature(r.d) * r.speed * r.speed) / 25, -1, 1);
  r.braking = brake && !r.air;
  r.empty = boost && !brake && r.charge <= 0;
  const active = boost && !brake && r.charge > 0;
  if (active && !r.active) r.events.push("boost");
  r.active = active;
  if (active) r.charge = Math.max(0, r.charge - dt * 0.16);
  r.thrust += (Number(active) - r.thrust) * dt * 7;
  r.steer += (axis - r.steer) * dt * 19;
  const old = r.speed;
  if (r.braking) r.speed = Math.max(0, r.speed - 28 * dt);
  else if (!r.air || active) {
    r.speed +=
      ((active ? 37.5 : 29) - r.speed) * dt * (r.hit > 0.3 ? 0.55 : 2.25);
  }
  const grip = (8 + Math.min(4, r.speed * 0.15)) * Math.min(1, r.speed / 6);
  const desired = r.steer * grip - bend * 0.9;
  const ax = (desired - r.vx) * (r.air ? 1.4 : 10);
  r.vx += ax * dt;
  r.x += r.vx * dt;
  r.d += r.speed * dt;
  walls(r);
  fly(r, r.length);
  r.following = false;
  advanceTraffic(r, dt);
  encounters(r, r);
  serveFare(r, dt);
  for (const b of r.rivals) {
    driveBot(
      b,
      r,
      r.rivals.find((a) => a !== b),
      dt,
    );
    fly(b, r.length);
    if (b.d < r.length) encounters(b, r);
    contact(r, b, b.d - r.d, 2.25, 4.6, r.length);
  }
  if (r.rivals.length === 2) {
    const [a, b] = r.rivals;
    contact(a, b, b.d - a.d, 2.25, 4.6, r.length);
  }
  r.blocked = r.following ? r.blocked + dt : 0;
  spring(
    r,
    "roll",
    clamp(0.003 * ax + 0.11 * bend + 0.006 * r.vx, -0.23, 0.23),
    128,
    15,
  );
  spring(
    r,
    "pitch",
    clamp(((r.speed - old) / dt) * 0.003, -0.09, 0.09),
    105,
    14,
  );
  spring(r, "bounce", 0, 230, 14);
  r.cameraX += (r.x - r.cameraX) * dt * 5.5;
  r.rank = 1 + r.rivals.filter((b) => b.d > r.d).length;
  r.done = r.d >= r.length;
}
