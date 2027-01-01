import { MathUtils, Vector3 } from "three";
import { metresPerRadian } from "../spacecraft/earth-flight.js";
import { tower } from "../spacecraft/spirit-site.mjs";
import { beale, edwards } from "../spacecraft/sr71-site.mjs";
import { sites } from "../spacecraft/apollo-eva.js";
import { starshipPose } from "../spacecraft/starship-flight.js";
import { falconPose } from "../spacecraft/falcon-flight.js";
import { grade } from "../spacecraft/sputnik-events.mjs";
import { padRotation } from "./sputnik-broadcast.mjs";

const v = (...xyz) => new Vector3(...xyz);
const up = v(0, 1, 0);

// Latitude, longitude, approximate elevation on the Spirit relief grid
// and vertical half-span in metres. Town centres use public/places.json.
const coasts = {
  sound: ["Long Island Sound", 40.96, -73.38, 0, 580],
  cape: ["Cape Cod", 42.036, -70.063, 28, 180],
  nova: ["Nova Scotia", 44.218, -66.146, 2, 360],
  breton: ["Cape Breton Island", 46.01, -59.96, 19, 540],
  johns: ["St. John’s", 47.58499, -52.68101, 41, 670],
  ireland: ["Valentia Island", 51.892, -10.415, 176, 890],
  dingle: ["Dingle Bay", 52.055, -10.40, 0, 1540],
  england: ["Cornwall", 50.18, -5.60, 106, 650],
  plymouth: ["Plymouth", 50.38539, -4.15999, 41, 780],
  cherbourg: ["Cherbourg", 49.65039, -1.64999, 17, 590],
};

// The same guide window drives playback, seeks and shutter samples.
// Never infer a target from prose (e.g. a place mentioned in retrospect).
// Each aim point and observer are in the rendered model's frame, in metres.
export function missionLandmark(id, step, f) {
  const { t, e } = f;
  const key = step.landmark ?? step.key;
  let start = step.start, end = step.end;
  function during(a, b) {
    start = Math.max(a, step.start);
    end = Math.min(b, step.end);
    return t >= start && t < end;
  }
  function frame(name, target, offset, width, height, { rotation, origin, pin = false } = {}) {
    const vertical = up.clone();
    if (rotation) for (const p of [target, offset, vertical]) p.applyQuaternion(rotation);
    if (origin) target.add(origin);
    return { name, target, position: offset.add(target), up: vertical, width, height, pin,
      elapsed: t - start, duration: end - start };
  }
  if (id === "spirit") {
    const h = f.altitude * 1000;
    // Hold the lens above and behind the tail, level through a bank.
    // For the two obstacles directly under the wheels, look across the
    // port wing so the sightline clears it all the way through the pass.
    function fromPlane(name, target, width, height, port = 0) {
      const position = v(-10, 5.2, -port).applyAxisAngle(up, Math.PI/2 - f.heading - f.yaw);
      return { name, target, position, up: up.clone(), width, height, pin: !!coasts[key],
        elapsed: t - start, duration: end - start };
    }
    if (coasts[key]) {
      let [name, lat, lon, elevation, height] = coasts[key];
      if (key === "ireland") {
        const travel = MathUtils.smootherstep(t, e.ireland-3, e.ireland+3);
        const [bay, north, east, sea, span] = coasts.dingle;
        lat = MathUtils.lerp(lat, north, travel);
        lon = MathUtils.lerp(lon, east, travel);
        elevation = MathUtils.lerp(elevation, sea, travel);
        height = MathUtils.lerp(height, span, travel);
        if (travel >= .5) name = bay;
      }
      // Invert the terrain shader's east/south chart and curvature.
      const scale = metresPerRadian(f.latitude);
      const x = (lon * MathUtils.DEG2RAD - f.longitude) * scale.east;
      const z = (f.latitude - lat * MathUtils.DEG2RAD) * scale.north;
      const target = v(x, elevation - h - (x*x + z*z) / 12742000, z);
      return fromPlane(name, target, 0, height);
    }
    if (key === "pad" && during(start, start + 7))
      return fromPlane("Roosevelt Field", v(-85-f.runwayX, 5-f.agl, -124), 24, 15);
    if (key === "lift" && during(e.tractor-4, e.tractor+2))
      return fromPlane("Tractor", v(f.runway.tractorX-f.runwayX, 1-f.agl, -f.runwayZ), 3, 3, 12);
    if (key === "wires" && during(e.wires-3, e.wires+2))
      return fromPlane("Telephone line", v(f.runway.wiresX-f.runwayX, 8-f.agl, -f.runwayZ), 5, 4, 12);
    if (key === "boats")
      return fromPlane("Fishing boat", v(-f.boatX, 3.8-h, -f.boatZ), 7, 6);
    if (key === "paris")
      return fromPlane("Eiffel Tower", v(-f.towerX, tower.elevation+154-h, -f.towerZ), 86, 175);
    if (key === "field" || (key === "turn" && during(start, e.turn)))
      return fromPlane("Le Bourget", v(f.runwayX+17, 6-f.agl, f.runwayZ+234), 37, 30);
  }
  if (id === "sr71") {
    const local = (x, y, z) => v(x-f.runwayX, y-f.agl, z-f.runwayZ)
      .applyAxisAngle(up, Math.PI/2 - beale.heading);
    if (key === "first" && during(start, e.first)) {
      const scale = metresPerRadian(f.latitude);
      const target = v((edwards.longitude-f.longitude)*scale.east, -f.altitude*1000,
        (f.latitude-edwards.latitude)*scale.north);
      return frame("Edwards AFB", target, v(-5200, 21400, 9400), 14000, 9500, { pin: true });
    }
    if (key === "tower" && during(e.tower-6, e.tower+4))
      return frame("Beale control tower", local(beale.towerX, 48, beale.towerZ),
        v(199, 24, 82).applyAxisAngle(up, Math.PI/2 - beale.heading), 98, 83);
    if (key === "countdown" && during(start, e.roll-2))
      return frame("Runway 14", local(121, 2, 0), v(-161, 69, -74), 84, 44);
  }
  if (id === "wrightFlyer") {
    if (key === "release") return frame("Launch rail", v(7, .8, 0), v(15, 4, -10), 9, 4.8);
    if (key === "hummock" && during(start, e.touch4))
      return frame("Sand hummock", v(256, 1.6, 0), v(15, 3, 24), 12, 5.8);
    if (key === "after") return frame("Wrights’ camp", v(0, 2, 61), v(21, 5, -30), 13, 7);
  }
  if (id === "sputnik1" || id === "vostok1" || id.startsWith("soyuz5")) {
    // The pad is stationary in the site frame even as the model origin
    // rises with the vehicle. Both Soyuz scenarios use the same station.
    const pad = { rotation: padRotation, origin: f.pose.pad };
    if (key === "pad" && during(start, start+8))
      return frame("Site 1 launch table", v(0, grade+3, 0), v(-49, 35, 37), 32, 22, pad);
    if (key === "towers" || (key === "retract" && id === "sputnik1") || key === "erector")
      return frame("Service towers", v(0, grade+12, 0), v(-54, 17, 54), 42, 28, pad);
    if (key === "mast")
      return frame("Cable mast", v(7, grade+9, 0), v(22, 6, 24), 17, 15, pad);
    if (key === "pitch" && id !== "sputnik1" && during(start+3, start+12))
      return frame("Site 1", v(0, grade, 0), v(-63, f.altitude*1000+54, 101),
        174, 121, { ...pad, pin: true });
  }
  if (id === "vostok1" && key === "land" && during(e.land-5, e.land+6)) {
    const target = f.up.clone().multiplyScalar(-1000*f.altitude);
    const position = target.clone().addScaledVector(f.forward, 36).addScaledVector(f.up, 19);
    return { name: "Landing field", target, position, up: f.up, width: 24, height: 19,
      elapsed: t - start, duration: end - start };
  }
  if (id === "apollo11" && f.landingSite) {
    if ((key === "base" && during(e.touch-5, e.touch+10)) || (key === "ascent" && during(start, e.ascent+2)))
      return frame("Tranquility Base", f.landingSite.offset.clone().add(v(0, 3, 0)), v(18, 9, 21), 13, 10);
    if (key === "flag" || key === "laser") {
      const flag = key === "flag", site = sites[key];
      const target = v(site.x - (flag ? .5 : 0), f.landingSite.offset.y + (flag ? 1.35 : .55), site.z);
      return frame(flag ? "Flag" : "Laser reflector", target, flag ? v(-2.1, .74, -5.1) : v(3, 2, -3),
        flag ? 1.9 : 1.65, flag ? 1.85 : 1.35);
    }
  }
  if (id === "griffin1" && key === "touch")
    return frame("Landing site near Mons Mouton", v(0, -1000*f.altitude, 0), v(12, 6, 10), 7, 6);
  if (id === "starlink313") {
    if (key === "countdown" && during(start, start+7))
      return frame("Starbase Pad 2", starshipPose(f).pad.add(v(-8, 72, 0)), v(183, 61, -155), 99, 106);
    if ((key === "touch" && f.booster || key === "shipCatch" && f.returning) && during(start, start+12))
      return frame("Tower arms", starshipPose(f).pad.add(v(-7, 96, 0)), v(130, 27, -76), 55, 71);
  }
  if (id === "56287" && key === "touch" && f.booster) {
    const { focus } = falconPose(f);
    const target = v(Math.max(0, e.touch-t)**2*.36, -30-f.altitude*1000, 0).sub(focus);
    return frame("Drone ship", target, v(92, 36, 65), 59, 47);
  }
}

// Launch and lunar models have a rotating local frame. Leave the sample
// untouched so successive spatial samples use the same pose.
export function orientLandmark(landmark, rotation) {
  const rotate = p => p.clone().applyQuaternion(rotation);
  return { ...landmark, target: rotate(landmark.target), position: rotate(landmark.position), up: rotate(landmark.up) };
}
