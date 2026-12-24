import { enable, feedback, quiet } from "./feedback.js";
import "./style.css";
import { canvas, canRender, draw } from "./world.js";
import { length, curvature } from "./track.js";
import { districtAt } from "./course.js";
import { advanceFrame, createRace } from "./race.js";
import { drivingInput } from "./input.js";
import { hud, clock } from "./hud.js";

const $ = (id) => document.getElementById(id);
let race = createRace(length, curvature);
let bestTime = Infinity;
const courseTitle = `Cape Town · ${(length / 1000).toFixed(2)} km`;
$("location").textContent = courseTitle;
let mode = "menu",
  sound = true,
  last = performance.now();
const controls = drivingInput(canvas, () => (mode === "drive" ? race : null));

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
  controls.clear();
  $("hud").hidden = true;
  $("overlay").hidden = false;
  const paused = next === "paused";
  $("location").textContent = paused
    ? `Build ${import.meta.env.BUILD_ID}`
    : courseTitle;
  $("stats").hidden = paused;
  $("help").hidden = !paused;
  $("fare-tip").hidden = true;
  if (paused) {
    $("title").textContent = "Paused";
    $("goal").textContent =
      `${districtAt(race.d / length).name} · ${Math.ceil(length - race.d)} m to go`;
    $("help").textContent =
      `Place ${race.rank}/3  ·  ${clock(race.time)}  ·  ${race.fares}/${race.stops.length} fares`;
  } else {
    bestTime = Math.min(bestTime, race.time);
    $("title").textContent = ["You win!", "2nd place", "3rd place"][
      race.rank - 1
    ];
    const best =
      clock(bestTime) === clock(race.time)
        ? "Best this session"
        : "Best " + clock(bestTime);
    $("goal").textContent = `${clock(race.time)} · ${best}`;
    $("fares").textContent = `${race.fares}/${race.stops.length}`;
    for (const [id, total] of Object.entries(race.stats))
      $(id).textContent = total;
  }
  $("restart").hidden = !paused;
  $("start").textContent = paused ? "Resume" : "Race again";
}
function start(restart = false) {
  if ($("start").disabled) return;
  if (sound) enable();
  if (mode !== "paused" || restart) race = createRace(length, curvature);
  mode = "drive";
  controls.clear();
  race.remainder = 0;
  last = performance.now();
  $("overlay").hidden = true;
  $("hud").hidden = false;
  hud(race);
}
$("start").onclick = () => start();
$("restart").onclick = () => start(true);
$("pause").onclick = () => overlay("paused");
// Mobile browsers may reclaim the WebGL context while another app is open.
// Resume only on a deliberate input after Three has restored the scene.
canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  if (mode === "drive") overlay("paused");
  $("start").disabled = $("restart").disabled = true;
  $("start").textContent = "Restoring view…";
});
canvas.addEventListener("webglcontextrestored", () => {
  draw(race);
  $("start").disabled = $("restart").disabled = false;
  $("start").textContent =
    mode === "menu"
      ? "Start race"
      : mode === "paused"
        ? "Resume"
        : "Race again";
});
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
});
function loop(now) {
  if (mode === "drive") {
    advanceFrame(race, controls.read, (now - last) / 1000);
    feedback(race, sound);
    hud(race);
    draw(race);
    if (race.done) overlay("finished");
  }
  last = now;
  requestAnimationFrame(loop);
}
if (canRender) {
  $("app").prepend(canvas);
  if (matchMedia("(pointer:fine)").matches)
    $("help").textContent = "← → steer  ·  ↑ or Space boost  ·  ↓ brake";
  addEventListener("resize", () => {
    controls.clear();
    draw(race);
  });
  draw(race);
  $("start").disabled = false;
  $("start").textContent = "Start race";
  requestAnimationFrame(loop);
} else {
  $("app").classList.add("unavailable");
  $("start").hidden = $("audio").hidden = $("fare-tip").hidden = true;
  $("goal").textContent = "3D view unavailable";
  $("help").textContent =
    "This race needs WebGL 2. Try opening the link in Safari or Chrome, or watch the clip below.";
  $("clip").hidden = false;
}
