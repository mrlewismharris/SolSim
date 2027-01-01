import * as T from "three";
import { lunarRelief,basePeriod } from "./lunar-relief.js";
const { smoothstep, lerp, clamp } = T.MathUtils;

// Pack the tangent-space slopes and reflectance into a single mip chain.
// Wrap every octave and ejecta rim so filters never pick up a tile seam.
function soilMap(random) {
  const n = 512,
    mask = n - 1;
  const height = new Float32Array(n * n);
  const at = (x, y) => (x & mask) + n * (y & mask);
  for (let cell = 64; cell >= 1; cell /= 2) {
    const grid = n / cell;
    const noise = Float32Array.from({ length: grid * grid }, random);
    const value = (x, y) => noise[(x % grid) + grid * (y % grid)] - 0.5;
    const strength = cell ** 0.58;
    for (let y = 0; y < n; y++) {
      const j = Math.floor(y / cell),
        b = smoothstep(y / cell - j, 0, 1);
      for (let x = 0; x < n; x++) {
        const i = Math.floor(x / cell),
          a = smoothstep(x / cell - i, 0, 1);
        height[at(x, y)] +=
          strength *
          lerp(
            lerp(value(i, j), value(i + 1, j), a),
            lerp(value(i, j + 1), value(i + 1, j + 1), a),
            b,
          );
      }
    }
  }
  for (let i = 0; i < 4200; i++) {
    const x = random() * n,
      y = random() * n,
      r = 1.1 + random() ** 6 * 12;
    const pit = random() < 0.36;
    for (let j = Math.floor(y - 1.5 * r); j <= y + 1.5 * r; j++)
      for (let k = Math.floor(x - 1.5 * r); k <= x + 1.5 * r; k++) {
        const d = Math.hypot(k - x, j - y) / r;
        if (d > 1.5) continue;
        height[at(k, j)] +=
          r *
          (pit
            ? 0.17 * Math.exp(-26 * (d - 0.92) ** 2) -
              0.49 * Math.max(0, 1 - d * d) ** 2
            : 0.56 * Math.max(0, 1 - d));
      }
  }
  const data = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = at(x, y);
      const a = height[at(x - 1, y)],
        b = height[at(x + 1, y)],
        c = height[at(x, y - 1)],
        d = height[at(x, y + 1)];
      data[4 * k] = 127.5 + 54 * (a - b);
      data[4 * k + 1] = 127.5 + 54 * (c - d);
      data[4 * k + 3] =
        144 +
        6 * height[k] +
        24 * (height[k] - (a + b + c + d) / 4) +
        55 * (random() - 0.5);
      data[4 * k + 2] = 255;
    }
  const texture = new T.DataTexture(new Uint8Array(data.buffer), n, n);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function dustMaterial(map, fade) {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    normalMap: map,
    transparent: !!fade,
  });
  // UV spacing in metres. Rotate layers and their gradients together.
  // Keeping the UVs on the terrain makes the grain stable while zooming.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <map_fragment>",
        `
      #ifdef USE_MAP
        diffuseColor.rgb *= texture2D(map, vMapUv).r;
      #endif
      vec2 p = vNormalMapUv * 240.0;
      mat2 turn = mat2(.8,.6,-.6,.8);
      vec3 s0 = texture2D(normalMap,p/10.7).rga;
      vec3 s1 = texture2D(normalMap,turn*p/2.33+.23).rga;
      vec3 s2 = texture2D(normalMap,p/.463+.61).rga;
      vec3 s3 = texture2D(normalMap,turn*p/.096).rga;
      vec2 impactSlope = vec2(0.);
      vec2 slope = s0.xy + 1.15*s2.xy - 1.075 +
                   (s1.xy + .85*s3.xy - .925)*turn;
      float albedo = dot(vec4(s0.b,s1.b,s2.b,s3.b)-.565,vec4(.68,.95,1.1,.94));
      diffuseColor.rgb *= clamp(.77 + albedo * .83,.23,1.38);
    `,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `
      normal = normalize(tbn * vec3(impactSlope + slope * mix(.245,.075,smoothstep(3.,22.,length(vViewPosition))),1.));
    `,
      );
    if (fade) {
      shader.uniforms.impactMap = { value: lunarRelief().texture };
      shader.uniforms.impactPeriod = { value: basePeriod };
      shader.uniforms.siteFade = { value: fade };
      shader.fragmentShader = `
        uniform sampler2D impactMap;
        uniform float impactPeriod;
        uniform vec2 siteFade;
      ` + shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 q = (p - 120.) * vec2(1.,-1.) / impactPeriod;
        vec3 region = texture2D(impactMap,q*64.+vec2(.31,.58)).rgb;
        vec3 field = texture2D(impactMap,q*512.+vec2(.76,.19)).rgb;
        vec3 small = texture2D(impactMap,q*4096.+vec2(.16,.43)).rgb;
        float metres = length(p-120.);
        vec3 pits = .52 * (region-.502)*smoothstep(300.,1100.,metres)
                  + .69 * (field-.502)*smoothstep(75.,220.,metres)
                  + .78 * (small-.502)*smoothstep(20.,90.,metres);
        diffuseColor.rgb *= clamp(1. + 1.1*pits.b,.43,1.42);
        impactSlope = vec2(.8,-.8)*pits.rg;
        `,
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
          // Keep the footprint inside the mesh boundary from every angle.
          float siteDistance = length((vNormalMapUv - .5) * 240.);
          diffuseColor.a *= (1. - smoothstep(siteFade.x, siteFade.y, siteDistance))
                          * (1. - smoothstep(1050., 3800., length(vViewPosition)));
          if (diffuseColor.a < .001) discard;
          #include <opaque_fragment>
        `,
      );
    }
  };
  return material;
}

// Split and squash the parent stone with several fracture planes. Compute
// displacements from the unit direction so shared edges stay watertight.
function fragment(random, detail) {
  const stone = new T.IcosahedronGeometry(1, detail);
  const points = stone.attributes.position;
  const cuts = Array.from({ length: 6 }, () => ({
    normal: new T.Vector3(
      random() - 0.5,
      random() - 0.5,
      random() - 0.5,
    ).normalize(),
    limit: 0.51 + 0.45 * random(),
  }));
  const v = new T.Vector3(),
    colors = [];
  const phase = random() * 32;
  for (let i = 0; i < points.count; i++) {
    v.fromBufferAttribute(points, i);
    for (const cut of cuts)
      v.addScaledVector(
        cut.normal,
        -Math.max(0, v.dot(cut.normal) - cut.limit),
      );
    const grain =
      Math.sin(phase + v.x * 17 + v.y * 29) * Math.sin(v.z * 22 + v.x * 7);
    v.multiplyScalar(1 + 0.102 * grain);
    points.setXYZ(i, v.x, v.y, v.z);
    const c = clamp(0.68 + 0.3 * v.y + 0.15 * grain, 0.25, 1.1);
    colors.push(c, c * 0.985, c * 0.954);
  }
  stone.computeVertexNormals();
  stone.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return stone;
}

// Bake the soft contacts into the soil. Flat decals sliced through crater
// slopes and fought the terrain for depth as the camera pulled away.
function stoneContacts() {
  const n = 2048, span = 120; // All stones lie within 57 m of the origin.
  const pixels = new Uint8Array(n * n).fill(255);
  const map = new T.DataTexture(pixels, n, n, T.RedFormat);
  map.repeat.setScalar(240 / span);
  map.offset.setScalar((1 - map.repeat.x) / 2);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  function stamp(x, z, size) {
    const u = (0.5 + x / span) * n - 0.5;
    const v = (0.5 - z / span) * n - 0.5;
    const radius = 1.7 * size * n / span;
    // Spread sub-texel pebbles over one texel, preserving total darkness.
    const r = Math.max(1, radius);
    const strength = 0.44 * (radius / r) ** 2;
    for (let j = Math.ceil(v - r); j <= v + r; j++)
      for (let i = Math.ceil(u - r); i <= u + r; i++) {
        const d = ((i - u) ** 2 + (j - v) ** 2) / (r * r);
        pixels[j * n + i] *= 1 - strength * (1 - smoothstep(d, 0.09, 1));
      }
  }
  return { map, stamp };
}

function scatter(parent, random, heightAt, map, site) {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    normalMap: map,
    normalScale: new T.Vector2(0.29, 0.29),
  });
  // Mineral variation stays readable on faces facing away from the sun.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "diffuseColor.rgb *= .32 + 1.2 * texture2D(normalMap,vNormalMapUv).a;",
    );
  };
  const shapeCount = 15,
    largeShapes = 8,
    largeCount = 205,
    chipCount = 950;
  const contact = stoneContacts();
  const rock = new T.Object3D(),
    color = new T.Color();
  // Keep pebbles concentrated around the traverses, with clear wheel paths.
  for (let shape = 0; shape < shapeCount; shape++) {
    const fine = shape >= largeShapes;
    const total = fine ? chipCount : largeCount;
    const stones = new T.InstancedMesh(
      fragment(random, fine ? 0 : 3),
      material,
      total,
    );
    // Use fewer facets for smaller stones without switching meshes when zooming.
    const chips = fine
      ? stones
      : new T.InstancedMesh(fragment(random, 1), material, total);
    stones.count = chips.count = 0;
    const aspect = 0.48 + random() * 0.48;
    const thickness = 0.37 + random() * 0.57;
    for (let i = 0; i < total; i++) {
      let x = random() * 42 - 21,
        z = random() * 68 - 16;
      if (!site.roverRoutes) {
        // Spread chips around the EVA area and boulders across the approach.
        const radius = (fine ? 13 : 57) * Math.sqrt(random());
        const angle = random() * Math.PI * 2;
        x = radius * Math.cos(angle);
        z = radius * Math.sin(angle);
      } else if (fine || i % 5 === 0) {
        if (i % 3 === 0) {
          x = random() * 10;
          z = (random() - 0.5) * 4;
        } else {
          x = (random() - 0.5) * 6;
          z = random() * 44;
        }
      }
      const path = site.roverRoutes
        ? site.roverRoutes(x, z)
        : site.trail?.clearance(x, z) ?? Infinity;
      const clearance = Math.min(path, Math.hypot(x, z) - site.clearRadius);
      const radius = fine
        ? 0.003 + 0.025 * random() ** 4
        : 0.032 + 0.31 * random() ** 4;
      const size = lerp(
        Math.min(radius, site.roverRoutes ? 0.004 : 0.014),
        radius,
        smoothstep(clearance, 0, radius + 0.23),
      );
      const y = heightAt(x, z);
      contact.stamp(x, z, size);
      rock.position.set(x, y + size * thickness * 0.03, z);
      rock.scale.set(size, size * thickness, size * aspect);
      rock.rotation.set(
        (random() - 0.5) * 0.65,
        random() * Math.PI * 2,
        (random() - 0.5) * 0.65,
      );
      rock.updateMatrix();
      const batch = size < 0.085 ? chips : stones;
      batch.setMatrixAt(batch.count, rock.matrix);
      const c = 0.17 + random() * 0.23;
      batch.setColorAt(batch.count++, color.setRGB(c, c * 0.98, c * 0.96));
    }
    for (const batch of new Set([stones, chips])) {
      batch.castShadow = batch.receiveShadow = true;
      parent.add(batch);
    }
  }
  return contact.map;
}

// Metres in the landing frame, with Y up. Sites use independent deterministic
// layouts so the same landmarks survive reverse playback and event jumps.
export function regolith(parent, site) {
  let seed = site.seed;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { floor, stride, step } = site.floor
    ? site.floor(random)
    : roverFloor(random, site);
  const points = floor.attributes.position;
  const map = soilMap(random);
  const fade = site.floor ? new T.Vector2(1550, 4050) : new T.Vector2(500, 1150);
  const ground = new T.Mesh(floor, dustMaterial(map, fade));
  // Draw the blended ground before contact shadows, dust and engine gas.
  ground.renderOrder = -2;
  ground.receiveShadow = true;
  ground.userData.receiverOnly = true;
  ground.userData.pickSurface = true;
  parent.add(ground);
  // PlaneGeometry splits each cell between its lower left and upper right
  // corners. Use those same triangles for the embedded base of each stone.
  function heightAt(x, z) {
    const u = x / step + (stride - 1) / 2,
      w = z / step + (stride - 1) / 2;
    const j = Math.floor(u) + stride * Math.floor(w),
      a = u % 1,
      b = w % 1;
    const y = (k) => points.getY(j + k);
    return a + b < 1
      ? y(0) * (1 - a - b) + y(1) * a + y(stride) * b
      : y(stride + 1) * (a + b - 1) + y(1) * (1 - b) + y(stride) * (1 - a);
  }
  if (site.trail) ground.material.map = site.trail.map;
  site.onTerrain?.(heightAt, floor, ground);
  const rocks = new T.Group();
  parent.add(rocks);
  ground.material.aoMap = scatter(rocks, random, heightAt, map, site);
  return rocks;
}

function roverFloor(random, site) {
  const segments = 256,
    stride = segments + 1,
    step = 240 / segments;
  const floor = new T.PlaneGeometry(240, 240, segments, segments).rotateX(
    -Math.PI / 2,
  );
  const points = floor.attributes.position,
    colors = [];
  const craters = Array.from({ length: 82 }, () => [
    random() * 210 - 105,
    random() * 210 - 105,
    random() * 7 + 1,
  ]);
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i),
      radius = Math.hypot(x, z);
    // Keep the landing pad and swept wheel paths level. Leave a cell
    // diagonal around each path so its triangles stay under the treads.
    const clearance = radius < 48 ? site.roverRoutes(x, z) : Infinity;
    const apron = smoothstep(radius, 3, 12) * smoothstep(clearance, 1.4, 4);
    const ridge = smoothstep(radius, 48, 112);
    let h =
      0.25 * Math.sin(x * 0.33) + 0.38 * Math.cos(z * 0.21) + random() * 0.18;
    for (const [cx, cz, r] of craters) {
      const d = ((x - cx) ** 2 + (z - cz) ** 2) / (r * r);
      if (d < 2)
        h +=
          r *
          (0.068 * Math.exp(-17 * (d - 1) ** 2) - 0.23 * Math.max(0, 1 - d));
    }
    h =
      h * apron +
      ridge *
        site.relief *
        (4 +
          1.42 * Math.sin(x * 0.13 + z * 0.036) +
          1.21 * Math.sin(z * 0.18) +
          0.52 * Math.sin(0.42 * x + 0.28 * z) +
          random() * 0.29);
    // Stretch only the outer cells towards the horizon. The central grid
    // stays uniform for heightAt and the UVs retain their metre scale.
    // Fade out metre-scale relief before stretching the outer cells.
    // Otherwise a single crater rim becomes a long ridge from above.
    const extent = Math.max(Math.abs(x), Math.abs(z));
    h = lerp(h, 4 * site.relief, smoothstep(extent, 75, 96));
    const edge = Math.max(0, extent - 96);
    const scale = 1 + 9 * (edge / 24) ** 3;
    if (edge > 0) {
      const distance = radius * scale;
      const bearing = Math.atan2(z, x);
      const horizon =
        site.relief * distance *
        (0.014 + 0.004 * Math.sin(13 * bearing) + 0.002 * Math.cos(43 * bearing));
      h += smoothstep(distance, 145, 580) * horizon;
      h -= distance ** 2 / (2 * 1737400);
      floor.attributes.uv.setXY(i, 0.5 + x * scale / 240, 0.5 - z * scale / 240);
    }
    points.setXYZ(i, x * scale, h - 0.001, z * scale);
    const c = 0.237 + 0.083 * random();
    colors.push(c, c * 0.98, c * 0.95);
  }
  floor.computeVertexNormals();
  floor.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return { floor, stride, step };
}
