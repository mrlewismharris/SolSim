import assert from "node:assert/strict";
import { GeoVector, HelioVector, MakeTime, PlanetOrbitalPeriod } from "astronomy-engine";
import { plutoFromEarth, plutoPosition } from "../src/rendering/pluto.mjs";
import { systemPosition } from "../src/rendering/system-frame.mjs";
import samples from "../data/pluto.json" with { type: "json" };

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
for (const year of [2, 1900, 2026, 3998]) {
  const date = new Date(0);
  date.setUTCFullYear(year);
  assert.deepEqual(plutoPosition(date), HelioVector("Pluto", date));
  assert.deepEqual(plutoFromEarth(date), GeoVector("Pluto", date, true));
}
// Independent dates, including the clock limits and the ends of the age bar.
for (const year of [-6124, -6000, -4540, -1864, -199, 4001, 4313, 6275, 8000, 8125]) {
  const date = new Date(Date.UTC(year, 2, 21));
  const expected = HelioVector("Pluto", date);
  const error = distance(plutoPosition(date), expected);
  assert.ok(error < .0005, year + " position error " + error + " AU");
  if (year === -199 || year === 4313) {
    const apparent = GeoVector("Pluto", date, true);
    assert.ok(distance(plutoFromEarth(date), apparent) < .0005);
  }
}

// Rendering the full path must never fall back to a multi-millennium integration.
const body = { name: "Pluto", scale: 1 }, period = PlanetOrbitalPeriod("Pluto") * 86400000;
for (const year of [-6000, 8000]) {
  const base = Date.UTC(year, year < 0 ? 0 : 11, 31);
  const rows = year < 0 ? samples.past : samples.future;
  for (let i = 0; i < 240; i++) {
    const time = MakeTime(new Date(base + (i / 240 - .5) * period));
    assert.ok(Math.abs(time.tt) < samples.edge + (rows.length - 1) * samples.interval);
    const radius = systemPosition(body, time).length();
    assert.ok(radius > 28 && radius < 51);
  }
}
