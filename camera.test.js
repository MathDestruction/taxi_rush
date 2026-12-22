import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3, Object3D } from "three";
import { chase } from "./src/camera.js";
import { limit } from "./src/course.js";
import { frame, length } from "./src/track.js";

function pose(d, side, turn) {
  const x = side * (limit(d, side, length) - (turn ? 0.8 : 0));
  return {
    d,
    x,
    cameraX: x - turn * 0.9,
    vx: 9 * turn,
    roll: 0.12 * turn,
    speed: 29,
    thrust: 0,
    lift: 0,
    bounce: 0,
    shock: 0,
    time: 0,
  };
}

test("both sides of the taxi stay on screen near the kerb and through reversals", () => {
  const taxi = new Object3D(),
    corner = new Vector3();
  for (const aspect of [360 / 800, 844 / 390]) {
    const cam = new PerspectiveCamera(57, aspect, 0.1, 280);
    let furthest = 0;
    for (let d = 0; d < length; d += 10) {
      for (const side of [-1, 1])
        for (const turn of [-1, 0, 1]) {
          const r = pose(d, side, turn);
          chase(cam, r, false);
          cam.updateMatrixWorld();
          const { p, yaw } = frame(d, r.x);
          taxi.position.copy(p);
          taxi.rotation.set(
            0,
            yaw - Math.atan2(r.vx, r.speed) * 0.5,
            r.roll,
            "YXZ",
          );
          taxi.updateMatrixWorld();
          for (const x of [-1.12, 1.12])
            for (const z of [-2.3, 2.3]) {
              for (const y of [0, 2.36]) {
                const ndc = corner
                  .set(x, y, z)
                  .applyMatrix4(taxi.matrixWorld)
                  .project(cam);
                furthest = Math.max(furthest, Math.abs(ndc.x));
              }
            }
        }
    }
    assert(
      furthest < 0.96,
      `Horizontal projection at aspect ${aspect} reached ${furthest}`,
    );
  }
});

test("reduced motion keeps boost zoom, banking and impact shake off", () => {
  const camera = new PerspectiveCamera(57, 844 / 390, 0.1, 280);
  const r = pose(218, 1, 0);
  chase(camera, r, true);
  const still = camera.clone();
  chase(
    camera,
    { ...r, thrust: 1, roll: 0.2, shock: 0.8, time: 0.3, bounce: 0.1 },
    true,
  );
  assert(camera.position.equals(still.position));
  assert(camera.quaternion.equals(still.quaternion));
  assert.equal(camera.fov, still.fov);
});

test("portrait framing keeps the centre of the road in view 35 metres ahead", () => {
  const camera = new PerspectiveCamera(57, 360 / 800, 0.1, 280);
  for (let d = 0; d < length; d += 10) {
    for (const side of [-1, 0, 1])
      for (const turn of [-1, 0, 1]) {
        const r = pose(d, side, turn);
        chase(camera, r, false);
        camera.updateMatrixWorld();
        const centre = frame(d + 35, 0).p.project(camera);
        assert(Math.abs(centre.x) < 1, `Lost the approach at ${d} m`);
      }
  }
});

function rearFraming(aspect, thrust, reduced = false) {
  const camera = new PerspectiveCamera(57, aspect, 0.1, 280);
  const r = { ...pose(55, 0, 0), thrust, speed: thrust ? 37.5 : 29 };
  chase(camera, r, reduced);
  camera.updateMatrixWorld();
  const rear = (side, y) => {
    const { p, yaw } = frame(r.d);
    return new Vector3(side, y, 2.3)
      .applyAxisAngle(new Vector3(0, 1, 0), yaw)
      .add(p)
      .project(camera);
  };
  return {
    width: (rear(1.1, 1).x - rear(-1.1, 1).x) / 2,
    bottom: (1 - rear(0, 0).y) / 2,
    height: camera.position.y,
  };
}

test("lower chase view and boost pullback leave room for the phone controls", () => {
  for (const aspect of [390 / 844, 844 / 390, 16 / 9]) {
    const cruise = rearFraming(aspect, 0);
    const boost = rearFraming(aspect, 1);
    assert(cruise.height < 4);
    assert(cruise.bottom > 0.72 && cruise.bottom < 0.83);
    if (aspect < 1) assert(cruise.width > 0.44 && cruise.width < 0.51);
    assert(
      boost.width / cruise.width > 0.77 && boost.width / cruise.width < 0.86,
    );
    assert(boost.bottom < cruise.bottom - 0.035);
    assert.deepEqual(
      rearFraming(aspect, 0, true),
      rearFraming(aspect, 1, true),
    );
  }
});

test("follow delay lets the taxi move across the frame without losing it on sharp inputs", () => {
  for (const aspect of [390 / 844, 16 / 9]) {
    function screenX(lag, reduced = false) {
      const camera = new PerspectiveCamera(57, aspect, 0.1, 280);
      const r = { ...pose(55, 0, 0), cameraX: -lag };
      chase(camera, r, reduced);
      camera.updateMatrixWorld();
      return frame(r.d).p.project(camera).x;
    }
    const travel = screenX(1.5) - screenX(0);
    assert(travel > 0.08 && travel < 0.25);
    assert(screenX(10) - screenX(0) < 0.26);
    assert.equal(screenX(1.5, true), screenX(0, true));
  }
});
