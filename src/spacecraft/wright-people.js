// Seven anonymous figures demonstrate the jobs at the rail. No portrait
// assets or motion capture. See docs/wright-people.md for evidence limits.
import * as T from "three";
import { runX, runZ, gripPoint, leverAngle } from "./wright-flight.js";
import { tailor, wool } from "./wright-tailoring.js";
import { plateCamera, bulbCentre } from "./wright-photograph.js";

const { sin, cos, PI, sqrt, max, min, atan2, abs } = Math;
const { clamp, lerp, smoothstep } = T.MathUtils;
const V = T.Vector3;
const down = new V(0,-1,0), axis = new V(), pole = new V(), wrist = new V();
const target = new V(), yAxis = new V(0,1,0);
const on = (out, base, x, y, z) => out.set(x,y,z).applyQuaternion(base.bone.quaternion).add(base.bone.position);
const basic = {
  coat: 0x4f4a43, trousers: 0x433e39, shirt: 0xe8dcc1, leather: 0x402b21,
  skin: 0xd8956b, hair: 0x513221, hat: 0x423830, glove: 0x8c5831,
};
const navy = { coat: 0x323f4b, trousers: 0x333638, hat: 0x293542, heavy: true, service: true };
const spectators = [
  { x:-3.2, z:-7.7, height:1.01, build:1.09, ...navy, coat:0x39454c, hat:0x353531, cap:"knit", beard:true, hair:0x674331 },
  { x:-2, z:-8.5, height:.96, build:1.02, ...navy, cap:"service", scarf:0x795940, skin:0xb9754d },
  { x:-2.4, z:-9.3, height:.92, build:.89, coat:0x866749, scarf:0x8a382b, hat:0x543622, cap:"knit" },
  { x:-3.1, z:-10.8, height:1.03, build:1.08, heavy:true, coat:0x584d42, hat:0x403a2d, hair:0x8c7e68, whiskers:true },
];

// The knee or elbow lies on the circle defined by two bone lengths.
// The projected pole picks the anatomical side of that circle.
function bend({ upper, lower }, goal, a, b, x, y, z) {
  const start = upper.bone.position, hinge = lower.bone.position;
  axis.subVectors(goal,start);
  const d = clamp(axis.length(),abs(a-b)+.001,a+b);
  axis.normalize();
  pole.set(x,y,z).addScaledVector(axis,-pole.dot(axis)).normalize();
  const along = (a*a - b*b + d*d) / (2*d);
  hinge.copy(start).addScaledVector(axis,along).addScaledVector(pole,sqrt(max(0,a*a-along*along)));
  upper.bone.quaternion.setFromUnitVectors(down,axis.subVectors(hinge,start).normalize());
  lower.bone.quaternion.setFromUnitVectors(down,axis.subVectors(goal,hinge).normalize());
}

function reach(arm, body, target, pitch, yaw, roll, relax, prone = false) {
  const s = arm.sign;
  on(arm.upper.bone.position,body,0,.487,s*.195);
  const hand = arm.end.bone;
  hand.position.copy(target);
  hand.rotation.set(roll,yaw,pitch,"YZX");
  const fingers = arm.fingers.bone;
  on(fingers.position,arm.end,.027,0,.027*s);
  fingers.quaternion.setFromAxisAngle(yAxis,-s*relax).premultiply(hand.quaternion);
  on(wrist,arm.end,-.074,0,s*.01);
  bend(arm,wrist,.30,.277,-1,prone ? -.61 : -.55,s*(prone ? .18 : .34));
}

function look(rig, time, pitch, yaw, roll) {
  const { head, body, eyes } = rig;
  on(head.bone.position,body,.025,.60,0);
  head.bone.rotation.set(roll,yaw,pitch,"YZX");
  // Brief eye movements independent of the slower head turn. Keep the
  // gaze within the sculpted eyelids and deterministic during scrubbing.
  const focus = Math.tanh(5*sin(2.7*time+.4*sin(7*time)));
  on(eyes.bone.position,head,0,.042+.00038*sin(3.3*time),.0016*focus);
  eyes.bone.quaternion.copy(head.bone.quaternion);
  // A long and a shorter interval keep the blink out of step with gait.
  const t = T.MathUtils.euclideanModulo(time + .7*sin(.83*time), 4.7);
  eyes.bone.scale.y = .10 + .90*smoothstep(abs(t-1.28),.015,.094);
}

function finish(rig) {
  for (const bone of rig.bones) bone.updateMatrixWorld();
}

function fly(rig, f) {
  const { pelvis, body, legs, arms } = rig;
  const { time, warp, pitch, bank, elevator, runTime, landedTime } = f;
  const breath = sin(2.01*time), brace = smoothstep(runTime,-2,0) * (1-smoothstep(landedTime,.13,.89));
  const jolt = sin(clamp(landedTime,0,.34)*PI/.34)**2;
  const z = -.454+warp;
  pelvis.bone.position.set(.10,.725,z);
  pelvis.bone.rotation.set(0,-warp*.85,-1.43,"YZX");
  body.bone.position.copy(pelvis.bone.position);
  body.bone.rotation.set(.013*breath,1.44*warp,-1.146-.043*brace-.063*jolt+.009*breath,"YZX");
  for (const leg of legs) {
    const { sign, upper, lower, end } = leg;
    upper.bone.position.set(.10,.725,z+.095*sign);
    lower.bone.position.set(-.326,.638,-.454+.104*sign+warp*.45);
    end.bone.position.set(-.751,.711,-.454+.108*sign);
    upper.bone.quaternion.setFromUnitVectors(down,axis.subVectors(lower.bone.position,upper.bone.position).normalize());
    lower.bone.quaternion.setFromUnitVectors(down,axis.subVectors(end.bone.position,lower.bone.position).normalize());
    end.bone.rotation.set(.055*sign,0,-1.90);
  }
  const lever = leverAngle(elevator);
  gripPoint(target,lever);
  reach(arms[0],body,target,lever,0,0,0,true);
  reach(arms[1],body,target.set(.65,.62,-.165),-.35,0,-PI/2,0,true);
  const glance = smoothstep(runTime,-5,-4) * (1-smoothstep(runTime,-3.6,-2.5));
  look(rig,time,-.255-.62*pitch-.13*jolt-.21*glance+.013*breath,
    -.54*glance+.026*sin(.8*time)+.39*warp,-.58*bank);
  finish(rig);
}

// A distance-based run followed by deceleration on the sand. Each strike
// has a fixed world contact point. Both the animation and the prints below
// read this table directly so an arbitrary time seek leaves the same trail.
const strikes = [1.04,1.71,2.25,2.75,3.21,3.63,4.04,4.44,4.81,5.18,5.53,5.88,6.21,6.53,6.85,7.17,7.48,7.82,8.17,8.62];
function stride(sign) {
  const steps = [{ t:0, x:runX(0)+sign*.115, z:runZ(0)+sign*.135, raise:sign<0 ? .13 : 1.08 }];
  strikes.forEach((t,i) => {
    if (i % 2 !== (sign+1)/2) return;
    const period = (strikes[i+1] ?? 9.14)-t;
    const running = smoothstep(t,2,4.6)*(1-smoothstep(t,7.65,8.35));
    const sideways = smoothstep(t,7.42,7.8);
    steps.push({
      t, x:runX(t+lerp(.5,.283,running)*period) + sign*.093*smoothstep(t,7.8,8.6),
      z:runZ(t+.23*period)+sign*(.13-.044*running+.076*sideways),
      raise:t+period*lerp(1.014,.62,running),
      toe:t+period*lerp(.68,.34,running),
    });
  });
  return steps;
}
const tracks = [stride(-1),stride(1)];

// The boot pivots at the ball on push-off and the heel on contact. Sand
// clearance is measured at the lowest corner of the outsole, not the ankle.
function plant(leg, x, z, lift, pitch) {
  const boot = leg.end.bone;
  boot.rotation.set(0,0,pitch);
  const pivot = pitch > 0 ? -.081 : .202;
  boot.position.set(x+pivot*(1-cos(pitch))-.1*sin(pitch),
    lift+.1*cos(pitch)-pivot*sin(pitch),z);
}

function step(leg, t, cx, cz, track) {
  const i = max(0,track.findLastIndex(s=>s.t<=t));
  const here = track[i], next = track[i+1];
  const phase = next ? clamp((t-here.raise)/(next.t-here.raise),0,1) : 0;
  const drive = next ? smoothstep(next.x-here.x,.45,1.78) : 0;
  const swing = smoothstep(phase,0,1);
  const x = lerp(here.x,next?.x ?? here.x,swing);
  const z = lerp(here.z,next?.z ?? here.z,swing);
  const toe = next && here.toe ? smoothstep(t,here.toe,here.raise) : 0;
  const pitch = -(.31+.17*drive)*toe*(1-smoothstep(phase,0,.66))
    - sin(PI*phase)*((.30+.54*drive)*cos(.83*PI*phase)+.18*drive);
  const lift = (.049+.095*drive) * sin(PI*phase)**2;
  plant(leg,x-cx,z-cz+leg.sign*.024*sin(PI*phase),lift,pitch);
}

function stand(rig, cx, cy, cz, yaw, lean, twist) {
  const { pelvis, body, legs } = rig;
  pelvis.bone.position.set(cx,cy,cz);
  pelvis.bone.rotation.set(0,yaw,-.05);
  for (const leg of legs) {
    const a = on(leg.upper.bone.position,pelvis,0,0,leg.sign*.095);
    const b = leg.end.bone.position;
    const span = (a.x-b.x)**2 + (a.z-b.z)**2;
    const reachY = sqrt(max(0,.861**2-span));
    pelvis.bone.position.y -= max(0,a.y-b.y-reachY);
  }
  for (const leg of legs) {
    on(leg.upper.bone.position,pelvis,0,0,leg.sign*.095);
    bend(leg,leg.end.bone.position,.433,.432,1,0,leg.sign*.13);
  }
  body.bone.position.copy(pelvis.bone.position);
  body.bone.rotation.set(.5*cz,twist,-lean,"YZX");
}

function attend(rig, f) {
  const t = f.runTime, a = f.airborneTime;
  const x = runX(t), z = runZ(t);
  rig.mesh.position.set(x,0,z);
  for (let i=0; i<2; i++) step(rig.legs[i],t,x,z,tracks[i]);
  const swing = rig.legs[1].end.bone.position.x - rig.legs[0].end.bone.position.x;
  const running = smoothstep(t,0,5)*(1-smoothstep(a,.42,1.47));
  const release = smoothstep(a,0,.385), rest = smoothstep(a,.25,1);
  const breath = sin(f.time*1.9);
  const i = strikes.findLastIndex(v=>v<=t);
  const start = strikes[i] ?? 0, period = (strikes[i+1] ?? 9.1)-start;
  const beat = clamp((t-start)/period,0,1);
  const bounce = -.025*sin(2*PI*beat)*running - .01*cos(2*PI*beat)*(1-running);
  stand(rig,0,.944+.003*breath-.051*running+bounce*smoothstep(t,0,1),-.013-.028*swing-.06*rest,
    .10*swing,.073+.15*running*(1-rest)-.038*rest,.11-.12*swing+.21*rest);
  rig.body.bone.rotation.x -= .058*rest;
  const { arms, body } = rig;
  const y = body.bone.position.y;
  const hold = target.set(.24,1.29+.009*breath,-.61);
  // Release in the world frame. Do not follow a banking wing downrange.
  hold.lerp(wrist.set(.19+.19*swing-.082*rest,y+.18-.242*rest,-.319),release);
  const opening = smoothstep(a,-.067,.04);
  reach(arms[0],body,hold,-.32*release-.80*rest,1.03*(1-release),0,1.38*opening-.48*rest);
  const pump = running*(1-rest);
  target.set(.19-.24*swing+.064*pump-.098*rest,
    y-.052+.215*pump-.115*swing+.058*rest+.005*breath,.28+.018*running-.057*rest);
  reach(arms[1],body,target,-.80+.50*pump-.47*swing,0,0,.61-.25*pump);
  const track = min(1.14,atan2(z-f.z,max(.01,f.x-x)));
  look(rig,f.time+.73,-.15-.098*(1-release)+.167*release+.019*breath,
    lerp(.67,track,release)+.012*sin(3*t),-.034*swing);
  finish(rig);
}

function watch(rig, f, index, camera) {
  const { mesh, legs, body, arms } = rig;
  const phase = 1.57*index + .17, time = f.time;
  const breath = sin(time*1.67+phase);
  const shift = sin(.71*time+phase);
  const { x,z } = rig.station;
  const bearing = atan2(z-f.z,f.x-x) - rig.yaw;
  const elevation = atan2(f.y-.62,Math.hypot(f.x-x,f.z-z));
  const twist = clamp(.29*bearing,-.33,.33);
  for (const leg of legs)
    plant(leg,leg.sign*.105*sin(phase),leg.sign*(.151+.026*cos(phase)),0,0);
  const anticipation = camera && f.trial === 1
    ? smoothstep(f.airborneTime,-2.2,.85)*(1-smoothstep(f.airborneTime,1.1,2.3)) : 0;
  stand(rig,.014*shift,.941+.004*breath,.026*shift,0,
    .058+.034*cos(phase)+.016*breath+.127*anticipation,twist);
  const y0 = body.bone.position.y;
  for (const arm of arms) {
    const s = arm.sign;
    const pocket = (index === 0 && s > 0) || index === 3;
    target.set(.083+.011*breath,y0-.129+.005*breath,.281*s);
    if (camera && s < 0) target.set(...bulbCentre).sub(mesh.position);
    // The gloves follow the pockets and scarf as the coat turns. Allow
    // for the back of each glove between its grip pivot and the fabric.
    else if (pocket) on(target,body,.135,.097,.145*s);
    else if (index === 2) on(target,body,.187,.22-.04*s,.047*s);
    else if (index === 1 && s<0) on(target,body,.226,.422,-.072);
    const pitch = camera && s < 0 ? 0 : pocket ? -.81 : index === 2 ? .25 : index === 1 && s < 0 ? .93 : -1.22;
    reach(arm,body,target,pitch,pocket || index===2 ? s*.84 : 0,0,
      camera && s<0 ? .13*(1-anticipation) : pocket || index===2 ? .82 : 1.47+.08*breath);
  }
  look(rig,time+phase,clamp(elevation,-.24,.32)-.05+.02*breath,
    clamp(bearing,-1.10,1.10)+.017*shift,.023*shift);
  finish(rig);
}

// Instanced soft contact marks and boot prints. Real directional shadows
// come from the skinned figures themselves in the mission shadow pass.
function impressions(ground) {
  const texels = new Uint8Array(64*64*4);
  for (let i=0;i<4096;i++) {
    const u = (i%64-31.5)/32, v = ((i>>6)-31.5)/32;
    texels.set([255,255,255,255*max(0,1-u*u-v*v)**2],i*4);
  }
  const map = new T.DataTexture(texels,64,64);
  map.needsUpdate = true;
  map.magFilter = T.LinearFilter;
  const plane = new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const marks = new T.InstancedMesh(plane,
    new T.MeshBasicMaterial({ color:0x3c2b1d, transparent:true, opacity:.38, map, depthWrite:false }),64);
  marks.name = "Steps in the sand";
  ground.add(marks);
  const shade = projectedShadows(ground,plane,map);
  const matrix = new T.Matrix4(), point = new V();
  const stamp = (x,z,l,w) => marks.setMatrixAt(marks.count++,
    matrix.makeScale(l,1,w).setPosition(x,.009,z));
  return (f,rigs,daylight) => {
    marks.count = 0;
    for (const track of tracks) for (const p of track) if (p.t<=f.runTime) {
      stamp(p.x+.116,p.z,.256,.132);
      stamp(p.x-.016,p.z,.144,.121);
    }
    for (const rig of rigs) {
      for (const leg of rig.legs) {
        const boot = leg.end.bone.position;
        if (boot.y>.17) continue;
        point.set(boot.x+.053,0,boot.z).multiply(rig.mesh.scale)
          .applyQuaternion(rig.mesh.quaternion).add(rig.mesh.position);
        if (rig.camera) point.applyQuaternion(rig.camera.quaternion).add(rig.camera.position);
        stamp(point.x,point.z,.55,.31);
      }
    }
    marks.instanceMatrix.needsUpdate = true;
    marks.boundingSphere = null;
    shade(f,rigs,daylight);
  };
}

// The 24 m shadow map follows the Flyer. As the crew pass out of that
// frustum, project soft silhouettes of their joints onto the level flats.
function projectedShadows(ground,plane,map) {
  const fallback = new V(-.82,.52,.3).normalize();
  const a = new V(), b = new V(), c = new V(), right = new V(), up = new V(), local = new V();
  const matrix = new T.Matrix4(), scale = new V(), transform = new T.Matrix4();
  const shadows = Array.from({ length:6 },()=>{
    const material = new T.MeshBasicMaterial({
      color:0x322a1f, map, transparent:true, depthWrite:false, polygonOffset:true,
      polygonOffsetUnits:-2, polygonOffsetFactor:-1,
    });
    const shadow = new T.InstancedMesh(plane,material,16);
    shadow.name = "Distant shadow on the sand";
    ground.add(shadow);
    return shadow;
  });
  function segment(mesh, start, end, width) {
    const dx = end.x-start.x, dz = end.z-start.z;
    const length = Math.hypot(dx,dz);
    matrix.makeRotationY(-atan2(dz,dx));
    matrix.scale(scale.set(length*1.36+width*.5,1,width));
    matrix.setPosition((start.x+end.x)*.5,.006,(start.z+end.z)*.5);
    mesh.setMatrixAt(mesh.count++,matrix);
  }
  return (f,rigs,sun=fallback) => {
    right.crossVectors(yAxis,sun).normalize();
    up.crossVectors(sun,right).normalize();
    const project = (out,p) => {
      out.copy(p).applyMatrix4(transform);
      return out.addScaledVector(sun,-out.y/max(.1,sun.y));
    };
    for (let i=0; i<rigs.length; i++) {
      const rig = rigs[i], shadow = shadows[i];
      const { mesh, camera, legs, pelvis, head, arms } = rig;
      transform.compose(mesh.position,mesh.quaternion,mesh.scale);
      if (camera) {
        camera.updateMatrix();
        transform.premultiply(camera.matrix);
      }
      a.setFromMatrixPosition(transform);
      // Measure the boot contact from the moving light's target, one
      // metre above the sand. The low sun can put feet outside the
      // shadow map well before the rest of the figure crosses its edge.
      a.sub(local.set(f.x,1,f.z));
      const radius = max(abs(right.dot(a)),abs(up.dot(a)));
      shadow.material.opacity = .37*smoothstep(radius,10.55,12.22);
      shadow.visible = shadow.material.opacity > 0;
      shadow.count = 0;
      if (!shadow.visible) continue;
      project(a,pelvis.bone.position);
      project(b,head.bone.position);
      segment(shadow,a,b,.84);
      segment(shadow,b,project(c,local.copy(head.bone.position).addScaledVector(yAxis,.13)),.42);
      for (const leg of legs) {
        project(c,leg.end.bone.position);
        segment(shadow,a,c,.34);
        segment(shadow,c,project(b,local.copy(leg.end.bone.position).setY(0)),.29);
      }
      for (const arm of arms) {
        project(a,arm.upper.bone.position);
        project(b,arm.lower.bone.position);
        project(c,arm.end.bone.position);
        segment(shadow,a,b,.28);
        segment(shadow,b,c,.25);
      }
      if (camera) {
        transform.copy(camera.matrix);
        project(a,local.set(-.16,1.17,0));
        project(b,local.set(-.16,1.39,0));
        segment(shadow,a,b,.51);
        for (let j=0; j<3; j++) {
          const t = j*PI*2/3;
          project(c,local.set(-.16+.42*cos(t),0,-.42*sin(t)));
          segment(shadow,a,c,.073);
        }
      }
      shadow.instanceMatrix.needsUpdate = true;
      shadow.boundingSphere = null;
    }
  };
}

export function createWrightPeople() {
  const material = wool(), pilot = new T.Group(), ground = new T.Group();
  pilot.name = "Prone flight controls";
  ground.name = "Rail crew and witnesses";
  const figure = (parent,name,style) => {
    const rig = tailor(name,{ ...basic, ...style },material);
    parent.add(rig.mesh);
    return rig;
  };
  const operator = figure(pilot,"Flight demonstrator",{
    prone:true, coat:0x4d4541, trousers:0x584d40, hat:0x504941, hair:0x362823,
  });
  const attendant = figure(ground,"Wing attendant",{
    coat:0x423f3e, trousers:0x38383a, hat:0x363639, hair:0x38271e, skin:0xe1a87e,
  });
  const { station, bulb } = plateCamera(ground);
  const photographer = figure(station,"Camera operator",{ ...navy, beard:true, cap:"service" });
  photographer.mesh.position.set(-.545,0,.49);
  photographer.station = photographer.mesh.position.clone().applyQuaternion(station.quaternion).add(station.position);
  photographer.yaw = station.rotation.y;
  photographer.camera = station;
  const observers = spectators.map((style,i)=>{
    const rig = figure(ground,"Observer "+(i+1),style);
    rig.mesh.position.set(style.x,0,style.z);
    rig.mesh.scale.set(style.build,style.height,style.build);
    rig.station = rig.mesh.position;
    rig.mesh.rotation.y = rig.yaw = -.48+.1*sin(i*3);
    return rig;
  });
  const drawMarks = impressions(ground);
  const rigs = [attendant,photographer,...observers];
  function update(f, daylight) {
    fly(operator,f);
    attend(attendant,f);
    watch(photographer,f,4,true);
    const shutter = f.trial === 1 ? smoothstep(abs(f.airborneTime-.95),.015,.175) : 1;
    bulb.scale.set(.77+.23*shutter,1.6,.77+.23*shutter);
    for (let i=0; i<observers.length; i++) watch(observers[i],f,i,false);
    drawMarks(f,rigs,daylight);
  }
  return { pilot, ground, update };
}
