import { boostBlur } from "./boost.js";
import { chase } from "./camera.js";
import { impactEffects } from "./effects.js";
import { showWarning } from "./warnings.js";
import * as T from "three";
import { bays, bridge, gap, height, ramp } from "./course.js";
import { frame, length, start } from "./track.js";
import { relative } from "./traffic.js";
import { vehicle, setLights } from "./vehicles.js";
import { buildTown, serviceHeight, skyline } from "./scenery.js";
export { length, point, curvature } from "./track.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(57, 1, 0.1, 280);
export const canvas = document.createElement("canvas");
function createRenderer() {
  try {
    const context = canvas.getContext("webgl2", { antialias: true });
    if (!context) return null;
    return new T.WebGLRenderer({ canvas, context, antialias: true });
  } catch (error) {
    console.warn("Could not start the 3D view", error);
    return null;
  }
}
const renderer = createRenderer();
const blur = renderer && boostBlur(renderer);
export const canRender = Boolean(renderer);
function resize() {
  const { clientWidth: w, clientHeight: h } = document.documentElement;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(w, h, false);
}
if (canRender) {
  resize();
  addEventListener("resize", resize);
}
scene.background = new T.Color(0x66cafa);
scene.fog = new T.Fog(0xc1e4f7, 66, 245);
scene.add(new T.HemisphereLight(0xfffaff, 0xffdcc1, 1.95));
const sun = new T.DirectionalLight(0xfff4df, 2.15);
sun.position.set(-50, 85, 25);
scene.add(sun);
const crossing = canRender && buildTown(scene);
const backdrop = canRender && skyline();
if (canRender) scene.add(backdrop);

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
const effects = impactEffects(scene, paint);
const shirts = [0xff862b, 0xffdc44, 0xe74365];
const passengers = bays.map((_, i) =>
  model("commuter", shirts[i % shirts.length]),
);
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
    j.scale.z =
      (own ? 2.85 : 1.9) + (reduced.matches ? 0 : 0.42 * Math.sin(r.time * 50));
  }
}

function visible(z, x, r) {
  // Traffic that has fallen behind must not come between the camera and taxi.
  return (
    z < 205 && z > -14 && (z > -3 || Math.abs(x - r.cameraX * 0.85) > 2.35)
  );
}
function drawTraffic(r) {
  r.stops.forEach(({ d, side, taken }, i) => {
    const person = passengers[i];
    person.visible = !taken && visible(d - r.d, side * 8.65, r);
    if (!person.visible) return;
    const { p, yaw } = frame(d, side * 8.65);
    person.position.copy(p);
    person.position.y += 0.13;
    person.rotation.y = yaw - side * 0.27;
    person.scale.x = -side;
    person.getObjectByName("arm").rotation.z =
      -0.61 + (reduced.matches ? 0 : 0.43 * Math.sin(8 * r.time));
  });
  for (let i = 0; i < r.objects.length; i++) {
    const o = r.objects[i];
    const m = (pool[i] ??= model(o.type, paint[o.type]));
    const z = relative(o.d, r.d, length);
    m.visible =
      !o.out && visible(z, o.x, r) && !(o.type === "charge" && o.cool);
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
  effects(r, reduced.matches);
  chase(camera, r, reduced.matches);
  backdrop.position.set(camera.position.x, 0, camera.position.z);
  renderer.render(scene, camera);
  showWarning(r, camera);
  if (!reduced.matches) blur(camera, player.body, r.thrust);
}
