import * as T from "three";

// Combine adjacent bells into one optical source. Only drawn, firing
// engines contribute. The shader checks how much light reaches the lens.
const centre = new T.Vector3();
const point = new T.Vector3();
let peak = 0, launchPower = 0;
export function flameFlare(mesh, y, gain, power, launch = false) {
  mesh.onBeforeRender = (renderer, scene, camera) => {
    point.set(0, y, 0).applyMatrix4(mesh.matrixWorld).project(camera);
    const edge = Math.max(Math.abs(point.x), Math.abs(point.y));
    if (Math.abs(point.z) > 1 || edge >= 1) return;
    const weight =
      gain * (power?.value ?? 1) * (1 - T.MathUtils.smoothstep(edge, 0.92, 1));
    centre.x += point.x * weight;
    centre.y += point.y * weight;
    centre.z += weight;
    peak = Math.max(peak, weight);
    if (launch) launchPower = Math.max(launchPower, weight);
  };
}

export function resolveEmitter(emitter) {
  const launch = launchPower;
  emitter.set(0, 0, 0);
  if (centre.z > 0) {
    emitter.set(centre.x / centre.z, centre.y / centre.z, peak);
    centre.set(0, 0, 0);
    peak = launchPower = 0;
  }
  return launch;
}
