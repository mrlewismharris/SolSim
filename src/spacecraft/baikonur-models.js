import * as T from "three";
import { padRotation } from "../camera/sputnik-broadcast.mjs";
import { solarClearance, visibleSun } from "../rendering/sunlight.js";
import { updateModelShadow } from "../rendering/model-shadows.js";
import { launchNoise } from "./launch-clouds.js";
import { steppeVisibility } from "./sputnik-ground.js";
import { sputnikExhaust } from "./sputnik-effects.js";

const { smoothstep } = T.MathUtils;
// Reuse the Site 1 lighting, camera frame, launch fog and exhaust for
// crewed R-7 flights. Geometry, return scenes and attachments are independent.
export function createBaikonur({ title, vehicleModel, siteModel, recoveryModel, heading, release, span }) {
  const scene = new T.Scene(), world = new T.Group();
  const vehicle = new T.Group(), site = new T.Group();
  const key = new T.DirectionalLight(0xfff6eb);
  const fill = new T.HemisphereLight(0xb7d9ff, 0xe7c698);
  const rim = new T.DirectionalLight(0x82aeff);
  const bounce = new T.PointLight(0xff902a, 0, 53);
  scene.add(world, key, fill, rim, bounce);
  world.add(vehicle, site);
  site.quaternion.copy(padRotation);
  scene.fog = new T.FogExp2(0xb3cde2, .0005);
  const turbulence = { value: launchNoise() };
  const launcher = vehicleModel(vehicle, turbulence);
  const pad = siteModel(site);
  const recovery = recoveryModel(world);
  const smoke = sputnikExhaust(turbulence, heading);
  let prepared = false, lastView;

  function render(renderer, camera, state, sky, profile, onboard) {
    const { t, e, up, right, forward, engines, altitude, pose } = state;
    const sun = sky.sun.value;
    const height = altitude * 1000;
    const daylight = visibleSun(solarClearance(altitude, up.dot(sun)));
    const space = smoothstep(altitude, 6, 65);
    key.position.copy(sun).multiplyScalar(220);
    key.intensity = 3.55 * daylight;
    // Earthshine under the spacecraft. Retain a weak blue contour when
    // the solar disc is completely occulted over the southern Pacific.
    fill.position.copy(up);
    fill.groundColor.set(state.planned != null && t > e.drogue ? 0xc4d8f1 : 0xe7c698).lerp(rim.color, space);
    fill.intensity = (1.32 - .62 * space) * (.56 + .44 * daylight);
    rim.position.copy(forward).addScaledVector(right, -.78).addScaledVector(up, -.26);
    rim.intensity = space * (.24 + .72 * (1 - daylight));
    scene.fog.density = (state.cameraId === "tracker" ? .000043
      : t >= e.airliner && t < e.rescue ? .00019 : .00052)
      * (1 - smoothstep(altitude, .5, 4));

    vehicle.visible = !onboard;
    vehicle.quaternion.copy(pose.rotation);
    vehicle.position.copy(pose.offset).addScaledVector(pose.axis, -pose.focus);
    launcher.update(t, { ...state, ...release?.(state), sun, dayMap: sky.dayMap.value,
      atlas: sky.capeReady.value ? sky.surfaceDetail.value : null,
      clouds: sky.clouds.value });
    site.visible = t < e.split && steppeVisibility(height) > 0;
    bounce.intensity = 0;
    if (site.visible) {
      site.position.copy(pose.pad);
      bounce.position.set(3, -14, 0).applyQuaternion(padRotation).add(pose.pad);
      bounce.intensity = 1540 * engines.rd108[0] * (1 - smoothstep(height, 8, 64))
        * (1 + .06 * Math.sin(39 * t) + .04 * Math.sin(57 * t));
      pad.update(t, height);
      smoke(site, vehicle, camera, key.position, state);
    }
    recovery.update(state);
    profile?.phase("Shadow setup");
    const view = onboard ? "onboard" : state.followCapsule ? "capsule" : "vehicle";
    if (lastView !== view) key.shadow.needsUpdate = true;
    lastView = view;
    updateModelShadow(renderer, key, world, span(state, height), t);
    profile?.phase(title, true);
    if (!prepared) {
      renderer.compile(launcher.core, camera, scene);
      prepared = true;
    }
    renderer.render(scene, camera);
  }
  return { scene, world, vehicle, render };
}
