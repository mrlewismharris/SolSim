import * as T from "three";

const smooth = T.MathUtils.smoothstep;

// A small seamless volume shared by the hot gas, steam and vapour.
export function launchNoise() {
  const data = new Uint8Array(4 * 32 ** 3);
  let seed = 506;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const map = new T.Data3DTexture(data, 32, 32, 32);
  map.wrapS = map.wrapT = map.wrapR = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// Two depth-sorted draws let transparent exhaust sit inside the cloud.
// The source point is in world space. Parcel positions are local to the pad.
export function launchClouds(count, turbulence, smokeShader, trenchDepth, extra = {}) {
  const geometry = new T.InstancedBufferGeometry().copy(
    new T.PlaneGeometry(2, 2),
  );
  const centres = new T.InstancedBufferAttribute(
    new Float32Array(count * 4),
    4,
  );
  const params = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  geometry.setAttribute("centre", centres);
  geometry.setAttribute("parameters", params);
  const sunlight = { value: new T.Vector3() };
  const engine = { value: new T.Vector4() };
  const cloud = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      // Pad steam and the booster trail use different clearance planes.
      // Share their program so liftoff doesn't compile another shader.
      uniforms: { turbulence, sunlight, engine, trenchDepth: { value: trenchDepth }, ...extra },
      vertexShader: `
    attribute vec4 centre, parameters;
    varying vec2 st;
    varying vec4 puff;
    varying float clearance;
    varying vec3 fromJet;
    uniform vec4 engine;
    uniform float trenchDepth;
    void main() {
      vec4 eye = modelViewMatrix*vec4(centre.xyz,1.);
      vec2 offset = position.xy*centre.w;
      eye.xy += offset;
      fromJet = eye.xyz - engine.xyz + 12. * modelViewMatrix[1].xyz;
      clearance = (centre.y + trenchDepth + dot(modelViewMatrix[1].xy,offset))/centre.w;
      st = position.xy;
      puff = parameters;
      gl_Position = projectionMatrix*eye;
    }`,
      fragmentShader: smokeShader,
    }),
  );
  cloud.frustumCulled = false;
  // Transparent jets don't write depth. Draw smoke behind the engine
  // plane first so distant steam can't mask a nozzle in a tower close-up.
  const rear = cloud.clone();
  rear.geometry = geometry.clone();
  rear.renderOrder = -1;
  cloud.renderOrder = 1;
  const layers = [rear, cloud];
  const nozzle = new T.Vector3();
  const parcels = Array.from({ length: count }, () => ({ p: new T.Vector3() }));
  const view = new T.Matrix4();
  let used = 0;
  function puff(x, y, z, r, phase, opacity, heat, steam) {
    if (opacity < 0.002) return;
    const item = parcels[used++];
    item.p.set(x, y, z);
    item.depth = item.p.dot(viewDepth);
    Object.assign(item, { r, phase, opacity, heat, steam });
  }
  const viewDepth = new T.Vector3();
  function begin(site, camera, sun, source, power, visible) {
    if (!cloud.parent) site.add(rear, cloud);
    rear.visible = cloud.visible = visible;
    if (!visible) return false;
    site.updateWorldMatrix(true, false);
    view.multiplyMatrices(camera.matrixWorldInverse, site.matrixWorld);
    viewDepth.set(view.elements[2], view.elements[6], view.elements[10]);
    nozzle.copy(source).applyMatrix4(camera.matrixWorldInverse);
    engine.value.set(nozzle.x, nozzle.y, nozzle.z, power);
    sunlight.value.copy(sun).transformDirection(camera.matrixWorldInverse);
    used = 0;
    return true;
  }
  function draw(camera) {
    const engineDepth = nozzle.z - view.elements[14];
    const sorted = parcels.slice(0, used).sort((a, b) => a.depth - b.depth);
    for (const layer of layers) {
      const { centre, parameters } = layer.geometry.attributes;
      let n = 0;
      for (const { p, r, depth, phase, opacity, heat, steam } of sorted) {
        // Cross-fade straddling parcels as the rocket or camera moves.
        const front = smooth(depth - engineDepth, -r, r);
        // Ease out close parcels before the near plane clips the entire
        // billboard on a fly-through or at the tower camera.
        const near = -view.elements[14] - depth - camera.near;
        const alpha =
          opacity *
          smooth(near, 0, r * 0.4) *
          (layer === rear ? 1 - front : front);
        if (alpha < 0.002) continue;
        centre.setXYZW(n, p.x, p.y, p.z, r);
        parameters.setXYZW(n++, phase, alpha, heat, steam);
      }
      layer.geometry.instanceCount = n;
      centre.needsUpdate = parameters.needsUpdate = true;
    }
  }
  return { begin, puff, draw };
}
