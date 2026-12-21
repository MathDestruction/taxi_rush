import "./style.css";
import { canvas, draw, length, point } from "./world";
import { createRace, step, update, clamp } from "./race";
const $ = (id) => document.getElementById(id);
$("app").append(canvas);
$("app").insertAdjacentHTML(
  "beforeend",
  `
<div id="hud">
<div id="rank"></div><button id="pause" aria-label="Pause"></button><div id="clock"></div>
<canvas id="map" width="240" height="170"></canvas>
<div id="speed"></div><button id="boost">⚡ BOOST <span><i id="fill"></i></span></button>
<div id="cue"></div></div>
<div id="overlay"><section><small>CAPE TOWN &nbsp; / &nbsp; 01</small><h1 id="title">TAXI RUSH</h1>
<p id="help">Drag to steer · Hold boost to pass</p><button id="start">Start race →</button></section></div>`,
);
const map = $("map").getContext("2d");
const route = new Path2D();
function coords(d) {
  const p = point(d);
  return [23 + p.x * 0.46, 103 + p.z * 0.373];
}
for (let i = 0; i <= 200; i++) route.lineTo(...coords((i * length) / 200));
let race = createRace(length),
  mode = "menu",
  drag,
  pressed,
  acc = 0,
  last = performance.now();
const keys = new Set();
function clear() {
  keys.clear();
  drag = null;
  pressed = null;
}
function overlay(next) {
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
  if (mode !== "paused") race = createRace(length);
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
  if (["ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  keys.add(e.code);
});
addEventListener("keyup", (e) => keys.delete(e.code));
canvas.onpointerdown = (e) => {
  if (mode !== "drive" || drag) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, from: e.clientX, origin: race.x, target: race.x };
};
canvas.onpointermove = (e) => {
  if (drag?.id === e.pointerId)
    drag.target = clamp(
      drag.origin + ((e.clientX - drag.from) * 18) / Math.min(innerWidth, 460),
      -6.8,
      6.8,
    );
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
  $("cue").textContent = r.glow ? "⚡ CHARGE" : r.hit ? "BUMP!" : "";
  $("hud").className = r.hit > 0.44 ? "impact" : r.active ? "fast" : "";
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
        ? clamp((drag.target - race.x) * 0.58, -1, 1)
        : Number(keys.has("KeyD") || keys.has("ArrowRight")) -
          Number(keys.has("KeyA") || keys.has("ArrowLeft"));
      update(race, axis, pressed != null || keys.has("Space"));
      acc -= step;
    }
    if (race.done) overlay("finished");
    hud(race);
    draw(race);
  }
  last = now;
  requestAnimationFrame(loop);
}
if (matchMedia("(pointer:fine)").matches)
  $("help").textContent = "A / D or arrows to steer · Hold Space to boost";
addEventListener("resize", () => draw(race));
hud(race);
draw(race);
requestAnimationFrame(loop);
