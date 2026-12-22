// Metres from local grade to the nozzle plane and from there to the
// camera target. The crawler tracks and the fixed flame trench have
// different bottom elevations in the launcher model.
export const stackCentre = 56;
export const pad39A = [28.6084, -80.6041];
export const trenchDepth = 24.25;
export const crawlerHeight = 13.745;
export const padDeparture = 66;
export const launchHeight = (crawl) =>
  stackCentre + (crawl < 1 ? crawlerHeight : trenchDepth);

// Bell centres in the scaled SaturnV.glb, relative to the S-IC origin.
export const bells = [
  [-0.104, 0.018],
  [-4.042, -2.843],
  [3.803, 2.848],
  [2.726, -3.874],
  [-2.938, 3.892],
];
