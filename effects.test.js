import { test } from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { impactEffects } from "./src/effects.js";
import { createRace } from "./src/race.js";
import { length } from "./src/track.js";

test("impact effects freeze with the clock, hide for reduced motion and reuse meshes on retry", () => {
  const scene = new Scene(),
    draw = impactEffects(scene, { bike: 0x00c5c0 });
  const r = createRace(length);
  const o = r.objects.find((o) => o.type === "bike");
  r.time = 1.2;
  o.out = { time: 1, side: 1, speed: 32 };
  r.strike = { time: 1, d: o.d, x: o.x, speed: 29, kind: "spin" };
  draw(r, false);
  assert.equal(scene.children.length, 2);
  const [pieces, bike] = scene.children;
  assert(pieces.visible && bike.visible && bike.position.y > 2);
  const pos = bike.position.clone(),
    matrices = pieces.instanceMatrix.array.slice();
  draw(r, false);
  assert(pos.equals(bike.position));
  assert.deepEqual(matrices, pieces.instanceMatrix.array);
  draw(r, true);
  assert(!pieces.visible && !bike.visible);
  draw(r, false);
  draw(createRace(length), false);
  assert(!pieces.visible && !bike.visible);
  draw(r, false);
  assert.equal(scene.children.length, 2);
  r.time += 1;
  draw(r, false);
  assert(!pieces.visible && !bike.visible);
});
