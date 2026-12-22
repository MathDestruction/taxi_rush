import { enable, feedback, quiet } from "./feedback";
import "./style.css";
import { canvas, draw, length, point, curvature } from "./world";
import { createRace, step, update, clamp } from "./race";
const $ = (id) => document.getElementById(id);
$("app").append(canvas);
$("app").insertAdjacentHTML(
  "beforeend",
  `
<div id="hud"><div id="wind"></div>
<div id="rank"></div><button id="pause" aria-label="Pause"></button><div id="clock"></div>
<canvas id="map" width="240" height="170"></canvas>
<div id="speed"></div><button id="boost">⚡ BOOST <span><i id="fill"></i></span></button>
<div id="cue"></div></div>
<div id="overlay"><section><small>CAPE TOWN &nbsp; / &nbsp; 01</small><h1 id="title">TAXI RUSH</h1>
<p id="help">Drag sideways to steer<br>Swipe or hold ↑ boost · ↓ brake</p><button id="start">Start race →</button><button id="audio" aria-pressed="true">Sound + vibration on</button></section></div>`,
);
const map = $("map").getContext("2d");
const route = new Path2D();
function coords(d) {
  const p = point(d);
  return [23 + p.x * 0.46, 103 + p.z * 0.373];
}
for (let i = 0; i <= 200; i++) route.lineTo(...coords((i * length) / 200));
let race = createRace(length, curvature),
  mode = "menu",
  drag,
  pressed,
  pulse,
  acc = 0,
  last = performance.now();
const keys = new Set();
function clear() {
  keys.clear();
  drag = null;
  pressed = null;
  pulse = null;
}
let sound = true;
$("audio").onclick = () => {
  sound = !sound;
  $("audio").setAttribute("aria-pressed", String(sound));
  $("audio").textContent = sound
    ? "Sound + vibration on"
    : "Sound + vibration off";
};
function overlay(next) {
  quiet();
  mode = next;
  clear();
  $("overlay").hidden = false;
  $("title").textContent =
    next === "paused" ? "PAUSED" : race.rank === 1 ? "YOU WIN!" : "FINISH";
  $("help").textContent =
    next === "paused"
      ? "Your spot is saved"
      : `Place ${race.rank} / 3  ·  ${race.time.toFixed(2)} seconds`;
  $("start").textContent = next === "paused" ? "Resume →" : "Race again →";
}
function start() {
  if (sound) enable();
  if (mode !== "paused") race = createRace(length, curvature);
  mode = "drive";
  clear();
  acc = 0;
  last = performance.now();
  $("overlay").hidden = true;
  $("start").blur();
}
$("start").onclick = start;
$("pause").onclick = () => overlay("paused");
addEventListener("blur", () => {
  if (mode === "drive") overlay("paused");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "drive") overlay("paused");
});
addEventListener("keydown", (e) => {
  if (e.code === "Escape" && !e.repeat) {
    if (mode === "drive") overlay("paused");
    else if (mode === "paused") start();
  }
  if (mode !== "drive") return;
  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(
      e.code,
    )
  )
    e.preventDefault();
  keys.add(e.code);
});
addEventListener("keyup", (e) => keys.delete(e.code));
canvas.onpointerdown = (e) => {
  if (mode !== "drive" || drag) return;
  canvas.setPointerCapture(e.pointerId);
  pulse = null;
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    target: race.x,
    began: race.time,
    action: 0,
    moved: false,
    zone:
      e.clientY < innerHeight * 0.33
        ? 1
        : e.clientY > innerHeight * 0.67
          ? -1
          : 0,
  };
};
canvas.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x;
  const dy = drag.y - e.clientY;
  if (Math.abs(dx) > 5 || Math.abs(dy) > 8) drag.moved = true;
  if (Math.abs(dx) > 3) {
    drag.target = clamp(
      drag.target + (dx * 18) / Math.min(innerWidth, 460),
      -6.8,
      6.8,
    );
    drag.x = e.clientX;
  }
  // A smaller release threshold avoids flicker while cornering.
  if (Math.abs(dy) >= clamp(innerHeight * 0.07, 24, 44)) {
    drag.held = false;
    drag.action = Math.sign(dy);
  } else if (Math.abs(dy) < 14 && !drag.held) drag.action = 0;
};
canvas.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  if (drag.action && !drag.held && race.time - drag.began < 0.28) {
    pulse = {
      action: drag.action,
      until: race.time + (drag.action > 0 ? 0.85 : 0.48),
    };
  }
  drag = null;
};
canvas.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = null;
};
$("boost").onpointerdown = (e) => {
  $("boost").setPointerCapture(e.pointerId);
  pressed = e.pointerId;
};
$("boost").onlostpointercapture = (e) => {
  if (pressed === e.pointerId) pressed = null;
};
function hud(r) {
  $("rank").innerHTML = r.rank + " <small>/ 3</small>";
  $("clock").textContent =
    Math.floor(r.time / 60) + ":" + (r.time % 60).toFixed(1).padStart(4, "0");
  $("speed").innerHTML = Math.round(r.speed * 3.6) + "<small>KM/H</small>";
  $("fill").style.width = r.charge * 100 + "%";
  $("cue").textContent = r.braking
    ? "BRAKE"
    : r.glow
      ? "⚡ CHARGE"
      : r.hit
        ? "BUMP!"
        : "";
  $("hud").className =
    r.shock > 0.55 ? "impact" : r.braking ? "braking" : r.active ? "fast" : "";
  map.clearRect(0, 0, 240, 170);
  map.strokeStyle = "#fff5d8";
  map.lineWidth = 7;
  map.stroke(route);
  for (const a of [...r.rivals, r]) {
    map.fillStyle = a === r ? "#e0ff42" : "#ff8353";
    map.beginPath();
    map.arc(...coords(a.d), a === r ? 11 : 8, 0, 7);
    map.fill();
  }
}
function loop(now) {
  if (mode === "drive") {
    acc += Math.min(0.2, Math.max(0, (now - last) / 1000));
    while (acc >= step) {
      const axis = drag
        ? clamp((drag.target - race.x) * 0.43, -1, 1)
        : Number(keys.has("KeyD") || keys.has("ArrowRight")) -
          Number(keys.has("KeyA") || keys.has("ArrowLeft"));
      if (drag && !drag.moved && race.time - drag.began >= 0.23) {
        drag.held = true;
        drag.action = drag.zone;
      }
      const action =
        drag?.action ?? (pulse?.until > race.time ? pulse.action : 0);
      const brake = action < 0 || keys.has("ArrowDown") || keys.has("KeyS");
      update(
        race,
        axis,
        action > 0 ||
          pressed != null ||
          keys.has("Space") ||
          keys.has("ArrowUp") ||
          keys.has("KeyW"),
        brake,
      );
      acc -= step;
    }
    feedback(race, sound);
    if (race.done) overlay("finished");
    hud(race);
    draw(race);
  }
  last = now;
  requestAnimationFrame(loop);
}
if (matchMedia("(pointer:fine)").matches)
  $("help").textContent = "← → steer · ↑ or Space boost · ↓ brake";
addEventListener("resize", () => draw(race));
hud(race);
draw(race);
requestAnimationFrame(loop);
