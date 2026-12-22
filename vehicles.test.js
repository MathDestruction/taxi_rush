import { test } from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3 } from "three";
import { setLights, vehicle } from "./src/vehicles.js";

const traffic = ["van", "car", "bus", "bakkie", "bike"];
const visible = (group) => group.children.filter((child) => child.visible);

test("each placeholder shares one fixed mesh per type and tint", () => {
  for (const type of [...traffic, "hole", "charge"]) {
    const a = vehicle(type, 0x58ce65);
    const b = vehicle(type, 0x58ce65);
    assert(a.isGroup && a.parent === null);
    assert.equal(visible(a).length, 1);
    const [body] = visible(a);
    const [copy] = visible(b);
    assert(body.isMesh && !Array.isArray(body.material));
    assert.notEqual(body, copy);
    assert.equal(body.geometry, copy.geometry);
    assert.equal(body.material, copy.material);
    assert.equal(body.geometry.groups.length, 0);
    if (type === "hole" || type === "charge") {
      setLights(a, true, -1, 1);
      assert.deepEqual(visible(a), [body]);
    }
  }
  const white = visible(vehicle("van", 0xfffaf0))[0];
  const gold = visible(vehicle("van", 0xffb20a))[0];
  assert.notDeepEqual(
    white.geometry.attributes.color.array,
    gold.geometry.attributes.color.array,
  );
});

test("the bakkie fits its 2.2 by 4.8 metre footprint", () => {
  const [body] = visible(vehicle("bakkie", 0xe93737));
  const size = new Box3().setFromObject(body).getSize(new Vector3());
  assert(Math.abs(size.x - 2.2) < 0.001);
  assert(Math.abs(size.z - 4.8) < 0.001);
});

test("brake and indicator cues are independent, blink and clear on reuse", () => {
  for (const type of traffic) {
    const a = vehicle(type, 0x00c5c0);
    const b = vehicle(type, 0x00c5c0);
    setLights(a, true, -1, 2.4);
    assert.equal(visible(a).length, 3);
    assert.equal(visible(b).length, 1);
    setLights(a, false, -1, 2.5);
    const [body, left] = visible(a);
    assert(left.position.x < 0 && left.position.z > 0);
    assert(left.material.color.g > 0.2);
    setLights(a, false, -1, 2.7);
    assert.deepEqual(visible(a), [body]);
    setLights(a, false, -1, 2.95);
    assert.equal(visible(a).length, 2);
    setLights(a, false, 1, 3.2);
    assert(visible(a)[1].position.x > 0);
    setLights(a, true, 0, 3.3);
    const [, brake] = visible(a);
    assert(brake.position.z > 0);
    assert(brake.material.color.r > 0.8 && brake.material.color.g < 0.1);
    setLights(a, false, 0, 0);
    assert.deepEqual(visible(a), [body]);
  }
});
