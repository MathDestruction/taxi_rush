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
const racingLine = [
  [2500, 170, 396],
  [3000, 145, 369],
  [4000, 158, 383],
  [5500, 172, 398],
  [7000, 286, 519],
  [8500, 273, 505],
  [10500, 172, 399],
  [12500, 92, 312],
  [13000, 174, 400],
  [16000, 171, 397],
  [17500, 284, 517],
  [20000, 159, 384],
  [22000, 146, 370],
  [24500, 221, 449],
  [25000, 247, 477],
  [30500, 143, 368],
  [34500, 286, 519],
  [37500, 159, 384],
  [39500, 247, 477],
  [40000, 147, 371],
  [41000, 133, 356],
  [42500, 170, 396],
  [46000, 169, 395],
  [46500, 310, 544],
  [50000, 120, 343],
  [51000, 159, 384],
  [53500, 261, 492],
  [55000, 260, 491],
  [57000, 158, 384],
  [59500, 157, 382],
];

// A second portrait recording visits all three bays. The steering thumb
// stays on the road while the pedal thumb switches from boost to brake.
const fareLine = [
  [2500, 170],
  [3000, 145],
  [4000, 158],
  [5500, 172],
  [6000, 385],
  [7500, 210],
  [10000, 145],
  [11000, 173],
  [12500, 246],
  [13000, 54],
  [13500, 161],
  [14000, 170],
  [16500, 259],
  [20000, 57],
  [22000, 235],
  [23500, 247],
  [25000, 221],
  [25500, 247],
  [31000, 144],
  [35000, 286],
  [37500, 159],
  [39500, 247],
  [40000, 146],
  [41000, 133],
  [42500, 170],
  [44500, 348],
  [47000, 130],
  [50500, 121],
  [51500, 159],
  [53500, 261],
  [55000, 247],
  [55500, 222],
  [57000, 159],
];
// Start and end of each brake pull in frames of the original 30 Hz recording.
const pedalChanges = [203, 221, 597, 620, 1373, 1388];

function replay(width, height, hz, turns = racingLine, changes = []) {
  const { race, pointer, read } = setup(
    createRace(length, curvature),
    width,
    height,
  );
  const y = Math.floor(height * 0.68);
  let x = width / 2,
    turn = 0,
    pedal = 0,
    previous = 0;
  pointer("boost", "pointerdown", width - 60, height - 40);
  pointer("road", "pointerdown", x, y);
  for (let frame = 1; frame <= 90 * hz && !race.done; frame++) {
    const now = (frame * 1000) / hz;
    // The recording labels each 30 Hz frame by its end time. Dispatch the
    // pointer events at the start of that frame, even on faster displays.
    const recordedFrame = 1 + ((frame - 1) * 30) / hz;
    if (pedal < changes.length && recordedFrame >= changes[pedal]) {
      const brake = pedal++ % 2 === 0;
      pointer(brake ? "boost" : "brake", "pointerup");
      pointer(brake ? "brake" : "boost", "pointerdown");
    }
    if (turn < turns.length && turns[turn][0] * 30 <= recordedFrame * 1000) {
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
  assert.equal(pedal, changes.length);
  assert.equal(race.rank, 1);
  assert.equal(race.stats.impacts, 0);
  return { time: race.time, fares: race.fares, ...race.stats };
}

test("a clean two-thumb lap replays consistently at 30, 60 and 120 Hz", (t) => {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    const lap = replay(width, height, 30);
    assert.equal(lap.fares, 0);
    t.diagnostic(
      `${width} × ${height} · ${lap.time.toFixed(3)} s · ${lap.pickups} pickups`,
    );
    for (const hz of [60, 120])
      assert.deepEqual(replay(width, height, hz), lap);
  }
});

test("a second two-thumb route can win cleanly while collecting every fare", (t) => {
  const lap = replay(390, 844, 30, fareLine, pedalChanges);
  assert.equal(lap.fares, 3);
  for (const hz of [60, 120])
    assert.deepEqual(replay(390, 844, hz, fareLine, pedalChanges), lap);
  t.diagnostic(`All fares · ${lap.time.toFixed(3)} s · ${lap.pickups} pickups`);
});
