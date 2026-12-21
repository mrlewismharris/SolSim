import { chromium } from "playwright";
import { PNG } from "pngjs";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.route("**/clouds.jpg", (r) => r.abort());
  await p.route("https://noaa-gfs-bdp-pds.s3.amazonaws.com/**", (r) =>
    r.abort(),
  );
  // A fixed observer looking north sees the low and high layers drift
  // right, and the middle layer left. Equal cover isolates the wind input.
  const grid = Buffer.alloc(360 * 181 * 6 * 3);
  const speeds = [6, -12, 24];
  for (let i = 0; i < grid.length; i += 6) {
    grid.writeInt16LE(speeds[Math.floor(i / (360 * 181 * 6))] * 100, i);
    grid.writeInt16LE(700, i + 4);
  }
  await p.route("**/gfs-layers-*.bin", (r) => r.fulfill({ body: grid }));
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8081");
  await p.click("[data-mode=ground]");
  await p.click("#location");
  await p.fill("#lat", "-25");
  await p.fill("#lon", "47");
  await p.press("#lon", "Enter");
  async function time(t) {
    await p.click("#dateBtn");
    await p.fill("#when", "2026-12-17T09:" + t);
    await p.click("#timeForm button");
  }
  async function capture() {
    await p.waitForTimeout(300);
    return PNG.sync.read(
      await p.screenshot({ clip: { x: 225, y: 95, width: 500, height: 180 } }),
    ).data;
  }
  function delta(a, b, dx = 0) {
    let total = 0;
    for (let y = 0; y < 180; y++)
      for (let x = 50; x < 450; x++) {
        const i = (y * 500 + x) * 4;
        total += Math.abs(a[i] - b[i + 4 * dx]);
      }
    return total / 72000;
  }
  for (let layer = 0; layer < 3; layer++) {
    await p.keyboard.press("v");
    for (let i = 0; i < 3; i++)
      await p
        .locator("#cloudLevels input[type=checkbox]")
        .nth(i)
        .setChecked(i === layer);
    await p.keyboard.press("v");
    await time("00:00");
    const start = await capture();
    assert.ok(delta(start, await capture()) < 0.1);
    await time("00:30");
    const moved = await capture();
    const offsets = Array.from({ length: 101 }, (_, i) => i - 50);
    offsets.sort((a, b) => delta(start, moved, a) - delta(start, moved, b));
    console.log({
      layer,
      dx: offsets[0],
      change: delta(start, moved),
    });
    assert.ok(offsets[0] * speeds[layer] > 0);
    await time("00:00");
    assert.ok(delta(start, await capture()) < 0.1);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
