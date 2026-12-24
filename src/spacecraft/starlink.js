import { starlinkV3 } from "./starlink-v3.mjs";
import manifest from "../../data/starlink62.json" with { type: "json" };

// Launch 2023-056. The snapshot supplies fallback elements for 18 survivors.
// Never substitute a different satellite's TLE for a retired payload.
export const payloads = Object.entries(manifest).map(([id, lines], index) => ({
  id, index, name: lines[0], type: "NORAD " + id + " · Starlink 6-2",
  ...(lines.length === 3 ? { tle: lines.join("\n") } : { replayOnly: true }),
}));
const byId = new Map(payloads.map(p => [p.id, p]));
export const payloadFor = item => item?.group === "31-3" ? byName.get(item.name) : byId.get(item?.id);
export const isStarlink = item => /^STARLINK-\d/.test(item?.name);

// Local forward, radial and cross-track offsets in metres. Shared by the
// launcher animation and orbital reconstruction, including when rewinding.
export function separation(i, seconds) {
  const fan = (i - 10) / 10;
  return [
    (i - 10) * 0.35 + seconds * fan * 0.65,
    Math.sin(i * 2.4) * seconds * 0.18,
    fan * seconds * 0.84,
  ];
}

// Keep the replay order stable even when SupGP IDs become NORAD numbers.
export const group313 = starlinkV3().filter(item => item.group === "31-3")
  .map((item, index) => ({ ...item, index }));
const byName = new Map(group313.map(p => [p.name, p]));
for (const p of group313) byId.set(p.id, p);
