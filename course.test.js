import { test } from "node:test";
import assert from "node:assert/strict";
import { length, point, curvature } from "./src/track.js";
import {
  districts,
  districtAt,
  edge,
  limit,
  works,
  flyover,
  ramp,
  gap,
  roadObjects,
  bypass,
} from "./src/course.js";

test("the six-district loop closes smoothly and fits a 60–90 second trip", () => {
  assert(length / 29 > 60 && length / 29 < 90);
  assert(point(0).distanceTo(point(length)) < 0.001);
  assert(point(-2).distanceTo(point(length - 2)) < 0.001);
  assert.equal(districts.length, 6);
  for (const district of districts)
    assert.equal(districtAt(district.from + 0.001), district);
  for (let d = 0; d < length; d++) assert(Math.abs(curvature(d)) < 0.02);
});

test("every roadworks taper leaves a continuous passable corridor", () => {
  assert(works.length >= 3);
  for (const zone of works) {
    const start = zone.at * length;
    const open = -zone.side;
    assert.equal(limit(start, zone.side, length), edge);
    assert(limit(start + 42, zone.side, length) < edge - 4);
    for (let d = start; d < start + 100; d++) {
      const a = limit(d, zone.side, length);
      assert.equal(limit(d, open, length), edge);
      assert(a >= 0 && a <= edge);
      assert(Math.abs(a - limit(d - 1, zone.side, length)) < 0.5);
    }
    assert.equal(limit(start + 100, zone.side, length), edge);
  }
});

test("the jump and landing are clear, and pickups avoid hazards and barriers", () => {
  const objects = roadObjects(length);
  const pickups = objects.filter((o) => o.type === "charge");
  const holes = objects.filter((o) => o.type === "hole");
  assert(pickups.length >= 22 && holes.length >= 16);
  for (const o of [...pickups, ...holes]) {
    const local = o.d - flyover(length);
    assert(local < -12 || local > ramp * 2 + gap + 12);
    assert(Math.abs(o.x) < limit(o.d, Math.sign(o.x), length) - 0.2);
  }
  for (const c of pickups)
    for (const h of holes) {
      if (Math.abs(c.d - h.d) < 35) assert(Math.abs(c.x - h.x) > 2.3);
    }
  for (let d = 0; d <= ramp * 2 + gap; d++) assert.equal(bypass(d), 1);
});
