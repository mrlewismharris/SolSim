import { MathUtils, Vector3 } from "three";
import { events as e } from "../spacecraft/wright-events.mjs";
import { attitude, runX, runZ, gripPoint, leverAngle } from "../spacecraft/wright-flight.js";
import { bulbCentre, plateLens, plateYaw } from "../spacecraft/wright-photograph.js";
import { missionNear } from "./mission-depth.js";
import { spectatorScale } from "./spectator.mjs";

export const wrightCameras = {
  dunes: "Camp and launch rail",
  motor: "Engine and chains",
  controls: "Prone controls",
  balance: "Wingtip attendant",
  truck: "Rail and truck",
  station: "Plate camera and bulb",
  negative: "First photograph",
  chase: "Trailing view",
  profile: "Sand-level tracker",
  spectator: "Ground spectator",
  front: "Forward elevator",
};

export const cuts = [
  [e.pad, "dunes"], [-20, "station"], [e.engine, "motor"], [e.countdown, "balance"], [-1.8, "negative"],
  [e.pitch, "profile"], [e.touch + 2, "front"],
  [e.ready2, "controls"], [e.roll2, "truck"], [e.lift2 + 3.2, "chase"],
  [e.lift2 + 8, "profile"], [e.ready3, "balance"], [e.roll3, "dunes"],
  [e.lift3 + 1, "controls"], [e.lift3 + 8, "chase"], [e.touch3 + 2, "profile"],
  [e.ready4, "motor"], [e.roll4, "balance"], [e.lift4 - .7, "profile"],
  [e.lift4 + 6, "chase"], [e.lift4 + 14, "controls"], [e.steady - 3, "spectator"],
  [e.steady + 5, "front"], [e.steady + 12, "motor"], [e.steady + 19, "chase"],
  [e.hummock - 3, "profile"], [e.touch4 + 1.6, "front"], [e.after + 1, "dunes"],
];

export function wrightAvailable(flight, id) {
  if (!flight || !Object.hasOwn(wrightCameras, id) || flight.t < e.pad || flight.t > e.end) return false;
  const { trial, airborneTime } = flight.wright;
  if (id === "station") return trial === 1 && airborneTime <= 3;
  if (id === "negative") return trial === 1 && airborneTime >= -3 && airborneTime <= 5;
  if (id === "balance") return airborneTime <= 2.5;
  if (id === "truck") return airborneTime <= 3.5;
  if (id === "spectator") return trial === 4 && airborneTime >= 0 && flight.t <= e.touch4;
  return true;
}
export function wrightCamera(mode, flight) {
  if (!mode || !flight) return "";
  const id = mode === "auto" ? cuts.findLast(([t]) => t <= flight.t)?.[1] : mode;
  return wrightAvailable(flight, id) ? id : "";
}

const rad = MathUtils.DEG2RAD;
const vector = (...xyz) => new Vector3(...xyz);

// The controller supplies the unobstructed viewport. Aperture is half the
// required scene width and height, measured at the target in metres.
export function wrightFrame(flight, view, room) {
  const { x, y, z, airborneTime: a, runTime, truckX, elevator } = flight.wright;
  // At high magnification follow the working part, even as it separates
  // from the aircraft. At 1× leave room for both sides of the interaction.
  const detail = MathUtils.smoothstep(view.zoom, 1, 3.5);
  const origin = vector(x,y,z);
  const rotation = attitude(flight.wright);
  const local = xyz => vector(...xyz).applyEuler(rotation).add(origin);
  const id = view.mode === "third" ? flight.cameraId : view.mode;
  const centre = vector(x, y+1.18, z);
  let position, target = centre, up = vector(0,1,0), w = 7.9, h = 3.6;
  function mounted(eye, aim, width, height) {
    position = local(eye);
    target = local(aim);
    up.applyEuler(rotation);
    w = width;
    h = height;
  }
  switch (id) {
    case "spectator": {
      position = vector(160,1.68,-39);
      const scale = spectatorScale(flight.t - (e.steady - 3));
      w = 7.9*scale; h = 3.5*scale;
      break;
    }
    case "motor":
      mounted([1.53,1.52,1.19], [.02,.9,.45], 1.13, .88);
      break;
    case "controls": {
      mounted([1.74,1.31,-1.33], [.46,.87,-.49], .93, .61);
      target.lerp(gripPoint(vector(),leverAngle(elevator)).applyEuler(rotation).add(origin),detail);
      break;
    }
    case "front":
      mounted([6.2,1.74,-3.8], [1.97,1.03,0], 2.9, 1.63);
      break;
    case "truck":
      position = vector(truckX+4.65,.37,2.3);
      target = vector(truckX,.43+.20*Math.min(y,1),0);
      target.y = MathUtils.lerp(target.y,.15,detail);
      w = 2.55; h = 1.34;
      break;
    case "station":
      position = vector(plateLens[0]+1.48,1.35,plateLens[2]+.27);
      target = vector(plateLens[0]-.26,1.27,plateLens[2]+.45);
      target.lerp(vector(...bulbCentre).applyAxisAngle(up,plateYaw).add(vector(...plateLens).setY(0)),detail);
      w = .95; h = .65;
      break;
    case "negative": {
      const sight = vector(Math.cos(plateYaw),-.033,-Math.sin(plateYaw));
      position = vector(...plateLens).addScaledVector(sight,.15);
      target = position.clone().addScaledVector(sight,27);
      target.lerp(centre,detail);
      w = 12.2; h = 6.2;
      break;
    }
    case "balance": {
      const along = runX(runTime), lateral = runZ(runTime);
      position = vector(along+1.96,1.52,lateral+4.18);
      target = vector(along-.42,.9+.21*Math.min(y,1),lateral-.34);
      const release = MathUtils.smoothstep(a,0,.7);
      target.lerp(vector(along+.27-.20*release,1.42+.12*release,lateral-.30+.28*release),detail);
      w = 2.85; h = 1.65;
      break;
    }
    case "dunes": {
      // Keep the camp beyond the rail on the opening move. Once downrange,
      // look back along the course with enough horizon to judge the height.
      // Base the last rise on the local clock so interval holds stay still.
      const open = MathUtils.smoothstep(a, -24, -18);
      const move = MathUtils.smoothstep(a, -7, 34);
      const finish = MathUtils.smoothstep(flight.wright.landedTime, 4, 11);
      const angle = .33+.16*open+.59*move-.38*finish;
      const range = 20-2*open+4*move;
      position = vector(x+range*Math.sin(angle), y+5.2-.98*open+.89*move+5.9*finish,
        z-range*Math.cos(angle));
      target = vector(x+.15, y+1.35, z);
      w = 7.75-.58*open+.8*move; h = 3.81+.23*finish;
      break;
    }
    case "profile":
      position = vector(x+5.6,.94,z+17);
      target = vector(x+.24,y+1.18,z);
      // Allow for the near tip as the Flyer rises above the low tracking camera.
      w = 6.24; h = 3.5;
      break;
    case "chase":
      position = vector(x-16, y+3.95, z-5.6);
      break;
    case "bird":
      position = vector(x, y+19, z);
      up.set(Math.cos(view.yaw*rad),0,-Math.sin(view.yaw*rad));
      h = 7.7;
      break;
    case "horizon":
    case "free": {
      const yaw = view.yaw*rad, pitch = view.pitch*rad;
      position = local([.88,1.1,-.42]);
      target = local([.88 + Math.cos(yaw)*Math.cos(pitch), 1.1 + Math.sin(pitch), -.42 + Math.sin(yaw)*Math.cos(pitch)]);
      up.applyEuler(rotation);
      w = .48; h = .38;
      break;
    }
    default: {
      const yaw = view.yaw*rad, pitch = view.pitch*rad;
      position = vector(17*Math.cos(yaw)*Math.cos(pitch),17*Math.sin(pitch),17*Math.sin(yaw)*Math.cos(pitch)).add(centre);
      position.y = Math.max(.23, position.y);
      h = 3 + 5*Math.abs(Math.sin(pitch));
    }
  }
  const distance = position.distanceTo(target);
  const tangent = Math.max(w/room.width, h/room.height) / distance / view.zoom;
  // The external trackers have open air ahead. Treating them like cockpit
  // lenses quantizes depth to more than a wall thickness downrange. The
  // two detail mounts clear the forward stays by at least 45 cm. Reserve
  // extra space for the lower edge of the frustum at wide angles.
  const detailMount = id === "motor" || id === "controls";
  const exterior = !id || detailMount || ["dunes", "profile", "spectator", "chase", "bird", "front", "negative"].includes(id);
  // missionNear uses half the clearance. Keep the lower edge within
  // two thirds of the camera height even at maximum portrait field of view.
  const edge = Math.hypot(1,tangent);
  const clearance = detailMount ? .4/edge : position.y / Math.max(1,.75*edge);
  const near = missionNear(distance, exterior ? null : { position }, id, clearance);
  return { position, target, up, near, far: 3400, fov: 2*Math.atan(tangent)/rad };
}
