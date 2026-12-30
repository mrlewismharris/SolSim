import { MathUtils, Vector3 } from "three";
import { earthZoom, flightDuration } from "../camera/view-flight.js";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const pin = document.getElementById("lessonPin");
const direction = new Vector3();
const delta = (a, b) => MathUtils.euclideanModulo(b - a + 180, 360) - 180;

// Take the starting position from the actual camera. This includes manual
// exploration and the part of a previous flight that has already played.
export function previousGlobe(view, sky, example) {
  if (view.system || view.mode !== "third" || view.body !== example.body ||
      !view.lessonShot || example.system || example.orbiter) return;
  if (!!example.satellites !== !!view.lessonShot.satellites) return;
  if (example.label && example.label === view.lessonShot.label && example.reset) return;
  const pose = { zoom: view.zoom, yaw: view.yaw, lat: view.pitch };
  if (view.navigatingEarth) return { ...pose, lat: view.earthLat, lon: view.earthLon };
  const body = sky.bodies?.[view.body];
  if (body?.orientation) {
    const local = direction.copy(body.dir).negate().applyQuaternion(body.orientation.clone().invert());
    pose.lon = MathUtils.radToDeg(Math.atan2(-local.z, local.x));
  }
  return pose;
}

export function startGlobe(view, example, from) {
  const earth = view.navigatingEarth;
  const { satellites } = example;
  if (satellites) view.orbitRange = 6200000 * Math.max(1, innerHeight / innerWidth);
  const lat = example.lat ?? (satellites ? 24 : earth ? 0 : 17);
  const lon = example.lon ?? (earth ? 0 : undefined);
  const yaw = example.yaw ?? (satellites ? 0 : 25);
  const globeZoom = earth ? earthZoom(16000 / Math.min(1, innerWidth / innerHeight)) : 1;
  const scale = example.zoom ?? 1;
  const zoom = earth ? globeZoom * scale ** .25 : scale;
  const duration = reducedMotion.matches ? 0 : flightDuration();
  const shot = view.lessonShot = { lat, lon, yaw, zoom, label: example.label, satellites };
  if (example.label) {
    from ??= { lat, lon, zoom: globeZoom };
    pin.dataset.feature = example.label;
    const ns = Math.abs(lat) + "° " + (lat < 0 ? "S" : "N");
    const ew = Math.abs(lon) + "° " + (lon < 0 ? "W" : "E");
    pin.setAttribute("aria-label", example.label + " · " + ns + ", " + ew);
  }
  if (from && duration) shot.flight = { from, start: performance.now(), duration };
  return moveGlobe(view, shot.flight?.start);
}

export function moveGlobe(view, now) {
  const shot = view.lessonShot;
  const { flight, lat, lon, yaw, zoom } = shot;
  const fraction = flight ? MathUtils.smoothstep(now - flight.start, 0, flight.duration) : 1;
  const start = flight?.from ?? shot;
  const latitude = MathUtils.lerp(start.lat, lat, fraction);
  if (lon != null) {
    const origin = start.lon ?? lon;
    const longitude = origin + delta(origin, lon) * fraction;
    if (view.navigatingEarth) {
      view.earthLat = latitude;
      view.earthLon = longitude;
    } else view.orbitSite = [null, latitude, longitude];
  } else {
    view.pitch = latitude;
    view.yaw = start.yaw + delta(start.yaw, yaw) * fraction;
  }
  if (fraction === 1) shot.flight = null;
  return start.zoom * (zoom / start.zoom) ** fraction;
}

// The ring tracks the real point on the rotating globe as the user orbits.
// Work in radii so this also works in the depth-compressed solar scene.
export function markPlanetView(view, camera, sky) {
  const shot = view.lessonShot;
  if (!shot && satelliteLayer.hidden && pin.hidden) return;
  const moons = shot?.satellites && view.mode === "third" && document.body.dataset.lesson === "Jupiter";
  if (moons) markMoons(camera, sky.bodies);
  satelliteLayer.hidden = !moons;
  pin.hidden = true;
  if (!shot?.label || view.mode !== "third" || !document.body.hasAttribute("data-chaptered")) return;
  const { lat, lon } = shot;
  direction.setFromSphericalCoords(1, MathUtils.degToRad(90 - lat), MathUtils.degToRad(90 + lon));
  if (view.navigatingEarth) {
    if (direction.dot(sky.eye.value) <= 6371) return;
    direction.multiplyScalar(6371).sub(sky.eye.value);
  } else {
    const body = sky.bodies?.[view.body];
    if (!body?.orientation) return;
    direction.applyQuaternion(body.orientation);
    if (direction.dot(body.dir) >= -body.radius) return;
    direction.multiplyScalar(body.radius).add(body.dir);
  }
  direction.transformDirection(camera.matrixWorldInverse);
  if (direction.z >= 0) return;
  direction.applyMatrix4(camera.projectionMatrix);
  if (Math.abs(direction.x) > 1 || Math.abs(direction.y) > 1) return;
  pin.hidden = false;
  pin.style.left = 50 + 50 * direction.x + "%";
  pin.style.top = 50 - 50 * direction.y + "%";
}

// The four moons are barely a pixel across at this distance. Project their
// simulated positions through the same camera as Jupiter, even while dragging.
const satelliteLayer = document.getElementById("lessonMoons");
const markers = ["Io", "Europa", "Ganymede", "Callisto"].map(name => {
  const label = document.createElement("span");
  label.textContent = name;
  satelliteLayer.append(label);
  return label;
});
function markMoons(camera, bodies) {
  const planet = bodies.Jupiter;
  for (const label of markers) {
    const moon = bodies[label.textContent];
    direction.copy(moon.dir).transformDirection(camera.matrixWorldInverse);
    const behind = moon.distance > planet.distance && moon.dir.distanceTo(planet.dir) < planet.radius;
    label.hidden = direction.z >= 0 || behind;
    if (label.hidden) continue;
    direction.applyMatrix4(camera.projectionMatrix);
    label.style.left = (50 + 50 * direction.x) + "%";
    label.style.top = (50 - 50 * direction.y) + "%";
    // Io passes close to both Europa and Ganymede on these nights. Give
    // its short label a separate row so the names fit on a phone.
    label.classList.toggle("above", label === markers[0] || direction.y > -camera.projectionMatrix.elements[9]);
  }
}
