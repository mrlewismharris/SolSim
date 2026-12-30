import * as T from "three";
import { air } from "./earth-flight.js";
import { group, v } from "./griffin-hardware.js";
import { events as history, plannedEvents, soyuz5 } from "./soyuz-events.mjs";
import { soyuzOrbit } from "./soyuz-orbit.js";
import { soyuzPower } from "./soyuz-power.mjs";
import { descentModule, orbitalModule, portY, serviceModule, soyuzFinishes } from "./soyuz-hardware.js";
import { crewTransfer } from "./soyuz-transfer.js";
import { recoverySystem, windingDegrees } from "./soyuz-recovery.js";

const { clamp, smoothstep: smooth } = T.MathUtils;
const Y = v(0, 1);

// Integrate dynamic pressure times the difference in inverse ballistic
// coefficients along the initial velocity axis. Use the trajectory's actual
// atmosphere-relative speed and density. Cache half-second midpoints so that
// even a direct seek gives exactly the same result as frame-by-frame play.
const lag = [];
function serviceLag(age) {
  if (age <= 0 || age >= 35) return 0;
  const i = Math.floor(2 * age);
  while (lag.length <= i) {
    const time = history.release + .5 * lag.length + .25;
    const f = soyuzOrbit(soyuz5.start + time * 1000).pos.flight;
    const acceleration = .5 * air(f.altitude) * (1000 * f.speed) ** 2 * (1 / 150 - 1 / 565);
    const previous = lag.at(-1);
    lag.push({
      acceleration,
      velocity: previous ? previous.velocity + .5 * previous.acceleration : 0,
      position: previous ? previous.position + .5 * previous.velocity + .125 * previous.acceleration : 0,
    });
  }
  const { position, velocity, acceleration } = lag[i], dt = age - i / 2;
  return position + dt * (velocity + .5 * dt * acceleration);
}

// Exact quadratic-drag fall from 8 m/s to an estimated terminal 25 m/s,
// relative to the SA continuing at 8 m/s under the main.
function shieldFall(age) {
  if (age <= 0 || age >= 10) return 0;
  const u = 9.81 * age / 25;
  return 625 / 9.81 * Math.log(Math.cosh(u) + .32 * Math.sinh(u)) - 8 * age;
}

// Integrate an initial constant force followed by drift. Rotate about the
// detached assembly's own centre, keeping the inherited roll throughout
// the spring stroke. The transverse tumble starts after the joints clear.
function discard(node, age, rotation, pose, duration, centre, velocity, spin, lag = 0) {
  node.visible = age < duration;
  node.position.set(0, 0, 0);
  node.quaternion.identity();
  if (age <= 0 || !node.visible) return;
  if (pose && rotation) node.quaternion.copy(pose.rotation).invert().multiply(rotation);
  const ramp = Math.min(age, .19);
  const distance = ramp * ramp / .38 + age - ramp;
  node.position.copy(velocity).multiplyScalar(distance);
  node.position.y += centre - lag;
  node.position.applyQuaternion(node.quaternion);
  const free = Math.max(0, age - .19);
  node.rotateY(age * spin.y);
  const rate = Math.hypot(spin.x, spin.z);
  if (rate) node.rotateOnAxis(v(spin.x, 0, spin.z).normalize(), free * rate);
  node.position.sub(v(0, centre).applyQuaternion(node.quaternion));
}

// Share the orbit's density model. Compress the visual range of
// Sutton–Graves heating to show the faint early shock reaching the hatch.
function heatAt(altitude, speed) {
  return Math.min(1, Math.sqrt(Math.sqrt(air(altitude) / 1.1) * speed ** 3 / 4.2));
}

export function buildSoyuz(parent, materials, jets, centre) {
  const spacecraft = group(parent, 0, centre);
  const m = soyuzFinishes(materials);
  const sa = descentModule(spacecraft, m, false, jets);
  const bo = orbitalModule(spacecraft, m, false);
  const pao = serviceModule(spacecraft, m, false);
  const { capsule, shield } = sa, { orbital } = bo, { service } = pao;
  const skd = jets.jet(service, 0, -3.92, 0, .216, 180,
    { fringe: v(.4, .49, .93), brightness: 1.275, flare: .193 });
  const soyuz4 = group(spacecraft);
  soyuz4.rotation.z = Math.PI;
  soyuz4.name = "Soyuz 4";
  descentModule(soyuz4, m, true, jets);
  const activeLock = orbitalModule(soyuz4, m, true);
  const activeService = serviceModule(soyuz4, m, true);
  const transfer = crewTransfer(spacecraft, m);
  const recovery = recoverySystem(spacecraft, capsule, m);

  const wake = group(spacecraft);
  wake.scale.setScalar(1.1 / 1.94);
  const plasma = jets.jet(wake, 0, 2.42, 0, 1.94, 189, { sphere: true });
  const glow = new T.PointLight(0xff7826, 0, 9);
  glow.position.y = 2.77;
  wake.add(glow);
  function update(t, context = {}) {
    const { pose, motion, planned = false, e = planned ? plannedEvents : history,
      dockingRange = Infinity, engines = soyuzPower(t, e), altitude = 0, speed = 0 } = context;
    const release = e.release ?? e.separate;
    const hot = t < e.entry || t >= e.drogue ? 0 : heatAt(altitude, speed) * smooth(t, e.entry, e.entry + 9);
    if (hot && pose && motion) {
      const incoming = motion.clone().applyQuaternion(pose.rotation.clone().invert()).normalize();
      wake.quaternion.setFromUnitVectors(Y, incoming);
    }
    plasma(hot, 49, .28);
    glow.intensity = 5.6 * hot;
    skd(engines.skd[0], 8.9, .28);
    sa.update(t, e, hot, engines);
    pao.update(t, e);
    bo.update(t, e, dockingRange);
    soyuz4.visible = Number.isFinite(dockingRange) && dockingRange < 2500 && t < e.solo;
    if (soyuz4.visible) {
      soyuz4.position.y = 2 * portY + clamp(dockingRange, 0, 2500);
      activeLock.update(t, e, dockingRange);
      activeService.update(t, e);
    }
    transfer.update(t, e);
    discard(orbital, t - e.separate, context.separateRotation, pose, 55, 2.2,
      v(.071, 1.37, -.12), v(.072, 0, -.091));
    discard(service, t - release, context.releaseRotation, pose, 35, -2.35,
      v(-.13, planned ? -1.21 : -2.46, .16),
      planned ? v(-.049, 0, .028) : v(-.284, Math.PI / 9, .173), planned ? 0 : serviceLag(t - release));
    const shieldSpin = T.MathUtils.degToRad(windingDegrees(e.shield + .5, e) - windingDegrees(e.shield - .5, e));
    discard(shield, t - e.shield, context.shieldRotation, pose, 10, -1.04,
      v(.19, -1.5, .11), v(.26, shieldSpin, -.16), shieldFall(t - e.shield));
    recovery.update(t, e, context);
  }
  return { spacecraft, capsule, service, orbital, shield, soyuz4, transfer, recovery, wake,
    wings: pao.wings, lock: bo.hatch, probe: activeLock.probe, update };
}
