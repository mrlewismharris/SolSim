import assert from "node:assert/strict";
import { Vector3 } from "three";
import { broadcastAvailable, broadcastCamera, broadcastFrame } from "../src/camera/apollo-broadcast.mjs";
import { apolloCoverage, apolloVideo, nextApolloVideo } from "../src/spacecraft/apollo-archive.mjs";
import { apollo11, events as e } from "../src/spacecraft/apollo-events.mjs";
import { sites, tvPan } from "../src/spacecraft/apollo-eva.js";
import { archive, chapters } from "../src/spacecraft/apollo-guide.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";

const moon = new Vector3(384400, 0, 0);
const flight = t => apolloOrbit(apollo11.start + t * 1000, moon).pos.flight;
function shot(t, aspect = 4 / 3, besideFilm = false) {
  return broadcastFrame(broadcastCamera("auto", t), flight(t), aspect, true, besideFilm);
}
const axis = frame => frame.target.clone().sub(frame.position).normalize();

for (const [i, { start, stop, id, src }] of apolloCoverage.entries()) {
  const previous = apolloCoverage[i - 1];
  assert(start < stop && (!i || start >= previous.stop), id);
  if (!i || start > previous.stop) {
    assert.equal(apolloVideo(start - .001), null);
    assert.equal(nextApolloVideo(start - .001), start);
  }
  assert.notEqual(apolloVideo(stop)?.id, id);
  const first = apolloVideo(start);
  assert.match(first.href, /^https:\/\/(images\.nasa\.gov|apollojournals\.org|www\.youtube\.com)\//);
  assert.equal(first.src, src);
  assert(first.seconds >= 0 && first.end > first.seconds);
  assert.equal(first.rate, 1);
  assert.equal(first.silent, start >= -30);
  for (const t of [start, stop - .001, (start + stop) / 2, start]) {
    const clip = apolloVideo(t), camera = broadcastCamera("auto", t);
    assert.equal(clip.id, id);
    assert(Math.abs((clip.end - clip.seconds) - (stop - t)) < 1e-6);
    assert(camera && broadcastAvailable(t, camera));
    assert.equal(broadcastCamera(camera, t), camera);
    const frame = shot(t);
    assert(Number.isFinite(frame.tangent) && frame.tangent > 0);
    assert(Math.abs(frame.position.distanceTo(frame.target) - frame.range) < 1e-6);
    assert(frame.eye.distanceTo(flight(t).point.clone().addScaledVector(frame.position, .001)) < 1e-8);
  }
  assert.deepEqual(first, apolloVideo(start));
}

for (const id of ["launch", "step"]) {
  const { start, end, media } = chapters.find(c => c.media === id + ".mp4");
  const clip = apolloVideo(start);
  assert.equal(clip.src, archive + media);
  assert.equal(clip.seconds, 0);
  assert.equal(clip.end, end - start);
}
assert.equal(apolloVideo(20).seconds, 3412.4);
assert.equal(apolloVideo(e.split + 5), null);
assert.equal(nextApolloVideo(-4), e.tv + 38);
assert.equal(nextApolloVideo(e.step), e.littleWest + 74);
assert.equal(nextApolloVideo(e.end), null);
assert.equal(apolloVideo(e.littleWest), null);
assert.equal(apolloVideo(e.tv2 + 1020), null); // No secure timestamp for this pass.
assert.equal(apolloVideo(e.tv8End + 23).seconds, 590);
assert.equal(apolloVideo(e.tv8End + 24), null);
assert.equal(broadcastCamera("apolloTV", e.flag), "");
assert.equal(broadcastCamera("eva", e.tv + 91), "");
assert.equal(broadcastCamera("auto", e.tv + 91), "apolloTV");

// CBS News's visible TIME TO SPLASHDOWN clock. The station stays
// fixed above the sea as Columbia descends under its main parachutes.
assert.equal(nextApolloVideo(e.tv8End + 24), e.splash - 331);
for (const [before, seconds] of [[322, 9], [310, 21], [298, 33], [286, 45]]) {
  const t = e.splash - before;
  const clip = apolloVideo(t);
  assert.equal(clip.id, "YR6Wg2FOYEI");
  assert.equal(clip.seconds, seconds);
  assert(clip.available && clip.excerpt && !("src" in clip));
  assert.equal(broadcastCamera("auto", t), "hornet");
  assert.equal(broadcastCamera("apolloTV", t), "");
  assert(shot(t).eye.distanceTo(shot(e.splash - 310).eye) < 1e-7);
}
assert(shot(e.splash + 2).tangent > shot(e.splash).tangent);
assert(shot(e.splash + 2).range < 2000); // Keep the ocean inside the shader's visibility range.
assert.equal(apolloVideo(e.splash + 20), null);
assert.equal(broadcastCamera("auto", e.splash + 20), "");

// Source angular sizes from GET 010:32:36 + 0:55, 033:59:45 + 2:03,
// and 155:36:16 + 0:20. Pull back beside the guide while preserving aim.
for (const [t, fraction, lunar] of [
  [e.tv + 91, .86], [e.tv3 + 168, .44], [e.tv6 + 36, .24, true],
]) {
  const f = flight(t), frame = shot(t), inset = shot(t, 1.6, true);
  const body = lunar ? moon.clone().sub(f.point) : f.point.clone().negate();
  const radius = Math.asin((lunar ? 1737.4 : 6371) / body.length());
  assert(Math.abs(Math.tan(radius) / frame.tangent - fraction) < .03);
  assert(axis(frame).angleTo(body) < 1e-6);
  assert(axis(frame).angleTo(axis(inset)) < 1e-6 && inset.tangent > frame.tangent);
}
const orbit = e.tv5 + 321;
const limb = Math.asin(1737.4 / flight(orbit).point.distanceTo(moon));
assert(Math.abs(axis(shot(orbit)).angleTo(flight(orbit).up.clone().negate()) - limb) < .06);
assert(shot(orbit).tangent > shot(e.tv5 + 1062).tangent);

// MESA stays put when Houston switches receiving stations, then the crew
// fit the long lens. The panorama matches the posed TV head in both directions.
assert.deepEqual(shot(e.step).position, shot(e.secondStep).position);
assert(shot(e.step).tangent > 2 * shot(e.read).tangent);
for (const t of [e.pan, e.pan + 135, e.flag, e.tripod, e.laser, e.pan + 135]) {
  const f = flight(t), direction = axis(shot(t));
  const heading = Math.atan2(direction.dot(f.forward), direction.dot(f.right));
  assert(Math.abs(heading - tvPan(t)) < 1e-7);
}
const flag = shot(e.flag), f = flight(e.flag);
const right = axis(flag).cross(f.up).normalize();
const centre = f.up.clone().multiplyScalar(f.landingSite.offset.y + 1).sub(flag.position);
assert(centre.dot(right) < 0);
assert(centre.addScaledVector(f.forward, sites.flag.x).addScaledVector(f.right, sites.flag.z).dot(right) > 0);
assert(flag.range > 20 && broadcastFrame("eva", f, 4/3).range < 8);
assert.deepEqual(flag, shot(e.flag));
console.log(`Apollo 11 TV: ${apolloCoverage.length} windows, clock joins, guide fallback, lens and tripod checks passed`);
