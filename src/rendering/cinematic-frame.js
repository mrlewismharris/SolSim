import { MathUtils, Matrix4, Object3D, Quaternion, Vector3 } from "three";
import { geodeticToEcf } from "satellite.js";
import { apolloCentre, columbiaPitch, setApolloAttitude } from "../spacecraft/apollo-descent.mjs";
import { falconPose, placePayload } from "../spacecraft/falcon-flight.js";
import { griffinMount, griffinRotation } from "../spacecraft/griffin-orbit.js";
import { dispenserOffset, starshipPose, v3Rotation } from "../spacecraft/starship-flight.js";
import { sputnikAttitude, sputnikCentre } from "../spacecraft/sputnik-power.mjs";
import { bodyAxes } from "./lunar-axes.js";

const Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);

// The director works in metres even when the renderer follows a vehicle
// with the origin, uses kilometres for the sky, or compresses planet depth.
export function cinematicCapture(view) {
  const capture = view.cinematic ?? view.cinematicPreview;
  if (capture?.director || capture?.focusTarget) return capture;
}

export function target(position, rotation, radius) {
  return { position, rotation, radius };
}

// Keep a reference to each sampled frame for picking after the models draw.
// For mobile local scenes, modelRotation takes local vectors into world axes.
export function directCamera(capture, camera, frame) {
  const pose = capture.director?.(frame);
  if (pose) {
    camera.quaternion.copy(pose.rotation);
    if (frame.modelRotation) camera.quaternion.premultiply(frame.modelRotation.clone().invert());
    camera.fov = pose.fov;
  }
  return pose;
}

// The lens needs axial depth in the units written to this frame's depth
// buffer. Aim at the near face of a globe and the centre of a vehicle.
export function focusPlane(camera, offset, radius = 0) {
  const depth = offset.dot(camera.getWorldDirection(new Vector3()));
  if (depth <= 0) return 0;
  return 1 / Math.max(1e-6, depth * (1 - radius / offset.length()));
}

// The flight's nominal centre is useful for a tracking shot, but moves
// along the stack during staging. Resolve the rigid model's own transform
// for attachments, before rendering the sky or moving any meshes.
function mountVehicle(subject, pos, basis, sun) {
  const f = pos.flight;
  const { rotation } = subject;
  const delta = new Vector3();
  if (f.pose) {
    const { offset, axis, focus } = f.pose;
    rotation.copy(f.pose.rotation);
    delta.copy(offset).addScaledVector(axis, (pos.sputnik ? sputnikCentre(f.t) : 0) - focus);
    if (pos.sputnik) rotation.multiply(sputnikAttitude(f.t));
  } else if (f.starship) {
    const pose = starshipPose(f);
    if (f.deployed) {
      rotation.multiply(new Quaternion().setFromAxisAngle(Y, v3Rotation(f.age)));
      delta.copy(dispenserOffset(f.age));
    } else {
      const stage = f.booster ? pose.heavy : pose.ship;
      rotation.multiply(new Quaternion().setFromEuler(stage.rotation));
      delta.copy(stage.position);
    }
    delta.add(pose.offset).applyQuaternion(basis);
  } else if (f.payload) {
    const { angle, tilt, focus } = falconPose(f);
    rotation.multiply(new Quaternion().setFromAxisAngle(Z, angle + (f.booster ? tilt : 0)));
    delta.copy(focus).negate().applyQuaternion(basis);
    if (!f.booster && f.t >= f.e.deploy) {
      const payload = new Object3D();
      placePayload(payload, f.payload.index, f);
      delta.add(payload.position.applyQuaternion(rotation));
      rotation.multiply(payload.quaternion);
    }
  } else if (pos.artemis) {
    rotation.copy(f.mount.rotation);
    delta.copy(f.mount.origin);
  } else if (pos.lunarMission && f.surface) {
    if (f.t < f.e.detach) {
      // Use the payload adapter as a common datum across separation.
      rotation.multiply(new Quaternion().setFromAxisAngle(Z, -f.pitch * MathUtils.DEG2RAD));
      delta.set(0, f.stack.joint + griffinMount, 0);
    } else {
      rotation.multiply(griffinRotation(f, basis, sun));
      delta.set(-f.surface.focus.x, f.stack.feet, -f.surface.focus.z);
    }
    delta.applyQuaternion(rotation);
  } else if (pos.lunarMission) {
    if (f.eagle && f.columbia) {
      // When following Columbia the model centres its command module.
      rotation.multiply(new Quaternion().setFromAxisAngle(Z, columbiaPitch(f.t)));
    } else {
      const vehicle = new Object3D();
      setApolloAttitude(vehicle, f);
      rotation.multiply(vehicle.quaternion);
      delta.set(0, -apolloCentre(f.t), 0).applyQuaternion(rotation);
    }
  }
  subject.mountOrigin = delta.add(subject.position);
}

export function terrestrialFrame(camera, view, date, sidereal, rotation, sky, point, vehicle, basis, fov) {
  const modelOrigin = point.clone().multiplyScalar(1000);
  const targets = new Map();
  if (!view.body && !vehicle.absent) {
    const flight = vehicle.flight;
    const radius = flight ? MathUtils.clamp((flight.range ?? flight.pose?.range ?? 156) / 3, 1, 65) : 54;
    const subject = target(modelOrigin.clone(), basis.clone(), radius);
    subject.vehicle = true;
    if (flight) mountVehicle(subject, vehicle, basis, sky.sun.value);
    targets.set("subject", subject);
    if (flight?.columbia && flight.t < flight.e.redock) {
      // The active vehicle keeps the stable "subject" id used by saved
      // cameras. Resolve the other vehicle in the same moving flight frame.
      const other = flight.eagle ?? flight.columbia;
      const id = flight.eagle ? "Eagle" : "Columbia";
      const rotation = new Quaternion();
      if (flight.eagle) {
        const vehicle = new Object3D();
        setApolloAttitude(vehicle, flight);
        rotation.copy(vehicle.quaternion);
      } else rotation.setFromAxisAngle(Z, columbiaPitch(flight.t));
      const angle = flight.columbia.rotation * (flight.eagle ? -1 : 1);
      rotation.premultiply(new Quaternion().setFromAxisAngle(Z, angle)).premultiply(basis);
      const companion = target(other.offset.clone().applyQuaternion(basis).add(modelOrigin), rotation, 5);
      companion.vehicle = true;
      targets.set(id, companion);
      subject.label = flight.eagle ? "Columbia" : "Eagle";
      // Keyframes use the vehicle name. A scene reopened while following
      // the other craft must still mount on the one the user chose.
      targets.set(subject.label, subject);
      const eagle = flight.eagle ? companion : subject;
      eagle.eagle = flight.t < flight.e.ascent;
      eagle.landed = eagle.eagle && flight.t >= flight.e.touch;
      if (eagle.landed) eagle.radius = 5;
    }
  }
  targets.set("Earth", target(new Vector3(), new Quaternion(), 6371000));
  for (const name of ["Moon", "Sun"]) {
    const { face, pole, east } = bodyAxes(name, date, sidereal, rotation);
    const orientation = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(face, pole, east.negate()));
    const centre = sky[name].value.clone().applyAxisAngle(Y, -sidereal).multiplyScalar(1000);
    targets.set(name, target(centre, orientation, name === "Moon" ? 1737400 : 695700000));
  }
  const position = view.body || view.mode === "ground" ? sky.eye.value.clone().multiplyScalar(1000)
    : modelOrigin.clone().add(camera.position);
  return { targets, modelOrigin, position, rotation: camera.quaternion.clone(), fov };
}

export function directAircraft(camera, view, plane, flight, radius) {
  const capture = cinematicCapture(view);
  if (!capture) return;
  const modelOrigin = new Vector3(), modelRotation = new Quaternion();
  if (!flight.wright) {
    // Both long-distance aircraft draw their terrain in local east/up/south
    // axes, with the aircraft itself at the origin at every instant.
    const { latitude, longitude, altitude: height } = flight;
    const p = geodeticToEcf({ latitude, longitude, height });
    modelOrigin.set(p.x, p.z, -p.y).multiplyScalar(1000);
    const up = new Vector3().setFromSphericalCoords(1, Math.PI / 2 - latitude, Math.PI / 2 + longitude);
    const east = Y.clone().cross(up).normalize();
    modelRotation.setFromRotationMatrix(new Matrix4().makeBasis(east, up, east.clone().cross(up)));
  }
  const absolute = p => p.clone().applyQuaternion(modelRotation).add(modelOrigin);
  const subject = target(absolute(plane.position), modelRotation.clone().multiply(plane.quaternion), radius);
  subject.vehicle = true;
  subject.model = plane;
  const frame = {
    targets: new Map([["subject", subject]]), modelOrigin, modelRotation,
    position: absolute(camera.position), rotation: modelRotation.clone().multiply(camera.quaternion), fov: camera.fov,
  };
  const pose = directCamera(capture, camera, frame);
  if (pose) {
    camera.position.copy(pose.position).sub(modelOrigin).applyQuaternion(modelRotation.clone().invert());
    camera.near = .04;
    camera.far = Math.max(camera.far, camera.position.distanceTo(plane.position) + 4000);
    camera.setViewOffset(camera.aspect, 1, 0, 0, camera.aspect, 1);
  }
  if (capture.focusTarget === "subject")
    capture.focusPower = focusPlane(camera, plane.position.clone().sub(camera.position));
}
