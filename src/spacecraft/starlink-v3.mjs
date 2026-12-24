import snapshot from "../../data/starlink-v3.json" with { type: "json" };
import { json2satrec } from "satellite.js";

const launches = {
  "2026-225": "31-1",
  "2026-256": "31-2",
  "2026-292": "31-3",
};

// The supplemental feed may replace a temporary identifier with a NORAD
// number. Use the spacecraft name to reconcile it with the offline snapshot.
export function starlinkV3(live = []) {
  const records = new Map(snapshot.map(row => [row.OBJECT_NAME, row]));
  for (const row of live) {
    const old = records.get(row?.OBJECT_NAME);
    if (!old || row.OBJECT_ID?.slice(0, 8) !== old.OBJECT_ID.slice(0, 8)) continue;
    if (row.EPOCH > old.EPOCH && Number.isFinite(Date.parse(row.EPOCH + "Z")) &&
        Number.isSafeInteger(row.NORAD_CAT_ID) && row.NORAD_CAT_ID > 0 &&
        row.MEAN_MOTION > 14 && row.MEAN_MOTION < 17 &&
        row.ECCENTRICITY >= 0 && row.ECCENTRICITY < 1 &&
        Object.keys(old).filter(k => typeof old[k] === "number" && k !== "RMS")
          .every(k => Number.isFinite(row[k])))
      records.set(row.OBJECT_NAME, row);
  }
  return Array.from(records.values(), row => {
    const id = String(row.NORAD_CAT_ID);
    const launch = row.OBJECT_ID.slice(0, 8);
    const name = row.OBJECT_NAME;
    const type = (id.length > 6 ? "SupGP " : "NORAD ") + id + " · Starlink V3 · Group " + launches[launch];
    // The viewer's orbital input accepts native OMM as well as legacy TLE
    // strings. Never truncate a six-digit ID to fit the TLE columns.
    return { id, name, type, launch, group: launches[launch], tle: row,
      key: (name + " " + type + " " + row.OBJECT_ID + " starlink " + launches[launch]).toLowerCase() };
  });
}

export function ommElements(tle) {
  const sat = json2satrec(tle);
  return { tle, sat, ballistic: json2satrec({ ...tle, BSTAR: 0 }),
    epoch: (sat.jdsatepoch - 2440587.5) * 86400000, stamp: tle.EPOCH };
}
