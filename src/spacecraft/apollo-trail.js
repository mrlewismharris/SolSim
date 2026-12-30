import * as T from "three";

// Surface metres west and north of Eagle. The texture runs southwards
// like the regolith UVs, with about 16 texels along each lunar overshoe.
const xMin = -61, zMax = 20, spanX = 84, spanZ = 50;
const density = 48, width = spanX * density, height = spanZ * density;
const radius = Math.ceil(.22 * density);
const patchArea = (2 * radius + 1) ** 2;
const smooth = T.MathUtils.smoothstep;

// Approximate the rounded toe, narrower heel and transverse ribs visible
// in Aldrin's AS11-40-5878. Fade the scuffed soil beyond the sole.
function impression(side, forward) {
  if (Math.abs(side) >= .122 || Math.abs(forward) >= .208) return 0;
  const heel = smooth(-forward, 0, .1);
  const x = Math.max(0, Math.abs(side) - .035 + .011 * heel);
  const z = Math.max(0, Math.abs(forward) - .121);
  const edge = Math.sqrt(x * x + z * z) - .047;
  const scuff = 1 - smooth(edge, 0, .04);
  const sole = 1 - smooth(edge, -.012, .012);
  const ribs = Math.cos(2 * Math.PI * forward / .048);
  return Math.round(19 * scuff + sole * (69 + 33 * ribs));
}

export function createTrail(contacts) {
  const pixels = new Uint8Array(width * height).fill(255);
  const map = new T.DataTexture(pixels, width, height, T.RedFormat);
  map.repeat.set(240 / spanX, 240 / spanZ);
  map.offset.set((-120 - xMin) / spanX, (zMax - 120) / spanZ);
  map.updateMatrix();
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;

  // Scatter tests the entire route once, regardless of the replay time.
  // A one-cell neighbourhood covers the 22 cm sole margin plus a metre.
  const bins = new Map();
  const cell = x => Math.floor(x / 1.25);
  for (const step of contacts) {
    const key = cell(step.x) + 256 * cell(step.z);
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key).push(step);
  }
  function clearance(x, z) {
    const key = cell(x) + 256 * cell(z);
    let nearest = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const steps = bins.get(key + i + 256 * j);
      if (steps) for (const step of steps)
        nearest = Math.min(nearest, (step.x - x) ** 2 + (step.z - z) ** 2);
    }
    return Math.sqrt(nearest) - .22;
  }

  // Cache the small patch beneath each boot on its first contact. Replay
  // just copies bytes, preserving older prints when undoing crossed paths.
  const before = new Uint8Array(contacts.length * patchArea);
  const after = new Uint8Array(before.length);
  let cached = 0;
  function stamp(index, patch) {
    const { x, z, yaw } = contacts[index];
    const u = (x - xMin) * density - .5, v = (zMax - z) * density - .5;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const left = Math.round(u) - radius, top = Math.round(v) - radius;
    let k = index * patchArea;
    const paint = index === cached;
    if (paint) cached++;
    let changed = false;
    // Leave a white border so clamp-to-edge cannot extend a print.
    for (let row = Math.max(1, top); row <= Math.min(height - 2, top + 2 * radius); row++) {
      for (let col = Math.max(1, left); col <= Math.min(width - 2, left + 2 * radius); col++) {
        const i = row * width + col, old = pixels[i];
        if (paint) {
          before[k] = old;
          const dx = (col - u) / density, dz = (v - row) / density;
          const depth = impression(dx * c - dz * s, dx * s + dz * c);
          const light = old / 255;
          after[k] = Math.max(95, old - depth * light * light * light);
        }
        pixels[i] = patch[k++];
        if (pixels[i] !== old) changed = true;
      }
    }
    return changed;
  }
  let count = 0;
  function update(t) {
    let changed = false;
    while (count && contacts[count - 1].t > t) changed = stamp(--count, before) || changed;
    while (count < contacts.length && contacts[count].t <= t) changed = stamp(count++, after) || changed;
    if (changed) map.needsUpdate = true;
    return count;
  }
  return { map, update, clearance };
}

// A scuff throws a short fan of grains, with no suspended haze in vacuum.
// Keep only the most recent landings. All velocities are deterministic, so
// the same arcs appear during forward, reverse and single-frame playback.
export function bootDust(surface, contacts, heightAt) {
  const grains = 64, recent = 6;
  const points = new T.BufferGeometry();
  const position = new T.Float32BufferAttribute(grains * recent * 3, 3);
  const opacity = new T.Float32BufferAttribute(grains * recent, 1);
  points.setAttribute("position", position.setUsage(T.DynamicDrawUsage));
  points.setAttribute("opacity", opacity.setUsage(T.DynamicDrawUsage));
  const spray = new T.Points(points, new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float opacity;
      varying float alpha;
      void main(){
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        float size = 8. * projectionMatrix[1][1] / max(.1, gl_Position.w);
        gl_PointSize = clamp(size, 1., 16.);
        alpha = opacity * smoothstep(.5, 2., size);
      }`,
    fragmentShader: `
      varying float alpha;
      void main() {
        vec2 p = gl_PointCoord * 2. - 1.;
        gl_FragColor = vec4(.38, .35, .31, alpha * (1. - smoothstep(0., 1., dot(p,p))));
      }`,
  }));
  spray.frustumCulled = false;
  spray.visible = false;
  surface.add(spray);
  return (t, count) => {
    let n = 0;
    for (let i = count - 1; i >= Math.max(0, count - recent); i--) {
      const step = contacts[i], age = t - step.t;
      if (age > .82) break;
      if (!step.kick) continue;
      const y = heightAt(step.x, step.z);
      for (let j = 0; j < grains; j++) {
        const angle = step.yaw + .44 * Math.sin(17 * j + i);
        const speed = step.kick * (.35 + .94 * ((j * .618) % 1));
        const up = step.kick * (.19 + .47 * ((j * .373) % 1));
        const h = age * (up - .81 * age);
        if (h < 0) continue;
        const along = .14 + speed * age;
        const x = step.x + Math.sin(angle) * along;
        const z = step.z + Math.cos(angle) * along;
        // Fade each arc as it meets a slope, even above the original footprint.
        const clearance = Math.min(h, y + h - heightAt(x, z));
        if (clearance <= 0) continue;
        position.setXYZ(n, x, y + h, z);
        opacity.setX(n++, .19 * smooth(clearance, 0, .04));
      }
    }
    spray.visible = n > 0;
    if (!spray.visible) return;
    points.setDrawRange(0, n);
    position.needsUpdate = opacity.needsUpdate = true;
  };
}
