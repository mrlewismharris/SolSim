import { MathUtils } from "three";
import { bourget, roosevelt } from "./spirit-site.mjs";

// Mapzen rasters are north-first. The square-root encoding gives the
// greatest precision to valleys and coastal lowlands, including both fields.
export const regions = [
  { name: "west", bounds: [-76.5, 38.25, 27, 13.5], detail: "long-island", inset: [-73.8, 40.6, .6, .35],
    coast: "breton", shore: [-60.25, 45.85, .5, .3] },
  { name: "east", bounds: [-13.5, 47.25, 18, 6.75], detail: "paris", inset: [2.23, 48.816, .24, .174],
    coast: "kerry", shore: [-10.65, 51.62, .65, .38] },
];

function sample({ width, height, data }, u, v) {
  if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return 0;
  const x = MathUtils.clamp(u * width - .5, 0, width - 1.001);
  const y = MathUtils.clamp((1-v) * height - .5, 0, height - 1.001);
  const i = (Math.floor(y) * width + Math.floor(x)) * 4;
  const row = j => MathUtils.lerp(data[j], data[j+4], x % 1);
  return MathUtils.lerp(row(i), row(i+width*4), y % 1) ** 2 / 40;
}

export function getSpiritHeight(f, west, east, breton, kerry) {
  const paris = f.longitude > -32 * MathUtils.DEG2RAD;
  const site = paris ? bourget : roosevelt;
  const { bounds, shore } = regions[+paris];
  const uv = ([w,s,span,tall]) => [
    (f.longitude * MathUtils.RAD2DEG - w) / span, (f.latitude * MathUtils.RAD2DEG - s) / tall,
  ];
  let h = sample(paris ? east : west, ...uv(bounds));
  const [u,v] = uv(shore);
  const blend = MathUtils.smoothstep(Math.min(u,v,1-u,1-v),0,.075);
  if (blend && breton && kerry) h = MathUtils.lerp(h,sample(paris ? kerry : breton,u,v),blend);
  const range = Math.hypot(f.runwayX - (site.centre ?? 0), f.runwayZ);
  return MathUtils.lerp(site.elevation, h, MathUtils.smoothstep(range, 1900, 3300));
}
