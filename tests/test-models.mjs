import { launchExamples, platformMatches } from "../src/spacecraft/catalogue-matches.js";
import { createServer } from "vite";
import { chromium } from "playwright";
import { gunzipSync } from "node:zlib";
import { readFileSync, readdirSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { starlinkV3 } from "../src/spacecraft/starlink-v3.mjs";
import { satelliteModel } from "../src/spacecraft/satellite-models.js";
import { catalogueModels } from "../src/spacecraft/catalogue-models.js";
import { satellitePlatforms } from "../src/spacecraft/satellite-platforms.js";
import { orbiters } from "../src/spacecraft/orbiters.js";
const rows = gunzipSync(readFileSync("data/satellites.tle.gz"))
  .toString()
  .trim()
  .split(/\r?\n/);
const catalogIds = new Set();
const launchById = new Map();
const samples = {},
  counts = {};
for (let i = 0; i < rows.length; i += 3) {
  const item = { name: rows[i].trim(), id: rows[i + 1].slice(2, 7) };
  catalogIds.add(item.id);
  const launch = rows[i + 1].slice(9, 14);
  launchById.set(item.id, "20" + launch.slice(0, 2) + "-" + launch.slice(2));
  const m = satelliteModel(item),
    key = m.asset || m.design || "generic";
  counts[key] = (counts[key] || 0) + 1;
  samples[key] = item;
}
for (const item of starlinkV3()) {
  const { asset } = satelliteModel(item);
  assert.equal(asset, "starlink-v3");
  samples[asset] = item;
}
const assigned = new Set();
assert.equal(new Set(catalogueModels.map(([asset]) => asset)).size, 500);
for (const [asset, title, ids, approximate] of [...satellitePlatforms, ...catalogueModels, ...platformMatches]) {
  assert.ok(ids.length, asset);
  for (const number of ids) {
    const id = String(number).padStart(5, "0");
    assert.ok(catalogIds.has(id) && !assigned.has(id), id);
    assigned.add(id);
    const model = satelliteModel({ id });
    assert.equal(model.asset, asset, id);
    assert.equal(model.title, title, id);
    assert.equal(model.label.includes("Illustrative"), Boolean(approximate), id);
  }
}
assert.equal(assigned.size, 2411);
for (const [launch, asset, ids] of launchExamples) {
  for (const number of ids) {
    const id = String(number);
    assert.ok(catalogIds.has(id) && !assigned.has(id), id);
    assigned.add(id);
    const model = satelliteModel({ id });
    assert.equal(launchById.get(id), launch);
    assert.equal(model.asset, asset);
    assert.ok(model.label.includes(launch) && model.label.includes("unidentified"));
    assert.equal(satelliteModel({ id, name: "RESOLVED" }).asset, undefined);
  }
}
assert.equal(assigned.size, 2597);
assert.equal(counts["qps-sar"], 9);
assert.equal(counts["rassvet-3"], 15);
assert.equal(counts.wgs, 10);
assert.equal(satelliteModel({ id: "48915", name: "YAM-3" }).asset, "smallsat-box2pan-m");
assert.equal(satelliteModel({ id: "44314", name: "TIANQI-3" }).asset, "smallsat-box-s");
assert.equal(satelliteModel({ id: "07530" }).asset, "ao-7");
assert.equal(satelliteModel({ id: "40045" }).asset, "aerocube-6");
assert.equal(satelliteModel({ id: "59588" }).asset, "acs3");
assert.equal(counts.generic ?? 0, 0);
console.log(counts);
assert.equal(counts["gps-iir"], 18);
assert.equal(counts["gps-iif"], 12);
assert.equal(counts["gps-iii"], 10);
assert.equal(counts["starlink-v2mini"], 7491);
assert.equal(counts["beidou-3-meo"] + counts["beidou-3-igso"], 31);
assert.equal(satelliteModel({ id: "43683", name: "BEIDOU-3 G1" }).asset, "bus-dfh-3");
assert.equal(counts["galileo-iov"], 3);
assert.equal(counts["galileo-foc"], 29);
assert.equal(counts["globalstar-1"], 3);
assert.equal(counts["globalstar-2"], 25);
assert.equal(counts["glonass-m"] + counts["glonass-k"], 23);
assert.equal(counts.geesat, 63);
assert.equal(counts["ghgsat-c"], 7);
assert.equal(counts["gonets-m"], 47); // Includes COSMOS 2467 and the 23 Rodnik-S illustrations
assert.equal(counts["grus-1"], 5);
assert.equal(satelliteModel({ id: "43461", name: "GAOFEN-5 01" }).asset, "gaofen-5");
assert.equal(satelliteModel({ id: "54640", name: "GAOFEN-5 01A" }).asset, "gaofen-5-01a");
assert.match(satelliteModel({ id: "44622" }).label, /Illustrative/);
assert.match(satelliteModel({ id: "43484" }).label, /Family/);
assert.match(satelliteModel({ id: "58017" }).label, /Illustrative/);
assert.equal(counts["fossasat-2e"], 9);
assert.equal(counts["geoscan-3u"], 6);
assert.equal(counts["hermes-3u"], 6);
assert.equal(counts["ghgsat-c12"], 2);
assert.equal(counts["glonass-k2"], 2);
assert.equal(counts["grus-3"], 8);
assert.equal(counts["hawkeye360-block1"], 3);
assert.equal(counts["hawkeye360-defiant"], 36);
assert.equal(counts.iceye, 52);
assert.equal(counts["guowang-cast"], 99);
assert.equal(counts["guowang-secm"], 51);
assert.equal(counts["guowang-galaxy"], 27);
assert.equal(satelliteModel({ id: "38779", name: "GSAT-10" }).asset, "bus-i-3k");
assert.equal(satelliteModel({ id: "40880", name: "GSAT-6" }).asset, "gsat-6");
assert.equal(satelliteModel({ id: "54026" }).asset, "bus-geostar-2");
assert.equal(satelliteModel({ id: "54243" }).asset, "bus-ssl1300");
assert.match(satelliteModel({ id: "69580" }).label, /Illustrative/);
assert.equal(counts["inmarsat-5"], 4);
assert.equal(counts["ion-scv"], 19);
assert.equal(counts["iride-eaglet"], 16);
assert.equal(counts["iride-hawk"], 15);
assert.equal(counts["jilin1-shipin"], 8);
assert.equal(counts["jilin1-guangpu"], 2);
assert.equal(counts["jilin1-gf03"], 30);
assert.equal(counts.kineis, 25);
assert.equal(counts["satellogic-newsat"], 19);
assert.equal(counts.o3b, 20);
assert.equal(counts["orbcomm-og1"], 6);
assert.equal(counts["orbcomm-og2"], 8);
assert.equal(counts["planet-pelican"], 10);
assert.equal(counts["piesat-1a"], 3);
assert.equal(counts["piesat-1b"], 9);
assert.match(satelliteModel({ id: "62333" }).label, /Illustrative/);
assert.equal(satelliteModel({ id: "62334" }).asset, "piesat-1b");
assert.equal(counts["sda-t1tl-york"], 21);
assert.equal(counts.qianfan, 238);
assert.equal(counts["o3b-mpower"], 10);
for (const [id, asset] of [
  ["44801", "inmarsat-gx5"],
  ["42950", "intelsat-epic"],
  ["56174", "intelsat-40e"],
  ["45245", "jcsat-17"],
  ["44868", "jcsat-18"],
  ["44777", "jilin1-gf02"],
  ["29349", "bus-spacebus-4000c"],
  ["42984", "bus-spacebus-4000b"],
]) assert.equal(satelliteModel({ id }).asset, asset, id);
assert.doesNotMatch(satelliteModel({ id: "26900" }).label, /Galaxy/i);
for (const name of [
  "HULIANWANG JISHU SHIYAN*", "GHGSAT-C14", "GRUS-4A", "IONOSFERA-M 1",
  "IRIDE-MS2-HEO-16", "IRNSS-2A", "O3B FM21", "JILIN-1 GAOFEN 2Z",
  "PRAETORIAN SDA_999", "QIANFAN-1 DEB",
])
  assert.equal(satelliteModel({ name }).asset, undefined, name);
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
    assert.ok(!seen.has(model.title));
    seen.add(model.title);
    samples[model.asset] = choice;
  }
  assert.equal(seen.size, 797);
  assert.equal(await p.locator('#subject optgroup[label*="Launch payloads"] option').count(), 18);
  let hubbleLoads = 0;
  await p.route("**/spacecraft/hubble.glb", async (route) => {
    hubbleLoads++;
    if (hubbleLoads === 2)
      return route.fulfill({ status: 404, body: "Unavailable" });
    if (hubbleLoads === 3) await new Promise((r) => setTimeout(r, 100));
    return route.continue();
  });
  // Keep the contact sheet within an 8192-pixel WebGL renderbuffer.
  const columns = 12;
  const height = Math.ceil(Object.keys(samples).length / columns) * 120;
  const result = await p.evaluate(async ({ samples, columns, height }) => {
    const { fleet } = await import("/src/spacecraft/fleet.js");
    const code = await (await fetch("/src/spacecraft/fleet.js")).text();
    const T = await import(code.match(/from "([^"]+three.js[^"]*)"/)[1]);
    const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(columns * 160, height);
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
        (i % columns) * 160,
        height - 120 - Math.floor(i / columns) * 120,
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
    const mini = { ...samples["starlink-v2mini"], modelLabel: null };
    update(mini);
    for (let i = 0; i < 100 && !mini.modelLabel; i++)
      await new Promise((r) => setTimeout(r, 15));
    if (!mini.modelLabel?.includes("Family model")) throw Error("Missing Starlink GLB");
    const current = group.children[1];
    await new Promise((r) => setTimeout(r, 500));
    if (group.children.length !== 2 || current !== group.children[1])
      throw Error("Stale model");
    return image;
  }, { samples, columns, height });
  mkdirSync("screenshots", { recursive: true });
  await p.setViewportSize({ width: columns * 160, height });
  await p.evaluate(
    (src) => (document.body.innerHTML = '<img src="' + src + '">'),
    result,
  );
  await p.screenshot({ path: "screenshots/models.jpg" });
} finally {
  await b.close();
  await server.close();
}
