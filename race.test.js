import { test } from "node:test";
import assert from "node:assert/strict";
import { createRace, update, step, ramp, gap } from "./src/race.js";

function emptyRoad() {
  const r = createRace(1400);
  r.objects = [];
  r.speed = 29;
  return r;
}

test("steering reverses progressively, then settles without lane snapping", () => {
  const r = emptyRoad();
  for (let i = 0; i < 24; i++) update(r, 1, false);
  assert(r.roll > 0);
  update(r, -1, false);
  assert(r.vx > 0);
  for (let i = 0; i < 90; i++) update(r, 0, false);
  assert(Math.abs(r.vx) < 0.01 && r.x > 1 && r.x < 3);
});

test("braking wins over boost and preserves charge", () => {
  const r = emptyRoad();
  for (let i = 0; i < 60; i++) update(r, 0, true, true);
  assert.equal(r.charge, 0.65);
  assert(r.speed < 16 && r.pitch < 0);
});

test("one sustained rear contact costs speed once and keeps the car ahead", () => {
  const r = emptyRoad();
  r.objects.push({ type: "car", x: 0, d: 5, v: 12, cool: 0 });
  for (let i = 0; i < 120; i++) update(r, 0, false);
  assert.deepEqual(r.events, ["crash"]);
  assert(r.objects[0].d - r.d >= 4.19);
});

test("a rival can take a charge before the player", () => {
  const r = emptyRoad();
  r.objects.push({ type: "charge", x: -4, d: 7, v: 0, cool: 0 });
  update(r, 0, false);
  assert(r.objects[0].cool > 0 && r.rivals[0].charge > 0);
});

test("boosted takeoff clears the gap faster and higher, with one landing", () => {
  function fly(speed) {
    const r = emptyRoad();
    r.d = r.length * 0.47 + ramp - 0.03;
    r.speed = speed;
    let peak = 0;
    for (let i = 0; i < 300; i++) {
      update(r, 0, false, true);
      peak = Math.max(peak, r.lift);
      if (!r.air) break;
    }
    assert.deepEqual(r.events, ["jump", "land"]);
    assert(r.d >= r.length * 0.47 + ramp + gap);
    assert(r.bounceV < 0);
    return { peak, time: r.time };
  }
  const slow = fly(12),
    fast = fly(37);
  assert(fast.peak > slow.peak && fast.time < slow.time);
});

test("race finishes and stops advancing", () => {
  const r = createRace(1400);
  for (let i = 0; i < 100 / step && !r.done; i++) update(r, 0, false);
  assert(r.done && r.rank >= 1 && r.rank <= 3);
  const time = r.time;
  update(r, 1, true);
  assert.equal(r.time, time);
});
