import { test } from "node:test";
import assert from "node:assert/strict";
import {
  advanceFrame,
  createRace,
  update,
  step,
  ramp,
  gap,
} from "./src/race.js";

function emptyRoad() {
  const r = createRace(1400);
  r.objects = [];
  r.speed = 29;
  return r;
}

test("a frame boundary never hands the previous braking step to the next input", () => {
  for (const pattern of [[1], [5, 2, 1, 4, 3]]) {
    const r = emptyRoad();
    r.rivals = [];
    let ticks = 0;
    let frame = 0;
    for (let i = 0; i < 250; i++) {
      const next = frame + pattern[i % pattern.length];
      const elapsed = ((next * 1000) / 30 - (frame * 1000) / 30) / 1000;
      advanceFrame(
        r,
        () => {
          ticks++;
          return { axis: 0, boost: false, brake: i % 2 === 0 };
        },
        elapsed,
      );
      assert.equal(ticks, next * 4);
      frame = next;
    }
  }
});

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

test("a roadworks barrier pushes inward and penalises sustained contact once", () => {
  const r = emptyRoad();
  r.rivals = [];
  r.x = 5.7;
  r.d = r.length * 0.245 - 1;
  for (let i = 0; i < 240; i++) update(r, 1, false);
  assert(r.x <= 1.401);
  assert.deepEqual(r.events, ["barrier"]);
  for (let i = 0; i < 180; i++) update(r, -0.4, false);
  assert(r.x < 0 && r.speed > 28);
});

test("holding brake at rest cannot slide a taxi sideways", () => {
  const r = emptyRoad();
  r.speed = 0;
  for (let i = 0; i < 120; i++) update(r, 1, false, true);
  assert.equal(r.d, 0);
  assert.equal(r.x, 0);
});

test("a clean close pass rewards once while a scrape earns nothing", () => {
  for (const [x, clean] of [
    [2.47, true],
    [2.05, false],
    [4, false],
  ]) {
    const r = emptyRoad();
    r.rivals = [];
    r.objects.push({ type: "car", d: 10, x, v: 14, cool: 0 });
    for (let i = 0; i < 250; i++) update(r, 0, false);
    assert.equal(r.charge > 0.65, clean);
    assert.equal(r.events.filter((e) => e === "near").length, clean ? 1 : 0);
  }
});

test("a clean pass reports only the charge that fits in the gauge", () => {
  for (const [charge, gain] of [
    [0.65, 10],
    [0.97, 3],
    [1, 0],
  ]) {
    const r = emptyRoad();
    r.rivals = [];
    r.charge = charge;
    r.objects.push({ type: "car", d: 10, x: 2.47, v: 14, cool: 0 });
    for (let i = 0; i < 150; i++) update(r, 0, false);
    assert.equal(r.stats.passes, 1);
    assert(r.near > 0);
    assert.equal(r.passGain, gain);
    assert.equal(r.charge, Math.min(1, charge + 0.1));
  }
});

test("a follower slows down without an unseen rear hit on the player", () => {
  const r = emptyRoad();
  r.rivals = [];
  r.speed = 12;
  r.objects.push({ type: "car", x: 0, d: -4.21, v: 18, cool: 0 });
  update(r, 0, false);
  assert(r.speed >= 12);
  assert(r.d - r.objects[0].d >= 4.19);
  assert(r.objects[0].v <= r.speed);
  assert.equal(r.stats.impacts, 0);
  assert.equal(r.vx, 0);
  assert.deepEqual(r.events, []);
});

test("parking on a pothole or charge never retriggers it", () => {
  for (const type of ["hole", "charge"]) {
    const r = emptyRoad();
    r.rivals = [];
    r.speed = 0;
    r.objects.push({ type, d: 0, x: 0, v: 0, cool: 0 });
    for (let i = 0; i < 600; i++) update(r, 0, false, true);
    assert.deepEqual(r.events, [type]);
  }
});

test("the open flyover gap has no invisible side walls", () => {
  const r = emptyRoad();
  r.rivals = [];
  r.d = r.length * 0.47 + ramp - 0.1;
  r.x = 4;
  for (let i = 0; i < 170; i++) update(r, 1, false);
  assert.deepEqual(r.events, ["jump", "land"]);
  assert.equal(r.speed, 29);
});

test("taxis passing above one another can only collide at overlapping heights", () => {
  const r = emptyRoad();
  r.rivals.length = 1;
  r.d = r.length * 0.47 + ramp - 0.1;
  r.speed = 37.5;
  const bot = r.rivals[0];
  Object.assign(bot, { d: r.d + 11.75, x: 0, target: 0, speed: 26 });
  for (let i = 0; i < 77; i++) update(r, -1, true);
  assert(!r.hit);
  assert(bot.air && bot.lift > 0);
});

test("run totals survive feedback consumption and reset on retry", () => {
  const r = emptyRoad();
  r.rivals = [];
  r.objects.push(
    { type: "charge", x: 0, d: 2, v: 0, cool: 0 },
    { type: "car", x: -2.45, d: 7, v: 12, cool: 0 },
    { type: "hole", x: 0, d: 40, v: 0, cool: 0 },
  );
  for (let i = 0; i < 300; i++) {
    update(r, 0, false);
    r.events.length = 0;
  }
  assert.deepEqual(r.stats, { pickups: 1, passes: 1, impacts: 1 });
  assert.deepEqual(createRace(1400).stats, {
    pickups: 0,
    passes: 0,
    impacts: 0,
  });
});
