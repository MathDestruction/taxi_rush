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
export function createRace(length) {
  const objects = [];
  const add = (type, d, x, v = 0) =>
    objects.push({ type, d, x, base: x, v, cool: 0 });
  const rivals = [
    { d: 7, x: -4, side: -1 },
    { d: 13, x: 4, side: 1 },
  ];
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
export function update(r, axis, boost, brake = false) {
  if (r.done) return;
  const dt = step;
  r.time += dt;
  r.hit = Math.max(0, r.hit - dt);
  r.glow = Math.max(0, r.glow - dt);
  r.braking = brake;
  r.active = !brake && boost && r.charge > 0;
  if (r.active) r.charge = Math.max(0, r.charge - dt * 0.16);
  r.vx += (axis * 12 - r.vx) * dt * 13;
  r.x = clamp(r.x + r.vx * dt, -6.8, 6.8);
  if (Math.abs(r.x) === 6.8) r.vx = 0;
  if (brake) r.speed = Math.max(Math.min(9, r.speed), r.speed - 32 * dt);
  else
    r.speed +=
      ((r.active ? 37.5 : 29) - r.speed) * dt * (r.hit > 0.36 ? 0.35 : 2.1);
  r.d += r.speed * dt;
  for (const o of r.objects) {
    o.d += o.v * dt;
    if (o.type === "bike")
      o.x = o.base + Math.sin(r.time * 1.4 + o.base) * 1.45;
    o.cool = Math.max(0, o.cool - dt);
    const delta = ((o.d - r.d + 1.5 * r.length) % r.length) - r.length / 2;
    const width = {
      charge: 1.85,
      hole: 1.65,
      bike: 1.35,
      car: 1.93,
      bus: 2.15,
    }[o.type];
    // Keep the impact latched until the taxi has cleared this vehicle.
    if (o.contact && (Math.abs(delta) > 8 || Math.abs(o.x - r.x) > width + 0.3))
      o.contact = false;
    if (
      o.contact &&
      o.v &&
      Math.abs(delta) < (o.type === "bus" ? 6.8 : 4.2) &&
      Math.abs(o.x - r.x) < width
    ) {
      const side = o.x > r.x ? 1 : -1;
      o.x = clamp(r.x + side * width, -6.8, 6.8);
      r.x = clamp(o.x - side * width, -6.8, 6.8);
    }
    if (
      o.contact ||
      o.cool ||
      Math.abs(delta) > (o.type === "bus" ? 6 : o.v ? 3 : 1.6) ||
      Math.abs(o.x - r.x) > width
    )
      continue;
    if (o.type === "charge") {
      o.cool = 100;
      r.charge = Math.min(1, r.charge + 0.38);
      r.glow = 0.45;
    } else if (!r.hit) {
      o.contact = true;
      o.cool = 1.3;
      r.hit = 0.64;
      r.speed *= o.type === "hole" ? 0.72 : 0.81;
      r.vx = r.x > o.x ? 6 : -6;
    }
  }
  for (const b of r.rivals) {
    const target = b.side * (3.6 + 2 * Math.sin(b.d * 0.018));
    const blocked = r.objects.find(
      (o) =>
        o.type !== "charge" &&
        o.d > b.d &&
        o.d < b.d + 25 &&
        Math.abs(o.x - b.x) < 2.4,
    );
    const aim = blocked
      ? clamp(blocked.x + (blocked.x > 0 ? -3 : 3), -6, 6)
      : target;
    b.x += clamp(aim - b.x, -1, 1) * dt * 6;
    b.d +=
      dt *
      (30.3 +
        b.side * 0.5 +
        2.7 * Math.sin(r.time * 0.7 + b.side) +
        clamp((r.d - b.d) * 0.055, -3, 3)) *
      Math.min(1, 0.3 + r.time);
    if (Math.abs(b.d - r.d) < 4.5 && Math.abs(b.x - r.x) < 2.2) {
      b.x = clamp(r.x + (b.x > r.x ? 2.2 : -2.2), -6.8, 6.8);
    }
  }
  r.rank = 1 + r.rivals.filter((b) => b.d > r.d).length;
  r.done = r.d >= r.length;
}
