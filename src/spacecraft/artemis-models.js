import * as T from "three";
import { missionLighting } from "../rendering/mission-lighting.js";
import { updateModelShadow } from "../rendering/model-shadows.js";
import { padRotation } from "../camera/artemis-broadcast.mjs";
import { createArtemisVehicle } from "./artemis-vehicle.js";
import { createArtemisPad } from "./artemis-pad.js";
import { artemisBoosterSmoke } from "./artemis-water.js";
import { prepareBoosterPlume } from "./engine-jets.js";
import { launchNoise } from "./launch-clouds.js";
import { recoveryOcean } from "./ocean.js";
import { reflectionProbe } from "./griffin-hardware.js";
import { createSpray } from "./apollo-splash.js";

function create(renderer, camera, crewed) {
  const scene = new T.Scene();
  const vehicle = new T.Group(), pad = new T.Group(), water = new T.Group();
  const turbulence = { value: launchNoise() };
  const animate = createArtemisVehicle(vehicle, turbulence, crewed);
  const launch = createArtemisPad(pad, turbulence, crewed);
  pad.quaternion.copy(padRotation);
  const smoke = crewed && artemisBoosterSmoke(scene, turbulence);
  const sea = recoveryOcean(false);
  water.add(sea);
  const spray = createSpray(water);
  const light = new T.DirectionalLight(0xfff9f1, 3.8);
  const fill = new T.HemisphereLight(0xdde7ff, 0xcbbda9, 1.21);
  const lighting = missionLighting(light, fill);
  // A soft exposure lift keeps markings readable on the unlit side
  // of the stack. It casts no second shadow and leaves the sky alone.
  const bounce = new T.DirectionalLight(0xc9dafa, 0);
  scene.add(vehicle, pad, water, light, fill, bounce);
  scene.environment = reflectionProbe();
  light.castShadow = true;
  renderer.compile(vehicle.getObjectByProperty("isMesh", true), camera, scene);
  let prepared = false;
  return (renderer, camera, flight, orientation, sun, profile) => {
    const { t, e, mount, altitude, up } = flight;
    vehicle.position.copy(mount.origin);
    vehicle.quaternion.copy(mount.rotation);
    animate(flight);
    if (smoke) smoke(flight, camera, sun);
    pad.visible = !!flight.padOffset;
    if (pad.visible) {
      pad.position.copy(flight.padOffset);
      pad.updateMatrixWorld();
      launch(flight, camera, renderer, sun);
    }
    water.visible = t >= e.mains;
    if (water.visible) {
      const dt = t - e.splash;
      water.quaternion.copy(orientation);
      sea.position.y = -1 - altitude * 1000;
      sea.material.uniforms.seconds.value = dt;
      sea.material.uniforms.sunDir.value.copy(sun).applyQuaternion(orientation.clone().invert());
      spray(dt);
    }
    light.position.copy(sun).multiplyScalar(200);
    fill.position.copy(up);
    const reflection = lighting(altitude, flight.local, up.dot(sun), crewed ? 0 : 1, t >= e.sm);
    scene.environmentRotation.setFromQuaternion(orientation);
    scene.environmentIntensity = .13 + .26 * reflection;
    const vacuum = T.MathUtils.smoothstep(altitude, 1, 33);
    bounce.position.copy(camera.position).normalize().addScaledVector(up, .4).multiplyScalar(120);
    const inspection = crewed ? 0 : T.MathUtils.smoothstep(t, e.skip - 60, e.skip)
      * (1 - T.MathUtils.smoothstep(t, e.second, e.second + 60));
    // Lift exposure between heating pulses so the charred blocks and
    // the newly exposed patches remain distinct on the shadowed face.
    const orbit = T.MathUtils.smoothstep(altitude, 40, 100) * (1 - T.MathUtils.smoothstep(t, e.sm, e.entry));
    bounce.intensity = (.92 - .13 * light.intensity + 3.4 * inspection
      + orbit * (.73 - .14 * light.intensity)) * vacuum;
    if (crewed && (flight.cameraId === "dock" || flight.cameraId === "cubes")) {
      // The optical axis now points away from Orion. The ordinary
      // camera-position vector aimed the exposure lift behind the
      // detached stage and left the fiducials almost black.
      camera.getWorldDirection(bounce.position).multiplyScalar(-120);
      bounce.intensity = flight.cameraId === "dock" ? 2.04 : 2.86;
    }
    if (t < e.sm) {
      // The camera retains a short exposure of the lit stack after it
      // clears the floodlights. Avoid losing the vehicle in Earth's shadow.
      const night = 1 - T.MathUtils.smoothstep(altitude, .1, 24);
      fill.intensity = Math.max(fill.intensity, .42 * night);
      light.intensity = Math.max(light.intensity, .4 * night);
    }
    // The Moon crosses the Sun as seen from Orion on flight day 6.
    // Also lower the artificial exposure lift during totality.
    if (crewed && t >= e.eclipse && t <= e.sunlight) {
      const shadow = T.MathUtils.smoothstep(t, e.eclipse, e.total)
        - T.MathUtils.smoothstep(t, e.sunrise, e.sunlight);
      light.intensity *= 1 - shadow;
      bounce.intensity *= 1 - .88 * shadow;
      scene.environmentIntensity *= 1 - .9 * shadow;
    }
    profile?.phase("Shadow setup");
    updateModelShadow(renderer, light, vehicle, Math.min(110, flight.range), t);
    profile?.phase(crewed ? "Artemis II" : "Artemis I", true);
    if (!prepared && t <= 0) {
      prepareBoosterPlume(renderer, camera, scene);
      prepared = true;
    }
    renderer.render(scene, camera);
    return { scene, vehicle };
  };
}

const scenes = new Map();
export function drawArtemis(renderer, camera, flight, orientation, sun, profile) {
  const crewed = !!flight.artemis2;
  if (!scenes.has(crewed)) scenes.set(crewed, create(renderer, camera, crewed));
  return scenes.get(crewed)(renderer, camera, flight, orientation, sun, profile);
}
