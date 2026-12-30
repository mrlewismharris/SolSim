// Read Skadi 1 arcsecond HGT tiles in the given directory, obtained from
// https://s3.amazonaws.com/elevation-tiles-prod/skadi/Nxx/NxxEyyy.hgt.gz
// EGM96 heights in metres, stored as signed little-endian centimetres above
// the local datum. See docs/soyuz-terrain.md for the corresponding image crops.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { landingSites } from "../src/spacecraft/soyuz-events.mjs";

const cache = new Map();
function height(lat, lon) {
  const tile = "N" + Math.floor(lat) + "E" + String(Math.floor(lon)).padStart(3, "0");
  if (!cache.has(tile)) cache.set(tile, readFileSync(join(process.argv[2], tile + ".hgt")));
  const data = cache.get(tile);
  const x = (lon % 1) * 3600, y = (1 - lat % 1) * 3600;
  const a = Math.min(3599, Math.floor(x)), b = Math.min(3599, Math.floor(y));
  const row = j => {
    const k = (j * 3601 + a) * 2;
    return data.readInt16BE(k) * (1 - (x - a)) + data.readInt16BE(k + 2) * (x - a);
  };
  return row(b) * (1 - (y - b)) + row(b + 1) * (y - b);
}
for (const [name, { lat, lon, dx, dy }] of Object.entries(landingSites)) {
  const grid = Buffer.alloc(257 * 257 * 2);
  const datum = height(lat, lon);
  let low = 0, high = 0;
  for (let i = 0; i < 257 * 257; i++) {
    const x = (i % 257 - 128) / 128, z = (Math.floor(i / 257) - 128) / 128;
    const h = height(lat - z * dy, lon + x * dx) - datum;
    grid.writeInt16LE(Math.round(h * 100), i * 2);
    low = Math.min(low, h);
    high = Math.max(high, h);
  }
  console.log(name, { datum, low, high });
  writeFileSync("public/soyuz/" + name + ".bin", grid);
}
