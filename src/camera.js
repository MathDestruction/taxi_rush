import { bridge, clamp, height, smooth } from "./course.js";
import { frame, start } from "./track.js";

export function chase(camera, r, reduced) {
  const motion = reduced ? 0 : 1;
  const narrow = smooth((1.15 - camera.aspect) / 0.7);
  const h = height(r.d - start);
  const lift = smooth(1 - Math.abs(r.d - start - bridge / 2) / 58);
  const behind = 11.7 + narrow * 3.3 + lift * 3 + motion * r.thrust * 0.6;
  const eye = frame(r.d - behind, r.cameraX * (0.81 + 0.17 * narrow)).p;
  const focus = frame(r.d + 12 + narrow * 2, r.x * 0.55 + r.vx * 0.09).p;
  if (narrow > 0) {
    // Aiming only at the road ahead can put the taxi outside a portrait
    // screen on tight curves. Blend towards its bearing at the same distance.
    const target = frame(r.d, r.x).p;
    target.sub(eye).setY(0).setLength(focus.distanceTo(eye)).add(eye);
    focus.lerp(target, 0.44 * narrow);
  }
  eye.y =
    5.3 +
    1.1 * narrow +
    h +
    lift * 5 +
    r.lift * 0.5 +
    motion * (r.bounce * 0.32 + r.shock * Math.sin(r.time * 64) * 0.15);
  focus.y = 0.45 + h * 0.6 - lift * 2;
  camera.position.copy(eye);
  camera.lookAt(focus);
  camera.rotateZ(-r.roll * 0.12 * motion);
  // Keep at least 33 degrees of horizontal view on tall phone screens.
  const base = clamp((360 / Math.PI) * Math.atan(0.3 / camera.aspect), 55, 84);
  camera.fov = base + motion * (r.speed * 0.1 + r.thrust * 6 + lift * 3);
  camera.updateProjectionMatrix();
}
