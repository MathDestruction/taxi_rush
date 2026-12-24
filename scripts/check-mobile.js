import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";

async function checkControls(page) {
  const session = await page.context().newCDPSession(page);
  const touch = (type, ...points) =>
    session.send("Input.dispatchTouchEvent", {
      type: "touch" + type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  const action = (text) =>
    page.waitForFunction(
      (expected) => document.getElementById("action").textContent === expected,
      text,
    );
  assert(await page.locator("#start").isEnabled(), "WebGL 2 unavailable");
  await page.locator("#audio").tap();
  await page.locator("#start").tap();
  await touch("Start", [300, 190]);
  await touch("Move", [309, 229]);
  const time = await page.locator("#clock").textContent();
  await page.waitForFunction(
    (before) => document.getElementById("clock").textContent !== before,
    time,
  );
  assert.equal(await page.locator("#action").textContent(), "");
  await touch("Move", [310, 250]);
  await action("Braking");
  await touch("Move", [300, 212]);
  await action("");
  await touch("Move", [297, 151]);
  await action("Boosting");
  await touch("Cancel");
  await action("");

  const { x, y } = await page.locator("#boost").boundingBox();
  await touch("Start", [180, 300]);
  await touch("Start", [180, 300], [x + 40, y + 25]);
  await touch("Move", [241, 300], [x + 40, y + 25]);
  await action("Boosting");
  await touch("Cancel");
  await action("");
  await page.locator("#pause").tap();
  const build = await page.locator("#location").textContent();
  assert.match(build, /^Build (local|[0-9a-f]{7})$/i);
  console.log(build, "passed swipe, brake threshold, two-thumb boost and pause");
}

async function checkPassRewards(page) {
  const labels = await page.evaluate(async () => {
    const { createRace, update } = await import("/src/race.js");
    const { length } = await import("/src/track.js");
    const { hud } = await import("/src/hud.js");
    return [0.65, 0.97, 1].map((charge) => {
      const r = createRace(length);
      r.rivals = [];
      r.objects = [{ type: "car", d: 10, x: 2.47, v: 14, cool: 0 }];
      r.speed = 29;
      r.charge = charge;
      for (let tick = 0; tick < 150; tick++) update(r, 0, false);
      hud(r);
      return document.getElementById("cue").textContent;
    });
  });
  assert.deepEqual(labels, ["Close pass +10%", "Close pass +3%", "Close pass"]);
  console.log("Close pass labels match the available charge");
}

// These approaches previously put the warning under the map or the district.
// Use the real camera and rendered SVG, with the race paused between resizes.
async function checkWarnings(page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height, hole, offset, seconds] of [
    [568, 320, 5, -1.37, 1.5],
    [568, 260, 8, 1.37, 0.7],
    [667, 295, 8, -1.37, 0.7],
    [480, 320, 20, -1.37, 0.2],
    [430, 340, 22, -1.37, 0.4],
    [320, 420, 6, 1.37, 0.9],
    [390, 844, 0, 0, 1.5],
    [844, 390, 0, 0, 1.5],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      () => document.querySelector("#app > canvas").width === innerWidth,
    );
    const result = await page.evaluate(async ({ hole, offset, seconds }) => {
      const { createRace } = await import("/src/race.js");
      const { length, draw } = await import("/src/world.js");
      const { hud } = await import("/src/hud.js");
      const r = createRace(length);
      const target = r.objects.filter((o) => o.type === "hole")[hole];
      r.x = r.cameraX = target.x + offset;
      r.speed = 37.5;
      r.thrust = 1;
      r.d = target.d - 1.61 - seconds * r.speed;
      document.getElementById("overlay").hidden = true;
      document.getElementById("hud").hidden = false;
      hud(r);
      draw(r);
      const rect = (id) => document.getElementById(id).getBoundingClientRect();
      const warning = rect("warning");
      if (!warning.width || !document.querySelector("#warning.danger"))
        return "missing";
      return ["map", "leg", "rank", "pause", "clock"].filter((id) => {
        const box = rect(id);
        return (
          warning.left < box.right &&
          warning.right > box.left &&
          warning.top < box.bottom &&
          warning.bottom > box.top
        );
      });
    }, { hole, offset, seconds });
    assert.deepEqual(result, [], `Warning at ${width} × ${height}: ${result}`);
  }
  console.log("Pothole warnings visible at all eight viewport sizes");
}

const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false },
  logLevel: "error",
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(server.resolvedUrls.local[0]);
  await checkControls(page);
  await checkPassRewards(page);
  await checkWarnings(page);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
