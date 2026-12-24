import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const navy = 0x14263c,
  gold = 0xffb20a,
  lens = 0x9e242a;
const cube = new T.BoxGeometry().toNonIndexed(),
  ball = new T.DodecahedronGeometry(0.5),
  disc = new T.CircleGeometry(0.5, 12).rotateX(-Math.PI / 2).toNonIndexed();
const paint = new T.MeshLambertMaterial({ vertexColors: true }),
  pickup = new T.MeshBasicMaterial({ vertexColors: true }),
  red = new T.MeshBasicMaterial({ color: 0xff1510 }),
  amber = new T.MeshBasicMaterial({ color: 0xffad00 });
const brakes = mergeGeometries([
  cube.clone().scale(0.33, 0.56, 0.06).translate(-0.93, 0, 0),
  cube.clone().scale(0.33, 0.56, 0.06).translate(0.93, 0, 0),
  cube.clone().scale(0.88, 0.14, 0.06).translate(0, 0.22, 0),
]);

function build(type, color, airborne) {
  const parts = [];
  function part(tint, x, y, z, w, h, l, shape = cube) {
    const geo = shape.clone().scale(w, h, l).translate(x, y, z);
    geo.deleteAttribute("uv");
    const rgb = new T.Color(tint);
    const colors = new Float32Array(geo.attributes.position.array.length);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(geo);
  }

  const bike = type === "bike";
  let rear;
  if (type === "crate") {
    part(0x303340, 0, 0.055, 0, 2.6, 1, 1.8, disc);
    for (const [x, y] of [
      [-0.52, 0.5],
      [0.52, 0.5],
      [0, 1.48],
    ]) {
      part(0xfb782a, x, y, 0, 1, 0.96, 1.05);
      part(0xffdb88, x, y, 0, 0.23, 0.97, 1.07);
      part(navy, x, y - 0.39, 0, 1.02, 0.14, 1.08);
      part(0xfff0c8, x + 0.22, y + 0.09, 0.54, 0.34, 0.22, 0.02);
    }
  } else if (type === "commuter") {
    part(0x59444b, 0, 0.015, 0, 1.2, 1, 0.72, disc);
    for (const s of [-1, 1]) part(navy, 0.16 * s, 0.4, 0, 0.22, 0.8, 0.28);
    part(color, 0, 1.08, 0, 0.65, 0.76, 0.42);
    part(0x904a2a, 0, 1.72, 0, 0.5, 0.56, 0.49, ball);
    part(navy, 0, 1.92, -0.02, 0.54, 0.35, 0.54, ball);
    part(color, -0.4, 1.09, 0, 0.18, 0.65, 0.24);
    part(0x904a2a, -0.4, 0.7, 0, 0.17, 0.2, 0.2);
    // Passenger pictogram above the waving placeholder.
    part(
      navy,
      0,
      3.55,
      0,
      1,
      1,
      1,
      cube
        .clone()
        .scale(1.64, 1.64, 0.16)
        .rotateZ(Math.PI / 4),
    );
    part(
      0x45eaff,
      0,
      3.55,
      0.09,
      1,
      1,
      1,
      cube
        .clone()
        .scale(1.4, 1.4, 0.06)
        .rotateZ(Math.PI / 4),
    );
    part(navy, 0, 3.82, 0.16, 0.51, 0.51, 0.1, ball);
    part(navy, 0, 3.28, 0.16, 1.04, 0.55, 0.1, ball);
  } else if (type === "hole") {
    // Broken asphalt with an alternating painted rim visible at a low angle.
    part(0x141524, 0, 0.06, 0, 3.15, 1, 2.65, disc);
    part(0x070815, 0, 0.075, 0, 2.58, 1, 2.1, disc);
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const x = Math.sin(angle),
        z = Math.cos(angle);
      const stone = cube
        .clone()
        .scale(0.54, 0.14 + (i % 3) * 0.045, 0.32)
        .rotateY(angle);
      part(
        i % 2 ? 0x272432 : 0xffb21c,
        x * 1.36,
        0.11,
        z * 1.15,
        1,
        1,
        1,
        stone,
      );
      if (i % 3 === 0) {
        const crack = cube
          .clone()
          .scale(0.085, 0.012, 0.78)
          .rotateY(angle + 0.3);
        part(0x171729, 1.78 * x, 0.052, 1.52 * z, 1, 1, 1, crack);
        part(0x9b7457, 1.66 * x - 0.18, 0.08, 1.45 * z, 0.3, 0.24, 0.24, ball);
      }
    }
  } else if (type === "charge") {
    const ring = new T.TorusGeometry(0.43, 0.075, 6, 16).toNonIndexed();
    part(0xcdff00, 0, 1.5, 0, 1.9, 1.9, 1.9, ring);
    const bolt = new T.Shape();
    bolt.moveTo(0.24, 0.68);
    bolt.lineTo(-0.4, -0.07);
    bolt.lineTo(-0.05, -0.07);
    bolt.lineTo(-0.24, -0.68);
    bolt.lineTo(0.4, 0.07);
    bolt.lineTo(0.05, 0.07);
    const flash = new T.ExtrudeGeometry(bolt, {
      depth: 0.07,
      bevelEnabled: false,
    });
    part(0xffff65, 0, 1.5, 0, 1, 1, 1, flash);
  } else if (bike) {
    rear = 0.85;
    part(color, 0, 1, 0, 0.8, 0.85, 1.7);
    part(navy, 0, 1.55, -0.3, 0.67, 0.95, 0.5);
    part(color, 0, 2.2, -0.4, 0.74, 0.75, 0.75, ball);
    part(color, 0, 1.52, 0.56, 1, 0.85, 0.76);
    part(navy, 0, 0.43, 0.6, 0.3, 0.8, 0.85);
    part(lens, 0, 0.95, 0.9, 0.45, 0.2, 0.1);
    if (!airborne) part(0x303340, 0, 0.065, 0, 1.25, 1, 2.25, disc);
  } else {
    const truck = type === "bakkie";
    const l = truck ? 4.8 : type === "bus" ? 9 : type === "car" ? 3.8 : 4.6;
    const h = type === "car" ? 1.5 : type === "bus" ? 3 : 2.36;
    rear = l / 2 - (truck ? 0.11 : 0);
    if (truck) {
      // Short cab, dark bed liner, raised side rails and tailgate.
      part(color, 0, 0.57, -0.055, 2.2, 0.5, l - 0.11);
      part(color, 0, 0.98, -1.1, 2.2, 0.32, 2.6);
      part(navy, 0, 1.43, -0.78, 2.12, 0.58, 1.84);
      part(color, 0, 1.8, -0.78, 2.2, 0.16, 1.96);
      part(navy, 0, 0.835, 1.16, 1.88, 0.03, 1.92);
      part(color, 0, 1, 2.21, 2.2, 0.36, 0.16);
      for (const s of [-1, 1])
        part(color, s * 1.02, 1, 1.165, 0.16, 0.36, 1.93);
    } else {
      part(color, 0, h / 2 + 0.16, 0, 2.2, h - 0.32, l);
      part(navy, 0, h * 0.7, 0, 2.22, h * 0.33, l + 0.04);
      part(color, 0, h - 0.16, 0, 2.23, 0.23, l);
      part(gold, 0, h * 0.46, 0, 2.23, 0.12, l + 0.07);
      for (const s of [-1, 1])
        part(navy, s * 1.22, h * 0.68, -l * 0.36, 0.25, 0.34, 0.2);
    }
    part(navy, 0, 0.39, rear, truck ? 2.2 : 2.24, 0.23, 0.22);
    part(0xfff2cc, 0, 0.76, rear + 0.04, 0.65, 0.23, 0.06);
    for (const s of [-1, 1]) {
      part(lens, s * 0.93, 0.87, rear + 0.05, 0.23, 0.52, 0.12);
      const x = s * (truck ? 0.94 : 1.04);
      for (const end of [-1, 1])
        part(0x171826, x, 0.41, end * l * 0.32, 0.32, 0.83, 0.84);
    }
    if (type !== "van" && !airborne)
      part(
        0x303340,
        0,
        0.065,
        0,
        truck ? 2.2 : 2.6,
        1,
        truck ? l : l + 0.35,
        disc,
      );
  }

  const group = new T.Group();
  const material = type === "charge" ? pickup : paint;
  group.add(new T.Mesh(mergeGeometries(parts), material));
  if (type === "commuter") {
    const arm = new T.Mesh(
      cube.clone().scale(0.19, 0.79, 0.23).translate(0, 0.34, 0),
      new T.MeshLambertMaterial({ color }),
    );
    arm.name = "arm";
    arm.position.set(0.37, 1.36, 0);
    group.add(arm);
  }
  if (rear !== undefined && !airborne) {
    const brake = new T.Mesh(bike ? cube : brakes, red);
    brake.name = "brake";
    brake.position.set(0, bike ? 0.95 : 0.87, rear + 0.13);
    if (bike) brake.scale.set(0.55, 0.26, 0.06);
    const indicator = new T.Mesh(cube, amber);
    indicator.name = "indicator";
    indicator.position.set(0, bike ? 1.52 : 1.18, rear + 0.2);
    indicator.scale.set(0.5, 0.34, 0.12);
    indicator.userData = { offset: bike ? 0.48 : 0.94, signal: 0, start: 0 };
    brake.visible = indicator.visible = false;
    group.add(brake, indicator);
  }
  return group;
}

// Clones share immutable geometry and materials while keeping their own light state.
const models = new Map();
export function vehicle(type, color, airborne = false) {
  const key = `${type}:${color}:${airborne}`;
  if (!models.has(key)) models.set(key, build(type, color, airborne));
  return models.get(key).clone();
}

// Signal is -1 for left, +1 for right. Race time is in seconds.
export function setLights(group, braking, signal = 0, time = 0) {
  const brake = group.getObjectByName("brake");
  if (!brake) return;
  brake.visible = !!braking;
  const indicator = group.getObjectByName("indicator");
  const state = indicator.userData;
  // Start each indication lit, including a change of side or a race restart.
  if (state.signal !== signal || time < state.start) {
    state.signal = signal;
    state.start = time;
    indicator.position.x = signal * state.offset;
  }
  indicator.visible = !!signal && (time - state.start) % 0.5 < 0.25;
}
