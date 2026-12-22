import { CatmullRomCurve3, Vector3 } from "three";
import { flyover, height } from "./course.js";

const path = new CatmullRomCurve3(
  [
    [0, 0],
    [0, -120],
    [60, -233],
    [166, -260],
    [278, -216],
    [369, -248],
    [487, -292],
    [593, -245],
    [640, -154],
    [640, -32],
    [637, 118],
    [565, 222],
    [448, 232],
    [332, 178],
    [224, 220],
    [132, 270],
    [35, 237],
    [-5, 140],
  ].map(([x, z]) => new Vector3(x, 0, z)),
  true,
);
path.arcLengthDivisions = 5000;
export const length = path.getLength();
export const start = flyover(length);
const wrap = (d) => (((d / length) % 1) + 1) % 1;
export const point = (d) => path.getPointAt(wrap(d));

export function frame(d, x = 0) {
  const t = path.getTangentAt(wrap(d)),
    p = point(d);
  p.x -= t.z * x;
  p.z += t.x * x;
  p.y = height(d - start);
  return { p, yaw: Math.atan2(-t.x, -t.z) };
}
export function curvature(d) {
  const a = path.getTangentAt(wrap(d - 4)),
    b = path.getTangentAt(wrap(d + 4));
  return (a.x * b.z - a.z * b.x) / 8;
}
