import * as T from "three";
import {
  bays,
  bayEdge,
  bayLength,
  bridge,
  districtAt,
  gap,
  height,
  limit,
  ramp,
  smooth,
  works,
  workLength,
  taper,
  straight,
} from "./course.js";
import { frame, length, start } from "./track.js";

const asphalt = 0x444858,
  cream = 0xfff2cc,
  navy = 0x14263c,
  gold = 0xffb20a;
const orange = 0xff6125,
  glass = 0x37536a,
  coral = 0xef5544;
const colours = [0xec865c, 0x4ab2b9, 0xffc661, 0x9c99ca, 0xe8c7a3, 0xe89198];
const shade = [0xf15337, 0x168288, 0xffbe32, 0x2575bc];
const cube = new T.BoxGeometry();
const ball = new T.DodecahedronGeometry(0.5);
const cone = new T.CylinderGeometry(0.08, 0.34, 0.85, 6);

export function serviceHeight(d) {
  return (
    3.3 * smooth((d - start + 12) / 49) * smooth((start + bridge + 12 - d) / 49)
  );
}

function road(scene) {
  // Give the ramp lip and landing exact vertices, even on a non-integral lap.
  const rows = [
    start,
    start + ramp,
    start + ramp + gap,
    start + bridge,
    length,
  ];
  for (let d = 0; d < length; d += 2) rows.push(d);
  rows.sort((a, b) => a - b);
  const vertices = [],
    indices = [],
    tints = [];
  const tint = new T.Color();
  function strip(a, b, color, y, section = "road") {
    tint.setHex(color);
    let previous;
    for (const d of rows) {
      const local = d - start;
      const slip = local > -132 && local < bridge + 132;
      if (
        (section === "service" && !slip) ||
        (section === "walk" && slip) ||
        (section !== "service" &&
          local > ramp + 0.001 &&
          local < ramp + gap - 0.001)
      ) {
        previous = undefined;
        continue;
      }
      const j = vertices.length / 3;
      for (const x of [a, b]) {
        const { p } = frame(d, x);
        vertices.push(
          p.x,
          y + (section === "service" ? serviceHeight(d) : p.y),
          p.z,
        );
        tints.push(tint.r, tint.g, tint.b);
      }
      if (previous != null)
        indices.push(previous, previous + 1, j, j, previous + 1, j + 1);
      previous = j;
    }
  }
  strip(-8, 8, asphalt, 0);
  strip(-12, -8, 0xd39f80, 0.12, "walk");
  strip(8, 12, 0xd39f80, 0.12);
  for (const s of [-1, 1]) strip(7.5 * s, 7.63 * s, cream, 0.035);
  strip(-22, -7.9, 0x505460, -0.025, "service");
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  scene.add(
    new T.Mesh(
      geo,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
}

// Collect transforms directly into spatial batches. A bend or a camera turn
// can then cull whole blocks without traversing thousands of individual meshes.
function sceneryBatches(scene) {
  const batches = new Map();
  const transform = new T.Object3D();
  const tint = new T.Color();
  function part(
    group,
    color,
    x,
    y,
    z,
    w,
    h,
    l,
    geo = cube,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, l);
    transform.rotation.set(rx, ry, rz, "YXZ");
    transform.updateMatrix();
    const matrix = new T.Matrix4().multiplyMatrices(group, transform.matrix);
    const [px, pz] = [matrix.elements[12], matrix.elements[14]];
    const key =
      geo.id + "/" + Math.floor(px / 100) + "/" + Math.floor(pz / 100);
    if (!batches.has(key)) batches.set(key, { geo, items: [] });
    batches.get(key).items.push({ matrix, color });
  }
  function bake() {
    const paint = new T.MeshLambertMaterial();
    for (const { geo, items } of batches.values()) {
      const batch = new T.InstancedMesh(geo, paint, items.length);
      items.forEach(({ matrix, color }, i) => {
        batch.setMatrixAt(i, matrix);
        batch.setColorAt(i, tint.setHex(color));
      });
      scene.add(batch);
    }
    batches.clear();
  }
  return { part, bake };
}
function at(d, x = 0, y) {
  const { p, yaw } = frame(d, x);
  if (y != null) p.y = y;
  const g = new T.Matrix4().makeRotationY(yaw).setPosition(p);
  if (y == null && d > start && d < start + bridge) {
    const slope = (height(d - start + 1) - height(d - start - 1)) / 2;
    g.multiply(new T.Matrix4().makeRotationX(Math.atan(slope)));
  }
  return g;
}

function building(part, d, s, i, district) {
  const g = at(d, 17.5 * s);
  const tower = district === "Foreshore" || district === "Civic Centre";
  const workshop = district === "Salt River";
  const h = workshop
    ? 5 + (i % 4)
    : tower
      ? 14 + ((i * 7) % 19)
      : 7 + ((i * 7) % 9);
  const c = tower
    ? [0x89a5bc, 0xbbcde1, 0xf1ddbd][i % 3]
    : colours[i % colours.length];
  part(g, c, 0, h / 2, 0, 10.8, h, 11.6);
  part(g, cream, 0, h, 0, 11.2, 0.4, 11.8);
  if (workshop) {
    part(g, glass, -5.4 * s, 1.9, 0, 0.18, 3.7, 7.6);
    part(g, navy, -5.5 * s, 3.2, 0, 0.18, 0.7, 7.6);
    part(g, glass, 0, h * 0.61, 5.8, 8, 1.7, 0.17);
    part(g, 0xd35d45, 0, h + 0.55, -3.2, 10.9, 0.4, 6, cube, -0.22);
  } else {
    for (let y = 2; y < h - 1; y += tower ? 4 : 3) {
      part(g, glass, -5.4 * s, y, 0, 0.16, tower ? 2.7 : 1.65, 10);
      part(g, glass, 0, y, 5.8, 9.8, tower ? 2.7 : 1.65, 0.16);
    }
  }
  if (district === "Woodstock") {
    const cloth = shade[i % 4];
    part(g, cloth, -7.1 * s, 3.1, 0, 3.8, 0.28, 10, cube, 0, 0, s * 0.28);
    part(g, cloth, -8.8 * s, 2.45, 0, 0.17, 0.5, 10);
    for (const z of [-3.3, 0, 3.3]) {
      part(g, 0x854f35, -7 * s, 0.6, z, 1.9, 1.05, 2.9);
      part(g, z === 0 ? 0x8fb631 : gold, -7 * s, 1.2, z, 1.8, 0.23, 2.8);
    }
  } else part(g, shade[i % 4], -5.6 * s, 3.85, 0, 2, 0.33, 9.5);
}

function palm(part, g, i) {
  const h = 4 + (i % 3) * 0.65;
  part(g, 0x875133, 0, h / 2, 0, 0.38, h, 0.38);
  for (let j = 0; j < 5; j++) {
    const a = (j * 2 * Math.PI) / 5;
    part(
      g,
      j % 2 ? 0x448945 : 0x84b741,
      Math.sin(a) * 1.15,
      h,
      Math.cos(a) * 1.15,
      1,
      0.4,
      3.25,
      ball,
      0.25,
      a,
    );
  }
}

function quay(part, d, i) {
  const stack = at(d, 17);
  for (let j = 0; j < 2 + (i % 3); j++) {
    const c = [coral, 0xe9a732, 0x1465ad, 0x30b7af][(i + j) % 4];
    part(stack, c, 0, 1.5 + j * 3, 0, 6, 2.88, 11.5);
    for (const z of [-5, 5])
      part(stack, navy, -3, 1.5 + j * 3, z, 0.15, 2.9, 0.18);
  }
  if (i % 6) return;
  const crane = at(d, -29, 0);
  part(crane, 0x758ba4, 1, -0.6, 0, 16, 1.4, 19);
  for (const s of [-1, 1]) {
    part(crane, coral, 4 * s, 8.5, 0, 1, 17, 1.4);
    const width = 16 * s - 4;
    part(
      crane,
      coral,
      4 + width / 2,
      21,
      0,
      Math.hypot(width, 8),
      0.38,
      0.48,
      cube,
      0,
      0,
      Math.atan2(-8, width),
    );
  }
  part(crane, coral, 4, 21, 0, 1, 8.65, 1.4);
  part(crane, coral, 0, 17, 0, 34, 1.4, 1.7);
  part(crane, cream, -1, 15.4, 0, 2.7, 2.4, 1.7);
  part(crane, navy, -12, 13, 0, 0.2, 7, 0.2);
  part(crane, gold, -12, 9, 0, 5, 2.1, 2);
}

function waterfront(part, d, i, coast) {
  const g = at(d, -9);
  part(g, navy, 0, 0.62, 0, 0.28, 1.24, 0.28);
  part(g, 0xc9dae4, 0, 1.14, 0, 0.25, 0.25, 6.35);
  if (coast && i % 3 === 0) palm(part, at(d, -11), i / 3);
  if (i % 7 === 0) {
    const sea = at(d, -32 - (i % 5) * 6, -0.76);
    part(sea, 0xc8f4ff, 0, 0, 0, 5.5, 0.08, 0.45);
  }
}

function pickupBays(part) {
  for (const { at: fraction, side } of bays) {
    const end = fraction * length;
    for (let offset = 1; offset < bayLength; offset += 2) {
      const bay = at(end - offset, (side * (bayEdge + 7.75)) / 2);
      part(bay, 0x08759b, 0, 0.029, 0, 7.75 - bayEdge, 0.02, 2.05);
      part(bay, 0x53edff, side * 1.51, 0.051, 0, 0.31, 0.02, 2.04);
      part(bay, 0x53edff, -side * 1.57, 0.051, 0, 0.31, 0.02, 1.3);
      if (offset % 6 === 3) {
        for (const dir of [-1, 1])
          part(
            bay,
            0xbcffff,
            dir * 0.48,
            0.052,
            0,
            1.36,
            0.02,
            0.36,
            cube,
            0,
            -dir * 0.68,
          );
      }
    }
  }
}

function roadworks(part) {
  for (const work of works) {
    const s = work.side;
    for (let t = 0; t <= workLength; t += 3.5) {
      const d = work.at * length + t,
        x = limit(d, s, length);
      const g = at(d, s * (x + 1.28));
      if (t < taper || t > taper + straight) {
        part(g, navy, 0, 0.1, 0, 0.74, 0.2, 0.74);
        part(g, orange, 0, 0.6, 0, 1, 1, 1, cone);
        part(g, cream, 0, 0.62, 0, 0.48, 0.13, 0.48);
      } else {
        part(g, orange, 0, 0.55, 0, 0.62, 1.1, 3.52);
        part(g, cream, 0, 0.72, 0, 0.65, 0.28, 3.54);
      }
    }
    for (const offset of [-16, 19, 41]) {
      const d = work.at * length + offset;
      const g = at(d, s * (limit(d, s, length) + 1.95));
      part(g, navy, 0, 1.1, 0, 0.22, 2.2, 0.22);
      part(g, gold, 0, 2.17, 0, 1.94, 1.76, 0.23);
      for (const v of [-1, 1])
        part(
          g,
          navy,
          0,
          2.17 + v * 0.34,
          0.14,
          1.17,
          0.38,
          0.12,
          cube,
          0,
          0,
          s * v * 0.61,
        );
    }
  }
}

function finish(part) {
  for (let x = -7.5; x < 8; x++) {
    const g = at(0, x);
    for (let j = 0; j < 2; j++) {
      const tint = (x + 7.5 + j) % 2 ? cream : navy;
      part(g, tint, 0, 0.045, j, 1, 0.04, 1);
      part(g, tint, 0, 7 + j, 0, 1, 1, 0.4);
    }
  }
  for (const s of [-1, 1]) part(at(0, 8 * s), navy, 0, 4, 0, 0.45, 8, 0.45);
}

function flyover(part) {
  for (let d = 4; d < ramp; d += 5) {
    for (const s of [-1, 1])
      part(
        at(start + d, s * 1.95),
        gold,
        0,
        0.06,
        0,
        4.65,
        0.05,
        0.9,
        cube,
        0,
        -s * 0.46,
      );
  }
  for (const end of [-1, 1]) {
    const d = start + bridge / 2 + end * (gap / 2 + 1);
    const deck = at(d, 0, 0);
    part(deck, 0x8d96a3, 0, 3.96, 0, 16, 0.98, 2);
    for (const s of [-1, 1]) {
      part(deck, 0x9ca4ad, s * 5.4, 1.7, 0, 1.9, 4.4, 2);
      part(deck, orange, s * 7.75, 6.3, 0, 0.38, 3.4, 0.35);
      part(deck, cream, s * 7.75, 7.1, 0, 0.44, 0.83, 0.4);
    }
  }
  for (let i = 0; i < 13; i++) {
    part(
      at(start + ramp + gap, 0, 0),
      i % 2 ? navy : gold,
      i * 1.2 - 7.2,
      4.36,
      0.05,
      1.2,
      0.5,
      0.12,
    );
  }
  for (const distance of [6, 12, 18])
    for (const s of [-1, 1])
      part(
        at(start + ramp + gap + distance, s * 1.95),
        cream,
        0,
        0.06,
        0,
        4.65,
        0.05,
        0.8,
        cube,
        0,
        -s * 0.46,
      );
  const cross = at(start + bridge / 2, 0, -0.16);
  part(cross, 0xc5a479, 0, -0.48, 0, 167, 0.6, 241);
  part(cross, asphalt, 0, 0, 0, 162, 0.2, 20);
  for (const s of [-1, 1]) {
    part(cross, 0xdcbb96, 0, 0.03, s * 11.5, 162, 0.3, 3);
    for (const x of [-44, -32, 19, 35, 51]) {
      part(cross, 0x576677, x, 2.8, s * 10.3, 0.2, 5.6, 0.2);
      part(cross, navy, x, 5.7, s * 9.4, 0.35, 0.3, 2.3);
    }
    for (let i = 0; i < 15; i++) {
      part(
        cross,
        i % 2 ? cream : orange,
        13 + i * 2,
        0.6,
        s * 12.8,
        2,
        1.08,
        0.56,
      );
    }
    for (const x of [-59, 44, 66]) {
      const h = 12 + Math.abs(x % 5) * 4;
      part(cross, 0x9aafce, x, h / 2, 40 * s, 18, h, 25);
      for (let j = 3; j < h; j += 4)
        part(cross, glass, x, j, 40 * s, 18.2, 2, 25.1);
    }
  }
  for (let i = -5; i <= 5; i++) {
    for (const z of [-2.5, 2.5])
      part(cross, cream, i * 9, 0.12, z, 4.5, 0.03, 0.18);
  }
  return cross;
}

export function buildTown(scene) {
  road(scene);
  const { part, bake } = sceneryBatches(scene);
  const origin = new T.Matrix4();
  part(origin, 0x38acc6, 320, -1.1, 0, 1450, 0.5, 1350);
  for (let d = 0; d < length; d += 9) {
    if (d > start && d < start + bridge) continue;
    for (const x of [-2.65, 2.65])
      part(at(d, x), cream, 0, 0.025, 0, 0.14, 0.03, 4);
  }
  for (let d = 0; d < length; d += 2) {
    const i = d / 2,
      local = d - start,
      district = districtAt(d / length).name;
    const harbour = district === "Harbour",
      coast = district === "Sea Point";
    if (i % 5 === 0) {
      // The city sits on solid ground. Only the promenade side opens to water.
      const outer = harbour || coast;
      part(
        at(d, outer ? 23 : 0, -0.65),
        0xc6a97d,
        0,
        0,
        0,
        outer ? 38 : 95,
        0.8,
        22,
      );
    }
    const jump = local > 0 && local < bridge;
    const service = local > -132 && local < bridge + 132;
    const air = local > ramp && local < ramp + gap;
    for (const s of [-1, 1]) {
      if (s < 0 && service) {
        part(
          at(d, -22, serviceHeight(d)),
          i % 2 ? navy : cream,
          0,
          0.27,
          0,
          0.45,
          0.54,
          2.05,
        );
        if (i % 4 === 0)
          part(
            at(d, -15, serviceHeight(d)),
            cream,
            0,
            0.025,
            0,
            0.16,
            0.03,
            3.2,
          );
        if (local < -18 || local > bridge + 18) continue;
      }
      if (air) continue;
      const curb = jump ? (i % 2 ? orange : cream) : i % 2 ? navy : gold;
      part(
        at(d, 8 * s),
        curb,
        0,
        jump ? 0.63 : 0.18,
        0,
        0.45,
        jump ? 1.26 : 0.36,
        2.08,
      );
      if (jump || Math.abs(local - bridge / 2) < 64) continue;
      if ((coast || harbour) && s < 0) {
        if (i % 3 === 0) waterfront(part, d, i / 3, coast);
        continue;
      }
      if (harbour) {
        if (i % 6 === 0) quay(part, d, i / 6);
        continue;
      }
      if (i % 6 === 0)
        building(part, d, s, i / 6 + (s === 1 ? 3 : 0), district);
      if (
        i % 8 === 0 &&
        district !== "Woodstock" &&
        !bays.some(
          ({ at, side }) =>
            side === s && d >= at * length - 45 && d < at * length + 6,
        )
      ) {
        const tree = at(d, 10 * s);
        if (coast) palm(part, tree, i / 8);
        else {
          part(tree, 0x714235, 0, 2, 0, 0.42, 4, 0.42);
          part(
            tree,
            [0x348164, 0xe96589, 0x73ad42][(i / 8) % 3],
            0,
            4.6,
            0,
            4.1,
            3.9,
            4.1,
            ball,
          );
        }
      }
    }
  }
  // Simple bunting across the market street.
  for (let d = length * 0.14; d < length * 0.35; d += 77) {
    const g = at(d);
    part(g, navy, 0, 6, 0, 25, 0.06, 0.06);
    for (let j = 0; j < 19; j++)
      part(
        g,
        shade[j % 4],
        j * 1.2 - 10.8,
        5.7,
        0,
        1,
        0.8,
        1,
        cone,
        0,
        0,
        Math.PI,
      );
  }
  pickupBays(part);
  roadworks(part);
  finish(part);
  const crossing = flyover(part);
  bake();
  return crossing;
}

// Two low-poly ridges on the horizon. Angles are fixed relative to the route
// so the flat summit rotates out of view as the player rounds the first bend.
export function skyline() {
  const positions = [],
    tints = [];
  const rgb = new T.Color();
  function vertex(degrees, h, radius, color) {
    const angle = (degrees * Math.PI) / 180;
    positions.push(Math.sin(angle) * radius, h, -Math.cos(angle) * radius);
    rgb.setHex(color);
    tints.push(rgb.r, rgb.g, rgb.b);
  }
  function ridge(profile, radius, colors, base) {
    for (let i = 1; i < profile.length; i++) {
      const [a, left] = profile[i - 1],
        [b, right] = profile[i];
      const tint = colors[i % colors.length];
      vertex(a, left, radius, tint);
      vertex(a, -3, radius, base);
      vertex(b, right, radius, tint);
      vertex(b, right, radius, tint);
      vertex(a, -3, radius, base);
      vertex(b, -3, radius, base);
    }
  }
  ridge(
    [
      [-147, 0],
      [-132, 5],
      [-120, 7],
      [-115, 12],
      [-98, 24],
      [-88, 21],
      [-79, 35],
      [-69, 38],
      [-63, 23],
      [-51, 31],
      [-46, 47],
      [-42, 48],
      [-35, 28],
      [-27, 29],
      [-23, 41],
      [-19, 44],
      [-17, 60],
      [-12, 61],
      [-8, 60.5],
      [-3, 60.7],
      [0, 61],
      [6, 60.5],
      [12, 61],
      [16, 60],
      [19, 46],
      [26, 35],
      [32, 28],
      [39, 43],
      [43, 51],
      [47, 42],
      [48, 36],
      [60, 19],
      [73, 13],
      [89, 14],
      [103, 6],
      [127, 0],
    ],
    247,
    [0x6595bb, 0x6c9cc3, 0x709dc4],
    0xb4d9ee,
  );
  ridge(
    [
      [-133, 0],
      [-120, 4],
      [-98, 11],
      [-83, 22],
      [-76, 26],
      [-66, 16],
      [-58, 15],
      [-43, 19],
      [-37, 24],
      [-32, 17],
      [-25, 19],
      [-16, 35],
      [-12, 32],
      [-7, 24],
      [0, 28],
      [9, 38],
      [15, 34],
      [20, 31],
      [28, 19],
      [34, 24],
      [42, 19],
      [55, 15],
      [67, 5],
      [92, 0],
    ],
    235,
    [0x659eab, 0x6fa6b3, 0x70a4b6],
    0xb7d8e3,
  );
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  return new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      fog: false,
    }),
  );
}
