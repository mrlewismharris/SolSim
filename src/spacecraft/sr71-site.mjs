// Beale AFB, threshold of runway 14 (now 15). Coordinates and azimuth are in
// radians. X runs down the centreline and Z is positive to the right.
const rad = Math.PI / 180;
export const beale = {
  latitude: (39 + 9.102622 / 60) * rad,
  longitude: (-121 - 26.601072 / 60) * rad,
  heading: 161.35 * rad,
  elevation: 34.35,
  length: 3657.6,
  width: 91.44,
  towerX: 1745,
  towerZ: -803,
};
