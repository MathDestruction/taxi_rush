import { limit } from "./course.js";
import {
  beginDrag,
  moveDrag,
  readAction,
  endDrag,
  steeringAxis,
} from "./controls.js";

// Capture each thumb independently so a button can't start a second drag.
export function drivingInput(canvas, currentRace) {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  const keys = new Set();
  const pedals = new Map();
  let drag, pointer, pulse;

  function clear() {
    keys.clear();
    pedals.clear();
    drag = pointer = pulse = null;
  }
  view.addEventListener("keydown", (e) => {
    if (!currentRace() || (e.repeat && !keys.has(e.code))) return;
    if (e.code === "Space" && e.target?.tagName === "BUTTON") return;
    if (
      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(
        e.code,
      )
    )
      e.preventDefault();
    keys.add(e.code);
  });
  view.addEventListener("keyup", (e) => keys.delete(e.code));
  canvas.onpointerdown = (e) => {
    const race = currentRace();
    if (!race || drag || e.button !== 0) return;
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    drag = beginDrag(
      e.clientX,
      e.clientY,
      race.x,
      race.time,
      view.innerWidth,
      view.innerHeight,
    );
  };
  canvas.onpointermove = (e) => {
    if (pointer === e.pointerId) moveDrag(drag, e.clientX, e.clientY);
  };
  canvas.onpointerup = (e) => {
    if (pointer !== e.pointerId) return;
    moveDrag(drag, e.clientX, e.clientY);
    pulse = endDrag(drag, currentRace().time) ?? pulse;
    pointer = drag = null;
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (pointer === e.pointerId) pointer = drag = null;
  };
  for (const action of [1, -1]) {
    const button = doc.getElementById(action > 0 ? "boost" : "brake");
    button.onpointerdown = (e) => {
      const race = currentRace();
      if (!race || e.button !== 0 || pedals.has(action)) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      pedals.set(action, { id: e.pointerId, time: race.time });
      pulse = null;
    };
    button.onpointerup =
      button.onpointercancel =
      button.onlostpointercapture =
        (e) => {
          const press = pedals.get(action);
          if (press?.id !== e.pointerId) return;
          pedals.delete(action);
          // A quick tap still works if both pointer events land in a single frame.
          const now = currentRace().time;
          if (e.type === "pointerup" && now - press.time < 0.15)
            pulse = { action, until: now + (action > 0 ? 0.85 : 0.18) };
        };
    button.onclick = (e) => {
      if (e.detail === 0 && currentRace())
        pulse = {
          action,
          until: currentRace().time + (action > 0 ? 0.85 : 0.48),
        };
    };
  }

  function read(race) {
    // Discard unreachable travel when the shoulder narrows. The first
    // intentional reversal should take the driver away from the barrier.
    if (drag) {
      const side = Math.sign(drag.target);
      drag.target =
        side *
        Math.min(Math.abs(drag.target), limit(race.d, side, race.length));
    }
    const axis = drag
      ? steeringAxis(drag, race.x, race.vx)
      : Number(keys.has("KeyD") || keys.has("ArrowRight")) -
        Number(keys.has("KeyA") || keys.has("ArrowLeft"));
    const held = drag ? readAction(drag, race.time) : 0;
    if (held || pulse?.until <= race.time) pulse = null;
    const action = held || pulse?.action || 0;
    const brake =
      action < 0 || pedals.has(-1) || keys.has("ArrowDown") || keys.has("KeyS");
    const boost =
      action > 0 ||
      pedals.has(1) ||
      keys.has("Space") ||
      keys.has("ArrowUp") ||
      keys.has("KeyW");
    return { axis, boost, brake };
  }
  return { read, clear };
}
