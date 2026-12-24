import { MathUtils } from "three";
import { createJets } from "./engine-jets.js";
import { boosterBells, shipBells, raptorState } from "./raptors.js";

export function raptorExhaust(booster, ship, noise, flame) {
  const exhaust = createJets(noise);
  const raptor = { raptor: true, flare: 0.28 };
  const plumes = boosterBells.map(({ x, z, r }, i) => exhaust.jet(booster, x, 0, z, r, i, raptor));
  const shipJets = shipBells.map(({ x, z, r }, i) => exhaust.jet(ship, x, 0, z, r, i, raptor));
  // Resolve the bells individually. A single larger volume models mixing
  // further downstream without tracing 33 overlapping full-length jets.
  const wake = { raptor: true, merged: true };
  const fullWake = exhaust.jet(booster, 0, 0, 0, 4.25, 33, wake);
  const coreWake = exhaust.jet(booster, 0, 0, 0, 2.55, 34, wake);
  const heat = exhaust.heat(booster, 0, 5);
  const landingHaze = exhaust.heat(ship, 0, 3);
  return (state, base) => {
    const { t, e, booster: tracking, altitude, returning } = state;
    exhaust.setTime(t, altitude);
    const { booster: lower, ship: upperPower } = state.engines ?? raptorState(t, e);
    const lowerThrust = lower.reduce((sum, p) => sum + p, 0);
    const upperThrust = upperPower.reduce((sum, p) => sum + p, 0);
    const clearance = base + altitude * 1000 - (tracking ? 35 : 62);
    const shipClearance = base + altitude * 1000 - 26.5;
    const thin = MathUtils.smoothstep(altitude, 2, 47);
    const cluster = MathUtils.smoothstep(lowerThrust, 7, 12);
    const all = MathUtils.smoothstep(lowerThrust, 13, 31);
    const landing = t >= e.landing;
    const length = MathUtils.lerp(landing ? 122 : 73, landing ? 13 : 29, cluster);
    plumes.forEach((jet, i) => {
      jet(
        lower[i],
        length * (1 + 0.17 * Math.sin(i * 8)),
        (landing ? 0.042 : 0.062) + thin * 0.34,
        clearance,
      );
    });
    fullWake(all, 252 + 53 * thin, 0.045 + thin * 0.31, clearance);
    coreWake((1 - all) * cluster, landing ? 108 : 135, 0.065 + thin * 0.27, clearance);
    heat(Math.min(1, lowerThrust / 8), clearance);
    const braking = returning && t >= e.flip - 1;
    landingHaze(braking ? upperThrust / 3 : 0, shipClearance);
    shipJets.forEach((jet, i) => {
      jet(upperPower[i], braking ? 58 : i < 3 ? 38 : 57, 0.065 + 0.39 * thin, shipClearance);
    });
    const activePower = tracking || t < e.split ? lowerThrust : upperThrust;
    flame.color.setHex(altitude < 12 ? 0xffc9ac : 0xbab2ff);
    flame.intensity =
      (1 + 0.065 * Math.sin(39 * t) + 0.04 * Math.sin(23 * t)) * Math.sqrt(activePower) * (790 - 610 * thin);
    const active = t >= e.split && !tracking ? ship : booster;
    flame.position.set(0, -4, 0).applyEuler(active.rotation).add(active.position);

    return active;
  };
}
