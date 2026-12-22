export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const step = 1 / 120;
export const ramp = 30,
  gap = 36;
export function height(d) {
  if (d < 0 || d > gap + 60) return 0;
  if (d < ramp) return d * 0.16;
  if (d < ramp + gap) {
    const t = (d - ramp) / gap;
    return 4.8 + 12 * t * (1 - t);
  }
  return (gap + 60 - d) * 0.16;
}
export function createRace(length, curvature = () => 0) {
  const objects = [];
  const add = (type, d, x, v = 0) =>
    objects.push({ type, d, x, base: x, v, cool: 0 });
  const rivals = [
    { d: 7, x: -4, side: -1 },
    { d: 13, x: 4, side: 1 },
  ];
  for (const b of rivals)
    Object.assign(b, {
      vx: 0,
      speed: 5,
      target: b.x,
      think: 0,
      charge: 0,
      active: false,
      hit: 0,
    });
  for (let i = 0; i < 18; i++) {
    let d = 45 + (i * length) / 18;
    if (i !== 8) add("charge", d, [0, -4, 3, 5, -2, 1, -5, 4][i % 8]);
    if (i !== 8 && i !== 9)
      add("hole", d + 23, [2, 0, -3, 4, -5, 1, 5, -1][i % 8]);
  }
  for (let i = 0; i < 16; i++) {
    const type = ["bike", "car", "bus", "car"][i % 4];
    add(
      type,
      36 + (i * length) / 16,
      [-2, 4, -5, 0, 5, -4, 5, -3][i % 8],
      type === "bus" ? 10 : 14 + (i % 5),
    );
  }
  return {
    length,
    curvature,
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
    lift: 0,
    steer: 0,
    objects,
    rivals,
    time: 0,
    d: 0,
    x: 0,
    vx: 0,
    speed: 0,
    charge: 0.65,
    hit: 0,
    glow: 0,
    rank: 3,
    active: false,
    done: false,
  };
}
export const edge = 6.8;
const relative = (a, b, length) =>
  ((a - b + 1.5 * length) % length) - length / 2;
const widths = { car: 2.15, bus: 2.15, bike: 1.55, hole: 1.65, charge: 1.8 };
const reach = (o) =>
  o.type === "bus" ? 6.8 : o.type === "bike" ? 3.1 : o.v ? 4.2 : 1.6;
function spring(r, key, target, k, damping) {
  const velocity = key + "V";
  r[velocity] += ((target - r[key]) * k - r[velocity] * damping) * step;
  r[key] += r[velocity] * step;
}

// Compare open passing lines at predicted time of contact. Reconsider at 8 Hz.
function plan(b, r, other) {
  let best = Infinity;
  const nearby = r.objects.filter((o) => {
    const z = relative(o.d, b.d, r.length);
    return z > -5 && z < 49 && !o.cool;
  });
  for (let x = -6; x <= 6; x += 1.5) {
    let cost =
      0.37 * Math.abs(b.x - x) +
      0.18 * Math.abs(b.target - x) +
      0.08 * Math.abs(x - b.side * 3);
    for (const o of nearby) {
      const z = relative(o.d, b.d, r.length);
      const eta = Math.max(0, z) / Math.max(5, b.speed - o.v);
      if (eta > 1.65) continue;
      const ox =
        o.type === "bike"
          ? o.base + 1.45 * Math.sin((r.time + eta) * 1.4 + o.base)
          : o.x;
      const dx = Math.abs(x - ox);
      if (o.type === "charge") {
        if (z > 0 && dx < 1.4) cost -= 5 - dx;
      } else if (dx < widths[o.type] + 0.6) cost += 24 / (0.5 + eta);
    }
    for (const a of [r, other]) {
      if (Math.abs(a.d - b.d) < 13 && Math.abs(x - a.x) < 2.6) cost += 16;
    }
    if (cost < best) {
      best = cost;
      b.aim = x;
    }
  }
  b.target = b.aim;
}
function driveBot(b, r, other) {
  b.think -= step;
  if (b.think <= 0) {
    plan(b, r, other);
    b.think = 0.125;
  }
  b.vx += (clamp((b.target - b.x) * 4, -8, 8) - b.vx) * step * 10;
  b.x = clamp(b.x + b.vx * step, -edge, edge);
  b.hit = Math.max(0, b.hit - step);
  b.active = b.charge > 0 && !b.hit;
  if (b.active) b.charge -= step;
  const pace = 29 + b.side * 0.55 + clamp((r.d - b.d) * 0.04, -2, 2);
  b.speed += ((b.active ? 37 : pace) - b.speed) * step * (b.hit ? 0.5 : 2);
  b.d += b.speed * step;
  for (const o of r.objects) {
    if (o.cool || Math.abs(o.x - b.x) > widths[o.type]) continue;
    const z = relative(o.d, b.d, r.length);
    if (Math.abs(z) > reach(o)) continue;
    if (o.type === "charge") {
      o.cool = 2;
      b.charge = 1.05;
    } else if (!b.hit && z > 0) {
      b.speed *= 0.8;
      b.hit = 0.65;
    }
  }
}
function impact(r, kind, side, loss) {
  if (r.hit) return;
  r.hit = 0.52;
  r.shock = 1;
  r.speed *= 1 - loss;
  r.vx = side * 6 + r.vx * 0.25;
  r.rollV += side * 1.6;
  r.bounceV = kind === "hole" ? 3.6 : 1.6;
  r.events.push(kind);
}
function contact(r, o, z, width, depth) {
  const dx = r.x - o.x;
  if (Math.abs(z) > depth + 0.2 || Math.abs(dx) > width + 0.15)
    o.contact = false;
  if (Math.abs(z) >= depth || Math.abs(dx) >= width) return;
  const side = Math.sign(dx) || (r.x > 0 ? -1 : 1);
  const glance = Math.abs(dx) > width * 0.62;
  if (!o.contact)
    impact(r, glance ? "scrape" : "crash", side, glance ? 0.08 : 0.18);
  o.contact = true;
  // Keep bumpers apart on direct hits. Steer around to pass.
  if (!glance && Math.abs(z) > depth - 0.65) {
    if (z > 0) {
      r.d -= depth - z;
      r.speed = Math.min(r.speed, o.v ?? o.speed);
    } else {
      o.d -= depth + z;
      if (o.speed) o.speed = Math.min(o.speed, r.speed);
    }
  } else {
    r.x = clamp(o.x + side * width, -edge, edge);
    o.x = r.x - side * width;
    if (r.vx * side < 0) r.vx = 0;
  }
}
export function update(r, axis, boost, brake = false) {
  if (r.done) return;
  const dt = step;
  r.time += dt;
  r.hit = Math.max(0, r.hit - dt);
  r.glow = Math.max(0, r.glow - dt);
  r.shock *= 0.956;
  const curve = r.curvature(r.d);
  const bend = clamp((curve * r.speed * r.speed) / 25, -1, 1);
  r.braking = brake && !r.air;
  r.empty = boost && !brake && r.charge <= 0;
  const active = boost && !brake && r.charge > 0;
  if (active && !r.active) r.events.push("boost");
  r.active = active;
  if (active) r.charge = Math.max(0, r.charge - dt * 0.16);
  r.thrust += (Number(active) - r.thrust) * dt * 7;
  r.steer += (axis - r.steer) * dt * 19;
  const old = r.speed;
  if (!r.air) {
    if (brake) r.speed = Math.max(0, r.speed - 28 * dt);
    else
      r.speed +=
        ((active ? 37.5 : 29) - r.speed) * dt * (r.hit > 0.3 ? 0.55 : 2.25);
  }
  const desired = r.steer * (8 + Math.min(4, r.speed * 0.15)) - bend * 3.2;
  const ax = (desired - r.vx) * (r.air ? 1.4 : 10);
  r.vx += ax * dt;
  r.x += r.vx * dt;
  if (Math.abs(r.x) > edge) {
    const s = Math.sign(r.x);
    if (Math.abs(r.vx) > 4) impact(r, "scrape", -s, 0.08);
    r.x = s * edge;
    r.vx = -s * Math.min(2, Math.abs(r.vx) * 0.35);
  }
  r.d += r.speed * dt;
  const fromLip = r.d - r.length * 0.47 - ramp;
  if (!r.air && fromLip >= 0 && fromLip < gap) {
    r.air = true;
    r.speed = Math.max(26, r.speed);
    r.events.push("jump");
  }
  if (r.air && fromLip >= gap) {
    r.air = false;
    r.bounceV = -3.8;
    r.pitchV = -1;
    r.shock = 0.48;
    r.events.push("land");
  }
  const t = clamp(fromLip / gap, 0, 1);
  r.lift = 4 * t * (1 - t) * (r.speed * 0.14 - 3);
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
  r.cameraX += (r.x - r.cameraX) * dt * 9;
  for (const o of r.objects) {
    o.d += o.v * dt;
    if (o.type === "bike")
      o.x = o.base + Math.sin(r.time * 1.4 + o.base) * 1.45;
    o.cool = Math.max(0, o.cool - dt);
    const z = relative(o.d, r.d, r.length);
    if (o.v) {
      if (!r.air) contact(r, o, z, widths[o.type], reach(o));
      continue;
    }
    if (o.cool || Math.abs(z) > 1.6 || Math.abs(o.x - r.x) > widths[o.type])
      continue;
    if (o.type === "charge") {
      o.cool = 2;
      r.charge = Math.min(1, r.charge + 0.38);
      r.glow = 0.4;
      r.events.push("charge");
    } else if (!r.air) {
      o.cool = 1.3;
      impact(r, "hole", Math.sign(r.x - o.x) * 0.45, 0.25);
    }
  }
  for (const b of r.rivals) {
    driveBot(
      b,
      r,
      r.rivals.find((a) => a !== b),
    );
    if (!r.air) contact(r, b, b.d - r.d, 2.25, 4.6);
  }
  r.rank = 1 + r.rivals.filter((b) => b.d > r.d).length;
  r.done = r.d >= r.length;
}
