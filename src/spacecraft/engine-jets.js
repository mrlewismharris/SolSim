import * as T from "three";
import { flameFlare } from "../rendering/emitters.js";
import { captureForHeat, frameCopy } from "../rendering/frame-copy.js";
import exhaustShader from "../shaders/engine-exhaust.js";

const jetVertex = `
uniform float nozzle, spread, extent;
varying vec3 entry, sight;
void main(){
  float h = (.5-position.y)*extent;
  entry = vec3(position.x,h,position.z);
  entry.xz *= nozzle*1.55 + h*spread;
  vec4 view = modelViewMatrix * vec4(entry.x,-h,entry.z,1.);
  sight = transpose(mat3(modelViewMatrix))*view.xyz;
  sight.y *= -1.;
  gl_Position = projectionMatrix*view;
}`;

// Three sees the unit cylinder, but jetVertex stretches each instance down
// the thrust axis. Bound both end caps so offscreen heat skips its canvas copy.
function updateBounds(mesh) {
  const { extent, nozzle, spread } = mesh.material.uniforms;
  const rim = nozzle.value * 1.55 + extent.value * spread.value;
  // Keep the centre at the nozzle. Three also uses it to sort transparent
  // meshes. Include the flare anchor even for a jet clipped by the pad.
  mesh.boundingSphere.radius = Math.max(nozzle.value * 3, Math.hypot(extent.value, rim));
}

// The solid motors use a different program from the liquid engines.
// Set it up with the rest of the pad hardware before ignition. Three
// links the program in compile(), but looks up uniforms on first use.
const solidPlume = "Solid booster exhaust";
export function prepareBoosterPlume(renderer, camera, scene) {
  const mesh = scene.getObjectByName(solidPlume);
  if (!mesh) return;
  renderer.compile(mesh, camera, scene);
  renderer.properties.get(mesh.material).currentProgram?.getUniforms?.();
}

export function createJets(turbulence, launchExposure = 1) {
  // Noise advection repeats at 32 s in vacuum, 128 s for the booster.
  const clock = { value: 0 };
  const down = new T.Vector3(0, -1, 0);
  const seconds = { value: 0 };
  const ambient = { value: 1 };
  function setTime(t, altitude) {
    seconds.value = t % 128;
    clock.value = t % 32;
    // Approximate pressure relative to sea level. Altitude is in km.
    ambient.value = Math.exp(-Math.max(0, altitude) / 7.5);
  }
  const volume = new T.CylinderGeometry(1, 1, 1, 32);
  const heatVolumes = [];
  // One refracting volume per engine cluster. Draw after the flames and
  // smoke, with the scene depth still available to occlude the hot air.
  function heat(parent, y, radius) {
    const lowQuality = globalThis.document?.getElementById?.("lowQuality");
    const strength = { value: 0 }, extent = { value: 0 };
    const haze = new T.Mesh(volume, new T.ShaderMaterial({
      uniforms: {
        seconds, turbulence, frameCopy, strength, extent,
        nozzle: { value: radius }, spread: { value: .32 },
      },
      defines: { HEAT: 1 },
      vertexShader: jetVertex,
      fragmentShader: exhaustShader,
      transparent: true,
      depthWrite: false,
    }));
    const rise = radius * .85;
    haze.position.y = y + rise;
    haze.visible = false;
    haze.boundingSphere = new T.Sphere();
    haze.renderOrder = 2;
    heatVolumes.push(haze);
    haze.onBeforeRender = (renderer, scene, camera) => captureForHeat(renderer, camera, heatVolumes);
    parent.add(haze);
    return (power, clearance) => {
      strength.value = power * Math.sqrt(ambient.value);
      extent.value = rise + Math.min(clearance, radius * (3 + 12 * power));
      haze.visible = !lowQuality?.checked && strength.value > .035 && clearance > 0;
      if (haze.visible) updateBounds(haze);
    };
  }
  function jet(parent, x, y, z, radius, index, profile, direction) {
    const u = {
      seconds: profile ? clock : seconds,
      turbulence,
      nozzle: { value: radius },
      seed: { value: index * 7.53 },
      spread: { value: 0 },
      reach: { value: 0 },
      extent: { value: 0 },
      power: { value: 0 },
    };
    const kerosene = profile?.merlin || profile?.r7;
    const clustered = profile?.raptor || kerosene;
    const additive = !!profile && !clustered;
    if (!additive) u.ambient = ambient;
    if (profile?.fringe) {
      u.fringe = { value: profile.fringe };
      u.brightness = { value: profile.brightness };
    }
    const mesh = new T.Mesh(
      volume,
      new T.ShaderMaterial({
        uniforms: u,
        defines: clustered ? {
          [kerosene ? "MERLIN" : "RAPTOR"]: 1, MERGED: profile.merged ? 1 : 0, R7: profile.r7 ? 1 : 0,
        } :
          profile?.sphere ? { PLASMA: 1, SPHERE_ENTRY: 1, REFLECTIVE_SHELL: !!profile.reflective } :
          profile?.plasma ? { PLASMA: 1 } : profile ? { VACUUM: 1 } : {},
        blending: additive ? T.AdditiveBlending : T.NormalBlending,
        premultipliedAlpha: !additive,
        transparent: true,
        depthWrite: false,
        vertexShader: jetVertex,
        fragmentShader: exhaustShader,
      }),
    );
    if (!profile) mesh.name = solidPlume;
    mesh.position.set(x, y, z);
    if (direction) mesh.quaternion.setFromUnitVectors(down, direction);
    const shine = { value: 0 };
    if (!profile || (kerosene && !profile.merged) || profile.flare)
      flameFlare(
        mesh,
        -radius * (profile ? 1.35 : 3),
        profile?.flare ?? launchExposure,
        shine,
        !profile || !!kerosene,
      );
    mesh.boundingSphere = new T.Sphere();
    parent.add(mesh);
    const axis = new T.Vector3(-z, 0, x).normalize();
    return (power, length, expansion, limit = Infinity, cant = 0) => {
      mesh.visible = power > 0.001 && limit > 0.001;
      u.power.value = power;
      if (!mesh.visible) return;
      if ((!profile || kerosene) && (x || z)) mesh.quaternion.setFromAxisAngle(axis, cant);
      u.spread.value = expansion;
      u.reach.value = length * (0.24 + 0.76 * power);
      u.extent.value = Math.min(limit, u.reach.value);
      updateBounds(mesh);
      shine.value = power * Math.min(1, u.extent.value / (radius * 1.5));
    };
  }

  return { jet, heat, setTime, clock };
}
