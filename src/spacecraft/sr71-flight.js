import { MathUtils, Vector3 } from "three";
import { gstime } from "satellite.js";
import { sample } from "./missions.js";
import { beale } from "./sr71-site.mjs";
import { events as e, gateDistance, sr71 } from "./sr71-events.mjs";

const { DEG2RAD: rad, clamp, smoothstep } = MathUtils;
const R = 6371000;
const feet = .3048;
const level = 80600 * feet;
const refuelHeight = 25000 * feet;
const firstSpeed = gateDistance / (e.firstEnd - e.first);
const returnSpeed = gateDistance / (e.record - e.second);
const entrySpeed = 979.2;
const exitSpeed = entrySpeed + 2 * (returnSpeed - entrySpeed) *
  (e.record - e.second) / (e.record - e.unstart);

// Azimuthal equidistant chart centred at modern Edwards AFB. X runs along
// the estimated timing line, Z to starboard. All distances here are metres.
const lat0 = (34 + 54/60 + 29.1182/3600) * rad;
const lon0 = -(117 + 53/60 + 7.9027/3600) * rad;
// A metre east and a metre north at Edwards subtend different angles.
// Match the WGS84 first fundamental form on the course axis. Retain
// SolSim’s spherical radius for rendering, including the sky horizon.
const heading = 70 * rad;
const w0 = Math.sqrt(1 - .00669437999*Math.sin(lat0)**2);
const eastRate = Math.sin(heading)*w0/6378137;
const northRate = Math.cos(heading)*w0**3/6335439.327;
const chartRadius = 1/Math.hypot(eastRate,northRate);
const s = eastRate*chartRadius, c = northRate*chartRadius;
const polar = new Vector3(0, 1, 0);
const centre = new Vector3().setFromSphericalCoords(1, Math.PI/2-lat0, Math.PI/2+lon0);
const east = polar.clone().cross(centre).normalize();
const north = centre.clone().cross(east);
const axis = north.clone().multiplyScalar(c).addScaledVector(east, s);
const side = axis.clone().cross(centre);
function fixed(x, z) {
  const d = Math.hypot(x,z), a = d/chartRadius;
  const scale = d ? Math.sin(a)/d : 1/chartRadius;
  return centre.clone().multiplyScalar(Math.cos(a))
    .addScaledVector(axis, x*scale).addScaledVector(side, z*scale);
}
function project(lat, lon) {
  const p = new Vector3().setFromSphericalCoords(1, Math.PI/2-lat, Math.PI/2+lon);
  const x = p.dot(axis), z = p.dot(side);
  const scale = chartRadius * Math.acos(p.dot(centre)) / Math.hypot(x,z);
  return [x*scale, z*scale];
}
const [x0,z0] = project(beale.latitude, beale.longitude);
// Match the WGS84 north and east scales at the threshold. The inverse
// transform gives exact model coordinates during both ground rolls.
function basis(h) {
  const w = Math.sqrt(1 - .00669437999 * Math.sin(beale.latitude)**2);
  const [x,z] = project(beale.latitude + Math.cos(h)*w**3/6335439.327,
    beale.longitude + Math.sin(h)*w/(6378137*Math.cos(beale.latitude)));
  return [x-x0,z-z0];
}
const [dx,dz] = basis(beale.heading);
const [rx,rz] = basis(beale.heading + Math.PI/2);
const det = dx*rz - dz*rx;
function local(t,x,z,u,v) {
  return [t,x0+dx*x+rx*z,z0+dz*x+rz*z,dx*u+rx*v,dz*u+rz*v];
}

// Elapsed seconds, X, Z, dX/dt, dZ/dt. Hermite spans preserve the tangent
// at each join. The two 25 km spans share the same endpoints in reverse.
// See docs/sr71-flight.md for the limits of the reconstructed track.
const liftX = 100 - 102*e.roll/2;
const touchX = 350;
const releaseX = touchX + (79+41)*10;
const stopX = releaseX + 41*15;
const path = [
  local(e.roll,100,0,0,0),
  local(e.lift,liftX,0,102,0),
  local(80,13500,0,197,0),
  local(180,29400,9150,111,171),
  local(780,96000,111750,111,171),
  [1020,-286000,-421000,-228,240],
  [1320,-389000,-321000,-372,410],
  [1510,-430000,-209000,0,659],
  [1700,-361000,-92000,637,504],
  [1900,-214000,-16000,827,180],
  [e.first,-gateDistance/2,0,firstSpeed,0],
  [e.firstEnd,gateDistance/2,0,firstSpeed,0],
];
// The pilot described a 90° left, then 270° right with an approximately
// 180 statute mile turning diameter. Subdivide each quadrant six times.
const radius = 90 * 1609.344;
const offset = 102500;
const omega = Math.PI/2 / (e.right-e.turn);
const arcSpeed = radius*omega;
for (let i = 0; i <= 24; ++i) {
  const angle = (Math.abs(i-6)-6) * Math.PI/12;
  const sign = i < 6 ? -1 : 1;
  const x = offset + radius * (1 + sign + sign*Math.sin(angle));
  const z = -radius * (1 + sign*Math.cos(angle));
  path.push([e.turn+i*(e.right-e.turn)/6,x,z,arcSpeed*Math.cos(angle),arcSpeed*Math.sin(angle)]);
}
path.push(
  [e.second,gateDistance/2,0,-entrySpeed,0],
  [e.unstart,gateDistance/2 - entrySpeed*(e.unstart-e.second),0,-entrySpeed,0],
  [e.record,-gateDistance/2,0,-exitSpeed,0],
  [e.descend,-80000,0,-890,0],
  [4020,-221000,-136000,0,-761],
  [4230,-228000,-296000,-15,-710],
  [4530,-212000,-471000,95,-423],
  local(4750,14600,47500,-165,-197),
  local(e.tower-65,beale.towerX,13887,0,-228),
  local(e.tower,beale.towerX,beale.towerZ,0,-224),
);
// Pull up past the tower, then a decelerating 270° left turn to final.
const turnRadius = 4550;
for (let i = 0; i <= 9; ++i) {
  const a = i*Math.PI/6;
  const u = i/9;
  const t = e.approach + 193*(.75*u+.25*u*u);
  const v = turnRadius * 1.5*Math.PI / (193*(.75+.5*u));
  path.push(local(t,beale.towerX-turnRadius*(1-Math.cos(a)),
    -turnRadius*(1+Math.sin(a)), -v*Math.sin(a), -v*Math.cos(a)));
}
path.push(
  local(e.touch,touchX,0,79,0),
  local(e.jettison,releaseX,0,41,0),
  local(e.end,stopX,0,0,0),
);
function track(t) {
  const i = path.findLastIndex(p => p[0] <= t);
  const a = path[clamp(i, 0, path.length-2)];
  const b = path[clamp(i+1, 1, path.length-1)];
  const dt = b[0]-a[0], u = clamp((t-a[0])/dt,0,1);
  const value = k => a[k]+(b[k]-a[k])*u*u*(3-2*u) +
    dt*u*(1-u)*((1-u)*a[k+2] - u*b[k+2]);
  const rate = k => (b[k]-a[k])*6*u*(1-u)/dt +
    (1-u)*(1-3*u)*a[k+2] + u*(3*u-2)*b[k+2];
  const x = value(1), z = value(2), vx = rate(1), vz = rate(2);
  const runwayX = ((x-x0)*rz - (z-z0)*rx)/det;
  const runwayZ = ((z-z0)*dx - (x-x0)*dz)/det;
  // Differentiate the chart projection along the instantaneous tangent.
  // No averaging across the timing gates or the unstart.
  const velocity = fixed(x+.05*vx,z+.05*vz)
    .sub(fixed(x-.05*vx,z-.05*vz)).multiplyScalar(chartRadius/.1);
  // Ground speed near Beale uses the local survey scale.
  const uX = (vx*rz-vz*rx)/det, uZ = (vz*dx-vx*dz)/det;
  const near = 1-smoothstep(Math.hypot(runwayX,runwayZ),5000,30000);
  const speed = MathUtils.lerp(velocity.length(),Math.hypot(uX,uZ),near);
  return { x, runwayX, runwayZ, radial: fixed(x,z), velocity, speed, near, uX, uZ };
}

// Height of the airframe datum above mean sea level. Near the ground
// raise it about the main axle while rotating, keeping both tyres tangent.
const height = [
  [0,0],[2,4],[8,57],[35,856],[85,3850],[135,6630],[190,refuelHeight],
  [e.release,refuelHeight],[920,10000],[965,9600],[1150,12900],
  [1500,18300],[1880,22900],[e.first-30,level],[e.turn,level],
  [e.right,23900],[3120,23850],[e.second-25,level],[e.unstart,level],
  [e.unstart+4,level+10],[e.record,level+3],[e.descend,level+3],
  [4020,21100],[4230,19600],[4530,14000],[4750,6600],
  [e.tower-65,750],[e.tower-15,145],[e.tower,145],[e.approach,525],
  [e.approach+30,1070],[e.gearDown,570],[e.touch-40,221],
  [e.touch-10,45],[e.touch-3,10],[e.touch,0],
];
const groundPitch = t => (8.2*smoothstep(t,e.rotate,0)*(1-smoothstep(t,3,12))
  + 8.8*smoothstep(t,e.touch-8,e.touch-2)*(1-smoothstep(t,e.touch+.3,e.touch+5))) * rad;
function altitude(t) {
  const p = groundPitch(t);
  const support = 4.7*Math.sin(p) + (2.02-.34925)*Math.cos(p) + .34925;
  const weight = 1-smoothstep(t,5,30) + smoothstep(t,e.touch-25,e.touch-5);
  const floor = beale.elevation + support;
  return Math.max(floor, sample(height,t,1)+floor*weight);
}
const incidence = [
  [0,8.2],[15,5],[90,4],[190,6.5],[e.release,6.5],[1100,3.5],[1950,2.9],
  [e.descend,2.9],[e.tower,3.2],[e.gearDown,8],[e.touch-12,10],[e.touch,8.8],
];
const fuelKeys = [
  [e.pad,.5],[0,.48],[180,.42],[e.refuel,.405],[e.release,1],
  [e.first,.67],[e.second,.31],[e.tower,.143],[e.end,.103],
];
const throttleKeys = [
  [e.pad,.18],[e.countdown,.7],[e.roll,1],[100,1],[180,.64],[e.refuel,.61],
  [e.release,.77],[770,1],[e.firstEnd,1],[e.turn,.92],[e.right+750,.92],
  [e.second-45,1],[e.record,1],[e.descend,.48],[e.tower-60,.5],[e.tower,.83],
  [e.approach,.85],[e.gearDown,.54],[e.touch-5,.55],[e.touch,.11],[e.end,.08],
];
export function sr71Flight(time) {
  const t = clamp(time,e.pad,e.end);
  const { runwayX, runwayZ, radial, x, velocity:travel, speed, near, uX, uZ } = track(t);
  const latitude = Math.asin(radial.y), longitude = Math.atan2(-radial.z,radial.x);
  const east = polar.clone().cross(radial).normalize(), north = radial.clone().cross(east);
  const h = altitude(t), vertical = (altitude(t+.05)-altitude(t-.05))/.1;
  const w2 = 1-.00669437999*Math.sin(latitude)**2;
  const courseAngle = Math.atan2(travel.dot(east)*w2,travel.dot(north)*(1-.00669437999));
  const runwayAngle = beale.heading + Math.atan2(uZ,uX);
  const correction = MathUtils.euclideanModulo(runwayAngle-courseAngle+Math.PI,2*Math.PI)-Math.PI;
  const heading = speed ? MathUtils.euclideanModulo(courseAngle+near*correction,2*Math.PI) : beale.heading;
  const dt = t-e.unstart;
  const unstart = dt < 0 ? 0 : 1-smoothstep(dt,.4,6);
  const upset = dt < 0 ? 0 : Math.sin(3.2*dt)*Math.exp(-dt*1.05);
  const yaw = 3.2*rad*upset;
  const forward = north.clone().multiplyScalar(Math.cos(heading+yaw))
    .addScaledVector(east,Math.sin(heading+yaw));
  const right = forward.clone().cross(radial);
  const accel = track(t+5).velocity.sub(track(t-5).velocity).multiplyScalar(.1);
  const bankWeight = smoothstep(t,5,20)*(1-smoothstep(t,e.touch-25,e.touch-5));
  const roll = bankWeight*Math.atan(accel.dot(right)/9.81) + 2*rad*upset;
  const freePitch = Math.atan2(vertical,Math.max(speed,1)) + rad*(sample(incidence,t,1)+upset);
  const airborne = smoothstep(t,0,4)*(1-smoothstep(t,e.touch-5,e.touch-2));
  const pitch = freePitch*airborne + groundPitch(t)*(1-airborne);
  forward.applyAxisAngle(right,pitch);
  right.applyAxisAngle(forward,roll);
  const up = right.clone().cross(forward);
  const motion = travel.multiplyScalar(1+h/R).addScaledVector(radial,vertical).multiplyScalar(.001);
  // Estimate the along-course wind and sound speed from the two model
  // entry speeds and the pilot’s Mach 3.29. Fade the correction out below
  // 60,000 ft. No weather sounding for the two passes was recovered.
  const high = smoothstep(h,60000*feet,level);
  const wind = high * (firstSpeed-entrySpeed)/2*(1+level/R);
  const soundSpeed = (firstSpeed+entrySpeed)/2*(1+level/R)/3.29;
  const standard = Math.sqrt(1.4*287.05*
    (288.15-.0065*Math.min(11000,h)+.001*Math.max(0,h-20000)));
  const airspeed = motion.clone().multiplyScalar(1000).addScaledVector(axis,-wind).length();
  const mach = speed === 0 ? 0 : airspeed / MathUtils.lerp(standard,soundSpeed,high);
  const pass = t >= e.first && t <= e.firstEnd ? 1 : t >= e.second && t <= e.record ? 2 : 0;
  const course = pass ? clamp(gateDistance/2+(pass === 1 ? x : -x),0,gateDistance) : 0;
  const distance = t <= 0 ? runwayX-100 : liftX-100+(t >= e.touch ? runwayX-touchX : 0);
  const spikeLoss = smoothstep(dt,0,.5)*(1-smoothstep(dt,.6,6));
  const throttle = sample(throttleKeys,t,1);
  return {
    t:time, e, stage:"SR-71A 958", latitude, longitude, altitude:h/1000, agl:h-beale.elevation,
    point:radial.multiplyScalar((R+h)/1000), forward, right, up, top:up, motion,
    runwayX, runwayZ, heading, yaw, roll, pitch, mach, speed:speed/1000, distance, pass, course,
    gear:1-smoothstep(t,e.gearUp,e.gearUp+14)+smoothstep(t,e.gearDown,e.gearDown+13),
    port:smoothstep(t,e.refuel-20,e.refuel-15)-smoothstep(t,e.release+10,e.release+15),
    chute:smoothstep(t,e.chute,e.chute+1.15), releaseTime:t-e.jettison, releaseDistance: runwayX-releaseX,
    fuel:sample(fuelKeys,t,1), throttle, burner:smoothstep(throttle,.81,1), unstart, spikeLoss,
  };
}

export function sr71Orbit(date) {
  const t = (+date-sr71.start)/1000;
  const f = sr71Flight(t);
  const geo = { latitude:f.latitude, longitude:f.longitude, height:f.altitude };
  const direction = f.forward.clone().applyAxisAngle(polar,gstime(date));
  const velocity = new Vector3(direction.x,-direction.z,direction.y);
  return { geo, pos: { mission:sr71, sr71:true, flight:f, velocity, absent:t<e.pad || t>e.end } };
}
