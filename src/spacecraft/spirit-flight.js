import { MathUtils, Vector3 } from "three";
import { gstime } from "satellite.js";
import { sample } from "./missions.js";
import { roosevelt, bourget, tower, fishery } from "./spirit-site.mjs";
import { events as e, spirit } from "./spirit-events.mjs";

const { DEG2RAD: rad, clamp, lerp, smoothstep } = MathUtils;
const feet = .3048, R = 6371000, polar = new Vector3(0, 1, 0);
const axle = .381;
const liftX = 50 + 2500 * feet;
const liftSpeed = 2 * (liftX - 50) / -e.roll;
const turnX = 96, touchX = -260, touchSpeed = 25.3;
const depart = roosevelt.elevation + axle, arrive = bourget.elevation + axle;

// WGS84 distances per radian at the geodetic latitude. Only the rendering
// sphere below uses SolSim's mean radius. The local charts have east/west
// runways with increasing Z to starboard.
function scale(lat) {
  const w = Math.sqrt(1 - .00669437999014 * Math.sin(lat) ** 2);
  return { north: 6335439.32729 / w ** 3, east: 6378137 * Math.cos(lat) / w };
}
function local(site, lat, lon) {
  const { north, east } = scale(site.latitude), s = Math.sin(site.heading);
  return [(lon - site.longitude) * east * s, (site.latitude - lat) * north * s];
}
const path = [];
function station(t, site, x, z, vx, vz) {
  const { north, east } = scale(site.latitude), s = Math.sin(site.heading);
  path.push([t, site.latitude - z*s/north, site.longitude + x*s/east, -vz*s/north, vx*s/east]);
}
function fix(t, lat, lon, speed, heading) {
  const { north, east } = scale(lat * rad);
  path.push([t, lat*rad, lon*rad, speed*Math.cos(heading*rad)/north, speed*Math.sin(heading*rad)/east]);
}
// Successive arcs share position and tangent. Sample each 30 degrees or
// less so cubic interpolation retains the intended turning radius.
function arc(t, site, cx, cz, radius, start, sweep, seconds) {
  const n = Math.ceil(Math.abs(sweep)/30), rate = sweep*rad/seconds;
  for (let i = 0; i <= n; i++) {
    const a = (start + sweep*i/n)*rad, x = radius*Math.sin(a), z = -radius*Math.cos(a);
    station(t + seconds*i/n, site, cx + x, cz + z, -z*rate, x*rate);
  }
}

station(e.roll, roosevelt, 50, 0, 0, 0);
station(e.lift, roosevelt, liftX, 0, liftSpeed, 0);
station(e.tractor, roosevelt, roosevelt.tractorX, 0, 38, 0);
station(e.wires, roosevelt, roosevelt.wiresX, 0, 38, 0);
station(37, roosevelt, 2220, 94, 40, 6);
station(120, roosevelt, 5700, -900, 41, -21);
fix(e.sound, 40.84, -73.38, 45, 59);
fix(3600, 41.46, -71.79, 46, 58);
fix(e.cape, 42.23, -70.22, 47, 59);
fix(e.nova, 44.19, -66.16, 47, 61);
fix(25200, 45.58, -61.54, 42, 70);
fix(29280, 46.02, -59.85, 37, 74);
fix(36000, 46.72, -55.94, 49, 77);
fix(e.johns, 47.56, -52.71, 55, 69);

// An immediate turn back into clear air and a second turn around the
// cloud. The timing, direction, radius and weather extent are estimates.
const storm = { latitude: 48.69*rad, longitude: -48.77*rad, heading: Math.PI/2 };
arc(e.ice, storm, 0, 0, 680, -20, 180, 47);
const reversal = 680*Math.PI*25/47;
const sin = Math.sin(20*rad), cos = Math.cos(20*rad);
arc(e.ice+72, storm, 1360*sin-reversal*cos, 1360*cos+reversal*sin, 680, -20, -180, 47);
fix(e.dawn, 51.12, -35.22, 56, 81);
fix(e.blind, 51.65, -26.95, 56, 88);
fix(91000, 51.43, -14.62, 55, 97);

// Two circuits and a low pass north of the boat. The second circuit
// finishes with the throttle briefly closed for the shouted question.
arc(e.boats-120, fishery, 0, 427, 450, 0, 720, 120);
fix(97200, 51.64, -10.58, 45, 66);
// The coastline on the finer Kerry grid crosses the route about ten
// seconds after this offshore fix. Keep that visual cue independent.
fix(97740, 51.81, -10.34, 43, 98);
fix(100800, 51.14, -8.14, 54, 111);
fix(e.england, 50.19, -5.67, 51, 107);
fix(106900, 50.26, -4.15, 49, 94);
fix(e.cherbourg, 49.64, -1.62, 48, 103);

// Pass around the Eiffel Tower, overfly Le Bourget and continue about
// 4½ mi northeast before turning back to inspect the airfield.
arc(e.paris-70, tower, 0, 0, 1000, 0, 315, 140);
station(119815, bourget, 0, 0, -30, 30);
arc(120000, bourget, -5510, 4590, 650, 135, 180, 76);
station(e.field, bourget, 0, 0, 37, 0);
arc(120305, bourget, 2200, 540, 540, 0, 180, 50);
arc(120477, bourget, -2100, 540, 540, 180, 180, 55);
station(e.touch, bourget, touchX, 0, touchSpeed, 0);
// After coming to rest, taxi through a half turn in twelve seconds.
// Ease up to walking pace so the body and wheels agree even near zero speed.
for (let j = 0; j <= 24; j++) {
  const u = (j/24)**2, a = Math.PI*u*u*(2-u), rate = Math.PI*u*(4-3*u)/12;
  const x = 8*Math.sin(a), z = -8*Math.cos(a);
  station(e.turn+12*u, bourget, turnX+x, 8+z, -z*rate, x*rate);
}
station(e.end, bourget, 75, 16, 0, 0);

function segment(t) {
  return clamp(path.findLastIndex(p => p[0] <= t), 0, path.length-2);
}
function track(t, i = segment(t)) {
  const a = path[i], b = path[i+1], dt = b[0]-a[0];
  const u = clamp((t-a[0])/dt,0,1);
  const angle = k => a[k] + (b[k]-a[k])*u*u*(3-2*u) +
    dt*u*(1-u)*((1-u)*a[k+2] - u*b[k+2]);
  const rate = k => (b[k]-a[k])*6*u*(1-u)/dt +
    (1-u)*(1-3*u)*a[k+2] + u*(3*u-2)*b[k+2];
  const latitude = angle(1), longitude = angle(2);
  const { north, east } = scale(latitude);
  const vn = north*rate(1), ve = east*rate(2);
  return { latitude, longitude, vn, ve, speed: Math.hypot(vn, ve) };
}
// Integrate each curve by eight-point Gauss–Legendre quadrature.
// A prefix table keeps arbitrary seeks and the ground-track instrument independent of fps.
const nodes = [.18343464249565, .52553240991633, .79666647741363, .96028985649754];
const weights = [.36268378337836, .31370664587789, .22238103445337, .10122853629038];
function length(i, stop) {
  const h = (stop-path[i][0])/2, mid = stop-h;
  let sum = 0;
  for (let j=0; j<nodes.length; j++) {
    const offset = nodes[j]*h;
    sum += weights[j]*(track(mid-offset,i).speed + track(mid+offset,i).speed);
  }
  return sum*h;
}
const prefix = [0];
for (let i=1; i<path.length; i++) prefix.push(prefix[i-1]+length(i-1,path[i][0]));

const landingRange = prefix[segment(e.touch)]-prefix[1];

// Height of the main axle, metres above MSL. The shape-preserving spline
// holds the tyre tangent on the ground and through the tail's pitch change.
const profile = [
  [0,depart], [e.tractor,depart+2+15*feet], [e.wires,depart+8+20*feet],
  [60,98], [200,194], [e.sound,216], [3600,500*feet], [5300,264],
  [6600,173], [e.cape,150*feet], [9000,87], [e.waves,10*feet],
  [14400,200*feet], [e.nova,176], [20400,410], [23100,385], [25200,315],
  [26900,393], [29280,161], [32000,52], [36000,300*feet],
  [37500,419], [39400,570], [e.johns,420], [42000,800*feet],
  [e.fog,7500*feet], [e.ice-300,10000*feet], [e.ice+120,10000*feet],
  [51000,2910], [57600,10000*feet], [e.dawn,2640], [69600,27],
  [72000,1500*feet], [78900,1500*feet], [82000,48], [86400,10*feet],
  [90500,36], [e.boats-160,31], [e.boats-23,25], [e.boats,7],
  [e.boats+70,41], [97200,55], [97740,460], [98500,643], [100800,153],
  [e.england,1500*feet], [106900,1500*feet], [108900,231], [e.cherbourg,390],
  [115200,650], [e.paris-70,4000*feet], [e.paris+70,4000*feet], [119815,975],
  [120000,633], [120076,501], [e.field,104], [120320,232], [120470,196],
  [e.approach,107], [e.touch-10,58], [e.touch-3,45], [e.touch,arrive],
];

// Piecewise linear RPM and throttle. Integrate both analytically from
// engine start so spinning, fuel and shutdown also reproduce on rewind.
const engine = [
  [e.pad,0,0], [e.start,0,0], [e.start+2,680,.14], [e.countdown,850,.22],
  [e.roll,1800,1], [32,1800,1], [36,1750,.91], [e.sound,1670,.82],
  [e.cape,1710,.86], [e.nova,1630,.77], [e.johns,1530,.69],
  [42000,1700,.91], [e.fog,1710,.95], [e.ice,1660,.85], [51000,1500,.65],
  [e.dawn,1450,.61], [e.blind,1390,.56], [e.boats-10,1330,.5],
  [e.boats-2,1020,.17], [e.boats+2,1050,.17], [e.boats+6,1420,.59],
  [97200,1470,.65], [e.england,1720,.91], [e.cherbourg,1710,.88],
  [e.paris,1550,.69], [e.field,1400,.59], [120480,1360,.48],
  [e.approach,1150,.26], [e.touch,650,.11], [e.turn,750,.16], [e.turn+1,940,.26],
  [e.cutoff-1,650,.11], [e.cutoff,570,0], [e.cutoff+2,0,0], [e.end,0,0],
];
function power(t) {
  let turns = 0, used = 0, rpm = 0, throttle = 0;
  for (let i=1; i<engine.length && engine[i-1][0]<t; i++) {
    const a = engine[i-1], b = engine[i];
    const dt = Math.min(b[0],t) - a[0], u = dt/(b[0]-a[0]);
    rpm = lerp(a[1],b[1],u);
    throttle = lerp(a[2],b[2],u);
    turns += (a[1]+rpm)*dt/120;
    used += (a[2]+throttle)*dt/2;
  }
  return { rpm, throttle, used, propeller: (turns%1)*2*Math.PI };
}
const consumption = 365 / (450*power(e.cutoff).used);

export function spiritFlight(time) {
  const t = clamp(time,e.pad,e.end), i = segment(t);
  const { latitude, longitude, vn, ve, speed } = track(t,i);
  const runway = t < e.dawn ? roosevelt : bourget;
  const [runwayX, runwayZ] = local(runway,latitude,longitude);
  const [towerX, towerZ] = local(tower,latitude,longitude);
  const [boatX, boatZ] = local(fishery,latitude,longitude);
  const range = Math.max(0,prefix[i]+length(i,Math.max(t,e.roll))-prefix[1]);
  const distance = t <= 0 ? Math.max(0, runwayX-50) : prefix[1] + Math.max(0,range-landingRange);
  // Unbraked wheels coast down after liftoff and spin up on contact.
  // Integrate linear speed ramps in metres of tread travel.
  const coast = clamp(t,0,12), spin = clamp(t-e.touch,0,.1);
  const wheelTravel = distance + liftSpeed*coast*(1-coast/24) - touchSpeed*spin*(1-spin/.2);
  const h = sample(profile,t,1);
  const vertical = (sample(profile,t+.05,1) - sample(profile,t-.05,1))/.1;
  const radial = new Vector3().setFromSphericalCoords(1, Math.PI/2-latitude, Math.PI/2+longitude);
  const east = polar.clone().cross(radial).normalize(), north = radial.clone().cross(east);
  const resting = t >= e.touch && t <= e.turn ? bourget.heading : roosevelt.heading;
  const heading = speed > 1e-6 ? MathUtils.euclideanModulo(Math.atan2(ve,vn),2*Math.PI) : resting;
  const right = east.clone().multiplyScalar(Math.cos(heading)).addScaledVector(north,-Math.sin(heading));
  const before = track(t-2), after = track(t+2);
  const lateral = ((after.ve-before.ve)*Math.cos(heading)-(after.vn-before.vn)*Math.sin(heading))/4;
  const flying = smoothstep(t,0,6)*(1-smoothstep(t,e.touch-6,e.touch));
  const slip = smoothstep(t,e.approach,e.touch-21)*(1-smoothstep(t,e.touch-9,e.touch-2));
  const roll = flying*Math.atan(lateral/9.81) - 6*rad*slip;
  const yaw = 11*rad*slip;
  const onGround = t<e.dawn ? 12 - 10*smoothstep(t,e.tail-3,e.tail+5) + 3*smoothstep(t,-5,0)
    : 8 + 4*smoothstep(t,e.touch+3,e.touch+11);
  const airborne = Math.atan2(vertical,Math.max(speed,1)) +
    rad*(3.5 + 2*(1-smoothstep(t,0,300)) + 4*smoothstep(t,e.approach,e.touch-10));
  const pitch = lerp(onGround*rad,airborne,flying);
  right.applyAxisAngle(radial,-yaw);
  const forward = radial.clone().cross(right).applyAxisAngle(right,pitch);
  right.applyAxisAngle(forward,roll);
  const up = right.clone().cross(forward);
  const motion = north.multiplyScalar(vn).addScaledVector(east,ve).addScaledVector(radial,vertical).multiplyScalar(.001);
  const { rpm, throttle, used, propeller } = power(t);
  const ice = smoothstep(t,e.ice-12,e.ice)*(1-smoothstep(t,e.ice+100,57600));
  return {
    t:time, e, stage:"Ryan NYP", latitude, longitude, altitude:h/1000,
    agl:h-runway.elevation*(1-smoothstep(Math.hypot(runwayX-(runway.centre ?? 0),runwayZ),1900,3300)),
    point:radial.multiplyScalar((R+h)/1000), forward, right, up, top:up, motion,
    runway, runwayX, runwayZ, towerX, towerZ, boatX, boatZ, heading, yaw, roll, pitch,
    speed:speed/1000, distance, wheelTravel, range, ice, rpm, throttle, propeller, fuel:1-used*consumption,
  };
}

export function spiritOrbit(date) {
  const t = (+date-spirit.start)/1000;
  const f = spiritFlight(t);
  const geo = { latitude:f.latitude, longitude:f.longitude, height:f.altitude };
  const direction = f.forward.clone().applyAxisAngle(polar,gstime(date));
  const velocity = new Vector3(direction.x,-direction.z,direction.y);
  return { geo, pos: { mission:spirit, spirit:true, flight:f, velocity, absent:t<e.pad || t>e.end } };
}
