import assert from "node:assert/strict";
import { BoxGeometry, DirectionalLight, Mesh } from "three";
import { updateModelShadow } from "../src/rendering/model-shadows.js";

globalThis.matchMedia = () => ({ matches: false });
const renderer = { shadowMap: { enabled: true }, capabilities: { maxTextureSize: 4096 } };
const model = new Mesh(new BoxGeometry());
model.castShadow = true;
const sun = new DirectionalLight();
const other = new DirectionalLight();
const target = {};

function frame(light, intensity, time, refresh, reason) {
  light.intensity = intensity;
  model.geometry.boundingBox = null;
  updateModelShadow(renderer, light, model, 50, time);
  const { shadow } = light;
  assert.equal(light.castShadow, true, "keep the shadow shader variant");
  assert.equal(shadow.autoUpdate, false);
  assert.equal(shadow.needsUpdate, refresh, reason);
  assert.equal(!!model.geometry.boundingBox, refresh, "only fit bounds on redraw");
  // Three allocates the target on the first draw and consumes the update flag.
  if (refresh) shadow.map ??= target;
  assert.equal(shadow.map, target);
  shadow.needsUpdate = false;
}

frame(sun, 0, 0, true, "first frame still needs a valid shadow texture");
frame(sun, 0, 1, false, "skip in eclipse during playback");
sun.shadow.needsUpdate = true;
frame(sun, 0, 2, false, "defer a model change during eclipse");
frame(sun, 0.00001, 2, true, "restore at first light even at the same time");
frame(sun, 1, 2, false, "reuse a paused shadow");
frame(sun, 1, 3, true, "refresh while playing in direct light");
sun.shadow.needsUpdate = true;
frame(sun, 1, 3, true, "honour explicit changes in direct light");

frame(other, 0, 3, false, "borrow the existing map for a dark mission");
assert.equal(sun.shadow.map, null);
frame(other, 1, 3, true, "fit the new mission when daylight returns");
frame(sun, 1, 3, true, "restore the first mission after sharing its map");
assert.equal(other.shadow.map, null);
