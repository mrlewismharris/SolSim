import { Constellation, EquatorFromVector, GeoVector, SearchSunLongitude } from "astronomy-engine";

// Astronomical years in the proleptic Gregorian calendar. Year 0 is 1 BC.
export const firstYear = -6000;
export const lastYear = 8000;

// The apparent Sun reaches longitude zero in the true ecliptic of date.
// This includes both precession and nutation. Keep the same whole-second
// precision as the time control so a jump survives a date edit or undo.
export function marchEquinox(year) {
  if (!Number.isInteger(year) || year < firstYear || year > lastYear)
    throw new RangeError("Year outside the simulation range");
  const start = new Date(0);
  start.setUTCFullYear(year, 2, 1); // Date.UTC would map years 0–99 to 1900–1999.
  const peak = SearchSunLongitude(0, start, 31);
  if (!peak) throw new Error("March equinox unavailable for year " + year);
  return Math.floor(+peak.date / 1000) * 1000;
}

// Use the same geocentric Sun vector as the sky renderer, before applying
// the observer's parallax or rotating into Earth's frame. Constellation takes
// J2000 coordinates and transforms them to the B1875 boundary grid.
export function sunConstellation(ms) {
  const { ra, dec } = EquatorFromVector(GeoVector("Sun", new Date(ms), true));
  return Constellation(ra, dec).name;
}

// An age starts at the first March equinox with the Sun's centre inside
// that IAU region. This annual convention lets a jump show the actual sky
// even when the moving equinox point crossed a border between two springs.
function sample(year) {
  const start = marchEquinox(year);
  return { year, start, name: sunConstellation(start) };
}

let timeline;
export function ages() {
  if (timeline) return timeline;
  const first = sample(firstYear);
  const result = [{ ...first, clipped: true }];
  // At most one boundary falls in each 250-year bracket in this interval.
  // test-ages checks the brackets against every annual equinox.
  let left = first;
  while (left.year < lastYear) {
    const right = sample(Math.min(left.year + 250, lastYear));
    if (left.name !== right.name) {
      let lo = left, hi = right;
      while (hi.year - lo.year > 1) {
        const mid = sample(Math.floor((lo.year + hi.year) / 2));
        if (mid.name === lo.name) lo = mid;
        else hi = mid;
      }
      result.push(hi);
    }
    left = right;
  }
  timeline = result;
  return timeline;
}

export function ageAt(ms) {
  const list = ages();
  return list.findLast(age => ms >= age.start) ?? list[0];
}

// Back restarts the current age. Only a second press at its starting
// equinox goes to the previous age. Stop at the ends of the timeline.
export function ageJump(ms, direction) {
  const list = ages();
  const age = ageAt(ms);
  if (direction < 0 && ms > age.start) return age.start;
  return list[list.indexOf(age) + direction]?.start ?? null;
}
