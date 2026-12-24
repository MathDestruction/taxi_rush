import assert from "node:assert/strict";
import { test } from "node:test";
import { raceGap } from "./src/rivals.js";
import { createRace, update } from "./src/race.js";
import { curvature, length } from "./src/track.js";

test("the split follows the next place, or the nearest pursuer when leading", () => {
  const r = createRace(length);
  assert.deepEqual(raceGap(r), { label: "To 2nd", value: "7 m" });
  r.d = 8.6;
  r.rank = 2;
  assert.deepEqual(raceGap(r), { label: "To 1st", value: "4 m" });
  r.rank = 1;
  r.d = 23;
  assert.deepEqual(raceGap(r), { label: "Lead", value: "10 m" });
  r.rivals.reverse();
  assert.deepEqual(raceGap(r), { label: "Lead", value: "10 m" });
  r.rivals[1].d = length + 40;
  r.rank = 2;
  assert.deepEqual(raceGap(r), { label: "1st", value: "Done" });
});

test("holding boost alone loses to both rivals while they stay below the player's boost speed", () => {
  const r = createRace(length, curvature);
  const fastest = [0, 0];
  for (let i = 0; i < 120 * 120 && !r.done; i++) {
    update(r, 0, true);
    for (let j = 0; j < 2; j++)
      fastest[j] = Math.max(fastest[j], r.rivals[j].speed);
  }
  assert(r.done);
  assert.equal(r.rank, 3);
  assert(fastest.every((v) => v <= 36 && v > 34));
});
