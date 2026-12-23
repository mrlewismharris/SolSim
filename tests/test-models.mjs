import { createServer } from "vite";
import { chromium } from "playwright";
import { gunzipSync } from "node:zlib";
import { readFileSync, readdirSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { satelliteModel } from "../src/spacecraft/satellite-models.js";
import { orbiters } from "../src/spacecraft/orbiters.js";
const rows = gunzipSync(readFileSync("data/satellites.tle.gz"))
  .toString()
  .trim()
  .split(/\r?\n/);
const samples = {},
  counts = {};
for (let i = 0; i < rows.length; i += 3) {
  const item = { name: rows[i].trim(), id: rows[i + 1].slice(2, 7) };
  const m = satelliteModel(item),
    key = m.asset || m.design || "generic";
  counts[key] = (counts[key] || 0) + 1;
  samples[key] = item;
}
console.log(counts);
for (const id of ["25994", "28485", "33401", "43435"]) {
  const item = { id, name: id };
  samples[satelliteModel(item).asset] = item;
}
const assets = [...Object.values(samples).map(satelliteModel), ...orbiters]
  .filter((item) => item.asset).map((item) => item.asset + ".glb");
assert.deepEqual(
  readdirSync("public/spacecraft").filter((x) => x.endsWith(".glb")).sort(),
  assets.sort(),
);
const server = await createServer({
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
await server.listen();
const b = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 960, height: 720 } });
  p.on("console", (m) => console.log(m.text().slice(0, 240)));
  await p.route("**/test-models.html", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<body style="margin:0;background:black"><div hidden><div id="subjectNote"></div><select id="subject"><option>ISS</option></select><input id="findSubject"><div id="subjectMatches"></div></div></body>',
    }),
  );
  await p.goto(server.resolvedUrls.local[0] + "test-models.html");
  await p.route("**/api/satellites", (route) =>
    route.fulfill({ body: rows.join("\n") }),
  );
  await p.evaluate(async () => {
    const { setupSubjects, showSubject } = await import("/src/ui/subjects.js");
    setupSubjects(
      (item) => {
        window.choice = item;
        showSubject(item);
      },
      () => {},
    );
  });
  const representatives = p.locator(
    '#subject optgroup[label*="Representative"] option',
  );
  await representatives.first().waitFor({ state: "attached" });
  const seen = new Set();
  for (const option of await representatives.all()) {
    const id = await option.getAttribute("value");
    await p.evaluate((value) => {
      const select = document.querySelector("#subject");
      select.value = value;
      select.dispatchEvent(new Event("change"));
    }, id);
    const choice = await p.evaluate(() => window.choice);
    const model = satelliteModel(choice);
    assert.equal(choice.id, id);
    assert.equal(await p.inputValue("#subject"), id);
    assert.equal(await option.textContent(), model.title + " · " + choice.name);
    assert.ok(!seen.has(model.design));
    seen.add(model.design);
    samples[model.design] = choice;
  }
  assert.equal(seen.size, 10);
  let hubbleLoads = 0;
  await p.route("**/spacecraft/hubble.glb", async (route) => {
    hubbleLoads++;
    if (hubbleLoads === 2)
      return route.fulfill({ status: 404, body: "Unavailable" });
    if (hubbleLoads === 3) await new Promise((r) => setTimeout(r, 100));
    return route.continue();
  });
  const result = await p.evaluate(async (samples) => {
    const { fleet } = await import("/src/spacecraft/fleet.js");
    const code = await (await fetch("/src/spacecraft/fleet.js")).text();
    const T = await import(code.match(/from "([^"]+three.js[^"]*)"/)[1]);
    const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(960, 720);
    renderer.autoClear = false;
    document.body.append(renderer.domElement);
    const scene = new T.Scene(),
      group = new T.Group(),
      light = new T.DirectionalLight("white", 3.8);
    light.position.set(2, 4, 3);
    scene.add(group, light, new T.AmbientLight("white", 0.8));
    const camera = new T.PerspectiveCamera(46, 4 / 3, 0.1, 500);
    camera.position.set(65, 84, 115);
    camera.lookAt(0, 0, 0);
    const update = fleet(group, {});
    let i = 0;
    for (const [key, item] of Object.entries(samples)) {
      update(item);
      for (let j = 0; j < 500 && key !== "generic" && !item.modelLabel; j++)
        await new Promise((r) => setTimeout(r, 10));
      if (group.children[0].visible !== (key === "generic"))
        throw Error(key + " failed");
      console.log(i, key);
      renderer.setViewport(
        (i % 6) * 160,
        600 - Math.floor(i / 6) * 120,
        160,
        120,
      );
      renderer.render(scene, camera);
      i++;
    }
    const image = renderer.domElement.toDataURL();
    update({ name: "unknown", id: "00000" });
    if (!group.children[0].visible || group.children.length !== 1)
      throw Error("fallback");
    const broken = { id: "20580", name: "Hubble" };
    update(broken);
    for (let i = 0; i < 100 && !broken.modelLabel; i++)
      await new Promise((r) => setTimeout(r, 15));
    if (
      !broken.modelLabel?.includes("unavailable") ||
      !group.children[0].visible
    )
      throw Error("Failed download did not use fallback");
    update({ id: "20580", name: "Hubble" });
    update(samples.mini);
    const current = group.children[1];
    await new Promise((r) => setTimeout(r, 500));
    if (group.children.length !== 2 || current !== group.children[1])
      throw Error("Stale model");
    return image;
  }, samples);
  mkdirSync("screenshots", { recursive: true });
  await p.evaluate(
    (src) => (document.body.innerHTML = '<img src="' + src + '">'),
    result,
  );
  await p.screenshot({ path: "screenshots/models.jpg" });
} finally {
  await b.close();
  await server.close();
}
