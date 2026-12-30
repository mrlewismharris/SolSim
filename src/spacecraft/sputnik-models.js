import * as T from "three";
import { padRotation } from "../camera/sputnik-broadcast.mjs";
import { solarClearance, visibleSun } from "../rendering/sunlight.js";
import { updateModelShadow } from "../rendering/model-shadows.js";
import { launchNoise } from "./launch-clouds.js";
import { steppeVisibility } from "./sputnik-ground.js";
import { createSputnikSite } from "./sputnik-site.js";
import { createSputnikVehicle } from "./sputnik-vehicle.js";
import { sputnikExhaust, sputnikEntry } from "./sputnik-effects.js";

const { smoothstep } = T.MathUtils;
function create() {
  const scene = new T.Scene(), world = new T.Group();
  const vehicle = new T.Group(), site = new T.Group();
  scene.add(world);
  world.add(vehicle, site);
  site.quaternion.copy(padRotation);
  scene.fog = new T.FogExp2(0x16233b, .00065);
  const turbulence = { value: launchNoise() };
  const launcher = createSputnikVehicle(vehicle, turbulence);
  const pad = createSputnikSite(site);
  const smoke = sputnikExhaust(turbulence);
  const entry = sputnikEntry(world, turbulence);
  // The deflected plume lights the trusses from below after ignition.
  const bounce = new T.PointLight(0xff8d44, 0, 48);
  scene.add(bounce);
  const key = new T.DirectionalLight();
  const fill = new T.HemisphereLight(0xb4d3ff, 0xb9a58b);
  const rim = new T.DirectionalLight(0x9abfff);
  scene.add(key, fill, rim);
  const flood = new T.Vector3(-.5, .78, .58).normalize().applyQuaternion(padRotation);
  const warm = new T.Color(0xffdeb3), sunlit = new T.Color(0xfff7ee);
  const night = new T.Color(0xbad5ff);

  let prepared = false, previousOnboard;
  function render(renderer, camera, state, sky, profile, overPad) {
    const { t, e, up, right, forward, engines, altitude, pose } = state;
    const sun = sky.sun.value;
    const height = altitude * 1000;
    const daylight = visibleSun(solarClearance(altitude, up.dot(sun)));
    const leaving = smoothstep(height, 7, 110);
    const space = smoothstep(altitude, 5, 55);
    // The real ascent took place in darkness. Use a cool edge and weak
    // fill for the unlit side in flight, fading to sunlight at the limb.
    key.position.copy(flood).lerp(up, leaving).lerp(sun, daylight).setLength(220);
    key.color.copy(warm).lerp(night, leaving).lerp(sunlit, daylight);
    key.intensity = (1 - leaving)*.84 + .54 + daylight*3.4;
    rim.position.copy(forward).addScaledVector(right, -.8).addScaledVector(up, .35);
    const free = smoothstep(t, e.deploy + 26, e.deploy + 45);
    rim.intensity = (.8 + (1-daylight)*.78) * (1 - .82*free);
    fill.position.copy(up);
    fill.intensity = .58 + leaving*.53 - space*(.36 + .29*free);
    // Thin the haze along the range tracker's nearly 9 km sight line.
    scene.fog.density = (state.cameraId === "tracker" ? .000044 : .00065) * (1 - smoothstep(altitude, .3, 3));

    vehicle.quaternion.copy(pose.rotation);
    vehicle.position.copy(pose.offset).addScaledVector(pose.axis, -pose.focus);
    vehicle.visible = !overPad && t < e.end;
    const plasma = entry(state, launcher.satellite);
    launcher.update(t, { altitude, up, sun, engines, plasma, dayMap: sky.dayMap.value,
      atlas: sky.capeReady.value ? sky.surfaceDetail.value : null,
      nightMap: sky.nightMap.value, clouds: sky.clouds.value, viewport: sky.viewportHeight.value });
    site.visible = t < e.split && steppeVisibility(height) > 0;
    // Keep the light count constant when hiding the launch site.
    bounce.intensity = 1120 * engines.rd108[0] * (1 - smoothstep(height, 8, 62))
      * (1 + .08 * Math.sin(39 * t) + .05 * Math.sin(57 * t));
    if (site.visible) {
      site.position.copy(pose.pad);
      bounce.position.set(4, -15, 0).applyQuaternion(padRotation).add(pose.pad);
      pad.update(t, height);
      smoke(site, vehicle, camera, key.position, state);
    }
    profile?.phase("Shadow setup");
    const span = height < 70 ? 57 : t < e.deploy + 5 ? 35 : 3.5;
    // Refit shadows when switching to a view without the launcher while
    // paused. Reuse the cache for subsequent frames at that instant.
    if (overPad !== previousOnboard) key.shadow.needsUpdate = true;
    previousOnboard = overPad;
    updateModelShadow(renderer, key, world, span, t);
    profile?.phase("Sputnik 1", true);
    if (!prepared) {
      // Prepare the shared R-7 environment map outside the first draw.
      // A nested reflection pass can inherit the Earth shader's sampler slots.
      renderer.compile(launcher.core, camera, scene);
      prepared = true;
    }
    renderer.render(scene, camera);
  }
  return { scene, world, vehicle, render };
}

let model;
export function drawSputnik(...args) {
  model ??= create();
  model.render(...args);
  return model;
}
