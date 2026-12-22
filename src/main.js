import { enable, feedback, quiet } from "./feedback.js";
import "./style.css";
import { canvas, draw } from "./world.js";
import { length, curvature } from "./track.js";
import { districtAt } from "./course.js";
import { createRace, step, update } from "./race.js";
import { drivingInput } from "./input.js";
import { hud, clock } from "./hud.js";

const $ = (id) => document.getElementById(id);
$("app").prepend(canvas);
let race = createRace(length, curvature);
let bestTime = Infinity;
$("location").textContent = `Cape Town · ${(length / 1000).toFixed(2)} km`;
let mode = "menu",
  sound = true,
  acc = 0,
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
  $("title").textContent = paused
    ? "Paused"
    : race.rank === 1
      ? "You win!"
      : "Finish";
  if (!paused) bestTime = Math.min(bestTime, race.time);
  $("goal").textContent = paused
    ? `${districtAt(race.d / length).name} · ${Math.ceil(length - race.d)} m to go`
    : `Best this session  ${clock(bestTime)}`;
  $("help").textContent = `Place ${race.rank} / 3  ·  ${clock(race.time)}`;
  $("restart").hidden = !paused;
  $("start").textContent = paused ? "Resume" : "Race again";
}
function start(restart = false) {
  if (sound) enable();
  if (mode !== "paused" || restart) race = createRace(length, curvature);
  mode = "drive";
  controls.clear();
  acc = 0;
  last = performance.now();
  $("overlay").hidden = true;
  $("hud").hidden = false;
  hud(race);
}
$("start").onclick = () => start();
$("restart").onclick = () => start(true);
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
});
function loop(now) {
  if (mode === "drive") {
    acc += Math.min(0.2, Math.max(0, (now - last) / 1000));
    while (acc >= step) {
      const { axis, boost, brake } = controls.read(race);
      update(race, axis, boost, brake);
      acc -= step;
    }
    feedback(race, sound);
    hud(race);
    draw(race);
    if (race.done) overlay("finished");
  }
  last = now;
  requestAnimationFrame(loop);
}
if (matchMedia("(pointer:fine)").matches)
  $("help").textContent = "← → steer  ·  ↑ or Space boost  ·  ↓ brake";
addEventListener("resize", () => {
  controls.clear();
  draw(race);
});
draw(race);
requestAnimationFrame(loop);
