import * as T from "three";

// A low-resolution, linear radiance field for the varnish, camera glass
// and exposed metal. The roughness-dependent convolution is done once by
// Three. Use separate sand and sky hemispheres, with a broad bright patch
// towards the sun. The actual direct light follows the ephemeris.
function winterLight() {
  const width = 256, height = 128;
  const data = new Uint16Array(width*height*4);
  const half = T.DataUtils.toHalfFloat;
  for (let y = 0; y < height; y++) {
    const altitude = Math.PI*((y+.5)/height-.5);
    const up = Math.sin(altitude), side = Math.cos(altitude);
    const sky = T.MathUtils.smoothstep(up, -.035, .035);
    const blue = 1-Math.exp(-5*Math.max(0,up));
    for (let x = 0; x < width; x++) {
      const azimuth = 2*Math.PI*((x+.5)/width-.5);
      const mu = Math.max(0,.8660254*side*Math.cos(azimuth)+.5*up);
      const glow = 3.6*mu**38 + .32*mu**5;
      const ground = (.42+.08*up) * (1-.65*Math.exp(-(((up+.045)/.055)**2)));
      const i = (x+width*y)*4;
      data[i]   = half((1-sky)*ground + sky*(.89-.54*blue) + glow);
      data[i+1] = half((1-sky)*ground*.84 + sky*(.89-.36*blue) + glow*.92);
      data[i+2] = half((1-sky)*ground*.64 + sky*(.88-.11*blue) + glow*.79);
      data[i+3] = half(1);
    }
  }
  const map = new T.DataTexture(data,width,height,T.RGBAFormat,T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function fieldLight(scene) {
  scene.environment = winterLight();
  scene.environmentIntensity = .51;
  const fill = new T.HemisphereLight(0xd4e7ff,0xffdfb6,.56);
  const sun = new T.DirectionalLight(0xfff2dd, 2.78);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{ left:-12, right:12, top:12, bottom:-12, near:4, far:54 });
  sun.shadow.camera.updateProjectionMatrix();
  // The shadow texel is 11.7 mm across. A wide filter brought the back of
  // the fabric through its lit surface when the sun was low over the field.
  sun.shadow.bias = -.00018;
  sun.shadow.normalBias = .011;
  sun.shadow.radius = 1.15;
  scene.add(sun, sun.target, fill);
  return sun;
}
