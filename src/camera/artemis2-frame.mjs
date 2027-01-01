import { Vector3 } from "three";
import { artemisWingView } from "../spacecraft/artemis-orion.js";
import { dockingEye, proximity } from "../spacecraft/artemis2-proximity.mjs";

const v = (...xyz) => new Vector3(...xyz);

// Same stack datum and terrain registration as Artemis I. The daylight
// programme used a different set of pad cameras and range lenses.
export function crewFrame(id, f, { vehicle, shot, ground, world, station, ramp, besideFilm, zoom }) {
  const { t, e, point, up } = f;
  switch (id) {
    case "profile": {
      // Follow the rising vehicle through the two source dropouts.
      // At the cut back from the deck keep the base of the plume in view.
      const rise = ramp(2, 10);
      const aim = station(v(-8, 55, 0)).lerp(world(v(0, 18, 0)), rise);
      return ground(2480, -19, 3240, aim, 180 + 82 * rise);
    }
    case "towerLow":
      return ground(8, -10, 42, station(v(-6, 45, 0)), 72);
    case "skirts": {
      // The recording blows out as the nozzles leave the platform.
      // Tilt after ignition to keep their rims visible until the cut.
      const lift = ramp(.3, 1.8);
      const aim = station(v(0, 3.12, 0)).lerp(world(v(0, 4.5, 0)), lift);
      return ground(-15.6, 9.85, .4, aim, 12.1 + 5 * lift);
    }
    case "lagoon": {
      // Keep the far shoreline in the bottom of the wide shot.
      const span = 453 + 1050 * ramp(6, 20);
      const view = ground(4740, -22, 2930, station(v(-12, .42 * span - 22, 0)), span);
      view.shoreRight = station(v()).sub(view.position).cross(view.up).normalize();
      return view;
    }
    case "closeTrack":
      return ground(5200, -18, -1160, world(v(0, 35, 0)), 145);
    case "south":
      return ground(16200, -19, 4000, world(v(0, -9, 0)), 251 + 155 * ramp(36, 60));
    case "aft":
      return ground(2500, -18, 1630, world(v(0, -40, 0)), 205);
    case "horizon":
      return ground(22500, -19, -6800, world(v(0, -95, 0)), 395 + 315 * ramp(87, 120));
    case "airborne":
      return ground(28800, 14300, -54800, world(v(0, -29, 0)), 297 + 222 * ramp(110, 136));
    case "wingAft": {
      const { eye } = artemisWingView(f, 2);
      // Look past the deployed panels at the single extended RL10.
      const aim = v(0, 71 - 7 * ramp(e.detach, e.detach + 14), 0);
      const axis = aim.clone().sub(eye).normalize();
      return vehicle(eye, aim, 19, v(-1, 0, 0).applyAxisAngle(axis, -Math.PI / 2));
    }
    case "formation": {
      const { centre } = proximity(t, e);
      const mid = centre.clone().lerp(v(0, 82, 0), .5);
      const gap = mid.distanceTo(centre);
      // Keep the line joining the two vehicles in the image plane
      // through the flip, rotating the lens to fit a wide composition.
      const axis = centre.clone().sub(v(0, 82, 0)).normalize();
      const vertical = v(1, 0, 0).cross(axis).normalize();
      const eye = mid.clone().add(v(36 + gap * 1.7, 0, 0));
      return vehicle(eye, mid, 25 + gap * (besideFilm ? 2.3 : 1.72), vertical);
    }
    case "dock": {
      // Fixed boresight. Relative drift and target rotation belong to
      // the vehicle model, so pilot errors are visible in the picture.
      const span = 4.2 + 2.4 * ramp(e.manual, e.approach) + 7.4 * ramp(e.side - 450, e.side);
      return vehicle(v(0, dockingEye, 0), v(0, dockingEye + 10, 0), span, v(0, 0, -1));
    }
    case "disposal":
    case "cubes": {
      const { centre } = proximity(t, e);
      const age = Math.max(0, t - e.cubes);
      const offset = id === "cubes" ? v(6.5, 14, 7).addScalar(.85 * age) : v(28, -8, 12);
      const aim = centre.clone().add(v(0, id === "cubes" ? 5.6 + .45 * age : -3, 0));
      // Measure depth from the lens to the departing stage. The scene
      // origin at Integrity can be tens of kilometres from either one.
      return vehicle(centre.add(offset), aim, id === "cubes" ? 8 + .9 * age : 24);
    }
    case "earthWindow": {
      const earth = point.clone().normalize().negate();
      const angle = Math.asin(6371 / point.length());
      const eye = earth.clone().multiplyScalar(15);
      const vertical = v(0, 1, 0).projectOnPlane(earth).normalize();
      const axis = earth.clone().cross(vertical).normalize();
      // The departure recording shows the limb on the left. Roll back
      // for the whole-Earth photograph as the planet recedes.
      const burn = ramp(e.tli - 150, e.tli - 22) - ramp(e.tli + 128, e.cutoff);
      const aim = earth.applyAxisAngle(axis, Math.max(0, angle - .41) + .49 * burn);
      vertical.applyAxisAngle(aim, -Math.PI / 2 * burn);
      const frame = shot(eye, eye.clone().addScaledVector(aim, 100), vertical, 235 * Math.tan(Math.min(.53, angle)));
      frame.nightExposure = ramp(e.cutoff, e.earthPhoto - 10) - ramp(e.earthPhoto + 40, e.earthPhoto + 420);
      return frame;
    }
    case "entryWindow": {
      // Before the blackout, look past the curved horizon in the
      // direction of travel. The inclination of the handheld lens is estimated.
      const sight = f.forward.clone().projectOnPlane(up).normalize();
      const dip = Math.acos(6371 / point.length());
      sight.applyAxisAngle(sight.clone().cross(up), .08 - dip);
      const eye = sight.clone().multiplyScalar(12);
      const roll = .26 - .52 * ramp(e.entry - 55, e.entry + 29);
      return shot(eye, eye.clone().addScaledVector(sight, 100), up.clone().applyAxisAngle(sight, roll), 104);
    }
    case "pair":
    case "eclipse": {
      // Resolve the apparent Earth or Sun against the actual lunar limb.
      // The normal points towards the local zenith of the lunar horizon.
      const lunar = f.moon.clone().sub(point);
      const radius = Math.asin(1737.4 / lunar.length());
      const light = id === "pair" ? point.clone().negate().normalize()
        : f.sunLocal.clone().applyQuaternion(f.mount.rotation);
      const normal = lunar.clone().normalize().negate().projectOnPlane(light).normalize();
      const eye = light.clone().multiplyScalar(16);
      const sight = light.clone();
      if (id === "eclipse") {
        // The eclipse lasts nearly an hour. Widen the lens to keep the
        // complete silhouette in view during the long interval of totality.
        sight.lerp(lunar.normalize(), .94).normalize();
        return shot(eye, eye.clone().addScaledVector(sight, 100), v(0, 1, 0),
          265 * Math.tan(radius) * (besideFilm ? 1.45 : 1));
      }
      return shot(eye, eye.clone().addScaledVector(sight, 100), normal, besideFilm ? 10.5 : 7.7);
    }
    case "helicopter": {
      const close = ramp(e.splash + 4, e.splash + 21);
      const focus = 36 * (1 - close) * (1 - ramp(e.splash + 1, e.splash + 9)) / zoom;
      const aim = up.clone().multiplyScalar(focus);
      const eye = f.forward.clone().multiplyScalar(420).addScaledVector(up, 281).add(aim);
      return shot(eye, aim, up, 132 - 106 * close);
    }
    case "link":
    case "returnLink":
      return vehicle(v(4.4, 84, 4.4), v(1.718, 83.02, 1.718), 1.6);
    case "waste":
    case "vent":
      return vehicle(v(3.55, 86.2, 4.1), v(1.45, 84.62, 1.69), id === "vent" ? .95 : 1.45);
  }
}
