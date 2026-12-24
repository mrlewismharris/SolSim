import { starlinkV3 } from "../spacecraft/starlink-v3.mjs";
import { satelliteModel } from "../spacecraft/satellite-models.js";
import { payloads, payloadFor } from "../spacecraft/starlink.js";
import moons from "../../data/moons.json";
import { planets } from "../rendering/planets.js";
import { orbiters } from "../spacecraft/orbiters.js";

const $ = (id) => document.getElementById(id);
const select = $("subject"),
  search = $("findSubject"),
  results = $("subjectMatches");
export const normalize = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("centre", "center");
const entries = [];
export function searchCatalogue() {
  return [...entries, ...satellites.values()];
}
function add(item, alias = "") {
  entries.push({
    ...item,
    key: normalize(item.name + " " + alias + " " + item.type),
  });
}

add({ name: "ISS", type: "Earth orbit" }, "International Space Station 25544");
for (const name of [
  "Sun",
  ...Object.keys(planets).slice(0, 2),
  "Earth",
  "Moon",
  ...Object.keys(planets).slice(2),
  "Pluto",
]) {
  select.add(new Option(name, name));
  add({
    name,
    type: name === "Moon" ? "Earth moon" : "Solar system",
    body: name,
  });
}
const probes = document.createElement("optgroup");
probes.label = "Planetary and lunar orbiters";
for (const item of orbiters) {
  add(item, item.keywords);
  probes.append(new Option(item.name, item.name));
}
select.append(probes);
const modelGroups = [
  "Satellites · Dedicated models",
  "Satellites · Shared NASA models",
  "Satellites · Representative models",
  "Starlink 6-2 · Launch payloads",
  "Starlink Group 31-3 · Launch payloads",
].map((label) => {
  const group = document.createElement("optgroup");
  group.label = label;
  group.hidden = true;
  select.append(group);
  return group;
});
const listed = new Set();
let publishTargets;
function updateOptions(updates) {
  const previous = select.value;
  const options = modelGroups.map(() => []);
  const examples = new Map();
  listed.clear();
  for (const item of updates.values()) {
    const model = satelliteModel(item);
    if (payloadFor(item)) {
      options[item.group === "31-3" ? 4 : 3].push(new Option(item.name, item.id));
      listed.add(item.id);
      continue;
    }
    if (model.title && !model.dedicated) {
      // Keep the example stable across catalogue reorderings.
      const current = examples.get(model.title);
      if (!current || item.id < current.value) {
        examples.set(
          model.title,
          new Option(model.title + " · " + item.name, item.id),
        );
      }
      continue;
    }
    if (!model.asset) continue;
    listed.add(item.id);
    options[model.dedicated ? 0 : 1].push(new Option(item.name, item.id));
  }
  for (const option of examples.values()) {
    listed.add(option.value);
    options[2].push(option);
  }
  const order = new Intl.Collator("en", { numeric: true });
  modelGroups.forEach((group, i) => {
    options[i].sort((a, b) => order.compare(a.text, b.text));
    group.replaceChildren(...options[i]);
    group.hidden = !options[i].length;
  });
  publishTargets?.(modelGroups, updates);
  if (satellites.has(previous) && !listed.has(previous)) {
    const old = new Option(satellites.get(previous).name, "current");
    old.id = "currentSubject";
    select.prepend(old);
    select.value = "current";
  } else select.value = previous;
}
for (const parent of new Set(Object.values(moons).map((row) => row[0]))) {
  const group = document.createElement("optgroup");
  group.label = parent + " moons";
  for (const [name, [planet]] of Object.entries(moons)) {
    if (planet !== parent) continue;
    add({ name, type: group.label, body: name });
    group.append(new Option(name, name));
  }
  select.append(group);
}
const groundPlaces = [];
function place(name, lon, lat, type) {
  groundPlaces.push({ name, lon, lat, type, key: normalize(name) });
  add({
    name,
    lon,
    lat,
    type: type || lat.toFixed(2) + "°, " + lon.toFixed(2) + "°",
  });
}
place("Kennedy Space Center", -80.65, 28.57, "Florida");
place("Johnson Space Center", -95.09, 29.56, "Houston");
place("Guiana Space Centre", -52.77, 5.23, "Kourou");
place("Baikonur Cosmodrome", 63.34, 45.92, "Kazakhstan");
place("White Sands", -106.61, 32.35, "Ground receiver");
place("Guam", 144.86, 13.61, "Ground receiver");
place("Goldstone", -116.89, 35.43, "Ground receiver");
place(
  "Canberra Deep Space Communication Complex",
  148.98,
  -35.4,
  "Ground receiver",
);
place(
  "Madrid Deep Space Communications Complex",
  -4.25,
  40.43,
  "Ground receiver",
);

let error = "";
function withManifest(items) {
  for (const payload of payloads) {
    if (payload.replayOnly) continue;
    const item = items.get(payload.id) ?? { ...payload, key: normalize(payload.name + " " + payload.type) };
    item.type = payload.type;
    items.set(payload.id, item);
  }
  return items;
}
let v3 = starlinkV3();
let satellites = withManifest(new Map(v3.map(item => [item.id, item])));
export const satelliteCatalogue = () => satellites;
let unavailable = false;
async function refreshSatellites() {
  try {
    const [response, supplemental] = await Promise.all([
      fetch("/api/satellites"),
      fetch("/api/starlink-v3").then(r => r.ok ? r.json() : null).catch(() => null),
    ]);
    if (Array.isArray(supplemental) && supplemental.length) v3 = starlinkV3(supplemental);
    if (!response.ok) throw Error(response.statusText);
    const lines = (await response.text()).trim().split(/\r?\n/);
    const updates = new Map();
    for (let i = 0; i + 2 < lines.length; i += 3) {
      const [title, a, b] = lines.slice(i, i + 3);
      const id = a.slice(2, 7);
      if (id === "25544" || !a.startsWith("1 ") || !b.startsWith("2 "))
        continue;
      const name =
        {
          20580: "Hubble Space Telescope (HST)",
          25867: "Chandra X-ray Observatory (CXO)",
          33053: "Fermi Gamma-ray Space Telescope (FGRST)",
          36395: "Solar Dynamics Observatory (SDO)",
        }[id] ?? title.trim();
      const type = "NORAD " + id;
      const key = normalize(
        name +
          " " +
          title.trim() +
          " " +
          type +
          (id === "48274" ? " Tiangong" : ""),
      );
      updates.set(id, { id, key, name, type, tle: [title, a, b].join("\n") });
    }
    if (!updates.size) throw Error("Empty satellite catalogue");
    for (const item of v3) updates.set(item.id, item);
    updateOptions(withManifest(updates));
    satellites = updates;
    unavailable = false;
  } catch {
    unavailable = true;
  }
}
let placesReady;
export async function findPlaces(text) {
  await placesReady;
  const query = normalize(text.trim());
  const rank = (key) => key === query ? 0 : key.startsWith(query) ? 1 : 2;
  return groundPlaces
    .filter(({ key }) => key.includes(query))
    .sort((a, b) => rank(a.key) - rank(b.key))
    .slice(0, 8);
}
async function loadCatalogues() {
  const fetchData = async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw Error(url);
    return r;
  };
  placesReady = fetchData("/places.json")
    .then((r) => r.json())
    .then((rows) => {
      for (const [name, lon, lat, country] of rows)
        place(name, lon, lat, country ? "Country" : "");
    })
    .catch(() => (error += " Places unavailable."));
  await Promise.all([placesReady, refreshSatellites()]);
}

export function showSubject(item) {
  $("currentSubject")?.remove();
  if (item.mission || item.replayOnly || (item.tle && !listed.has(item.id)) || item.lat != null) {
    const option = new Option(item.name, item.mission ? item.id : "current");
    option.hidden = !!item.mission;
    option.id = "currentSubject";
    select.prepend(option);
  }
  select.value =
    item.mission
      ? item.id
      : listed.has(item.id)
        ? item.id
        : item.body || (item.name === "ISS" ? "ISS" : "current");
  search.value = "";
  results.hidden = true;
  const moon = moons[item.body];
  $("subjectNote").textContent = item.parent || item.replayOnly ? item.type : item.tle
    ? item.type + " · " + (item.modelLabel || satelliteModel(item).label)
    : moon
      ? moon[0] +
        " moon · Approximate orbit and surface" +
        (moon[1] ? "" : " · Size unknown")
      : item.body === "Pluto"
        ? "Illustrative surface"
        : "";
}

export function setupSubjects(choose, updated, targets) {
  publishTargets = targets;
  select.onchange = () => {
    const item =
      satellites.get(select.value) ??
      entries.find(
        (entry) =>
          entry.body === select.value ||
          (select.value === "ISS" && entry.name === "ISS"),
      );
    if (item) choose(item);
  };
  let ready = false;
  loadCatalogues().then(() => {
    ready = true;
    updated(satellites);
    setInterval(
      async () => {
        await refreshSatellites();
        updated(satellites);
        if (search.value) suggest();
      },
      60 * 60 * 1000,
    );
    suggest();
  });

  function suggest() {
    const q = normalize(search.value.trim());
    results.replaceChildren();
    results.hidden = !q;
    if (!q) return;
    const rank = (item) =>
      normalize(item.name) === q ? 0 : item.key.startsWith(q) ? 1 : 2;
    const hits = [...entries, ...satellites.values()]
      .filter((item) => item.key.includes(q))
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, 12);
    for (const item of hits) {
      const button = document.createElement("button"),
        detail = document.createElement("small");
      button.textContent = item.name;
      detail.textContent = item.type;
      button.append(detail);
      button.onclick = () => choose(item);
      results.append(button);
    }
    if (!hits.length)
      results.textContent = ready
        ? "No matches." +
          error +
          (unavailable ? " Satellite updates unavailable." : "")
        : "Loading catalogues…";
  }
  search.oninput = suggest;
  search.onkeydown = (e) => {
    if (e.key === "Enter") results.firstElementChild?.click();
    if (e.key === "ArrowDown") results.firstElementChild?.focus();
  };
  results.onkeydown = (e) => {
    if (e.key === "ArrowDown") e.target.nextElementSibling?.focus();
    if (e.key === "ArrowUp")
      (e.target.previousElementSibling || search).focus();
  };
  document.addEventListener("teleport", (e) => choose(e.detail, true));
}

export function currentPayload(payload) {
  if (payload.replayOnly) return payload;
  if (payload.group === "31-3") return v3.find(item => item.name === payload.name) ?? payload;
  return satelliteById(payload.id);
}

export function satelliteById(id) {
  return satellites.get(id);
}
