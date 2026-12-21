// XYZ tiles use Web Mercator, unlike the geographic GIBS atlases.
const provider = document.getElementById("imageryProvider");
const key = document.getElementById("maptilerKey");
const status = document.getElementById("imageryStatus");
const credits = document.getElementById("imageryCredits");
const blocked = new Map();
const usgs = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer";
let token = "", revision = 0;
try {
  provider.value = localStorage.getItem("solsim-imagery") || "auto";
  key.value = localStorage.getItem("solsim-maptiler") || "";
} catch {}
function configure() {
  token = key.value.trim();
  revision++;
  blocked.clear();
  status.textContent = !token && provider.value === "maptiler"
    ? "Enter a key to enable MapTiler. Using NASA meanwhile."
    : token ? (["government", "nasa"].includes(provider.value) ? "Key saved · MapTiler off" : "MapTiler enabled for close-ups.") : "MapTiler off · no key saved";
  try {
    localStorage.setItem("solsim-imagery", provider.value);
    if (token) localStorage.setItem("solsim-maptiler", token);
    else localStorage.removeItem("solsim-maptiler");
  } catch {}
}
configure();
provider.onchange = key.onchange = configure;
document.getElementById("clearMapKey").onclick = () => {
  key.value = "";
  configure();
};
document.getElementById("restore").addEventListener("click", () => {
  provider.value = "auto";
  configure();
});

const mercator = v => .5 - Math.asinh(Math.tan((.5 - v) * Math.PI)) / (2 * Math.PI);
export function aerialPlan(west, east, north, south, preview, failures) {
  if (provider.value === "nasa" || north < .028 || south > .972) return;
  const u = (west + east) / 2;
  const lon = (u - Math.floor(u)) * 360 - 180;
  const lat = 90 - (north + south) * 90;
  const top = mercator(north), bottom = mercator(south);
  const level = Math.floor(Math.log2(3 / Math.max(east - west, bottom - top)));
  if (level < 13) return;
  const sources = [];
  if (provider.value !== "maptiler") {
    if (lon >= -125 && lon <= -66 && lat >= 24 && lat <= 49) sources.push("usgs");
    if (lon >= 129 && lon <= 146 && lat >= 30 && lat <= 46) sources.push("gsi");
  }
  if (!preview && token && provider.value !== "government") sources.push("maptiler");
  for (const source of sources) {
    if (blocked.get(source) > performance.now()) continue;
    const z = Math.min(level, source === "usgs" ? 17 : 18);
    const cols = 2 ** z;
    const x = Math.round(u * cols) - 2;
    const y = Math.round((top + bottom) * cols / 2) - 2;
    const tiles = new Map();
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const row = y + j, col = x + i;
      if (row < 0 || row >= cols) continue;
      if (source === "maptiler" && (col > east * cols || col + 1 < west * cols ||
          row > bottom * cols || row + 1 < top * cols)) continue;
      const id = [source, source === "maptiler" ? revision : 0, z, (col + cols) % cols, row].join("/");
      tiles.set(id, [i * 512, j * 512, 512, 512]);
    }
    if ([...tiles.keys()].some(id => failures.has(id))) continue;
    return { x, y, cols, layer: 3, source, tiles, masks: new Map(),
      key: [x, y, ...tiles.keys()].join(":") };
  }
}

export function tileURL(id, base) {
  const [source, , z, x, y] = id.split("/");
  if (source === "gsi")
    return `https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/${z}/${x}/${y}.jpg`;
  if (source === "maptiler")
    return `https://api.maptiler.com/tiles/satellite-v2/${z}/${x}/${y}.jpg?key=${encodeURIComponent(token)}`;
  if (source !== "usgs") return base + id;
  if (+z <= 16) return `${usgs}/tile/${z}/${y}/${x}`;
  // The cached USGS pyramid stops early in some regions. Request a
  // georeferenced 512px export for the final level (~0.6 m/px at the Cape).
  const half = Math.PI * 6378137, size = 2 * half / 2 ** z;
  const left = x * size - half, top = half - y * size;
  return usgs + "/export?bbox=" + [left, top - size, left + size, top].join(",") +
    "&bboxSR=3857&imageSR=3857&size=512,512&format=jpg&f=image";
}

export function canRequest(id) {
  return !id.startsWith("maptiler/") || (token && id.startsWith("maptiler/" + revision + "/") &&
    !(blocked.get("maptiler") > performance.now()));
}

export function failedTile(id, code) {
  if (!id.startsWith("maptiler/" + revision + "/") || !canRequest(id)) return;
  blocked.set("maptiler", performance.now() + (code === 429 ? 300000 : 60000));
  status.textContent = "MapTiler unavailable (" + (code || "network") + ") · using fallback";
}
export function showCredits(current, previous) {
  for (const link of credits.children) {
    link.hidden = ![current, previous].includes(link.dataset.provider);
    const logo = link.querySelector("img");
    if (!link.hidden && logo && !logo.src) logo.src = "https://api.maptiler.com/resources/logo.svg";
  }
  credits.hidden = !current && !previous;
}
