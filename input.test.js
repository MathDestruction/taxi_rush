import { test } from "node:test";
import assert from "node:assert/strict";
import { works, limit } from "./src/course.js";
import { drivingInput } from "./src/input.js";
import { advanceFrame, createRace } from "./src/race.js";
import { curvature, length } from "./src/track.js";

function setup(
  race = { x: 0, vx: 0, time: 0, d: 0, length: 2155 },
  innerWidth = 844,
  innerHeight = 390,
) {
  const keys = {};
  const buttons = { boost: {}, brake: {} };
  const canvas = {
    ownerDocument: {
      defaultView: {
        innerWidth,
        innerHeight,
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

// Recorded from a scripted clean lap. Each turn resets the steering thumb to
// mid-screen before dragging to the indicated x. The other thumb holds boost.
// Entries are [time in ms, x at 390 × 844, x at 844 × 390].
const turns = [
  [2500, 170, 396],
  [4000, 234, 463],
  [4500, 248, 478],
  [5000, 159, 384],
  [6500, 172, 398],
  [7000, 246, 477],
  [11000, 172, 398],
  [13000, 91, 311],
  [13500, 173, 398],
  [15500, 156, 382],
  [18000, 284, 517],
  [20500, 172, 397],
  [22000, 145, 370],
  [24500, 222, 450],
  [25000, 247, 477],
  [31000, 144, 368],
  [34500, 247, 477],
  [36500, 234, 464],
  [38500, 172, 397],
  [39500, 247, 477],
  [40000, 248, 479],
  [47000, 131, 353],
  [51000, 121, 344],
  [52000, 159, 384],
  [54500, 260, 491],
  [56000, 260, 491],
  [57500, 158, 384],
];

function replay(width, height, hz) {
  const { race, pointer, read } = setup(
    createRace(length, curvature),
    width,
    height,
  );
  const y = Math.floor(height * 0.68);
  let x = width / 2,
    turn = 0,
    previous = 0;
  pointer("boost", "pointerdown", width - 60, height - 40);
  pointer("road", "pointerdown", x, y);
  for (let frame = 1; frame <= 90 * hz && !race.done; frame++) {
    const now = (frame * 1000) / hz;
    if (turn < turns.length && turns[turn][0] <= now) {
      pointer("road", "pointerup", x, y);
      pointer("road", "pointerdown", width / 2, y);
      x = turns[turn++][width < height ? 1 : 2];
      pointer("road", "pointermove", x, y);
    }
    advanceFrame(race, read, (now - previous) / 1000);
    previous = now;
  }
  assert(race.done);
  assert.equal(turn, turns.length);
  assert.equal(race.rank, 1);
  assert.equal(race.stats.impacts, 0);
  return { time: race.time, ...race.stats };
}

test("a clean two-thumb lap replays consistently at 30, 60 and 120 Hz", (t) => {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    const lap = replay(width, height, 30);
    t.diagnostic(
      `${width} × ${height} · ${lap.time.toFixed(3)} s · ${lap.pickups} pickups`,
    );
    for (const hz of [60, 120])
      assert.deepEqual(replay(width, height, hz), lap);
  }
});
