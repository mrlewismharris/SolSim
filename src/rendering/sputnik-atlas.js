import aral from "../../data/aral-1950s.json" with { type: "json" };

// Approximate the three largest islands missing from the small-scale
// shoreline. These are geographic sketches, not surveyed coastlines.
const islands = [
  // Kokaral, Barsa-Kelmes and Vozrozhdeniya
  [[60.12,46.20], [60.29,46.19], [60.52,46.21], [60.73,46.27], [60.74,46.18],
    [60.61,46.14], [60.50,46.18], [60.32,46.16], [60.13,46.17]],
  [[59.74,45.66], [59.84,45.65], [59.99,45.69], [60.08,45.67],
    [59.99,45.64], [59.88,45.58], [59.73,45.57]],
  [[59.14,45.16], [59.21,45.12], [59.28,45.19], [59.28,45.08],
    [59.36,45.14], [59.32,45.03], [59.21,45.06], [59.11,45.06]],
];

// The small track maps use simplified coasts at a few pixels per lake.
export const aralSea = { type: "Polygon", coordinates: [aral] };

// Both the Earth and the PS-1 mirror use the same shoreline and water
// tint. Global texture coordinates start at 180° W, 90° S.
export const aralShader = /* glsl */ `
vec4 historicAral(sampler2D atlas, vec2 st) {
  vec2 ll=(st-.5)*vec2(360.,180.);
  vec2 aral=(ll-vec2(58.,43.))*.25;
  float edge=max(abs(aral.x-.5),abs(aral.y-.5));
  // Compute gradients outside the branch. Fade in the empty border so
  // adjacent mip levels cannot imprint the rectangular atlas boundary.
  vec2 tc=aral*vec2(512./2304.,512./2816.);
  vec2 dx=dFdx(tc),dy=dFdy(tc);
  if(edge>=.5) return vec4(0.);
  float lake=textureGrad(atlas,tc,dx,dy).r*(1.-smoothstep(.47,.495,edge));
  float shelf=smoothstep(.14,.79,aral.x+.05*sin(17.*aral.y));
  return vec4(mix(vec3(.065,.17,.29),vec3(.078,.27,.34),shelf),lake);
}
`;

// One WebGL sampler serves the launch corridor and the historic Aral Sea.
// Keep their UV rectangles separate. Canvas starts at the north-west,
// while the shader samples from the south-west after Texture.flipY.
export function sputnikAtlas(loader) {
  const texture = loader.load("/sputnik/site/downrange.webp", map => {
    const atlas = document.createElement("canvas");
    atlas.width = 2304;
    atlas.height = 2304 + 512;
    const ctx = atlas.getContext("2d", { alpha: false });
    ctx.drawImage(map.image, 0, 0, 2304, 2304);
    // Natural Earth 1:10m historic lakes, late 1950s. The 512² mask
    // spans 58–62° E, 43–47° N. See docs/sputnik-history.md.
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    for (const ring of [aral, ...islands]) {
      ring.forEach(([lon, lat], i) => ctx[i ? "lineTo" : "moveTo"]((lon - 58) * 128, 2304 + (47 - lat) * 128));
      ctx.closePath();
    }
    ctx.fill("evenodd");
    map.image = atlas;
  });
  texture.anisotropy = 8;
  return texture;
}
