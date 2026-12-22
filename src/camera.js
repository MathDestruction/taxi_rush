import { bridge, clamp, height, smooth } from "./course.js";
import { frame, start } from "./track.js";

export function chase(camera, r, reduced) {
  const motion = reduced ? 0 : 1;
  const portrait = smooth((1.25 - camera.aspect) / 0.78);
  const boost = smooth(r.thrust) * motion;
  const h = height(r.d - start);
  const jump = smooth(1 - Math.abs(r.d - start - bridge / 2) / 78);
  const behind = 9.45 - portrait * 0.75 + jump * 4 + boost * 0.48;
  const { p, yaw } = frame(r.d, r.x);
  // Work in the taxi's road tangent so even tight bends keep the same
  // distance to the rear bumper. Bound the spring lag during impacts.
  const lag = motion * Math.tanh((r.x - r.cameraX) * 0.8);
  const drift = (1 - 0.68 * portrait) * (lag * 1.45 + r.x * 0.13);
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  const eye = camera.position;
  eye.set(
    p.x + sin * behind - cos * drift,
    h +
      3.75 +
      jump * 5.8 +
      r.lift * 0.5 +
      motion * (r.bounce * 0.24 + r.shock * Math.sin(r.time * 64) * 0.1),
    p.z + cos * behind + sin * drift,
  );
  const road = frame(r.d + 35).p.sub(eye);
  const turn = Math.atan2(
    road.x * cos - road.z * sin,
    -road.z * cos - road.x * sin,
  );
  const base = clamp(
    (360 / Math.PI) * Math.atan(0.345 / camera.aspect),
    53,
    90,
  );
  camera.fov = base + motion * (r.speed * 0.065 + boost * 7.5) + jump * 6;
  const half = Math.atan(
    Math.tan((camera.fov * Math.PI) / 360) * camera.aspect,
  );
  const look = clamp(
    turn * (0.3 - 0.11 * portrait),
    turn - half * 0.94,
    turn + half * 0.94,
  );
  const pitch = 0.221 - 0.094 * portrait + jump * (0.22 + 0.06 * portrait);
  camera.rotation.set(-pitch, yaw - look, -r.roll * 0.08 * motion, "YXZ");
  camera.updateProjectionMatrix();
}
