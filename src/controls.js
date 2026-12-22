import { clamp, edge } from "./course.js";

const deadband = 12; // CSS pixels
const brakeRelease = 28;

export function beginDrag(x, y, carX, time, width, height) {
  return {
    x,
    y,
    target: clamp(carX, -edge, edge),
    direction: 0,
    scale: edge / clamp(width * 0.3, 110, 126),
    began: time,
    hold: y < height / 3 ? "pending" : null,
    boostTravel: clamp(height * 0.045, 28, 40),
    brakeTravel: clamp(height * 0.08, 56, 70),
    action: 0,
  };
}

export function moveDrag(drag, x, y) {
  const dx = x - drag.x;
  const dy = drag.y - y;
  const direction = Math.sign(dx);
  // Ignore the first few pixels when starting or reversing. Small steps
  // in the same direction then travel as far as one large move.
  const slack = direction === drag.direction ? 0 : deadband;
  if (Math.abs(dx) > slack) {
    const travel = dx - direction * slack;
    drag.target = clamp(drag.target + travel * drag.scale, -edge, edge);
    drag.x = x;
    drag.direction = direction;
  }

  // Once the upper hold engages, steering can continue under boost.
  if (drag.hold === "pending" && (drag.direction || Math.abs(dy) > deadband))
    drag.hold = null;
  if (dy >= drag.boostTravel || dy <= -brakeRelease) drag.hold = null;

  // Vertical travel stays relative to touch-down, even while turning.
  if (dy >= drag.boostTravel) drag.action = 1;
  else if (dy <= -drag.brakeTravel) drag.action = -1;
  else if (drag.action > 0 && dy <= 14) drag.action = 0;
  else if (drag.action < 0 && dy >= -brakeRelease) drag.action = 0;
}

export function steeringAxis(drag, carX, vx = 0) {
  // Ease off a little early to account for sideways momentum.
  const error = drag.target - (carX + vx * 0.06);
  // Ramp smoothly out of neutral. A hard step here keeps switching the
  // steering on and off when a bend pushes against a stationary thumb.
  const weight = clamp((Math.abs(error) - 0.045) / 0.065, 0, 1);
  return weight === 0 ? 0 : clamp(error * 0.43 * weight, -1, 1);
}

export function readAction(drag, time) {
  if (drag.hold === "pending" && time - drag.began >= 0.23)
    drag.hold = "active";
  return drag.hold === "active" ? 1 : drag.action;
}

export function endDrag(drag, time) {
  if (!drag.action || time - drag.began >= 0.28) return null;
  return {
    action: drag.action,
    until: time + (drag.action > 0 ? 0.85 : 0.48),
  };
}
