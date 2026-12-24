import { test } from "node:test";
import assert from "node:assert/strict";
import { bayEdge, bayLength, bays, roadObjects } from "./src/course.js";
import { fareSpeed, fareReward, upcomingFare } from "./src/fares.js";
import { createRace, update } from "./src/race.js";
import { length } from "./src/track.js";
import { reach, widths } from "./src/traffic.js";

function road() {
  const r = createRace(length);
  r.rivals = [];
  r.objects = [];
  return r;
}
test("each marked bay grants one fare and 35% boost after a deliberate brake", () => {
  const r = road();
  r.charge = 0;
  for (const [i, stop] of r.stops.entries()) {
    r.d = stop.d - bayLength - 10;
    r.speed = 29;
    r.x = stop.side * (bayEdge + 0.1);
    assert.equal(upcomingFare(r), stop);
    for (let tick = 0; tick < 50; tick++) update(r, 0, false);
    assert(r.d > stop.d - bayLength);
    assert(!stop.taken, "driving through at cruising speed should miss");
    for (let tick = 0; tick < 90; tick++) update(r, 0, false, true);
    assert(stop.taken);
    assert.equal(r.fares, i + 1);
    assert.equal(r.fareGain, i === 2 ? 30 : 35);
    assert.equal(r.stats.pickups, 0);
    assert.equal(r.charge, Math.min(1, r.fares * fareReward));
    assert(r.fareFlash > 0);
    assert.equal(upcomingFare(r), undefined);
  }
  assert.equal(r.events.length, bays.length);
  assert.equal(r.stats.impacts, 0);
  assert(!createRace(length).stops.some((s) => s.taken));
});
test("a fare is optional and uses the visible speed and the painted side", () => {
  for (const [offset, x, kmh, expected] of [
    [5, bayEdge, fareSpeed, true],
    [5, bayEdge, fareSpeed + 1, false],
    [5, bayEdge - 0.1, 60, false],
    [5, -bayEdge, 60, false],
    [bayLength + 1, 5, 60, false],
    [-1, 5, 60, false],
  ]) {
    const r = road(),
      s = r.stops[0];
    r.d = s.d - offset;
    r.x = x * s.side;
    r.speed = kmh / 3.6;
    update(r, 0, false);
    assert.equal(s.taken, expected);
    assert.equal(r.stats.impacts, 0);
    if (!expected) assert.equal(r.charge, 0.65);
  }
});

test("cargo breaks once, then a taxi can drive straight through its original position", () => {
  const remaining = [];
  for (const boost of [false, true]) {
    const r = road();
    const box = roadObjects(length).find((o) => o.type === "crate");
    r.objects = [box];
    r.d = box.d - reach(box) - 0.05;
    r.x = box.x;
    r.speed = 29;
    update(r, 0, boost);
    assert.equal(r.hitKind, "crate");
    assert(box.out);
    remaining.push(r.speed);
    for (let i = 0; i < 80; i++) update(r, 0, false);
    r.d = box.d - 1;
    r.x = box.x;
    update(r, 0, false);
    assert.equal(r.stats.impacts, 1);
    assert.equal(r.stats.passes, 0);
    assert(!r.hit);
    assert(!createRace(length).objects.find((o) => o.type === "crate").out);
  }
  assert(remaining[1] - remaining[0] > 4);
});
test("only a hard bumper hit spins light traffic clear and never counts as a close pass", () => {
  for (const [type, speed, boost, glance, spin] of [
    ["bike", 29, false, false, true],
    ["bike", 18, false, false, false],
    ["bike", 37, true, true, false],
    ["car", 29, false, false, false],
    ["car", 29, true, false, false],
    ["car", 37, true, false, true],
    ["car", 37, true, true, false],
    ["bakkie", 37, true, false, false],
    ["bus", 37, true, false, false],
  ]) {
    const r = road(),
      o = roadObjects(length).find((v) => v.type === type);
    o.d = 30 + reach(o) + 0.01;
    o.phase = 0;
    r.objects = [o];
    r.d = 30;
    r.speed = speed;
    r.x = o.x - (glance ? Math.sign(o.x) * (widths[type] - 0.2) : 0);
    update(r, 0, boost);
    assert.equal(!!o.out, spin, JSON.stringify({ type, speed, boost, glance }));
    assert.equal(r.stats.impacts, 1);
    assert.equal(r.following, !glance && !spin);
    if (spin) {
      const d = o.d;
      for (let i = 0; i < 180; i++) update(r, 0, boost);
      assert.equal(o.d, d);
      assert(r.d > d + 10);
      assert.equal(r.stats.impacts, 1);
      assert.equal(r.stats.passes, 0);
    }
  }
});
