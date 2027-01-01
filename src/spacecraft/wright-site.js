// Kill Devil Hills, 17 December 1903. Axes in metres from the truck at rest,
// +x north, +z east. Evidence and the limits of the reconstruction in docs/wright-site.md.
import * as T from "three";
import { bake, group, part, plate, ring, rod, v, wire } from "./griffin-hardware.js";
import { campCladding } from "./wright-cladding.js";
import { buildDunes, woodGrain } from "./wright-dunes.js";
export { wrightGroundHeight } from "./wright-dunes.js";

const ends = [-1, 1];
const foot = .3048, section = 15 * foot, start = -.55;
const trackEnd = start + section * 4;
const railTop = .106, roller = .019, axle = railTop + roller, halfBase = foot/2;
const { smoothstep } = T.MathUtils;

function finishes() {
  const grain = woodGrain();
  const timber = color => new T.MeshStandardMaterial({ map: grain, color, roughness: .85 });
  const metal = (color, metalness = .46) => new T.MeshStandardMaterial({ color, roughness: .42, metalness });
  return {
    pine: timber(0xe0b47f), ash: timber(0xcaa582), aged: timber(0xa88a70),
    tar: timber(0x57544e), dark: timber(0x36251e), zinc: metal(0xe1d8c2),
    iron: metal(0x685f51), steel: metal(0x393a3b), brass: metal(0xe9ae5e),
    black: metal(0x171718, .2),
  };
}

// Wood fibres run along the length of each brace.
function plank(parent, a, b, thickness, width, finish) {
  const dir = b.clone().sub(a);
  const obj = plate(parent, 0, 0, 0, dir.length(), thickness, width, finish);
  obj.position.lerpVectors(a, b, .5);
  obj.quaternion.setFromUnitVectors(v(1, 0, 0), dir.normalize());
  return obj;
}

function monorail(root, m) {
  const track = group(root);
  track.name = "Four-section launch rail";
  // The iron heads sit flush with the zinc. Filter one repeating head
  // with the running face so it cannot depth-fight or lift either roller.
  const pitch = (section - .1) / 9;
  const pixels = new Uint8Array(512 * 40 * 4).fill(255);
  const head = ["r", "g", "b"].map(key => m.iron.color[key] / m.zinc.color[key]);
  for (let j = 0; j < 40; j++) for (let i = 0; i < 512; i++) {
    const dx = ((i + .5) / 512 - .5) * pitch;
    const dz = (j + .5) * .001 - .032;
    const coverage = 1 - smoothstep(Math.hypot(dx, dz), .0025, .0035);
    if (!coverage) continue;
    const p = 4 * (i + j * 512);
    for (let k = 0; k < 3; k++) pixels[p+k] = 255 * (1 - coverage * (1 - head[k]));
  }
  const facing = m.zinc.clone();
  const map = facing.map = new T.DataTexture(pixels, 512, 40);
  map.wrapS = T.RepeatWrapping;
  map.generateMipmaps = map.needsUpdate = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.anisotropy = 8;
  for (let i = 0; i < 4; i++) {
    const x = start + i * section, mid = x + section / 2;
    // Full-dimension 2 × 4 set on edge, partly bedded cross strips and the metal running face.
    plate(track, mid, .0516, 0, section - .0015, .1016, .0508, i % 2 ? m.ash : m.pine, .003);
    const strip = plate(track, mid, .1042, 0, section - .001, .0036, .04, facing, .0007);
    const {position, uv} = strip.geometry.attributes;
    for (let j = 0; j < position.count; j++)
      uv.setXY(j, position.getX(j) / pitch, .5 + position.getZ(j) / .04);
    for (let j = 0; j < 4; j++)
      plate(track, x + .1 + j * section / 4, -.0092, 0, .076, .02, .56, m.aged);
    if (i) for (const s of ends) {
      plate(track, x, .038, s * .028, .28, .052, .0052, m.iron);
      for (const d of [-.112, -.05, .05, .112])
        rod(track, v(x + d, .039, s * .03), v(x + d, .039, s * .034), .008, m.steel, .008, 6);
    }
  }
  // The wire holds the truck against propeller thrust while the engine runs up.
  plate(track, -.506, .052, .063, .055, .13, .072, m.dark);
  ring(track, -.492, .107, .086, .016, .004, m.steel);
  bake(track);
  const restraint = group(root, -.492, .107, .086);
  restraint.name = "Restraint and release eye";
  rod(restraint, v(0, 0, 0), v(.44, 0, 0), .0027, m.steel);
  ring(restraint, .451, 0, 0, .012, .0027, m.iron);
  bake(restraint);

  const truck = group(root), frame = group(truck);
  truck.name = "Two-hub launching truck";
  frame.name = "Six-foot bolster";
  // The small fore-and-aft chassis carries a transverse 6 ft skid rest.
  plate(frame, 0, .1841, 0, 6 * foot, .0382, .153, m.pine, .0035).rotation.y = Math.PI / 2;
  plate(frame, 0, .1565, 0, foot+.12, .017, .118, m.ash, .002);
  for (const s of ends) {
    for (const u of [-.043,.043]) {
      plate(frame, u,.176,s*.19,.016,.024,.12,m.iron);
      rod(frame, v(u,.171,s*.19),v(u,.207,s*.19),.008,m.steel,.008,6);
    }
    plate(frame, 0, .1595, s * .724, .138, .014, .122, m.aged);
    plate(frame, 0, .184, s * .862, .155, .04, .021, m.iron);
    rod(frame, v(halfBase * s, axle, -.055), v(halfBase * s, axle, .055), .006, m.steel);
    for (const q of ends) {
      rod(frame, v(.049 * q, .183, .86 * s), v(.049 * q, .209, .86 * s), .007, m.steel, .007, 6);
      plate(frame, halfBase * s, .13, q * .053, .081, .067, .009, m.iron, .003);
      rod(frame, v(halfBase * s, axle, q * .054), v(halfBase * s, axle, q * .068), .011, m.steel, .011, 6);
      rod(frame, v(halfBase * s, axle, q * .065), v(halfBase * s, axle, q * .07), .006, m.zinc);
    }
  }
  // The pin crosses the eye in the wire. Its free end has to withdraw
  // before the wire can drop, and the entire latch stays with the truck.
  for (const z of [.069,.104]) plate(frame,-.042,.148,z,.037,.039,.007,m.iron,.003);
  const pin = rod(truck,v(-.042,.141,.061),v(-.042,.141,.118),.004,m.brass);
  pin.name = "Release pin";
  pin.castShadow = pin.receiveShadow = true;
  bake(frame);
  const hubs = ends.map(s => {
    const hub = group(truck, halfBase * s, axle, 0);
    hub.name = s>0 ? "Forward truck hub" : "Rear truck hub";
    rod(hub, v(0,0,-.042), v(0,0,.042), roller, m.zinc, roller, 24);
    for (const q of ends) {
      // The chassis underside is 23 mm above the axle. Keep the flanges
      // 3 mm proud of the rolling surface with 1 mm of running clearance.
      rod(hub, v(0,0,q*.031), v(0,0,q*.037), .022, m.steel, .022, 24);
      for (let i = 0; i < 12; i++) {
        const t = i * Math.PI / 6, x = .0205 * Math.cos(t), y = .0205 * Math.sin(t);
        rod(hub, v(x,y,q*.036), v(x,y,q*.038), .0012, m.black, .0012, 5);
      }
    }
    return bake(hub);
  });
  // The light truck coasts off the north end once relieved of the aircraft.
  // Drop each axle separately to preserve contact until the rear clears.
  // The estimated coast decelerates from 3.48 m/s to zero at 18.6 m.
  // Mean speeds over the brief falls are ~1.34 m/s front and ~1.07 m/s rear.
  const fall = (d, speed) => Math.min(railTop, .5 * 9.80665 * (Math.max(0, d - trackEnd) / speed) ** 2);
  return ({ runTime, truckX }) => {
    pin.position.z = .0895 + .036*smoothstep(runTime, 0, .037);
    restraint.rotation.z = .076 - .285 * smoothstep(runTime, .037, .24);
    const rear = fall(truckX - halfBase, 1.07), front = fall(truckX + halfBase, 1.34);
    const angle = Math.asin((rear - front) / (2*halfBase));
    truck.position.set(truckX + axle * Math.sin(angle), axle * (1 - Math.cos(angle)) - (rear + front) / 2, 0);
    truck.rotation.z = angle;
    for (const hub of hubs) hub.rotation.z = -Math.min(truckX, trackEnd) / roller;
  };
}

// Props that remain behind the runner in Daniels' photograph (LC-DIG-ppprs-00626).
function equipment(root, m) {
  const kit = group(root);
  kit.name = "Wing rest, ignition battery and tools";
  const bench = group(kit, .39, 0, 5.58);
  bench.rotation.y = -.32;
  bench.scale.y = .92; // Clear the sloping trailing edge as the wing advances.
  plate(bench, 0, .382, 0, .64, .025, .215, m.ash, .003);
  for (const s of ends) {
    plank(bench, v(.22*s,.37,0), v(.28*s,0,0), .031, .175, m.aged);
    for (const z of [-.063,.063]) rod(bench, v(.22*s,.39,z), v(.22*s,.396,z), .004, m.iron);
  }
  plate(bench, 0, .276, 0, .48, .063, .024, m.ash);

  const box = group(kit, 3.72, 0, 7.76);
  box.rotation.y = Math.PI + .15;
  plate(box, 0, .096, 0, .27, .192, .31, m.aged, .005);
  plate(box, 0, .205, 0, .28, .023, .32, m.ash, .002);
  for (const s of ends) {
    plate(box, 0, .1, s * .125, .273, .192, .021, m.iron);
    rod(box, v(.073, .214, .085*s), v(.073,.24,.085*s), .01, m.brass);
    wire(box, [[.073,.23,.085*s],[.142,.23,.078*s],[.23,.013,.09*s],[.39,.003,.15*s],[.58,.003,.05*s]], .0038, m.black);
  }
  plate(box, -.14, .184, 0, .011, .055, .034, m.brass);

  const shovel = group(kit, 4.235, .0105, 7.96);
  shovel.rotation.y = -1.27;
  plate(shovel, -.47, 0, 0, .315, .021, .222, m.iron, .01);
  for (const s of ends)
    plate(shovel, -.44, .019, s*.104, .254,.012,.048,m.iron).rotation.x = -s*.72;
  rod(shovel, v(-.48,.017,0), v(-.21,.046,0), .035, m.steel, .02);
  rod(shovel, v(-.21,.046,0), v(.65,.006,0), .019, m.ash);
  rod(shovel, v(.65,.006,-.09), v(.65,.006,.09), .019, m.aged);
  const tools = group(kit, 4.41, 0, 7.22);
  rod(tools, v(0,0,0), v(0,.18,0), .068, m.zinc);
  rod(tools, v(0,.18,0), v(0,.181,0), .061, m.dark);
  ring(tools, 0, .136, 0, .075, .003, m.iron);
  for (let j=0; j<9; j++) {
    const x=.041*Math.cos(j*2.4), z=.041*Math.sin(j*2.4);
    const tip = v(x+.009,.195+.014*Math.sin(2*j),z-.005);
    rod(tools,v(x,.167,z),tip,.002,m.iron);
    rod(tools,tip,tip.clone().add(v(0,.002,0)),.004,m.zinc);
  }
  rod(tools, v(-.03,.035,.2), v(.18,.017,.474), .017, m.pine);
  plate(tools, -.02,.0345,.2,.12,.069,.04,m.steel,.007);
  for (const [name, object] of [["Wing rest",bench],["Ignition battery",box],["Shovel",shovel],["Tools",tools]]) {
    object.name = name;
    bake(object);
  }
}

// The small workshop predates the purpose-built hangar. Note the different
// siding and the hangar's entire end wall raised as an awning, as in plate 607.
function buildings(root, m) {
  const camp = group(root, 0, 0, foot * 200);
  camp.name = "1903 hangar and living quarters";
  camp.rotation.y = -Math.PI / 4;
  const w = 8 * foot, ridge = 1.02, height = 9 * foot, half = 22 * foot;
  const siding = [m.ash,m.aged,m.aged,m.ash,m.aged,m.pine,m.aged,m.ash,m.aged,m.ash,m.ash,m.aged,m.aged];
  const board = i => siding[i%siding.length];
  const { panel, roof } = campCladding(m, siding, w, ridge);
  // Include the structural timber in the wall section and leave the
  // inner ends of the studs exposed through the open doorway.
  const wall = .16, inner = w-wall;
  roof(camp, height, half);
  for (const s of ends) {
    panel(camp,-wall/2,height/2,s*(w-wall/2),2*half-wall,height,wall,17).rotation.y = s<0 ? Math.PI : 0;
    // Only the exposed faces of the studs can be seen from the open
    // doorway. Omit faces against the walls, floor and roof so they
    // cannot compete with the siding even at cockpit depth precision.
    function stud(x, width, depth) {
      const { geometry } = plate(camp,x,height/2+.04,s*(inner-depth/2),width,height-.08,depth,m.dark);
      const { normal } = geometry.attributes;
      const rear = x+width/2 >= half-wall;
      geometry.setIndex(Array.from(geometry.index.array).filter(i =>
        normal.getY(i) === 0 && normal.getZ(i)*s <= 0 && !(rear && normal.getX(i)>0)));
    }
    for (let j=-5; j<=5; j++) stud(j*1.08,.092,.06);
    stud(-half+.064,.128,.13);
    stud(half-wall-.064,.128,.13);

    // External wind braces on both long sides.
    for (let j=-2; j<=2; j++) {
      const x = j*2.85;
      plank(camp,v(x,1.93,s*(w+.03)),v(x,.015,s*(w+1.72)),.098,.06,m.aged);
      plate(camp,x,.016,s*(w+1.72),.28,.056,.22,m.aged);
      plate(camp,x,.102,s*(w+1.81),.099,.27,.079,m.dark);
      plate(camp,x,1.91,s*(w+.04),.125,.2,.08,m.ash);
      rod(camp,v(x,1.906,s*(w+.068)), v(x,1.906,s*(w+.11)),.018,m.iron,.018,6);
    }
    plate(camp,0,.044,s*(w+.37),2*half,.081,.73,m.aged);
  }
  plate(camp,-half+.07,height-.08,0,.14,.16,2*inner-.26,m.aged);
  plate(camp,-wall/2,.04,0,half*2-wall,.08,inner*2,m.dark);
  panel(camp,half-wall/2,height/2,0,2*w,height,wall,18).rotation.y = Math.PI/2;
  const door = group(camp,-half,height-.058,0);
  door.rotation.z = .058;
  panel(door,-1.32,0,0,2.64,2*w-.025,.05,16,true).rotation.x = -Math.PI/2;
  for (const s of ends) {
    plate(door,-1.32,-.065,s*1.75,2.65,.095,.063,m.aged);
    plate(camp,-half-2.55,1.245,s*1.75,.084,2.49,.086,m.ash);
    plate(camp,-half-2.55,.04,s*1.75,.25,.068,.21,m.aged);
  }
  // Threshold boards and loose lumber against the wind braces.
  panel(camp,-half-1.0325,.025,0,2.065,2*w,.05,21).rotation.x = -Math.PI/2;
  for (let i=0; i<5; i++) {
    const length = 2.74+.26*Math.cos(i*3.3);
    plate(camp, -half+1.48+.13*i, .105+.042*i,-w-.33, length,.042,.198, board(i)).rotation.y=.03*Math.sin(i*4);
  }
  plate(camp,4.54,.89,1.82,3.41,.092,.82,m.aged);
  for (const s of ends) for (const z of [1.47,2.18]) plate(camp,4.54+1.55*s,.466,z,.077,.77,.082,m.aged);

  const cabin = group(camp, -1.52, 0, 8.3);
  const c = 20 * foot, eaves = 7 * foot;
  roof(cabin, eaves, c);
  for (const s of ends) {
    panel(cabin,0,eaves/2,s*(w-.04),2*c,eaves,.08,51,true).rotation.y = s<0 ? Math.PI : 0;
    panel(cabin,s*(c-.04),eaves/2,0,2*w-.16,eaves,.08,21,true).rotation.y = s*Math.PI/2;
    plate(cabin,-c-.072,1.01,-.51+s*.44,.144,2.02,.087,m.ash);
    plate(cabin,-c-.092,2.39,s*.126,.11,.49,.217,m.steel);
    for (let i=-1; i<=1; i++) plate(cabin,-c-.16,2.39+i*.223,s*.126,.032,.027,.24,m.ash);
  }
  plate(cabin,-c-.0775,.977,-.51,.155,1.954,.79,m.dark);
  plate(cabin,-c-.144,2.034,-.51,.095,.098,1.019,m.aged);
  for (const y of [.27,1.69]) plate(cabin,-c-.159,y,-.51,.027,.067,.76,m.iron);
  rod(cabin,v(-3,2,1.08),v(-3,3.51,1.08),.101,m.iron);
  rod(cabin,v(-3,3.44,1.08),v(-3,3.53,1.08),.127,m.steel);
  for (const x of [-5,-1.5,2,5])
    plank(cabin,v(x,1.88,w),v(x,.015,w+1.37),.097,.062,m.aged);

  // Signal sheet at the southwest end, streaming south in a north wind.
  rod(camp,v(-half,3.49,0),v(-half,5.89,0),.034,m.ash);
  // Sample different sections of the wood grain for each board. Per-vertex
  // exposure suggests damp ends at ground level and shade under the rafters
  // even when the moving aircraft shadow map no longer covers the camp.
  let index=0;
  camp.traverse(obj=>{
    if (!obj.isMesh || obj.material.map !== m.aged.map) return;
    const uv = obj.geometry.attributes.uv;
    const u = Math.sin(++index*2.1), t = Math.cos(index*6.03);
    for (let i=0; i<uv.count; i++) uv.setXY(i,uv.getX(i)+u,uv.getY(i)+t);
  });
  bake(camp);
  for (const mesh of camp.children) {
    // Resolve depth ties in favour of the cladding when looking back at
    // the distant camp from a close-mounted camera.
    if (mesh.material === m.dark) mesh.renderOrder = -1;
    mesh.material = mesh.material.clone();
    mesh.material.vertexColors = true;
    const {position,normal} = mesh.geometry.attributes;
    const colors = new T.BufferAttribute(new Float32Array(3*position.count),3);
    for (let i=0; i<position.count; i++) {
      const y=position.getY(i), z=position.getZ(i);
      const soffit = 1-smoothstep(Math.abs(y-(z>5 ? eaves : height)),0,.25);
      const base = smoothstep(y,0,.46);
      // The single wall carries both the weathered outside and the
      // unlit interior. A second shell can bleed through at long range.
      const inside = z<5 && ((Math.abs(Math.abs(z)-inner)<.001 && z*normal.getZ(i)<-1) ||
        (Math.abs(position.getX(i)-(half-wall))<.001 && normal.getX(i)<-.9));
      const light = (inside ? .12 : 1)*(.38+.62*base)*(1-.38*soffit)*(.67+.33*smoothstep(normal.getY(i),-1,0));
      colors.setXYZ(i,light,light*(1.03-.03*base),light*(1.10-.10*base));
    }
    mesh.geometry.setAttribute("color",colors);
  }
  const span = 36, signal = new T.PlaneGeometry(1,1,span,14);
  const sheet = part(root,signal,new T.MeshStandardMaterial({color:0xece4cf,side:T.DoubleSide,roughness:.99}));
  sheet.name = "Signal sheet";
  sheet.position.copy(camp.localToWorld(v(-half,5.86,0)));
  const {position,uv} = signal.attributes;
  const step = 1.68/span;
  return ({time}) => {
    for (let i=0; i<position.count; i++) {
      const x=uv.getX(i), y=uv.getY(i), phase=8*x-13*time;
      const fold = 1.4*Math.sin(4*y+3.6*x+2*time);
      const billow=x*(.116*Math.sin(phase+.47*y)+.026*Math.sin(2.4*phase-3*y+fold));
      const height=1.09*(y-1)-.16*x+.029*x*Math.sin(phase+fold);
      // Keep the length of each strip fixed as a wave travels aft.
      let aft=0;
      if (x>0) {
        const dy=height-position.getY(i-1);
        const dz=billow-position.getZ(i-1);
        aft=position.getX(i-1)-Math.sqrt(Math.max(0,step*step-dy*dy-dz*dz));
      }
      position.setXYZ(i,aft,height,billow);
    }
    position.needsUpdate=true;
    signal.computeVertexNormals();
    signal.computeBoundingSphere();
  };
}

export function createWrightSite() {
  const root = new T.Group();
  root.name = "Kill Devil Hills | December 1903";
  const m = finishes();
  const wind = buildDunes(root);
  const roll = monorail(root, m);
  equipment(root, m);
  const signal = buildings(root, m);
  return {
    root,
    update(frame, daylight) {
      wind(frame, daylight);
      signal(frame);
      roll(frame);
    },
  };
}
