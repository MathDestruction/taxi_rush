import * as T from "three";
import { height, ramp, gap } from "./race";
const V = T.Vector3;
const path = new T.CatmullRomCurve3(
  [
    [0, 0],
    [0, -125],
    [75, -215],
    [185, -190],
    [300, -235],
    [405, -140],
    [405, 55],
    [310, 145],
    [200, 95],
    [80, 165],
    [0, 100],
  ].map(([x, z]) => new V(x, 0, z)),
  true,
);
path.arcLengthDivisions = 3000;
export const length = path.getLength();
const start = length * 0.47;
const wrap = (d) => (((d / length) % 1) + 1) % 1;
export const point = (d) => path.getPointAt(wrap(d));
function frame(d, x = 0) {
  const t = path.getTangentAt(wrap(d)),
    p = point(d);
  p.x -= t.z * x;
  p.z += t.x * x;
  p.y = height(d - start);
  return { p, yaw: Math.atan2(-t.x, -t.z) };
}
function place(o, d, x = 0) {
  const { p, yaw } = frame(d, x);
  o.position.copy(p);
  o.rotation.y = yaw;
}
export function curvature(d) {
  const a = path.getTangentAt(wrap(d - 4)),
    b = path.getTangentAt(wrap(d + 4));
  return (a.x * b.z - a.z * b.x) / 8;
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(57, 1, 0.1, 650);
const renderer = new T.WebGLRenderer({ antialias: true });
export const canvas = renderer.domElement;
function resize() {
  const { clientWidth: w, clientHeight: h } = document.documentElement;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(w, h, false);
}
resize();
addEventListener("resize", resize);
scene.background = new T.Color(0x66cafa);
scene.fog = new T.Fog(0xffecd1, 66, 260);
scene.add(new T.HemisphereLight(0xfffaff, 0xffdcc1, 1.95));
const sun = new T.DirectionalLight(0xfff4df, 2.15);
sun.position.set(-50, 85, 25);
scene.add(sun);
const cube = new T.BoxGeometry(),
  ball = new T.DodecahedronGeometry(0.5);
const materials = new Map();
function part(group, c, x, y, z, w, h, l, geometry = cube) {
  if (!materials.has(c))
    materials.set(c, new T.MeshLambertMaterial({ color: c }));
  const o = new T.Mesh(geometry, materials.get(c));
  o.scale.set(w, h, l);
  o.position.set(x, y, z);
  group.add(o);
  return o;
}
const town = new T.Group();
function at(d, x) {
  const g = new T.Group();
  place(g, d, x);
  town.add(g);
  return g;
}
part(town, 0x68bcbf, 200, -1.1, 0, 1200, 0.5, 1200);
const asphalt = 0x444858,
  cream = 0xfff2cc,
  navy = 0x14263c,
  gold = 0xffb20a;
function ribbon(a, b, c, y) {
  const vertices = [],
    indices = [];
  const n = Math.ceil(length / 2);
  for (let i = 0; i <= n; i++) {
    const d = (i * length) / n;
    for (const x of [a, b]) {
      const { p } = frame(d, x);
      vertices.push(p.x, p.y + y, p.z);
    }
    if (i && !(d > start + ramp && d < start + ramp + gap)) {
      const j = i * 2;
      indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  scene.add(
    new T.Mesh(
      geo,
      new T.MeshLambertMaterial({ color: c, side: T.DoubleSide }),
    ),
  );
}
ribbon(-8, 8, asphalt, 0);
for (const s of [-1, 1]) {
  ribbon(8 * s, 12 * s, 0xd39f80, 0.12);
  ribbon(7.5 * s, 7.63 * s, cream, 0.03);
  for (const x of [2.65, -2.65]) {
    if (s < 0) continue;
    for (let d = 0; d < length; d += 9) {
      if (d > start && d < start + 96) continue;
      part(at(d, x), cream, 0, 0.025, 0, 0.14, 0.03, 4);
    }
  }
}
const colors = [0xec865c, 0x66adae, 0xffc661, 0x9c99ca, 0xe8c7a3, 0xe89198];
for (let i = 0; i < Math.floor(length / 2); i++) {
  const d = i * 2;
  if (d > start + ramp && d < start + ramp + gap) continue;
  for (const s of [-1, 1]) {
    const bridge = d > start && d < start + 96;
    part(
      at(d, 8 * s),
      bridge ? (i % 2 ? 0xff6324 : cream) : i % 2 ? navy : gold,
      0,
      0.18,
      0,
      0.45,
      bridge ? 1.4 : 0.36,
      2.05,
    );
    if (bridge) continue;
    if (i % 6 === 0) {
      const g = at(d, 10 * s);
      part(g, 0x714235, 0, 2, 0, 0.42, 4, 0.42);
      part(
        g,
        [0x348164, 0xe96589, 0x73ad42][(i / 6) % 3],
        0,
        4.6,
        0,
        4.7,
        4.1,
        4.7,
        ball,
      );
    }
    if (i % 5 === 0 && !(s === -1 && d > length * 0.59 && d < length * 0.82)) {
      const g = at(d, 17 * s),
        h = 6 + ((i * 7) % 13);
      part(g, colors[(i / 5) % 6], 0, h / 2, 0, 10, h, 10);
      part(g, cream, 0, h, 0, 10.4, 0.42, 10.3);
      for (let y = 2; y < h - 1; y += 3) {
        part(g, 0x37536a, -5 * s, y, 0, 0.16, 1.65, 8.8);
        part(g, 0x37536a, 0, y, 4.99, 8.8, 1.65, 0.16);
      }
      part(g, i % 10 ? 0xf15337 : 0x168288, -5 * s, 3.3, 0, 2.6, 0.4, 9);
    }
  }
}
for (let i = 0; i < 15; i++)
  part(
    town,
    0x6686ab,
    20 * i - 100,
    12,
    -275,
    65,
    i < 4 || i > 11 ? 48 : 84,
    50,
    ball,
  );
for (let d of [start + 22, start + 26]) {
  for (let s of [-1, 1]) {
    const g = at(d, s * 2);
    g.rotation.x = 0.16;
    part(g, gold, 0, 0.06, 0, 5, 0.05, 0.85).rotation.y = -s * 0.45;
  }
}
for (const d of [start + 27, start + 69]) {
  part(at(d, 0), 0x96989a, 0, -2.75, 0, 12, 5, 3);
}
const crossing = at(start + 48, 0);
crossing.position.y = -0.16;
part(crossing, asphalt, 0, 0, 0, 105, 0.2, 22);
for (let i = 0; i < 16; i++)
  for (let j = 0; j < 2; j++)
    part(at(0, i - 7.5), (i + j) % 2 ? cream : navy, 0, 0.045, j, 1, 0.04, 1);
for (const s of [-1, 1]) part(at(0, 8 * s), navy, 0, 4, 0, 0.45, 8, 0.45);
for (let i = 0; i < 16; i++)
  for (let j = 0; j < 2; j++)
    part(at(0, i - 7.5), (i + j) % 2 ? cream : navy, 0, 7 + j, 0, 1, 1, 0.4);
// Batch fixed scenery by geometry and tint.
town.updateMatrixWorld();
for (const geo of [cube, ball]) {
  const meshes = [];
  town.traverse((o) => {
    if (o.geometry === geo) meshes.push(o);
  });
  const batch = new T.InstancedMesh(
    geo,
    new T.MeshLambertMaterial(),
    meshes.length,
  );
  meshes.forEach((o, i) => {
    batch.setMatrixAt(i, o.matrixWorld);
    batch.setColorAt(i, o.material.color);
  });
  scene.add(batch);
}
function vehicle(type, c) {
  const g = new T.Group();
  scene.add(g);
  if (type === "hole") {
    part(g, 0x261f26, 0, 0.034, 0, 2.9, 0.1, 2.4, ball);
    for (let i = 0; i < 9; i++)
      part(
        g,
        0x806552,
        Math.cos(i * 0.7) * 1.3,
        0.06,
        Math.sin(i * 0.7),
        0.55,
        0.17,
        0.42,
        ball,
      );
  } else if (type === "charge") {
    part(
      g,
      0xcdff00,
      0,
      1.5,
      0,
      1.9,
      1.9,
      1.9,
      new T.TorusGeometry(0.43, 0.075, 6, 16),
    );
    const bolt = new T.Shape();
    bolt.moveTo(0.24, 0.68);
    for (const [x, y] of [
      [-0.4, -0.07],
      [-0.05, -0.07],
      [-0.24, -0.68],
      [0.4, 0.07],
      [0.05, 0.07],
    ])
      bolt.lineTo(x, y);
    part(
      g,
      0xffff65,
      0,
      1.5,
      0,
      1,
      1,
      1,
      new T.ExtrudeGeometry(bolt, { depth: 0.07, bevelEnabled: false }),
    );
  } else if (type === "bike") {
    part(g, c, 0, 1, 0, 0.8, 0.85, 1.7);
    part(g, navy, 0, 1.55, -0.3, 0.67, 0.95, 0.5);
    part(g, c, 0, 2.2, -0.4, 0.74, 0.75, 0.75, ball);
    part(g, c, 0, 1.52, 0.56, 1, 0.85, 0.76);
    part(g, navy, 0, 0.43, 0.6, 0.3, 0.8, 0.85);
    part(g, 0xff2421, 0, 0.95, 0.9, 0.45, 0.2, 0.1);
  } else {
    const l = type === "bus" ? 9 : type === "car" ? 3.8 : 4.6,
      h = type === "car" ? 1.5 : type === "bus" ? 3 : 2.36;
    part(g, c, 0, h / 2 + 0.16, 0, 2.2, h - 0.32, l);
    part(g, navy, 0, h * 0.7, 0, 2.22, h * 0.33, l + 0.04);
    part(g, c, 0, h - 0.16, 0, 2.23, 0.23, l);
    part(g, gold, 0, h * 0.46, 0, 2.23, 0.12, l + 0.07);
    part(g, navy, 0, 0.39, l / 2, 2.24, 0.23, 0.22);
    part(g, cream, 0, 0.76, l / 2 + 0.04, 0.65, 0.23, 0.06);
    for (const s of [-1, 1]) {
      part(g, 0xf32c28, s * 0.93, 0.87, l / 2 + 0.05, 0.23, 0.52, 0.12);
      part(g, navy, s * 1.22, h * 0.68, -l * 0.36, 0.25, 0.34, 0.2);
      for (const end of [-1, 1])
        part(g, 0x171826, s * 1.04, 0.41, end * l * 0.32, 0.32, 0.83, 0.84);
    }
  }
  return g;
}
const taxi = vehicle("van", 0xfffaf0),
  shadow = part(scene, 0x303340, 0, 0, 0, 2.8, 0.04, 5, ball);
const flame = new T.ConeGeometry(0.24, 1, 6).rotateX(Math.PI / 2);
const jets = [-1, 1].map((s) =>
  part(taxi, 0xff8322, s * 0.77, 0.49, 3, 1, 1, 1.8, flame),
);
const bots = [vehicle("van", gold), vehicle("van", 0xa882f5)];
const botJets = bots.map((m) =>
  jets.map((j) => {
    const copy = j.clone();
    m.add(copy);
    return copy;
  }),
);
const cars = [
  vehicle("car", gold),
  vehicle("car", 0xd54439),
  vehicle("car", 0x46c4cb),
];
const pool = [];
export function draw(r) {
  const d = r.d,
    h = height(d - start),
    air = d > start + ramp && d < start + ramp + gap;
  place(taxi, d, r.x);
  taxi.rotation.order = "YXZ";
  taxi.rotation.z = r.roll;
  taxi.rotation.y -= Math.atan2(r.vx, Math.max(18, r.speed)) * 0.5;
  taxi.rotation.x =
    r.pitch + Math.atan((height(d - start + 2) - height(d - start - 2)) / 4);
  taxi.position.y += r.lift + r.bounce + Math.abs(r.roll) * 0.6;
  place(shadow, d, r.x);
  shadow.position.y += 0.055;
  shadow.visible = !air;
  jets.forEach((j) => {
    j.visible = r.active;
    j.scale.z = 2 + 0.5 * Math.sin(r.time * 50);
  });
  r.rivals.forEach((b, i) => {
    const m = bots[i];
    place(m, b.d, b.x);
    m.rotation.z = b.vx * 0.014;
    m.rotation.y -= b.vx * 0.013;
    botJets[i].forEach((j) => (j.visible = b.active));
  });
  r.objects.forEach((o, i) => {
    const m = (pool[i] ??= vehicle(
      o.type,
      o.type === "bike" ? 0x00c5c0 : o.type === "car" ? 0xe93737 : 0x58ce65,
    ));
    const rel = ((o.d - d + 1.5 * length) % length) - length / 2;
    m.visible = rel > -16 && rel < 190 && !(o.type === "charge" && o.cool);
    if (m.visible) {
      place(m, o.d % length, o.x);
      if (o.type === "charge") m.position.y += 0.2 * Math.sin(r.time * 6);
    }
  });
  cars.forEach((o, i) => {
    o.position
      .set(((r.time * 13 + i * 26) % 78) - 39, 0.02, (i - 1) * 5)
      .applyAxisAngle(new V(0, 1, 0), crossing.rotation.y)
      .add(crossing.position);
    o.rotation.y = crossing.rotation.y - Math.PI / 2;
  });
  const motion = reduced.matches ? 0 : 1;
  const lift = Math.max(0, 1 - Math.abs(d - start - 48) / 54);
  const behind =
    (camera.aspect < 1 ? 15 : 11.7) + lift * 3 + motion * r.thrust * 0.6;
  const eye = frame(d - behind, r.cameraX * 0.81).p;
  const focus = frame(d + 12, r.x * 0.55 + r.vx * 0.09).p;
  eye.y =
    5.3 +
    h +
    lift * 5 +
    r.lift * 0.5 +
    motion * (r.bounce * 0.32 + r.shock * Math.sin(r.time * 64) * 0.15);
  focus.y = 0.45 + h * 0.6 - lift * 2;
  camera.position.copy(eye);
  camera.lookAt(focus);
  camera.rotateZ(-r.roll * 0.12 * motion);
  camera.fov = 55 + motion * (r.speed * 0.1 + r.thrust * 6 + lift * 3);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
