import { test } from "node:test";
import assert from "node:assert/strict";
import { works, limit } from "./src/course.js";
import { drivingInput } from "./src/input.js";

function setup() {
  const race = { x: 0, vx: 0, time: 0, d: 0, length: 2155 };
  const keys = {};
  const buttons = { boost: {}, brake: {} };
  const canvas = {
    ownerDocument: {
      defaultView: {
        innerWidth: 844,
        innerHeight: 390,
        addEventListener: (kind, handler) => (keys[kind] = handler),
      },
      getElementById: (id) => buttons[id],
    },
  };
  const input = drivingInput(canvas, () => race);
  function pointer(target, type, x = 200, y = 190) {
    const node = buttons[target] ?? canvas;
    node.setPointerCapture = () => {};
    node["on" + type]({
      type,
      pointerId: node === canvas ? 1 : 2,
      clientX: x,
      clientY: y,
      button: 0,
      preventDefault() {},
    });
  }
  return {
    race,
    keys,
    pointer,
    read: () => input.read(race),
    clear: input.clear,
  };
}

test("a boost tap survives steering release and expires on time", () => {
  const { race, read, pointer } = setup();
  pointer("road", "pointerdown");
  pointer("boost", "pointerdown");
  race.time = 0.1;
  pointer("boost", "pointerup");
  pointer("road", "pointerup");
  race.time = 0.8;
  assert(read().boost);
  race.time = 1;
  assert(!read().boost);
});

test("steering preserves a flick until another vertical action", () => {
  const { race, read, pointer } = setup();
  pointer("road", "pointerdown");
  race.time = 0.1;
  pointer("road", "pointerup", 200, 110);
  pointer("road", "pointerdown");
  pointer("road", "pointermove", 240, 190);
  assert(read().axis > 0 && read().boost);
  pointer("road", "pointermove", 240, 260);
  assert(read().brake && !read().boost);
  pointer("road", "pointermove", 240, 190);
  assert(!read().brake && !read().boost);
});

test("cancelling one thumb leaves the other control alone and pause clears both", () => {
  const { clear, read, pointer } = setup();
  pointer("road", "pointerdown");
  pointer("road", "pointermove", 150);
  pointer("brake", "pointerdown");
  assert(read().axis < 0 && read().brake);
  pointer("brake", "pointercancel");
  assert(read().axis < 0 && !read().brake);
  pointer("road", "lostpointercapture");
  assert.equal(read().axis, 0);
  pointer("road", "pointerdown");
  pointer("boost", "pointerdown");
  clear();
  pointer("road", "pointerup", 200, 110);
  pointer("boost", "pointerup");
  assert.deepEqual(read(), { axis: 0, brake: false, boost: false });
});

test("Space respects focused buttons and held keys cannot reactivate after pause", () => {
  const { clear, keys, read } = setup();
  keys.keydown({ code: "Space", target: { tagName: "BUTTON" } });
  assert(!read().boost);
  keys.keydown({ code: "Space", preventDefault() {} });
  assert(read().boost);
  clear();
  keys.keydown({ code: "Space", repeat: true });
  assert(!read().boost);
});

test("a reversal steers away from every narrowing barrier immediately", () => {
  for (const { at, side } of works) {
    const { race, read, pointer } = setup();
    pointer("road", "pointerdown");
    pointer("road", "pointermove", 200 + side * 145);
    assert.equal(read().axis, side);
    race.d = at * race.length + 40;
    race.x = side * limit(race.d, side, race.length);
    assert.equal(read().axis, 0);
    pointer("road", "pointermove", 200 + side * 110);
    assert(read().axis * side < 0);
  }
});
