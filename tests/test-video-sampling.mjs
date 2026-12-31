import assert from "node:assert/strict";
import { OrthographicCamera, PerspectiveCamera, Vector3 } from "three";
import { frameCapture } from "../src/camera/photo.js";
import { exposureShots, exposureTimes, pixelOffsets, sampleCount, SampleDate } from "../src/rendering/video-sampling.mjs";

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + " vs " + b);
assert.deepEqual(pixelOffsets(), [[0, 0]]);
for (const n of [2, 4, 8, 16]) {
  const offsets = pixelOffsets(n);
  assert.equal(offsets.length, n);
  for (const axis of [0, 1]) {
    const coordinates = offsets.map(offset => offset[axis]);
    assert.equal(new Set(coordinates).size, n);
    assert.ok(coordinates.every(v => Math.abs(v) < .5));
    close(coordinates.reduce((a, b) => a + b), 0);
  }
}

// Projection jitter is expressed in final video pixels, including a
// panned view whose logical dimensions differ from the video resolution.
const width = 1080, height = 1920;
for (const camera of [new OrthographicCamera(-1, 1, 1, -1), new PerspectiveCamera()]) {
  const point = new Vector3(.2, .3, -4);
  camera.updateMatrixWorld();
  function project(jitterX, jitterY) {
    camera.setViewOffset(270, 480, 15, -11, 270, 480);
    frameCapture(camera, { cinematic: { width, height, jitterX, jitterY } });
    return point.clone().project(camera);
  }
  const base = project(0, 0);
  for (const [x, y] of pixelOffsets(8)) {
    const shifted = project(x, y);
    close((base.x - shifted.x) * width / 2, x);
    close((shifted.y - base.y) * height / 2, y);
    close(shifted.unproject(camera).distanceTo(point), 0);
  }
  assert.deepEqual(project(0, 0), base);
}

const settings = { spatialSamples: 4, temporalSamples: 8, fps: 24, shutterAngle: 180 };
assert.equal(sampleCount({}), 1);
assert.equal(sampleCount(settings), 32);
assert.equal(sampleCount({ ...settings, shutterAngle: 0 }), 4);
assert.deepEqual(exposureTimes(24, { ...settings, shutterAngle: 0 }), [1000]);
assert.deepEqual(exposureTimes(24, { ...settings, temporalSamples: 1 }), [1000]);
for (const fps of [24, 60, 240]) {
  for (const shutterAngle of [11.25, 90, 180, 360]) {
    const options = { ...settings, fps, shutterAngle };
    const times = exposureTimes(fps, options);
    const width = shutterAngle / 360 * 1000 / fps;
    assert.equal(times.length, options.temporalSamples);
    times.forEach((t, i) => close(t, 1000 + ((i + .5) / times.length - .5) * width));
    assert.ok(exposureTimes(0, options).every(t => t >= 0));
    assert.ok(exposureTimes(fps, options, 1000).every(t => t <= 1000));
    assert.ok(times.at(-1) < exposureTimes(fps + 1, options)[0]);
  }
}

// The mission models read +date, Astronomy Engine reads getTime and
// satellite.js combines the UTC fields. Preserve sub-ms offsets in all three.
for (const time of [-.25, .25, -16788959999.625, 1682000000000.125]) {
  const date = new SampleDate(time);
  assert.ok(date instanceof Date);
  assert.equal(+date, time);
  assert.equal(date.getTime(), time);
  assert.equal(date.getUTCMilliseconds(), time - Math.floor(time / 1000) * 1000);
}

// The sample on the other side of a hard cut must never contribute, even
// when the cut is closer to the frame timestamp than any shutter sample.
for (const direction of [1, -1]) {
  for (const cut of [994, 999.9, 1000, 1000.1, 1006]) {
    const prepare = t => ({ shot: direction * (t - cut) >= 0 ? "tower" : "pad" });
    const kept = [];
    let previous = -Infinity;
    for (const { elapsed, sample, reset } of exposureShots(24, settings, Infinity, prepare, true)) {
      if (reset) kept.length = 0;
      assert.ok(elapsed > previous);
      previous = elapsed;
      kept.push(sample.shot);
    }
    assert.ok(kept.length && kept.every(id => id === prepare(1000).shot));
  }
}
console.log("Spatial coverage, shutter timing, fractional dates and clean cuts passed");
