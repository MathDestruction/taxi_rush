import { test } from "node:test";
import assert from "node:assert/strict";
import { length } from "./src/track.js";
import {
  flyover,
  bridge,
  limit,
  roadObjects,
  bays,
  bayLength,
  bayEdge,
  cargo,
} from "./src/course.js";
import {
  advanceTraffic,
  trafficX,
  relative,
  reach,
  widths,
} from "./src/traffic.js";

test("a delivery rider indicates before each change of line", () => {
  const rider = roadObjects(length).find((o) => o.type === "bike");
  let previous = rider.x,
    direction = 0,
    signal = 0;
  const turns = [];
  for (let tick = 1; tick <= 12 * 120; tick++) {
    const time = tick / 120;
    advanceTraffic({ objects: [rider], length, time }, 1 / 120);
    if (signal !== rider.signal) {
      signal = rider.signal;
      if (signal) turns.push({ signal, time });
    }
    const move = rider.x - previous;
    if (Math.abs(move) > 0.001 && direction !== Math.sign(move)) {
      direction = Math.sign(move);
      assert.equal(signal, direction);
      assert(time - turns.at(-1).time > 0.75);
    }
    assert(Math.abs(move) < 0.03);
    previous = rider.x;
  }
  assert.deepEqual(
    turns.map((t) => t.signal),
    [1, -1],
  );
});

test("hatchback lights precede braking and it returns to cruise", () => {
  const car = roadObjects(length).find((o) => o.type === "car");
  let firstLight,
    firstDecel,
    slowest = car.v;
  for (let tick = 1; tick <= 16 * 120; tick++) {
    const time = tick / 120;
    advanceTraffic({ objects: [car], length, time }, 1 / 120);
    if (car.braking) firstLight ??= time;
    if (car.v < car.cruise) firstDecel ??= time;
    slowest = Math.min(slowest, car.v);
  }
  assert(firstDecel - firstLight > 0.45);
  assert(slowest < car.cruise - 4);
  assert.equal(car.v, car.cruise);
});

test("civilian traffic follows the tapers and skirts the jump", () => {
  for (const o of roadObjects(length).filter((o) => o.cruise)) {
    for (let d = 0; d < length; d += 2) {
      const x = trafficX(o, d, length, d / o.v);
      const local = d - flyover(length);
      if (local >= 0 && local <= bridge) assert(x < -9 && x > -21);
      if (local < -110 || local > bridge + 110)
        assert(Math.abs(x) <= limit(d, Math.sign(x), length));
    }
  }
  assert.equal(relative(6080, 20, 2000), 60);
  assert.equal(relative(20, 6080, 2000), -60);
});

test("traffic leaves room for merges, cargo and optional fares over a full trip", () => {
  const objects = roadObjects(length).filter((o) => o.cruise);
  for (const o of objects) o.x = trafficX(o, o.d, length, 0);
  const r = { objects, length, time: 0 };
  for (let tick = 1; tick <= 90 * 30; tick++) {
    r.time = tick / 30;
    advanceTraffic(r, 1 / 30);
    for (let i = 0; i < objects.length; i++) {
      const a = objects[i];
      assert(Math.abs(a.yaw) < 0.65, `sudden turn near ${a.d}`);
      for (const stop of bays) {
        const z = stop.at * length - a.d;
        if (z >= 0 && z <= bayLength) assert(a.x * stop.side + 1.1 <= bayEdge);
      }
      for (const box of cargo)
        if (Math.abs(box.at * length - a.d) < 5)
          assert(a.x * box.side + 1.1 < 4.6);
      for (let j = 0; j < i; j++) {
        const b = objects[j];
        const z = Math.abs(relative(a.d, b.d, length));
        if (z >= reach(a) + reach(b) - 4.6) continue;
        assert(Math.abs(a.x - b.x) >= widths[a.type] + widths[b.type] - 2.2);
      }
    }
  }
});

test("cars and buses indicate at least a second before leaving and rejoining their line", () => {
  for (const [type, start, back, duration, period] of [
    ["car", 3, 11, 2.4, 16],
    ["bus", 5, 13, 3.3, 24],
  ]) {
    const o = roadObjects(length).find((v) => v.type === type);
    const r = { objects: [o], length, time: 0 };
    // Isolate the manoeuvre from kerb space and roadworks.
    const sample = (time) => {
      r.time = time;
      o.d = 20;
      advanceTraffic(r, 1 / 120);
      return o.x;
    };
    assert.equal(sample(start - 1), o.base);
    assert.equal(o.signal, -1);
    assert(sample(start + duration / 2) < o.base - 1);
    assert.equal(o.signal, -1);
    const inside = sample(start + duration + 0.1);
    assert.equal(o.signal, 0);
    assert.equal(sample(back - 1), inside);
    assert.equal(o.signal, 1);
    assert(sample(back + duration / 2) > inside + 1);
    assert.equal(o.signal, 1);
    assert.equal(sample(period), o.base);
    assert.equal(o.signal, 0);
    if (type === "bus") {
      assert(inside < -5.8);
      for (let i = 0; i < 24 * 120; i++) {
        sample(i / 120);
        if (i === 10 * 120) assert(o.braking && o.v <= 5.1);
      }
      assert.equal(o.v, o.cruise);
    }
  }
});
