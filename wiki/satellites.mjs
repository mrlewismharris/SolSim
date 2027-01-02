import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { missions } from "../src/spacecraft/missions.js";
import { orbiters } from "../src/spacecraft/orbiters.js";
import { satelliteModel } from "../src/spacecraft/satellite-models.js";
import { starlinkV3 } from "../src/spacecraft/starlink-v3.mjs";

// Expand catalogue abbreviations used in the viewer's search results.
const names = {
  20580: "Hubble Space Telescope (HST)",
  25544: "International Space Station (ISS)",
  25867: "Chandra X-ray Observatory (CXO)",
  33053: "Fermi Gamma-ray Space Telescope (FGRST)",
  36395: "Solar Dynamics Observatory (SDO)",
  48274: "Tiangong (Tianhe)",
};

function modelType(id, name) {
  const model = satelliteModel({ id, name });
  if (id === "25544" || model.dedicated) return "Dedicated";
  if (model.label.includes("Example only")) return "Launch example";
  if (!model.asset || model.label.includes("Illustrative model")) return "Illustrative";
  return "Shared";
}

export function satellites() {
  const earth = new Map();
  const snapshot = readFileSync(new URL("../data/satellites.tle.gz", import.meta.url));
  const lines = gunzipSync(snapshot).toString().trim().split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 3) {
    const [title, first, second] = lines.slice(i, i + 3);
    const id = first?.slice(2, 7);
    if (!first?.startsWith("1 ") || !second?.startsWith("2 ") || second.slice(2, 7) !== id)
      throw Error("Invalid satellite record at line " + (i + 1));
    // The international designator gives the launch year, distinct from the orbit epoch.
    const yy = first.slice(9, 11);
    const year = /^\d\d$/.test(yy) ? (Number(yy) < 57 ? "20" : "19") + yy : "";
    earth.set(id, { name: names[id] ?? title.trim(), year });
  }
  for (const { id, name, launch, group } of starlinkV3())
    earth.set(id, { name, year: launch.slice(0, 4), group });

  // A replay can include payloads that no longer have a catalogue orbit.
  for (const { payloads = [], start, title } of missions) {
    for (const { id, name } of payloads) {
      const record = earth.get(id) ?? { name, year: String(new Date(start).getUTCFullYear()) };
      record.replay = title;
      earth.set(id, record);
    }
  }

  // Hubble is deployed in the Shuttle replay without a selectable payload list.
  const hubble = earth.get("20580");
  if (hubble) hubble.replay = missions.find(m => m.sts31).title;

  const rows = [];
  for (const [id, { name, year, group, replay = "" }] of earth) {
    const identifier = id.length > 6 ? "SupGP " + id : id;
    const title = group ? name + " · V3 · Group " + group : name;
    rows.push([title, identifier, "Earth", year, modelType(id, name), replay]);
  }
  // These illustrative orbits have no TLE designator. Keep the viewer's search aliases.
  for (const { name, parent, alias } of orbiters)
    rows.push([name, "", parent, "", "Dedicated", "", alias]);
  return rows;
}
