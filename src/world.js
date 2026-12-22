import * as T from "three";
import { bridge, gap, height, ramp } from "./course.js";
import { frame, length, start } from "./track.js";
import { relative } from "./traffic.js";
import { vehicle, setLights } from "./vehicles.js";
import { buildTown, serviceHeight, skyline } from "./scenery.js";
export { length, point, curvature } from "./track.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(57, 1, 0.1, 280);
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
scene.fog = new T.Fog(0xc1e4f7, 66, 245);
scene.add(new T.HemisphereLight(0xfffaff, 0xffdcc1, 1.95));
const sun = new T.DirectionalLight(0xfff4df, 2.15);
sun.position.set(-50, 85, 25);
scene.add(sun);
const crossing = buildTown(scene);
const backdrop = skyline();
scene.add(backdrop);

function model(type, color) {
  const m = vehicle(type, color);
  m.rotation.order = "YXZ";
  scene.add(m);
  return m;
}
const flame = new T.ConeGeometry(0.24, 1, 6).rotateX(Math.PI / 2);
const fire = new T.MeshBasicMaterial({ color: 0xff8322 });
const shade = new T.MeshBasicMaterial({ color: 0x303340 });
const disc = new T.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2);
function taxi(color) {
  const body = model("van", color);
  const jets = [-1, 1].map((s) => {
    const jet = new T.Mesh(flame, fire);
    jet.position.set(s * 0.77, 0.49, 3);
    body.add(jet);
    return jet;
  });
  const shadow = new T.Mesh(disc, shade);
  shadow.scale.set(2.9, 1, 5.45);
  shadow.rotation.order = "YXZ";
  scene.add(shadow);
  return { body, jets, shadow };
}
const player = taxi(0xfffaf0);
const bots = [taxi(0xffb20a), taxi(0xa882f5)];
const cars = [
  model("car", 0xffb20a),
  model("car", 0xd54439),
  model("car", 0x46c4cb),
];
const paint = {
  bike: 0x00c5c0,
  car: 0xe93737,
  bus: 0x58ce65,
  bakkie: 0xf6e8cb,
};
const pool = [];
const flash = new T.Mesh(
  new T.RingGeometry(0.94, 1, 28).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    color: 0xcaff39,
    transparent: true,
    depthWrite: false,
  }),
);
scene.add(flash);

function slope(d) {
  return Math.atan((height(d - start + 2) - height(d - start - 2)) / 4);
}

function drawTaxi(m, a, r) {
  const { body, jets, shadow } = m;
  const local = a.d - start;
  const own = a === r;
  const { p, yaw } = frame(a.d, a.x);
  const roll = own ? r.roll : a.vx * 0.014;
  body.position.copy(p);
  body.position.y += a.lift + (own ? r.bounce : 0) + Math.abs(roll) * 0.6;
  body.rotation.set(
    slope(a.d) + (own ? r.pitch : 0),
    yaw - Math.atan2(a.vx, Math.max(18, a.speed)) * 0.5,
    roll,
    "YXZ",
  );
  setLights(body, a.braking);
  shadow.visible = local <= ramp || local >= ramp + gap;
  shadow.position.copy(p);
  shadow.position.y += 0.065;
  shadow.rotation.set(slope(a.d), body.rotation.y, 0);
  for (const j of jets) {
    j.visible = a.active;
    j.scale.z = 1.9 + (reduced.matches ? 0 : 0.42 * Math.sin(r.time * 50));
  }
}

function visible(z, x, r) {
  // Traffic that has fallen behind must not come between the camera and taxi.
  return (
    z < 205 && z > -14 && (z > -3 || Math.abs(x - r.cameraX * 0.85) > 2.35)
  );
}
function drawTraffic(r) {
  for (let i = 0; i < r.objects.length; i++) {
    const o = r.objects[i];
    const m = (pool[i] ??= model(o.type, paint[o.type]));
    const z = relative(o.d, r.d, length);
    m.visible = visible(z, o.x, r) && !(o.type === "charge" && o.cool);
    if (!m.visible) continue;
    const { p, yaw } = frame(o.d, o.x);
    m.position.copy(p);
    m.rotation.y = yaw - (o.yaw || 0);
    if (o.type === "charge") {
      m.position.y += reduced.matches ? 0 : 0.17 * Math.sin(r.time * 6);
    } else if (o.cruise) {
      m.position.y = serviceHeight(o.d);
      m.rotation.x = Math.atan(
        (serviceHeight(o.d + 2) - serviceHeight(o.d - 2)) / 4,
      );
      setLights(m, o.braking, o.signal, r.time);
    }
  }
  cars.forEach((o, i) => {
    o.visible = Math.abs(r.d - (start + bridge / 2)) < 125;
    if (!o.visible) return;
    o.position
      .set(((r.time * 13 + i * 26) % 84) - 42, 0.12, (i - 1) * 5)
      .applyMatrix4(crossing);
    o.rotation.y =
      Math.atan2(crossing.elements[8], crossing.elements[10]) - Math.PI / 2;
  });
}

function chase(r) {
  const motion = reduced.matches ? 0 : 1;
  const h = height(r.d - start);
  const lift = Math.max(0, 1 - Math.abs(r.d - start - bridge / 2) / 58);
  const behind =
    (camera.aspect < 1 ? 15 : 11.7) + lift * 3 + motion * r.thrust * 0.6;
  const eye = frame(r.d - behind, r.cameraX * 0.81).p;
  const focus = frame(r.d + 12, r.x * 0.55 + r.vx * 0.09).p;
  eye.y =
    5.3 +
    h +
    lift * 5 +
    r.lift * 0.5 +
    motion * (r.bounce * 0.32 + r.shock * Math.sin(r.time * 64) * 0.15);
  focus.y = 0.45 + h * 0.6 - lift * 2;
  camera.position.copy(eye);
  backdrop.position.set(eye.x, 0, eye.z);
  camera.lookAt(focus);
  camera.rotateZ(-r.roll * 0.12 * motion);
  camera.fov = 55 + motion * (r.speed * 0.1 + r.thrust * 6 + lift * 3);
  camera.updateProjectionMatrix();
}

export function draw(r) {
  drawTaxi(player, r, r);
  flash.visible = r.glow > 0;
  if (flash.visible) {
    flash.position.copy(player.shadow.position);
    flash.position.y += 0.05;
    flash.scale.setScalar(reduced.matches ? 2.5 : 3.8 - r.glow * 4.8);
    flash.material.opacity = Math.min(1, r.glow * 3);
  }
  r.rivals.forEach((b, i) => {
    const bot = bots[i];
    bot.body.visible = visible(b.d - r.d, b.x, r);
    if (bot.body.visible) drawTaxi(bot, b, r);
    else bot.shadow.visible = false;
  });
  drawTraffic(r);
  chase(r);
  renderer.render(scene, camera);
}
