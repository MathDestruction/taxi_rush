import * as T from "three";
import { clamp, smooth } from "./course.js";
import { frame } from "./track.js";
import { vehicle } from "./vehicles.js";

// Reuse one batch for asphalt chips, pieces of cargo and impact sparks.
// The race clock freezes on pause. Never advance a particle in render time.
export function impactEffects(scene, paint) {
  const pieces = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    14,
  );
  const temp = new T.Object3D(),
    tint = new T.Color();
  pieces.frustumCulled = false;
  scene.add(pieces);
  const flying = [];
  function burst(hit, t) {
    const cargo = hit.kind === "crate",
      hole = hit.kind === "hole";
    const f = t / (cargo ? 0.72 : 0.42);
    if (f >= 1) return;
    const { p, yaw } = frame(hit.d + t * (hit.speed + 4), hit.x);
    pieces.visible = true;
    pieces.position.copy(p);
    pieces.rotation.y = yaw;
    for (let i = 0; i < pieces.count; i++) {
      const side = i % 2 ? -1 : 1;
      const arc = 4 * f * (1 - f);
      const box = cargo && i < 6;
      const size = (box ? 0.46 : 0.1) * (1 - f * f);
      temp.position.set(
        side * (0.2 + f * (2 + (i % 6))),
        0.4 + arc * (1.4 + (i % 4) * 0.84),
        f * ((i % 5) - 2) * 1.9,
      );
      temp.rotation.set(f * (4 + i), i + f * 7, side * (f * 5 + i));
      temp.scale.set(size, size, box || hole ? size : size * 4.5);
      temp.updateMatrix();
      pieces.setMatrixAt(i, temp.matrix);
      const color = box ? 0xff842a : hole ? 0x302534 : 0xffb315;
      pieces.setColorAt(i, tint.setHex(i % 3 ? color : 0xffef97));
    }
    pieces.instanceMatrix.needsUpdate = true;
    pieces.instanceColor.needsUpdate = true;
  }

  return (r, reduced) => {
    pieces.visible = false;
    for (const body of flying) if (body) body.visible = false;
    if (reduced) return;
    if (r.strike) burst(r.strike, r.time - r.strike.time);
    for (let i = 0; i < r.objects.length; i++) {
      const o = r.objects[i];
      if (!o.out || o.type === "crate") continue;
      const t = r.time - o.out.time;
      if (t >= 0.9) continue;
      if (!flying[i]) {
        flying[i] = vehicle(o.type, paint[o.type], true);
        scene.add(flying[i]);
      }
      const body = flying[i],
        f = t / 0.9;
      const { side, speed } = o.out;
      const x = clamp(o.x + side * f * 6, -6.6, 6.6);
      const { p, yaw } = frame(o.d + (speed + 11 - 12 * t) * t, x);
      const bike = o.type === "bike";
      body.visible = true;
      body.scale.setScalar(1 - smooth((f - 0.68) / 0.32));
      body.rotation.set(
        bike ? -f * Math.PI * 2 : f * 0.32,
        yaw + side * f * (bike ? 2 : 6.28),
        side * f * 1.4,
        "YXZ",
      );
      // Pivot above the wheels at the centre of the chassis.
      const centre = bike ? 1.2 : 0.75;
      body.position.copy(p);
      body.position.y += centre + 4 * (bike ? 4.8 : 2.6) * f * (1 - f);
      body.translateY(-centre * body.scale.y);
    }
  };
}
