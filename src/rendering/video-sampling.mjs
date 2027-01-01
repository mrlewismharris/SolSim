import { cutAt } from "../camera/cinematic-time.mjs";

// A rotated grid keeps every row and column of the pixel represented.
// Use the same pattern on every frame to avoid shimmer in static shots.
const rows = {
  1: [0],
  2: [0, 1],
  4: [1, 3, 0, 2],
  8: [3, 6, 0, 5, 2, 7, 1, 4],
  16: [5, 10, 1, 14, 7, 12, 3, 8, 0, 11, 6, 15, 4, 9, 2, 13],
};

export function pixelOffsets(count = 1) {
  return rows[count].map((y, x) => [(x + .5) / count - .5, (y + .5) / count - .5]);
}

function shutterSamples({ temporalSamples = 1, shutterAngle = 180 }) {
  return shutterAngle > 0 ? temporalSamples : 1;
}

export function sampleCount(options) {
  return (options.spatialSamples ?? 1) * shutterSamples(options);
}

// Sample each equal slice of the shutter interval at its midpoint. Clip the
// interval before slicing it, so neither end of a replay gets extra weight.
export function exposureTimes(index, options, limit = Infinity) {
  const count = shutterSamples(options);
  const centre = index * 1000 / options.fps;
  if (count === 1) return [centre];
  const half = (options.shutterAngle ?? 180) / 720 * 1000 / options.fps;
  let open = Math.max(0, centre - half);
  let close = Math.min(limit, centre + half);
  const cut = cutAt(options.cuts, centre / 1000);
  if (cut) {
    // A jump can put adjacent shots days apart. Keep the entire exposure
    // in the selected shot, even at a pause or a change of direction.
    open = Math.max(open, cut.start * 1000);
    close = Math.min(close, (cut.start + cut.shot.duration) * 1000);
    // An individual camera property can also cut within this shot. Don't
    // blend either side of that jump into the other with temporal samples.
    for (const keys of Object.values(cut.shot.tracks ?? {})) {
      for (let i = 1; i < keys.length; i++) {
        if (keys[i].ease !== "cut") continue;
        const boundary = (cut.start + keys[i].time) * 1000;
        if (keys[i].time <= cut.time + 1e-10) open = Math.max(open, boundary);
        else close = Math.min(close, boundary);
      }
    }
    if (cut.rate && options.bounds) {
      const boundary = cut.rate > 0 ? options.bounds.end : options.bounds.start;
      close = Math.min(close, cut.start * 1000 + (boundary - cut.startTime) / cut.rate);
    }
    if (close <= open) return [centre];
  }
  return Array.from({ length: count }, (_, i) => open + (i + .5) * (close - open) / count);
}

// Date truncates to whole milliseconds. Keep fractional mission times for
// fast shutters and slow motion, including the UTC fields used by SGP4.
export class SampleDate extends Date {
  constructor(ms) {
    super(Math.floor(ms));
    this.fraction = ms - Math.floor(ms);
  }
  valueOf() { return super.valueOf() + this.fraction; }
  getTime() { return this.valueOf(); }
  getUTCMilliseconds() { return super.getUTCMilliseconds() + this.fraction; }
}

// Camera cuts are edits, not motion. Keep only the continuous shot that
// contains the frame timestamp. A cut before it discards the old sum, and
// a cut after it closes the shutter early. Check the timestamp itself when
// it falls between two samples so a cut cannot shift by a frame.
export function* exposureShots(index, options, limit, prepare, hasCuts) {
  const times = exposureTimes(index, options, limit);
  const centre = index * 1000 / options.fps;
  let reference;
  let previous;
  for (const elapsed of times) {
    if (hasCuts && times.length > 1 && elapsed >= centre) reference ??= prepare(centre);
    const sample = elapsed === centre && reference ? reference : prepare(elapsed);
    if (reference && sample.shot !== reference.shot) {
      // A very short shot can fit entirely between sample times.
      if (!previous || previous.shot !== reference.shot)
        yield { elapsed: centre, sample: reference, reset: true };
      break;
    }
    yield { elapsed, sample, reset: !previous || previous.shot !== sample.shot };
    previous = sample;
  }
}
