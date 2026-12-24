import { point, length } from "./track.js";

import { districtAt } from "./course.js";
import { fareSpeed, upcomingFare } from "./fares.js";
import { raceGap } from "./rivals.js";
const impacts = {
  spin: "Spinout!",
  crate: "Cargo!",
  hole: "Pothole!",
  barrier: "Barrier!",
  scrape: "Scrape",
  crash: "Bump!",
};
const $ = (id) => document.getElementById(id);
const map = $("map").getContext("2d");
const route = new Path2D();
// Fit any closed circuit without stretching its bends or clipping the markers.
const samples = Array.from({ length: 320 }, (_, i) =>
  point((i * length) / 320),
);
function bounds(axis) {
  const values = samples.map((p) => p[axis]);
  const min = Math.min(...values),
    max = Math.max(...values);
  return { centre: (max + min) / 2, range: max - min };
}
const x = bounds("x"),
  z = bounds("z");
const scale = Math.min(206 / x.range, 136 / z.range);
function coords(p) {
  return [120 + (p.x - x.centre) * scale, 85 + (p.z - z.centre) * scale];
}
for (const p of samples) route.lineTo(...coords(p));
route.closePath();

let lastMapTime = -1;
function drawMap(r) {
  if (r.time >= lastMapTime && r.time - lastMapTime < 1 / 20) return;
  lastMapTime = r.time;
  map.clearRect(0, 0, 240, 170);
  map.strokeStyle = "#fff5d8";
  map.lineWidth = 7;
  map.stroke(route);
  for (const a of [...r.rivals, r]) {
    map.fillStyle = a === r ? "#d6ff39" : a.side > 0 ? "#bb98ff" : "#ffb20a";
    map.beginPath();
    map.arc(
      ...coords(point(Math.min(length, a.d))),
      a === r ? 11 : 9,
      0,
      2 * Math.PI,
    );
    map.fill();
    map.lineWidth = 3;
    map.strokeStyle = "#10243c";
    map.stroke();
  }
}

function label(id, value) {
  const node = $(id);
  if (node.textContent !== value) node.textContent = value;
}

function drivingCue(r) {
  if (r.hit) return impacts[r.hitKind];
  if (r.blocked > 1) return "Steer around";
  if (r.near) return r.passGain ? `Close pass +${r.passGain}%` : "Close pass";
  return r.glow && !r.fareFlash ? "+ Charge" : "";
}

export function clock(time) {
  const tenths = Math.floor(time * 10);
  return (
    Math.floor(tenths / 600) +
    ":" +
    ((tenths % 600) / 10).toFixed(1).padStart(4, "0")
  );
}
export function hud(r) {
  label("place", String(r.rank));
  const gap = raceGap(r);
  $("split").hidden = !gap;
  if (gap) {
    label("gap-label", gap.label);
    label("gap-value", gap.value);
  }
  label("clock", clock(r.time));
  const fare = upcomingFare(r);
  const metres = Math.max(0, length - r.d);
  $("leg").classList.toggle("fare", !!fare || !!r.fareFlash);
  if (r.fareFlash) {
    label("district", `Fare ${r.fares}/${r.stops.length}`);
    label("remaining", r.fareGain ? `+${r.fareGain}% boost` : "Boost full");
  } else if (fare) {
    label("district", fare.side > 0 ? "Fare right" : "Fare left");
    label("remaining", `≤ ${fareSpeed} km/h`);
  } else {
    label("district", districtAt(r.d / length).name);
    label(
      "remaining",
      metres >= 1000
        ? (metres / 1000).toFixed(2) + " km"
        : Math.ceil(metres) + " m",
    );
  }
  $("progress").style.transform = "scaleX(" + (r.d / length).toFixed(3) + ")";
  label("velocity", String(Math.round(r.speed * 3.6)));
  label(
    "action",
    r.braking ? "Braking" : r.active ? "Boosting" : r.empty ? "Empty" : "",
  );
  label("cue", drivingCue(r));
  const states = $("hud").classList;
  states.toggle("hit", !!r.hit);
  states.toggle("impact", r.shock > 0.55);
  states.toggle("braking", r.braking);
  states.toggle("fast", r.active);
  states.toggle("empty", r.charge <= 0);
  $("fill").style.transform = "scaleX(" + r.charge.toFixed(3) + ")";
  drawMap(r);
}
