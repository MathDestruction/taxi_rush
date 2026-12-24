import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera } from "three";
import { chase } from "./src/camera.js";
import { createRace, update } from "./src/race.js";
import { length } from "./src/track.js";
import { potholeWarning } from "./src/warnings.js";

function project(r, camera) {
  chase(camera, r, false);
  camera.updateMatrixWorld();
  return potholeWarning(r, camera);
}

test("every collision line gets a visible warning for 1.5 seconds, even at full boost", () => {
  const r = createRace(length);
  for (const aspect of [360 / 876, 844 / 390]) {
    const camera = new PerspectiveCamera(57, aspect, 0.1, 280);
    for (const speed of [29, 37.5]) {
      r.speed = speed;
      r.thrust = Number(speed > 29);
      for (const hole of r.objects.filter((o) => o.type === "hole")) {
        for (const offset of [-1.37, 0, 1.37]) {
          r.x = r.cameraX = hole.x + offset;
          for (let i = 0; i <= 15; i++) {
            const distance = 1.61 + (speed * i) / 10;
            r.d = hole.d - distance;
            const w = project(r, camera);
            assert(
              w?.danger,
              `no danger warning approaching ${hole.d} at ${distance} m`,
            );
            assert(Math.abs(w.distance - distance) < 1e-6);
            assert(w.x > 0 && w.x < 1 && w.y > 0.25 && w.y <= 0.46);
          }
        }
      }
    }
  }
});

test("warnings agree with contact, allow grazing the rim and clear after passing", () => {
  const camera = new PerspectiveCamera(57, 390 / 844, 0.1, 280);
  for (const offset of [0, 1.5]) {
    const r = createRace(length);
    const hole = r.objects.find((o) => o.type === "hole");
    r.objects = [hole];
    r.rivals = [];
    r.speed = 29;
    assert.equal(project(r, camera), null);
    r.x = r.cameraX = hole.x + offset;
    r.d = hole.d - 5;
    assert.equal(project(r, camera).danger, !offset);
    for (let tick = 0; tick < 25; tick++) update(r, 0, false);
    assert.equal(r.stats.impacts, Number(!offset));
    assert.equal(project(r, camera), null);
  }
});
