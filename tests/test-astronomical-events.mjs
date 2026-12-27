import assert from "node:assert/strict";
import {
  AngleBetween, Ecliptic, Equator, EquatorFromVector, GeoVector, Horizon, KM_PER_AU,
  MakeTime, Observer, RotateVector, Rotation_EQJ_EQD, Spherical, VectorFromSphere,
} from "astronomy-engine";
import { astronomicalEvents } from "../src/ui/astronomical-events.mjs";

function checkView(event) {
  const { time, lat, lon, target, other, type, title } = event;
  const t = MakeTime(new Date(time));
  const site = new Observer(lat, lon, 0);
  const position = body => Equator(body, t, site, true, true);
  const altitude = eq => Horizon(t, site, eq.ra, eq.dec).altitude;
  const sun = position("Sun");
  if (target === "Sun") {
    const moon = position("Moon");
    const offset = AngleBetween(sun.vec, moon.vec) * Math.PI / 180;
    const solar = Math.asin(695700 / KM_PER_AU / sun.dist);
    const lunar = Math.asin(1737.4 / KM_PER_AU / moon.dist);
    assert.ok(altitude(sun) > 0 && offset < solar + lunar, title);
    if (event.kind === "total") assert.ok(offset + solar < lunar);
    if (event.kind === "annular") assert.ok(offset + lunar < solar);
    return;
  }
  assert.ok(altitude(sun) < (other ? -6 : -18), title);
  if (type === "meteor") {
    const vector = VectorFromSphere(new Spherical(event.dec, event.ra, 1), t);
    const radiant = EquatorFromVector(RotateVector(Rotation_EQJ_EQD(t), vector));
    assert.ok(altitude(radiant) > 8, title);
    assert.ok(Math.abs(altitude(radiant) - event.altitude) < 0.01);
    return;
  }
  assert.ok(altitude(position(target)) >= 8, title);
  if (type === "conjunction") {
    const longitude = body => Ecliptic(GeoVector(body, t, true)).elon;
    assert.ok(Math.abs(longitude(target) - longitude(other)) < 0.001, title);
    assert.ok(altitude(position(other)) >= 8, title);
    const angle = AngleBetween(position(target).vec, position(other).vec);
    assert.ok(Math.abs(angle - event.separation) < 0.001, title);
  }
}

const ids = new Set();
let showers = 0;
for (let month = 1; month <= 12; month++) {
  const events = astronomicalEvents(2026, month);
  let previous = Date.UTC(2026, month - 1, 1);
  for (const event of events) {
    assert.ok(event.time >= previous && event.time < Date.UTC(2026, month, 1));
    previous = event.time;
    assert.ok(!ids.has(event.id));
    ids.add(event.id);
    if (event.type === "meteor") showers++;
    checkView(event);
  }
}
assert.equal(showers, 12);

// Check UTC peaks against the NASA eclipse catalogues (TD minus delta T).
// https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html
// https://eclipse.gsfc.nasa.gov/LEcat5/LE2001-2100.html
function peak(title, utc, minutes = 2) {
  const date = new Date(utc);
  const events = astronomicalEvents(date.getUTCFullYear(), date.getUTCMonth() + 1);
  const event = events.find(item => item.title === title);
  assert.ok(event && Math.abs(event.time - date) < minutes * 60000, title);
  checkView(event);
  return event;
}
const total = peak("Total solar eclipse", "2024-04-08T18:17Z");
assert.ok(Math.abs(total.lat - 25) < 1 && Math.abs(total.lon + 104) < 1);
peak("Total lunar eclipse", "2025-03-14T06:59Z");
peak("Partial solar eclipse", "2025-03-29T10:47Z");
peak("Partial solar eclipse", "1935-01-05T05:35Z"); // Grazing, only at the horizon.
const pair = peak("Jupiter and Saturn", "2020-12-21T18:26Z");
assert.ok(Math.abs(pair.separation - 0.1) < 0.01);
const shower = peak("Perseids meteor shower", "2026-08-13T02:00Z", 60);
assert.deepEqual([shower.ra, shower.dec], [48, 58]);
peak("Eta Aquariids meteor shower", "1921-05-05T11:00Z", 60); // No suitable city.
for (const [year, month] of [[1900, 1], [2299, 12]]) {
  const events = astronomicalEvents(year, month);
  assert.ok(events.length);
  events.forEach(checkView);
  assert.deepEqual(astronomicalEvents(year, month), events);
}
