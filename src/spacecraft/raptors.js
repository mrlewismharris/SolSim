// Ring order doubles as the model's nozzle index. Project the underside
// onto the two different orientations used by the Flight 16 engine dials.
function ring(count, radius, r, phase, flip = 1) {
  return Array.from({ length: count }, (_, i) => {
    const angle = phase + (i * 2 * Math.PI) / count;
    const x = radius * Math.cos(angle),
      z = radius * Math.sin(angle);
    return { x, z, r, u: z, v: flip * x };
  });
}

export const boosterBells = [
  ...ring(3, 0.78, 0.58, 0),
  ...ring(10, 2.1, 0.58, Math.PI / 10),
  ...ring(20, 3.68, 0.55, Math.PI / 20),
];
export const shipBells = [...ring(3, 0.87, 0.59, 0, -1), ...ring(3, 2.88, 1.14, Math.PI / 3, -1)];

// Estimated switching times from the flight clock and lit dots on both
// webcast feeds. The display is delayed at ignition. These curves describe
// visible exhaust, not measured throttle, engine serials or fault status.
const ramp = (x) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};
function burn(t, start, stop) {
  return ramp((t - start + 0.12) / 0.24) * ramp((stop - t) / 0.19);
}

function boosterPower(t, e, i) {
  const outer = i >= 13;
  const throughStaging = i < 3 || i === 5 || i === 10;
  const nextBank = outer && (i - 13) % 2 === 0;
  // Two opposed middle bells stay on with the centre three. Alternating
  // outer banks extinguish and relight a fraction of a second apart.
  const end = outer ? 159.7 : i >= 3 ? 169.9 : e.boostEnd - (i === 1 ? 0 : 0.45);
  if (t < e.boostEnd) {
    if (throughStaging) return burn(t, e.ignite, end);
    const off = e.meco + (nextBank ? 0.45 : 0);
    const restart = e.boostback + (nextBank ? 0.32 : -0.22);
    return Math.max(burn(t, e.ignite, off), burn(t, restart, end));
  }
  // The top-right centre dot stayed dark during the landing burn.
  if (outer || i === 1) return 0;
  const stop = i < 3 ? e.touch + 0.6 : [5, 8, 12].includes(i) ? 387 : [7, 11].includes(i) ? 373.4 : 373;
  // The bright landing plume thins out as the centre group throttles down.
  const throttle = 1 - 0.78 * ramp((t - 371) / 3);
  return throttle * burn(t, e.landing, stop);
}

function shipPower(t, e, i) {
  // The two upper vacuum bells and the upper centre dot appear first.
  if (t < e.seco) return burn(t, e.split - (i === 0 || i === 3 || i === 5 ? 0.42 : 0), e.seco);
  if (i === 2 && t < e.cutoff) return burn(t, e.restart, e.cutoff);
  if (i === 0 && t < e.deorbit + 6) return burn(t, e.deorbit, e.deorbit + 6);
  if (i >= 3) return 0;
  return burn(t, e.flip - (i === 2 ? 0.6 : 0), e.shipCatch - [7.25, 1, 0][i]);
}

// Derive both stages from absolute replay time, even when only one is
// visible. Seeking and reversing need no state from a preceding frame.
export function raptorState(t, e) {
  return {
    booster: boosterBells.map((_, i) => boosterPower(t, e, i)),
    ship: shipBells.map((_, i) => shipPower(t, e, i)),
  };
}
