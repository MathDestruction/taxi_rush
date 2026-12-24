import { clamp, smooth } from "./course.js";
import { frame } from "./track.js";
import { widths } from "./traffic.js";

// Only mark the next pothole. Keep its marker above the taxi roof even when
// the asphalt disappears behind traffic. Project after the camera has moved.
export function potholeWarning(r, camera) {
  if (r.done) return null;
  const range = clamp(r.speed * 2.15, 52, 80);
  let next;
  for (const o of r.objects) {
    if (o.type !== "hole" || o.d <= r.d + 1.6 || o.d - r.d > range) continue;
    if (!next || o.d < next.d) next = o;
  }
  if (!next) return null;
  const z = next.d - r.d;
  const point = frame(next.d, next.x).p;
  point.y += 2.7;
  point.project(camera);
  if (point.z > 1 || Math.abs(point.x) > 1) return null;
  return {
    distance: z,
    x: (1 + point.x) / 2,
    y: Math.min((1 - point.y) / 2, camera.aspect < 1 ? 0.46 : 0.37),
    size: 0.7 + 0.3 * smooth(1 - z / range),
    danger: Math.abs(next.x - r.x) <= widths.hole,
  };
}

export function showWarning(r, camera) {
  const icon = document.getElementById("warning");
  const w = potholeWarning(r, camera);
  // SVG elements don't implement HTMLElement.hidden.
  icon.toggleAttribute("hidden", !w);
  if (!w) return;
  const scale =
    w.size * clamp(Math.min(innerWidth, innerHeight) / 490, 0.79, 1.35);
  const x = clamp(w.x * innerWidth, 25 * scale, innerWidth - 25 * scale);
  icon.style.transform = `translate(${x - 24}px,${w.y * innerHeight - 54}px) scale(${scale})`;
  icon.classList.toggle("danger", w.danger);
}
