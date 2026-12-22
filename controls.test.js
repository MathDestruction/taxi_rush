import { test } from "node:test";
import assert from "node:assert/strict";
import { createRace, update, step } from "./src/race.js";
import {
  beginDrag,
  moveDrag,
  steeringAxis,
  readAction,
  endDrag,
} from "./src/controls.js";

test("a resting thumb keeps the starting line and never brakes", () => {
  const drag = beginDrag(170, 720, 1.3, 0, 390, 844);
  for (const dx of [8, -9, 11, -11, 0]) {
    moveDrag(drag, 170 + dx, 720 + dx);
    assert.equal(drag.target, 1.3);
    assert.equal(readAction(drag, 1), 0);
  }
  moveDrag(drag, 183, 720);
  assert(drag.target > 1.3 && drag.target < 1.45);
});

test("a deliberate drag covers about half the road even with small pointer steps", () => {
  for (const width of [360, 390, 844]) {
    const drag = beginDrag(160, 200, 0, 0, width, 390);
    for (let x = 159; x >= 30; x--) moveDrag(drag, x, 200);
    assert(drag.target < -6 && drag.target >= -6.8);
    const flick = beginDrag(160, 200, 0, 0, width, 390);
    moveDrag(flick, 290, 200);
    assert(Math.abs(flick.target + drag.target) < 1e-10);
  }
});

test("thumb tremor after turning cannot steer back until a deliberate reversal", () => {
  const drag = beginDrag(150, 400, 0, 0, 390, 844);
  moveDrag(drag, 220, 400);
  const line = drag.target;
  assert(line > 3 && line < 4);
  for (const x of [215, 220, 210, 217, 212]) {
    moveDrag(drag, x, 400);
    assert.equal(drag.target, line);
  }
  moveDrag(drag, 207, 400);
  assert(drag.target < line && drag.target > line - 0.15);
  moveDrag(drag, 150, 400);
  assert(Math.abs(drag.target) < 1e-10);
});

test("the road edges limit travel without trapping the thumb at the barrier", () => {
  const drag = beginDrag(200, 180, -7, 0, 844, 390);
  assert.equal(drag.target, -6.8);
  moveDrag(drag, 800, 180);
  assert.equal(drag.target, 6.8);
  moveDrag(drag, 770, 180);
  assert(drag.target < 6.2);
  moveDrag(drag, 10, 180);
  assert.equal(drag.target, -6.8);
});

test("steering settles near a fractional target and limits large corrections", () => {
  const drag = beginDrag(160, 400, 1.35, 0, 390, 844);
  assert.equal(steeringAxis(drag, 1.39), 0);
  assert.equal(steeringAxis(drag, -5), 1);
  assert.equal(steeringAxis(drag, 6), -1);
  assert(steeringAxis(drag, 2.35) < -0.35);
  assert(steeringAxis(drag, 2.35) > -0.5);
});

test("a quick turn reaches the chosen line without swinging past or scraping", () => {
  for (const dx of [60, -135]) {
    const race = createRace(2000);
    race.objects = [];
    race.rivals = [];
    race.speed = 29;
    const drag = beginDrag(170, 400, 0, 0, 390, 844);
    moveDrag(drag, 170 + dx, 400);
    for (let i = 1; i <= 1.5 / step; i++) {
      update(race, steeringAxis(drag, race.x, race.vx), false);
      if (i === Math.round(0.2 / step)) assert(Math.abs(race.x) > 0.85);
      assert(Math.abs(race.x) < Math.abs(drag.target) + 0.12);
    }
    assert(Math.abs(race.x - drag.target) < 0.1);
    assert(!race.events.includes("scrape"));
  }
});

test("only a still upper-third touch gets the boost shortcut", () => {
  const drag = beginDrag(180, 200, 0, 1, 390, 844);
  moveDrag(drag, 186, 195);
  assert.equal(readAction(drag, 1.2), 0);
  assert.equal(readAction(drag, 1.25), 1);
  assert.equal(endDrag(drag, 1.25), null);
  const turn = beginDrag(180, 200, 0, 1, 390, 844);
  moveDrag(turn, 225, 200);
  moveDrag(turn, 180, 200);
  assert.equal(readAction(turn, 2), 0);
  const rest = beginDrag(180, 730, 0, 1, 390, 844);
  assert.equal(readAction(rest, 2), 0);
});

test("an engaged boost hold survives a turn until a pull down", () => {
  const drag = beginDrag(180, 200, 0, 0, 390, 844);
  assert.equal(readAction(drag, 0.24), 1);
  moveDrag(drag, 260, 211);
  assert(drag.target > 3);
  assert.equal(readAction(drag, 0.26), 1);
  moveDrag(drag, 260, 232);
  assert.equal(readAction(drag, 0.7), 0);
  moveDrag(drag, 260, 270);
  assert.equal(readAction(drag, 0.8), -1);
  moveDrag(drag, 260, 200);
  assert.equal(readAction(drag, 1), 0);
});

test("a deliberate up swipe takes over from the boost hold", () => {
  const drag = beginDrag(180, 200, 0, 0, 390, 844);
  assert.equal(readAction(drag, 0.3), 1);
  moveDrag(drag, 250, 140);
  assert.equal(readAction(drag, 0.6), 1);
  moveDrag(drag, 250, 200);
  assert.equal(readAction(drag, 0.8), 0);
});

test("braking needs a deeper pull than boost and both tolerate drift while steering", () => {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    const drag = beginDrag(170, 200, 0, 0, width, height);
    moveDrag(drag, 220, 245);
    assert.equal(readAction(drag, 0.1), 0);
    moveDrag(drag, 245, 270);
    assert.equal(readAction(drag, 0.2), -1);
    moveDrag(drag, 260, 240);
    assert(drag.target > 3);
    assert.equal(readAction(drag, 0.6), -1);
    moveDrag(drag, 260, 220);
    assert.equal(readAction(drag, 0.7), 0);
    moveDrag(drag, 210, 160);
    assert.equal(readAction(drag, 0.8), 1);
    moveDrag(drag, 135, 179);
    assert(drag.target < 0);
    assert.equal(readAction(drag, 1.4), 1);
    moveDrag(drag, 135, 195);
    assert.equal(readAction(drag, 1.5), 0);
  }
});

test("only quick swipes still engaged on release leave a pulse", () => {
  for (const [y, action, until] of [
    [300, 1, 3.85],
    [500, -1, 3.48],
  ]) {
    const drag = beginDrag(100, 400, 0, 2.8, 390, 844);
    moveDrag(drag, 120, y);
    assert.deepEqual(endDrag(drag, 3), { action, until });
    const hold = beginDrag(100, 400, 0, 2, 390, 844);
    moveDrag(hold, 100, y);
    assert.equal(readAction(hold, 3), action);
    assert.equal(endDrag(hold, 3), null);
    const undo = beginDrag(100, 400, 0, 2.8, 390, 844);
    moveDrag(undo, 100, y);
    moveDrag(undo, 100, 400);
    assert.equal(endDrag(undo, 3), null);
  }
});

test("a held line settles without repeatedly correcting on a constant bend", () => {
  const r = createRace(2000, () => 0.009);
  r.objects = [];
  r.rivals = [];
  r.speed = 29;
  const drag = beginDrag(180, 400, 0, 0, 390, 844);
  for (let i = 0; i < 4 / step; i++) {
    const shift = i % 2 === 0 ? 5 : -5;
    moveDrag(drag, 180 + shift, 400);
    update(r, steeringAxis(drag, r.x, r.vx), false);
    if (r.time > 2) {
      assert(Math.abs(r.x) < 0.12);
      assert(Math.abs(r.vx) < 0.001);
    }
  }
});
