import { Raycaster, Vector3, Sphere } from "three";
import { windowBounds } from "./windows.js";
import { distance as formatDistance } from "./units.mjs";
import { pickFrame, view } from "../rendering/scene.js";
import { intersectModel } from "../camera/view-flight.js";
import { pickStar } from "../rendering/stars.js";
import { orbiterByName } from "../spacecraft/orbiters.js";
import { stars } from "../../data/sky-data.json";
import { planets } from "../rendering/planets.js";
import { sites } from "../rendering/surface.js";
import { lockPick, stopTracking } from "../camera/targets.js";

const $ = (id) => document.getElementById(id);
const ui = $("ui"),
  card = $("inspect"),
  lock = $("pickLock");
const names = new Map(Object.entries(stars).map(([name, i]) => [i, name]));
const degrees = 180 / Math.PI;
function place(point, name) {
  const lat = Math.asin(point.y) * degrees,
    lon = Math.atan2(-point.z, point.x) * degrees;
  const facts = lat.toFixed(3) + "°, " + lon.toFixed(3) + "°";
  return {
    point,
    name: name || facts,
    facts: name ? facts : "Earth surface",
    lat,
    lon,
    article: name,
  };
}
function pick(x, y) {
  const { camera, group, sky, inspectionRoot } = pickFrame();
  const caster = new Raycaster();
  caster.setFromCamera(
    { x: (x * 2) / innerWidth - 1, y: 1 - (y * 2) / innerHeight },
    camera,
  );
  const ray = caster.ray,
    eye = sky.eye.value;
  const pixel = 2 / (innerHeight * camera.projectionMatrix.elements[5]);
  if (!sky.clearSky.value && !$("labels").hidden && $("labels").style.visibility !== "hidden") {
    for (const el of document.querySelectorAll("#labels span:not([hidden])")) {
      const r = el.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const { site, world, name, vector } = el.place;
      if (site)
        return { site, world, name, facts: world + " surface", article: name.split(" · ")[0], viewOnly: true };
      return place(vector, name);
    }
  }
  if (!sky.clearSky.value && !sky.bodies) {
    if (group.visible && inspectionRoot !== group) {
      caster.near = camera.near;
      caster.far = camera.far;
      const hit = intersectModel(caster, inspectionRoot);
      for (let part = hit?.object; part; part = part.parent) {
        if (part.userData.inspection) return part.userData.inspection;
      }
    } else if (
      group.visible &&
      caster.intersectObjects(
        group.children.filter((child) => child.visible),
        true,
      ).length
    ) {
      const observed = group.userData.satellite;
      if (observed)
        return {
          name: observed.name,
          article: observed.name,
          facts: "Earth orbit",
          spacecraft: observed,
        };
      return {
        name: "ISS",
        article: "International Space Station",
        facts: "Earth orbit",
      };
    }
    const hit = ray.clone();
    hit.origin.copy(eye);
    const point = hit.intersectSphere(
      new Sphere(new Vector3(), 6371),
      new Vector3(),
    );
    if (point && view.mode !== "ground") return place(point.normalize());
    if (point) return;
  }
  if (sky.bodies) {
    if (
      !sky.clearSky.value &&
      view.mode === "ground" &&
      sky.surfaceUp &&
      ray.direction.dot(sky.surfaceUp) < 0
    )
      return;
    let nearest = Infinity,
      item;
    for (const [name, body] of Object.entries(sky.bodies)) {
      if (view.mode === "ground" && name === view.body) continue;
      const center = body.dir.clone().multiplyScalar(body.distance);
      const hit = ray
        .clone()
        .intersectSphere(
          new Sphere(center, body.radius * body.distance),
          new Vector3(),
        );
      if (!hit || hit.length() >= nearest) continue;
      nearest = hit.length();
      if (orbiterByName.has(name)) {
        const probe = orbiterByName.get(name);
        item = {
          ...probe, viewOnly: true, facts: probe.type,
          article: ["Juno", "Cassini", "MAVEN"].includes(name) ? name + " (spacecraft)" : name,
        };
      } else if (name === "Earth") item = place(hit.sub(center).normalize());
      else if (name === view.body && name !== "Sun" && body.orientation) {
        const local = hit.sub(center).normalize().applyQuaternion(body.orientation.clone().invert());
        const { lat, lon, name: coordinates } = place(local);
        item = {
          name: coordinates,
          world: name,
          site: [coordinates, lat, lon],
          article: name,
          facts: name + " surface",
          viewOnly: true,
        };
      } else item = solarItem(name, body.distance);
    }
    if (item) return item;
  }
  const bodies = sky.bodies
    ? []
    : [
        [
          "Moon",
          sky.moon.value,
          sky.moonRadius.value,
          1737.4 / sky.moonRadius.value,
        ],
        ["Sun", sky.sun.value, 0.00465, sky.Sun.value.length()],
        ...Object.values(planets).map((p) => [
          p.name,
          p.dir,
          p.radius,
          p.distance,
        ]),
      ];
  let best = Infinity,
    body;
  for (const [name, dir, radius, distance] of bodies) {
    const d = dir.distanceTo(ray.direction);
    if (
      d < best &&
      d < Math.max(10 * pixel, radius * (name === "Saturn" ? 2.3 : 1))
    ) {
      best = d;
      body = solarItem(name, distance);
    }
  }
  if (sky.extraBody && !sky.siteTarget) {
    const { dir, radius, distance } = sky.extraBody;
    if (dir.distanceTo(ray.direction) < Math.max(10 * pixel, radius))
      return solarItem($("object").value, distance);
  }
  if (body) return body;
  const star = pickStar(ray.direction, 9 * pixel);
  if (star) {
    const name = names.get(star.index);
    return {
      name: name || "Catalogue star #" + (star.index + 1),
      article: name || "Star",
      index: name ? undefined : star.index,
      facts: "Apparent magnitude " + star.magnitude.toFixed(2),
    };
  }
}
let request;
async function describe(item) {
  request?.abort();
  request = new AbortController();
  const signal = request.signal,
    link = $("wiki"),
    text = $("pickText");
  $("wikiLicense").hidden = !!item.source;
  link.textContent = item.source ? item.source.label + " ↗" : "Wikipedia ↗";
  text.scrollTop = 0;
  if (item.description) {
    text.textContent = item.description;
    link.href = item.source?.url ?? "https://en.wikipedia.org/wiki/" + encodeURIComponent(item.article.replaceAll(" ", "_"));
    link.hidden = false;
    return;
  }
  text.textContent = "Loading Wikipedia…";
  link.hidden = true;
  try {
    let title = item.article;
    if (!title) {
      const params = new URLSearchParams({
        action: "query",
        list: "geosearch",
        gscoord: item.lat.toFixed(5) + "|" + item.lon.toFixed(5),
        gsradius: 10000,
        gslimit: 1,
        format: "json",
        origin: "*",
      });
      const data = await (
        await fetch("https://en.wikipedia.org/w/api.php?" + params, { signal })
      ).json();
      title = data.query.geosearch[0]?.title || "Earth";
    }
    const base = "https://en.wikipedia.org/api/rest_v1/page/summary/";
    async function summary(name) {
      return (
        await fetch(base + encodeURIComponent(name.replaceAll(" ", "_")), {
          signal,
        })
      ).json();
    }
    let data = await summary(title);
    if (
      item.city &&
      (data.type === "disambiguation" ||
        !data.coordinates ||
        Math.hypot(
          data.coordinates.lat - item.lat,
          data.coordinates.lon - item.lon,
        ) > 0.75)
    ) {
      const params = new URLSearchParams({
        action: "query",
        list: "geosearch",
        gscoord: item.lat.toFixed(5) + "|" + item.lon.toFixed(5),
        gsradius: 10000,
        gslimit: 50,
        origin: "*",
        format: "json",
      });
      const nearby = await (
        await fetch("https://en.wikipedia.org/w/api.php?" + params, { signal })
      ).json();
      const match = nearby.query.geosearch.find(
        (p) => normalize(p.title.split(",")[0]) === normalize(title),
      );
      if (!match) throw Error();
      data = await summary(match.title);
    }
    if (data.type === "disambiguation" && !item.point)
      data = await summary(title + " (star)");
    if (signal.aborted) return;
    if (!data.extract || data.type === "disambiguation") throw Error();
    text.textContent =
      (item.point && !item.article && title !== "Earth" ? "Nearby · " : "") +
      data.title +
      " — " +
      data.extract;
    link.href = data.content_urls.desktop.page;
    link.hidden = false;
  } catch {
    if (signal.aborted) return;
    text.textContent = "Wikipedia summary unavailable.";
    link.href =
      "https://en.wikipedia.org/wiki/Special:Search?search=" +
      encodeURIComponent(item.article || item.name);
    link.hidden = false;
  }
}
let anchor;

// Prefer the far side of the pointer. Flip each axis independently before
// clamping, so the selected part remains visible even along an edge.
function adjacent(point, start, end, size) {
  const margin = Math.min(8, Math.max(0, (end - start - size) / 2));
  const low = start + margin, high = end - size - margin;
  const after = point + 12, before = point - size - 12;
  const value = after <= high || (before < low && point < (start + end) / 2)
    ? after : before;
  return Math.max(low, Math.min(value, high));
}

function position() {
  if (card.hidden) return;
  const frame = ui.getBoundingClientRect();
  const { left, top, right, bottom } = windowBounds(card, frame);
  if (right <= left || bottom <= top) return;
  const scale = ui.currentCSSZoom || frame.width / ui.clientWidth;
  card.style.setProperty("--inspect-width", (right - left) / scale + "px");
  card.style.setProperty("--inspect-height", (bottom - top) / scale + "px");
  // Once dragged, the window manager owns this selection's position.
  if (card.classList.contains("placed")) return;
  const { width, height } = card.getBoundingClientRect();
  const x = anchor?.[0] ?? (left + right) / 2;
  // Keep the clock and toolbar reachable when a long description grows
  // past the halfway point. Use the full height on very short screens.
  const toolbar = ui.querySelector("header").getBoundingClientRect();
  const start = Math.max(top, Math.min(toolbar.bottom, bottom - height));
  const y = anchor ? adjacent(anchor[1], start, bottom, height) : (top + bottom - height) / 2;
  card.style.left = adjacent(x, left, right, width) / scale + "px";
  card.style.top = y / scale + "px";
}
const layout = new ResizeObserver(position);
for (const element of [card, ui, $("mission")]) layout.observe(element);
// Changing sides can move the UI without resizing it.
new MutationObserver(position).observe(document.body, { attributeFilter: ["data-mission-dock"] });
window.addEventListener("resize", position);
window.visualViewport?.addEventListener("resize", position);
window.visualViewport?.addEventListener("scroll", position);
let pendingPick;
function close() {
  clearTimeout(pendingPick);
  view.station = null;
  card.hidden = true;
  request?.abort();
}
$("dismissPick").onclick = close;
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") close();
});
let down;
$("space").addEventListener("pointerdown", (e) => {
  down = !view.system && e.button === 0 && !e.shiftKey ? [e.clientX, e.clientY] : null;
});
$("space").addEventListener("click", (e) => {
  if (view.system) return;
  if (document.body.classList.contains("ui-hidden")) return;
  const { clientX: x, clientY: y } = e;
  if (!down || Math.hypot(x - down[0], y - down[1]) > 4) return;
  if (e.detail === 2) return close();
  const item = pick(x, y);
  if (!item) return close();
  // Pick immediately while the scene is moving, but let a second click zoom.
  clearTimeout(pendingPick);
  pendingPick = setTimeout(() => showItem(item, x, y), 250);
});
// Keyboard activation and programmatic clicks have no pointer position.
export function showSelection(item, event) {
  if (event?.detail) showItem(item, event.clientX, event.clientY);
  else showItem(item);
}

export function showItem(item, x, y) {
  clearTimeout(pendingPick);
  view.station = item.groundStation ? item.point : null;
  $("stationKey").hidden = !view.station;
  $("stationBearing").textContent = "";
  $("pickView").hidden = !!item.description;
  lock.hidden = $("pickGoto").hidden = !!item.spacecraft || !!item.viewOnly;
  $("pickView").onclick = () =>
    document.dispatchEvent(
      new CustomEvent("view-object", { detail: item.spacecraft || item }),
    );
  $("teleport").hidden = !item.point;
  $("teleport").onclick = () => {
    document.dispatchEvent(new CustomEvent("teleport", { detail: item }));
    close();
  };
  anchor = x == null || y == null ? null : [x, y];
  if (anchor) card.classList.remove("placed");
  card.hidden = false;
  card.scrollTop = 0;
  $("pickName").textContent = item.name;
  $("pickFacts").textContent = item.facts;
  $("pickStatus").textContent = "";
  lock.textContent = "Focus";
  $("pickGoto").onclick = () => {
    lockPick(item, true);
    lock.textContent = "Unlock";
  };
  lock.onclick = () => {
    if (lock.textContent === "Unlock") {
      stopTracking();
      $("pickStatus").textContent = "";
      return;
    }
    lockPick(item);
    lock.textContent = "Unlock";
  };
  describe(item);
  position();
}
function solarItem(name, distance) {
  return {
    name,
    body: name,
    viewOnly:
      (view.mode === "ground" && name === view.body) ||
      !Array.from($("object").options).some((option) => option.value === name),
    article: planets[name] ? name + " (planet)" : name,
    facts: "≈ " + formatDistance(distance) + " away",
  };
}
const search = $("findTarget"),
  results = $("matches");
const normalize = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const catalog = [];
function add(name, type, get) {
  catalog.push({ name, type, key: normalize(name), get });
}
for (const name of ["Moon", "Sun", ...Object.keys(planets)]) {
  add(
    name,
    planets[name] ? "Planet" : name === "Moon" ? "Satellite" : "Star",
    () => {
      const { sky } = pickFrame();
      return solarItem(
        name,
        sky.bodies?.[name]?.distance ??
          planets[name]?.distance ??
          (name === "Sun"
            ? sky.Sun.value.length()
            : 1737.4 / sky.moonRadius.value),
      );
    },
  );
}
add("ISS", "International Space Station", () => ({
  name: "ISS",
  article: "International Space Station",
  facts: "Earth orbit",
}));
for (const name of Object.keys(stars))
  add(name, "Star", () => ({ name, article: name, facts: "Named star" }));
let state = "idle";
async function loadPlaces() {
  if (state === "loading" || state === "ready") return;
  state = "loading";
  try {
    const places = await (await fetch("/places.json")).json();
    for (const [name, lon, lat, country] of places) {
      const coord = lat.toFixed(1) + "°, " + lon.toFixed(1) + "°";
      add(name, country ? "Country" : coord, () => {
        const item = place(
          new Vector3().setFromSphericalCoords(
            1,
            (90 - lat) / degrees,
            (90 + lon) / degrees,
          ),
          name,
        );
        item.city = !country;
        return item;
      });
    }
    state = "ready";
  } catch {
    state = "error";
  }
  suggest();
}
function suggest() {
  const q = normalize(search.value.trim());
  results.replaceChildren();
  results.hidden = !q;
  if (!q) return;
  const rank = (k) => (k === q ? 0 : k.startsWith(q) ? 1 : 2);
  const local = Array.from(
    document.querySelectorAll("#surfaceOptions option"),
    (option) => {
      const name = option.value;
      const body = pickFrame().sky.bodies?.[name];
      return {
        name,
        key: normalize(name),
        type: body ? "Solar system" : view.body + " landmark",
        get: () =>
          body
            ? solarItem(name, body.distance)
            : {
                name,
                world: view.body,
                site: sites[view.body]?.find(([title]) => title === name),
                article: name.split(" · ")[0],
                facts: view.body + " · Local bearing",
              },
      };
    },
  );
  const hits = [...local, ...catalog]
    .filter(
      (r) =>
        r.key.includes(q) ||
        (r.name === "ISS" && normalize(r.type).includes(q)),
    )
    .sort((a, b) => rank(a.key) - rank(b.key))
    .slice(0, 12);
  for (const hit of hits) {
    const btn = document.createElement("button"),
      detail = document.createElement("small");
    btn.textContent = hit.name;
    detail.textContent = hit.type;
    btn.append(detail);
    btn.onclick = (event) => {
      $("closeSky").click();
      search.value = "";
      suggest();
      showSelection(hit.get(), event);
    };
    results.append(btn);
  }
  if (!hits.length)
    results.textContent =
      state === "loading"
        ? "Loading places…"
        : state === "error"
          ? "Place catalogue unavailable"
          : "No matches";
}
search.onfocus = loadPlaces;
search.oninput = suggest;
search.onkeydown = (e) => {
  if (e.key === "Enter") results.firstElementChild?.click();
  if (e.key === "ArrowDown") {
    e.preventDefault();
    results.firstElementChild?.focus();
  }
};
results.onkeydown = (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    (e.key === "ArrowDown"
      ? e.target.nextElementSibling
      : e.target.previousElementSibling || search
    )?.focus();
  }
};
