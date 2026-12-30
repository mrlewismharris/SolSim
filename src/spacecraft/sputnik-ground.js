import * as T from "three";
import { sputnik1 } from "./sputnik-events.mjs";

// Altitude in metres, shared by the local scene and the terrain pass.
export function steppeVisibility(height) {
  return 1 - T.MathUtils.smoothstep(height, 3000, 7500);
}

// The relief mesh uses a 10 m Sentinel-2 tile within the wider mosaic
// used in the Earth pass. See docs/sputnik-site.md for coverage.
let image;
export function steppeMap() {
  if (!image) {
    image = new T.TextureLoader().load("/sputnik/site/steppe.webp");
    image.colorSpace = T.SRGBColorSpace;
    image.anisotropy = 8;
  }
  return image;
}

// Overlay the August 1957 U-2 frame. In the film
// image east points up, the rail approaches from below. Use the rail axis,
// launcher centre and flame duct to align and scale the otherwise untied
// photograph. Crossfade to the orbital image on the outskirts.
function groundMaterial(grit, daylight) {
  const material = new T.MeshBasicMaterial({
    map: steppeMap(),
    transparent: true,
    // The opaque centre must hide the excavated walls and smoke on
    // the far side. Discard the invisible fringe beyond the radial fade.
    depthWrite: true,
    alphaTest: 0.002,
    fog: false,
  });
  const film = new T.TextureLoader().load("/sputnik/site/tyuratam-1957.gif");
  film.anisotropy = 8;
  if (daylight) material.defines = { DAYLIGHT_SITE: 1 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tyuratam = { value: film };
    shader.uniforms.grit = { value: grit };
    // A grazing light from the pad picks out changes of slope. Interpolate
    // one scalar per vertex so the effect costs no extra texture samples.
    const varying = "varying float slopeLight;\nvarying vec3 sightline;\nvarying vec2 metres;\n";
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      vec2 towardPad = -position.xz / max(1., length(position.xz));
      metres = position.xz * vec2(1., -1.);
      sightline = (cameraPosition - modelMatrix[3].xyz) * mat3(modelMatrix) - position;
      slopeLight = clamp(1. + 4. * dot(normal.xz, towardPad), .65, 1.35);`,
      );
    shader.fragmentShader =
      varying +
      "uniform sampler2D tyuratam, grit;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `// Do not inherit the empty texture's alpha during image decode.
      vec4 orbital = texture2D(map,vMapUv);
      float r = length(metres);
      vec2 pixel = vec2(381.,249.) + vec2(-.91, .91) * metres.yx;
      vec4 aerial = texture2D(tyuratam,pixel/vec2(675.,579.));
      vec3 ground = mix(vec3(.28,.21,.14), orbital.rgb, orbital.a);
      // Preserve some bounce light in the deep shadows on the film.
      // The sand and track ballast add sub-metre detail close to the pad.
      vec3 historical = vec3(.81,.6,.4) * (.085 + pow(aerial.r, 1.65));
      vec3 surface = mix(ground, historical, aerial.a * (1. - smoothstep(175.,255.,r)));
      float grain = texture2D(grit,metres / 9.).r + texture2D(grit,metres.yx / 35.).r;
      surface *= mix(.56 + grain * .65, 1., smoothstep(200.,640.,r));
      vec3 exposure = mix(vec3(.033,.046,.078),vec3(.005,.012,.032),smoothstep(60.,680.,r));
      exposure += vec3(.047,.038,.026) * (1. - smoothstep(18.,74.,r));
      // Approach the orbital tile's night exposure during ascent.
      float high = smoothstep(240.,1750.,abs(sightline.y));
      exposure = mix(exposure, vec3(.025,.05,.111), high * smoothstep(170.,360.,r));
      // Suppress elongated texels at grazing angles, retaining contrast
      // beneath the rocket. Distance is measured from the pad even for
      // the remote tracking lens on the other side of the steppe.
      float grazing = 1. - smoothstep(.025,.2,abs(normalize(sightline).y));
      float haze = smoothstep(205.,1800.,r) * grazing;
      #ifdef DAYLIGHT_SITE
        // Match the Earth shader's morning exposure on the Sentinel mosaic.
        vec3 sunlit = mix(vec3(.86,.94,1.), vec3(.88,1.04,1.2),high);
        // Balance the dark film shadows and the brighter modern steppe.
        // Return to unmodified tile values as the local relief fades.
        vec3 soil = surface * slopeLight;
        vec3 balanced = soil / (1. + .7 * max(soil.r, max(soil.g, soil.b)));
        balanced += vec3(.048,.035,.022) * (1. - smoothstep(135.,450.,r));
        soil = mix(balanced, soil, smoothstep(3000.,7500.,abs(sightline.y)));
        diffuseColor.rgb = mix(sunlit * soil, vec3(.49,.62,.75), haze);
      #else
        diffuseColor.rgb = mix(exposure * surface * slopeLight,vec3(.008,.015,.038),haze);
      #endif
      // From the ground the distant edge meets the sky. Keep the haze
      // opaque there so the darker orbital tile cannot form a stripe.
      diffuseColor.a *= 1. - (1. - grazing) * smoothstep(9000.,13800.,r);`,
      );
  };
  return material;
}

// The central 7 km span keeps a sample every 31.25 m. A cubic expansion
// distributes the last 15 cells on either side out to the 14 km boundary.
// The whole grid still fits a 16-bit index buffer.
const width = 28000;
// The bundled raster and DEM are centred on the original rounded site
// coordinates. Register the launch ring to the more precise GCAT point
// while keeping both datasets in their original geographic locations.
const u0 = 0.5 + (sputnik1.lon - 63.3422) / 0.3614;
const v0 = 0.5 + (sputnik1.lat - 45.92) / 0.252;
const radius = 127;
const row = 2 * radius + 1;
function coordinate(i) {
  const d = Math.abs(i);
  const u = Math.max(0, d - 112) / 15;
  return 31.25 * i + Math.sign(i) * (width / 2 - 31.25 * radius) * u ** 3;
}

function groundGeometry() {
  const axis = Array.from({ length: row }, (_, i) => coordinate(i - radius));
  const geom = new T.BufferGeometry();
  const position = new T.BufferAttribute(new Float32Array(3 * row ** 2), 3);
  const normal = new T.BufferAttribute(new Float32Array(3 * row ** 2), 3);
  const uv = new T.BufferAttribute(new Float32Array(2 * row ** 2), 2);
  // Leave a 500 m square for the separate mesh with the exact pit cutout.
  const indices = new Uint16Array(6 * ((row - 1) ** 2 - 16 ** 2));
  let n = 0;
  for (let j = 0; j < row; j++) {
    for (let i = 0; i < row; i++) {
      const k = i + j * row,
        x = axis[i],
        z = axis[j];
      position.setXYZ(k, x, 0, z);
      normal.setXYZ(k, 0, 1, 0);
      uv.setXY(k, u0 + x / width, v0 - z / width);
      if (i === row - 1 || j === row - 1 || (x >= -250 && x < 250 && z >= -250 && z < 250)) continue;
      indices[n++] = k;
      indices[n++] = k + row;
      indices[n++] = k + 1;
      indices[n++] = k + 1;
      indices[n++] = k + row;
      indices[n++] = k + row + 1;
    }
  }
  geom.setIndex(new T.BufferAttribute(indices, 1));
  geom.setAttribute("position", position);
  geom.setAttribute("normal", normal);
  geom.setAttribute("uv", uv);
  return geom;
}

export function steppe(parent, apron, levelY, grit, daylight = false) {
  const geom = groundGeometry();
  const { position } = geom.attributes;
  const land = new T.Mesh(geom, groundMaterial(grit, daylight));
  function patch(shape) {
    const near = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2);
    const { uv } = near.attributes;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, u0 + uv.getX(i) / width, v0 + uv.getY(i) / width);
    }
    const mesh = new T.Mesh(near, land.material);
    mesh.renderOrder = -5;
    land.add(mesh);
    return mesh;
  }
  const yard = patch(apron);
  // Fade in the complete aerial image over the buildings and excavation.
  // Bias depth along the eye ray so its footprint stays registered with
  // the yard. At 1.5 km the gap clears every mast but stays behind the R-7.
  const infill = patch(new T.Shape(apron.getPoints()));
  infill.material = land.material.clone();
  // MeshBasicMaterial.clone() drops custom defines. The aerial infill
  // must use the same exposure as the surrounding relief.
  if (daylight) infill.material.defines = land.material.defines;
  infill.material.depthWrite = false;
  infill.material.onBeforeCompile = shader => {
    land.material.onBeforeCompile(shader);
    shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", `
      #include <project_vertex>
      gl_Position = projectionMatrix * vec4(.92 * mvPosition.xyz, 1.);`);
  };
  infill.renderOrder = -2;
  infill.visible = false;
  infill.raycast = () => {}; // Never intercept an inspection inside the pit.
  land.position.y = levelY;
  land.renderOrder = -5;
  parent.add(land);

  // North-to-south grid of absolute heights in quarter-metres above 79 m.
  // Fall back to the level textured mesh if relief data is unavailable.
  new T.FileLoader().setResponseType("arraybuffer").load("/sputnik/site/relief.bin", (data) => {
    const heights = new Uint8Array(data);
    if (heights.length !== position.count) return;
    // Use the rail approach as local datum. At the origin the DEM
    // averages the launch table with the adjacent flame trench.
    const approach = 114;
    // Bilinear registration also works across the variable spacing of
    // the outer DEM. Calculate each column and row's weights just once.
    const weights = (offset) => {
      let i = 0;
      return Array.from({ length: row }, (_, k) => {
        const x = coordinate(k - radius) + offset;
        while (i < row - 2 && coordinate(i + 1 - radius) < x) i++;
        const t = T.MathUtils.inverseLerp(coordinate(i - radius), coordinate(i + 1 - radius), x);
        return [i, T.MathUtils.clamp(t, 0, 1)];
      });
    };
    const east = weights((u0 - 0.5) * width),
      south = weights((0.5 - v0) * width);
    for (let k = 0; k < position.count; k++) {
      const r = Math.hypot(position.getX(k), position.getZ(k));
      const [i, tx] = east[k % row],
        [j, tz] = south[Math.floor(k / row)];
      const a = i + j * row;
      const top = T.MathUtils.lerp(heights[a], heights[a + 1], tx);
      const bottom = T.MathUtils.lerp(heights[a + row], heights[a + row + 1], tx);
      const relief = T.MathUtils.lerp(top, bottom, tz) / 4 + 79 - approach - (r * r) / (2 * 6371000);
      position.setY(k, relief * T.MathUtils.smoothstep(r, 360, 520));
    }
    position.needsUpdate = true;
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
  });
  return { land, yard, infill };
}
