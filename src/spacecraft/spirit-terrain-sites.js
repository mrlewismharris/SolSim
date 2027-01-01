import * as T from "three";
import { roosevelt } from "./spirit-site.mjs";
import { events as e } from "./spirit-events.mjs";

// Repeated silhouettes, beams, trees and lamps share geometry and draw
// calls. Each site has its own coordinate frame and random sequence.
function builder() {
  const group = new T.Group();
  const batches = new Map();
  const poses = new T.Object3D();
  const cube = new T.BoxGeometry(), ball = new T.IcosahedronGeometry(.5,0);
  const tube = new T.CylinderGeometry(.5,.5,1,10);
  const lamp = new T.SphereGeometry(.5,8,5);
  const suit = new T.CylinderGeometry(.38,.5,1,6);
  const head = new T.SphereGeometry(.5,7,5);
  const occlusion = new T.PlaneGeometry().rotateX(-Math.PI/2);
  const gestures = [];
  const meshes = new Map();
  let seed = 19270520;
  const random = () => (seed = (1664525*seed+1013904223)>>>0) / 4294967296;
  const pick = choices => choices[Math.floor(random()*choices.length)];
  function part(geometry,x,y,z,w,h,d,color,axis) {
    poses.position.set(x,y,z);
    poses.scale.set(w,h,d);
    poses.rotation.set(0,0,0);
    if (axis?.isQuaternion) poses.quaternion.copy(axis);
    else if (axis) poses.rotation.set(...axis);
    poses.updateMatrix();
    if (!batches.has(geometry)) batches.set(geometry,[]);
    const batch = batches.get(geometry);
    batch.push([poses.matrix.clone(),color]);
    return batch.length-1;
  }
  function beam(a,b,size,color,geometry=cube) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const middle = start.clone().lerp(end,.5);
    const delta = end.sub(start);
    const length = delta.length();
    const axis = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    return part(geometry,...middle,size,length,size,color,axis);
  }
  function finish() {
    for (const [geometry,instances] of batches) {
      const material = geometry === lamp ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial();
      if (geometry === occlusion) {
        material.transparent = true;
        material.opacity = .48;
        material.depthWrite = false;
        material.polygonOffset = true;
        material.polygonOffsetFactor = -1;
        material.polygonOffsetUnits = -1;
        material.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>",
            "diffuseColor.a *= 1.-smoothstep(0.,.5,length(vUv-.5));\n#include <opaque_fragment>");
        };
        material.defines = { USE_UV: "" };
      }
      const mesh = new T.InstancedMesh(geometry,material,instances.length);
      for (const [i,[matrix,color]] of instances.entries()) {
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,new T.Color(color));
      }
      mesh.receiveShadow = true;
      mesh.castShadow = geometry !== lamp && geometry !== occlusion;
      meshes.set(geometry,mesh);
      group.add(mesh);
    }
    return group;
  }
  const box = (...args) => part(cube,...args);
  const glow = (...args) => part(lamp,...args);
  const round = (...args) => part(tube,...args);
  const oval = (...args) => part(ball,...args);
  const shade = (x,z,w,d) => part(occlusion,x,.018,z,w,1,d,0x080706);
  function visitor(x,z,close=false,running=false) {
    const k = .87+random()*.18;
    const coat = pick([0x373333,0x685849,0x8d7e6f,0x313b48,0x4c4a49,0x928475,0xb9b1a4]);
    const hat = pick([0x292320,0x655443,0x514c47,0xa99576]);
    const skin = pick([0xd0a17b,0xb07b59,0xe0b696,0x996952]);
    if (close) {
      const swing = random()*Math.PI*2;
      const walking = random()>.62;
      const leg = random()*.16;
      shade(x,z,1.35,1.42);
      for (const side of [-1,1]) {
        const span = .11+random()*.046;
        const hand = (side===1 && walking) ? (.15+random()*.79) : -.25;
        const boot = beam([x+span*side,.049,z+leg*side],[x+.09*side,.87*k,z],.135,0x302d2b);
        const arm = beam([x+.193*side,1.35*k,z],[x+.27*side,(1.12+hand)*k,z+.07],.119,coat);
        if (running) gestures.push({boot,arm,x,z,k,swing,side});
        else {
          part(head,x+span*side,.067,z+leg*side+.038,.17,.136,.283,0x2b231c);
          part(head,x+.267*side,(1.09+hand)*k,z+.08,.112,.141,.136,skin);
        }
      }
      part(suit,x,1.03*k,z,.54,.83*k,.39,coat);
      part(suit,x,1.376*k,z+.128,.122,.215*k,.064,0xd5cbbb);
      round(x,1.683*k,z,.444,.03,.415,hat);
    } else {
      box(x,.704*k,z,.392,1.408*k,.36,coat);
    }
    part(head,x,1.566*k,z,.269,.34*k,.28,skin);
    round(x,1.745*k,z,.31,.12*k,.321,hat);
  }
  function run(t) {
    const mesh = meshes.get(cube);
    const pace = T.MathUtils.smoothstep(t,e.turn-1,e.turn+1)*(1-T.MathUtils.smoothstep(t,e.end-2,e.end));
    for (const {boot,arm,x,z,k,swing,side} of gestures) {
      const stride = pace*side*Math.sin(t*9.6+swing);
      poses.position.set(x+.115*side,.443*k,z+.18*stride);
      poses.rotation.set(-.49*stride,0,0);
      poses.scale.set(.136,.876*k,.136);
      poses.updateMatrix();
      mesh.setMatrixAt(boot,poses.matrix);
      poses.position.set(x+.232*side,1.122*k,z-.166*stride);
      poses.rotation.set(.752*stride,0,0);
      poses.scale.set(.124,.548*k,.127);
      poses.updateMatrix();
      mesh.setMatrixAt(arm,poses.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { part, box, round, oval, glow, beam, visitor, random, pick, finish, shade, run };
}

function woods(b,x,z,scale) {
  b.round(x,3*scale,z,.6*scale,6*scale,.6*scale,0x59422c);
  b.shade(x,z,9*scale,9*scale);
  for (let i=0;i<14;i++) {
    const wide = (2.5+b.random()*3)*scale;
    b.oval(x+scale*(b.random()*5-2.5),scale*(5+b.random()*4.5),z+scale*(b.random()*5-2.5),
      wide,wide*1.16,wide,b.pick([0x34512e,0x414d2e,0x495c30,0x596638]));
  }
}

// One folded deck spans each hangar. Preserve the sharp crease at the
// ridge without the two coincident end faces of the original slabs.
const roof = new T.BoxGeometry(1,1,1,1,1,2).toNonIndexed();
const deck = roof.attributes.position;
for (let i=0; i<deck.count; i++)
  deck.setY(i,deck.getY(i)+3.6*(.5-2*Math.abs(deck.getZ(i))));
roof.computeVertexNormals();

function hangar(b,x,z,paris) {
  const width = paris ? 60 : 34;
  const height = paris ? 10.4 : 8.2;
  const face = z+17;
  const wall = paris ? 0xb1a188 : 0x968368;
  const trim = paris ? 0x554839 : 0x3f4843;
  b.box(x,height/2,z,width,height,34,wall);
  b.shade(x,z,width*1.56,56);
  b.box(x,height*.414+.03,face+.01,width-3,height*.828-.06,.44,0x363834);
  b.part(roof,x,height+1.56,z,width+1,1,35.6,trim);
  for (const d of [-1,1]) {
    b.box(x+width*.333*d,height*.41,face+.37,width*.25,height*.82,.4,wall);
    b.box(x,height+1,face*d+(1-d)*z,width,2,.18,trim);
    b.box(x+d*(width/2-.34),height/2,face+.32,.45,height,.35,trim);
    b.box(x+d*width*.202,height*.41,face+.65,.28,height*.82,.32,trim);
    b.beam([x+d*width*.222,.21,face+.614],[x+d*width*.422,height*.78,face+.614],.163,trim);
    b.beam([x+d*width*.422,.21,face+.65],[x+d*width*.222,height*.78,face+.65],.163,trim);
    b.box(x+d*width*.327,height*.408,face+.63,width*.21,.24,.16,trim);
    for (const sign of [-1,1]) {
      b.box(x+d*width*.327+sign*width*.056,height*.408,face+.58,.11,height*.8,.14,trim);
    }
  }
  for (let i=1;i<22;i++) {
    const place = [x+width*(i/22-.5),height*.912,face+.21,width/26,.68,.2,paris?0xffd59c:0x6d868e];
    if (paris) b.glow(...place);
    else b.box(...place);
  }
}

function motorcar(b,x,z,paris) {
  b.shade(x,z,3.8,6.4);
  const paint = b.pick([0x302e2c,0x5c5144,0x313640,0x4b5144,0x502f29]);
  const glass = b.pick([0x677078,0x434c53,0x86949e]);
  b.box(x,.69,z,1.73,.51,3.85,paint);
  b.box(x,1.26,z-.29,1.66,.94,2.51,paint);
  b.box(x,1.44,z-.28,1.686,.446,2.55,glass);
  b.box(x,1.82,z-.29,1.82,.169,2.69,0x282622);
  b.box(x,.95,z+1.47,1.1,.72,1.03,paint);
  b.box(x,.86,z+2.016,.86,.8,.055,0xb5a98c);
  for (const d of [-1,1]) {
    b.box(x+d*.823,1.44,z-.24,.073,.6,.08,paint);
    if (paris) b.glow(x+d*.65,1.06,z+1.98,.28,.28,.2,0xffdda4);
    else b.oval(x+d*.65,1.06,z+1.98,.28,.28,.2,0xebe2cd);
    for (const a of [-1,1]) {
      b.round(x+d*.84,.365,z+1.3*a,.73,.172,.73,0x252423,[0,0,Math.PI/2]);
      b.round(x+d*.93,.365,z+1.3*a,.409,.022,.409,0x797460,[0,0,Math.PI/2]);
    }
  }
}

function obstacles(b) {
  const x = roosevelt.tractorX;
  b.box(x,.76,0,1.07,.58,3.08,0x736451);
  b.round(x,.947,.51,.787,1.45,.787,0xafa28c,[Math.PI/2,0,0]);
  b.round(x+.23,1.608,.8,.127,.784,.127,0x3f433c);
  b.box(x,1.172,-.99,.745,.168,.83,0x342d28);
  b.oval(x,1.478,-.875,.625,.663,.439,0x4c463a);
  b.oval(x,1.868,-.853,.276,.244,.297,0xd29b73);
  b.round(x,1.979,-.853,.415,.042,.415,0x63513e);
  for (const sign of [-1,1]) for (const [z,r] of [[-.97,.736],[1.249,.386]]) {
    b.round(x+.715*sign,r,z,2*r,.236,2*r,0x4c4337,[0,0,Math.PI/2]);
    b.round(x+.715*sign,r,z,1.62*r,.251,1.62*r,0x963a25,[0,0,Math.PI/2]);
  }
  const poles = roosevelt.wiresX;
  for (let z=-525; z<=525; z+=50) {
    b.round(poles,4.09,z,.258,8.18,.258,0x624830);
    b.box(poles,7.816,z,2.5,.147,.201,0x826647);
    for (const d of [-.97,-.36,.36,.97]) {
      b.round(poles+d,7.935,z,.126,.13,.126,0x485248);
      if (z<525) b.beam([poles+d,7.979,z],[poles+d,7.979,z+50],.042,0x302928);
    }
  }
}

export function createAirfields() {
  const ny = builder(), fr = builder(), runners = builder();
  obstacles(ny);
  for (let i=0;i<7;i++) {
    hangar(ny,-237+i*45,-188,false);
    hangar(fr,-239+i*74,-234,true);
  }
  for (let i=0;i<160;i++) {
    const u = ny.random();
    if (i%3===0) woods(ny,-500+840*u,-495-ny.random()*50,.67+ny.random());
    woods(fr,-790+1710*u,510+fr.random()*50,.78+fr.random());
    woods(fr,-789+1690*u,-520-fr.random()*54,.9+fr.random());
  }
  for (let i=0;i<35;i++) woods(ny,1690+ny.random()*90,-59+ny.random()*65,1.86);
  for (let i=0;i<26;i++) motorcar(ny,12+7*i,-45-ny.random()*7,false);
  for (let i=0;i<28;i++) motorcar(ny,127.5+i*42,-51-ny.random()*23,false);
  for (let i=0;i<158;i++) motorcar(fr,-465+i*6,-168-fr.random()*19,true);
  for (let i=0;i<380;i++) {
    const x = 12+ny.random()**2*251;
    ny.visitor(x,(ny.random()<.46?1:-1)*(18.2+ny.random()*13),true);
  }
  // Keep the distant crowd standing side by side, preserving the seeded
  // positions and random sequence for everyone outside a collision.
  const waiting = [];
  for (let i=0;i<1240;i++) {
    let x = -384+fr.random()*753;
    const z = -102-fr.random()*43;
    while (waiting.some(([a,b]) => Math.abs(x-a)<.42 && Math.abs(z-b)<.39)) x += .45;
    waiting.push([x,z]);
    fr.visitor(x,z);
  }
  for (let i=0;i<264;i++) runners.visitor(-44+runners.random()*88,-runners.random()*19,true,true);
  for (let i=-7;i<=7;i++) {
    const x = 69*i;
    for (const z of [-92,123]) {
      fr.round(x,4.6,z,.22,9.2,.22,0x5a5449);
      fr.box(x,9.4,z,2.28,1.5,.65,0x282520);
      for (const a of [-.69,0,.69]) for (const h of [9.1,9.73]) {
        fr.glow(x+a,h,z-.32*Math.sign(z),.59,.59,.4,0xffedbe);
      }
      fr.glow(x,10.37,z,.242,.24,.24,0xff3727);
    }
  }
  const newYork = ny.finish(), paris = fr.finish(), crowd = runners.finish();
  paris.rotation.y = Math.PI;
  paris.add(crowd);
  return {
    newYork, paris,
    arrival(f) {
      const step = T.MathUtils.smoothstep(f.t,e.turn-1,e.end);
      crowd.position.set(75,0,T.MathUtils.lerp(-99,4,step));
      runners.run(f.t);
    },
  };
}

function fishingBoat() {
  const b = builder();
  const hull = 0x622e21, tar = 0x253732, rope = 0x81715a;
  b.oval(0,.074,0,14.3,3.33,4.88,tar);
  b.oval(.18,.746,0,14,2.02,4.63,hull);
  b.box(-.6,1.452,0,9.9,.114,2.616,0xa17d53);
  b.box(-2.47,1.888,0,2.69,1.74,2.11,0xd4c8a6);
  b.box(-2.47,2.492,0,2.72,.478,2.14,0x223339);
  b.box(-2.47,2.857,0,3.16,.245,2.46,tar);
  b.round(-3.29,3.416,0,.39,1.24,.39,0x382823);
  b.round(2,5.03,0,.134,7.53,.134,0x8a5932);
  b.beam([2,8.76,0],[5.89,1.27,0],.045,rope);
  b.beam([2,7.74,0],[-4.79,1.27,0],.045,rope);
  b.beam([2,6,0],[-1.13,4.2,0],.115,0xa1784d);
  for (const d of [-1,1]) {
    for (let i=0;i<12;i++) {
      const gunwale = j => [j-6,1.38+.018*(j-6)**2,d*1.862*(1-((j-6)/6)**2)];
      b.beam(gunwale(i),gunwale(i+1),.18,0xbba57b);
    }
    b.round(.27,1.746,.817*d,.628,.663,.63,0x84664a);
  }
  const group = b.finish();
  const boat = new T.Group();
  boat.add(group);
  for (const [x,z] of [[342,633],[-633,600],[390,-550]]) {
    const second = group.clone();
    second.position.set(x,0,z);
    second.rotation.y = z;
    boat.add(second);
  }
  return boat;
}

// Height, half-width of outer edge, width of each lattice pier.
const levels = [[0,62.5,17],[28,51,15],[57,36,11],[86,28,10],[115,20.5,8],
  [141,16,7],[168,13,6],[196,10,5],[225,8,4],[252,6.5,4],[276,5.5,4],[300,1,1]];
function ironTower() {
  const b = builder(), steel = 0xb27a55, bulbs = 0xffbb68;
  b.round(0,309,0,.82,18,.82,steel);
  for (let i=1;i<levels.length;i++) {
    const [h,r,w] = levels[i-1], [top,q,s] = levels[i];
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      for (const inset of [0,1]) {
        b.beam([sx*(r-inset*w),h,sz*r],[sx*(q-inset*s),top,sz*q],1.23,steel);
        // The two adjoining faces share the corner pier.
        if (inset) b.beam([sx*r,h,sz*(r-w)],[sx*q,top,sz*(q-s)],1.24,steel);
        b.beam([sx*(r-inset*w),h,sz*r],[sx*(q-(1-inset)*s),top,sz*q],.75,steel);
        b.beam([sx*r,h,sz*(r-inset*w)],[sx*q,top,sz*(q-(1-inset)*s)],.75,steel);
      }
      for (let j=0;j<17;j++) {
        const a = j/17, d = T.MathUtils.lerp(r,q,a)+.68;
        b.glow(sx*d,T.MathUtils.lerp(h,top,a),sz*d,1.1,1.6,1.1,bulbs);
      }
    }
  }
  for (const [h,r] of [[57,37],[115,21],[276,11]]) {
    for (const d of [-1,1]) {
      const edge = r*.42;
      b.box(0,h,d*(r-edge/2),2*r,4.32,edge,steel);
      b.box(d*(r-edge/2),h,0,edge,4.32,2*(r-edge),steel);
    }
    for (let i=-r;i<=r;i+=2) for (const d of [-1,1]) {
      b.glow(i,h+1,r*d,1.64,1.5,1.63,bulbs);
      b.glow(r*d,h+1,i,1.64,1.5,1.63,bulbs);
    }
  }
  // Join the sampled arch stations into one continuous curved member.
  const curve = Array.from({length:29}, (_,i) =>
    new T.Vector3(2.65*(i-14),47-33*((i-14)/14)**2,0));
  const arch = new T.TubeGeometry(new T.CatmullRomCurve3(curve),28,1.39,8);
  for (const d of [-1,1]) {
    b.part(arch,0,0,d*39,1,1,1,steel);
    b.part(arch,d*39,0,0,1,1,1,steel,[0,Math.PI/2,0]);
  }
  const group = b.finish();
  group.rotation.y = .69;
  return group;
}

export function createLandmarks() {
  return { vessel:fishingBoat(), eiffel:ironTower() };
}
