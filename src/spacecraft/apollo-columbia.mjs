import { MathUtils as M } from "three";
import { landingLatitude, pdi, pdiAngle } from "./apollo-descent.mjs";
import { events as e } from "./apollo-events.mjs";
import { sample } from "./missions.js";

// Moon-fixed reconstruction in the simulator's retrograde orbital plane.
// NASA SP-4029, Apollo 11 Lunar Orbit Phase (apsides, burns and dock).
// https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11g_Lunar_Orbit_Phase.htm
const tau = 2 * Math.PI;
const nm = 1.852;
const radius = 1737.4;
const meanHeight = 59.85 * nm;
const a = radius + meanHeight;
const n = Math.sqrt(4902.8 / a ** 3);
const overhead = 122 * 3600 + 22 * 60 + 51; // Houston's predicted pass over Tranquility Base
// Eagle gains about two minutes on Columbia during the lower transfer.
const pdiLead = 0.105;
const pdiRate = pdi.forward / ((radius + pdi.altitude) * Math.cos(landingLatitude));

// First-order eccentricity corrections. Fit the early ellipse to the
// separation fix, then drift to the rendezvous ellipse during the stay.
function ellipse(t) {
  const blend = M.smoothstep(t, e.touch, e.ascent);
  const start = -Math.acos((meanHeight - 62.5 * nm) / (3.85 * nm));
  const finish = Math.acos((59.75 - 60.6) / 3.25);
  const m1 = start + n * (t - e.sepEnd);
  const m2 = finish + n * (t - e.redock);
  const radial = M.lerp(3.85 * Math.cos(m1), 3.25 * Math.cos(m2), blend);
  const along = M.lerp(3.85 * Math.sin(m1), 3.25 * Math.sin(m2), blend);
  return {
    altitude: meanHeight - nm * (radial + 0.1 * blend),
    correction: (2 * nm * along) / a,
  };
}
const epochCorrection = ellipse(overhead).correction;
// Ten full revolutions between powered descent and the final prelaunch
// overhead pass, plus the angle still to travel at powered descent.
const rate =
  (10 * tau +
    pdiAngle +
    pdiLead -
    epochCorrection +
    ellipse(e.pdi).correction) /
  (overhead - e.pdi);

export function columbiaOrbit(t) {
  const { altitude, correction } = ellipse(t);
  const angle = rate * (overhead - t) + epochCorrection - correction - 10 * tau;
  return { angle, altitude };
}

// Extra angular speed gained on Columbia by the end of the transfer.
const csmRate = (columbiaOrbit(e.pdi - 1).angle - columbiaOrbit(e.pdi + 1).angle) / 2;
const closingRate = pdiRate - csmRate;

// The Moon is drawn in the sky pass, so it cannot depth-test the CSM.
// Test the closest point on the camera-to-Columbia segment in Eagle's
// local frame (metres, +Y up), including the camera's orbit offset.
export function moonBlocksColumbia(eye, target, altitude) {
  const ray = target.clone().sub(eye);
  const centre = eye.clone().negate();
  centre.y -= (radius + altitude) * 1000 + 3.5;
  const u = M.clamp(centre.dot(ray) / Math.max(1, ray.lengthSq()), 0, 1);
  return centre.addScaledVector(ray, -u).lengthSq() < (radius * 1000) ** 2;
}

// Relative along-track separation in km. The intermediate approach ranges
// are estimates, anchored by ~255 nmi at insertion and close stationkeeping.
const approach = [
  [e.insert, 255 * nm],
  [e.csi, 225],
  [e.cdh, 137],
  [e.tpi, 54],
  [e.trim1, 32],
  [e.trim2, 12],
  [e.brake, 7],
  [e.tpf, 0.65],
  [e.station, 0.018],
  [e.station + 300, 0.018],
  [e.redock, 0],
];
// Reset the angle origin at the landing site for Eagle's ascent.
const ascentWrap = 11 * tau;
const insertAngle =
  columbiaOrbit(e.insert).angle + ascentWrap + approach[0][1] / a;

// Return the lander's position relative to the independently orbiting CSM.
// All motion uses absolute mission time, including during a seek or rewind.
export function eagleOrbit(t, csm, altitude) {
  if (t < e.pdi) {
    // Spring release, then hold at ~40 ft. Integrate the nine-second
    // radial RCS burn and the resulting linearized orbital drift.
    const u = M.clamp((t - e.undock) / 160, 0, 1);
    const hold = 0.012192 * u * (2 - u);
    const burn = e.sepEnd - e.sep;
    const dt = Math.max(0, t - e.sep);
    const elapsed = dt < burn ? (dt * dt) / (2 * burn) : dt - burn / 2;
    const impulse = (2.7 * 0.0003048) / n;
    // Eagle is above Columbia. Only the subsequent separation burn
    // generates along-track drift, not the 40 ft inspection hold.
    const gap = 2 * impulse * (1 - Math.cos(n * elapsed));
    // Cubic Hermite blend from the separation drift to the lead and
    // closing rate at ignition. Match both position and velocity at PDI.
    const transfer = M.clamp((t - e.doi) / (e.pdi - e.doi), 0, 1);
    const gain = M.smoothstep(transfer, 0, 1);
    const coastHeight = csm.altitude + hold + impulse * Math.sin(n * elapsed);
    const angle = csm.angle + M.lerp(gap / (radius + csm.altitude), -pdiLead, gain);
    return {
      angle: angle + closingRate * (e.pdi - t) * transfer ** 2,
      across: pdi.across * gain,
      // Ease onto the descent arc over several minutes. Forcing the two
      // rounded altitude fixes together during the brief burn causes a jump.
      altitude: M.lerp(
        coastHeight,
        altitude,
        M.smoothstep(t, e.doi, e.doiEnd + 300),
      ),
    };
  }
  if (t < e.insert) {
    const elapsed = Math.max(0, t - e.ascent - 10);
    const fraction = elapsed / (e.insert - e.ascent - 10);
    return { angle: insertAngle * fraction ** 2, altitude };
  }
  const gap = sample(approach, t, 1);
  const closing = M.smoothstep(t, e.tpi, e.tpf);
  return {
    angle: csm.angle + ascentWrap + gap / a,
    altitude: M.lerp(altitude, csm.altitude, closing),
  };
}
