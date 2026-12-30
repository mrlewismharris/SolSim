import * as T from "three";
import { bake, group, part, plate, rod, v, wire } from "./griffin-hardware.js";
import { woodGrain } from "./wright-dunes.js";

// Approximate station for the first glass negative, in rail coordinates.
// See docs/wright-people.md for the reconstruction and its uncertainty.
export const plateLens = [-9.8, 1.30, 10.16];
export const plateYaw = .447;
export const bulbCentre = [-.274, 1.12, .258];

// Fold a single piece of leather from the back standard down to the
// lensboard. Sharp creases, clipped corners and shaded recesses survive
// the low, nearly head-on light at the camera station.
function bellows(station) {
  const xyz = [], rgb = [];
  const leather = new T.Color(0x723724);
  let prev;
  for (let i=0; i<=34; i++) {
    const fold = i%2, x = -.249+.0052*i;
    const h=.090-.0007*i-.006*fold, w=.112-.00114*i-.006*fold;
    const c = .008;
    const row = [[h,w-c],[h-c,w],[-h+c,w],[-h,w-c],[-h,-w+c],[-h+c,-w],[h-c,-w],[h,-w+c]]
      .map(([y,z])=>[x,1.3+y,z]);
    const point = (p,f) => {
      xyz.push(...p);
      const k = f ? .18 : 1;
      rgb.push(k*leather.r,k*leather.g,k*leather.b);
    };
    if (i) for (let j=0; j<8; j++) {
      const k=(j+1)%8;
      point(prev[j],1-fold); point(prev[k],1-fold); point(row[j],fold);
      point(row[j],fold); point(prev[k],1-fold); point(row[k],fold);
    }
    prev=row;
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  g.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  part(station,g,new T.MeshStandardMaterial({ vertexColors:true, roughness:.71 }));
}

export function plateCamera(parent) {
  const station = group(parent, plateLens[0], 0, plateLens[2]);
  station.name = "5 × 7 dry plate";
  station.rotation.y = plateYaw;
  const mahogany = new T.MeshStandardMaterial({ color: 0xae5b2f, map:woodGrain(), roughness: .39 });
  const brass = new T.MeshStandardMaterial({ color: 0xe7a852, roughness: .28, metalness: .7 });
  const leather = new T.MeshStandardMaterial({ color: 0x4d2e25, roughness: .78 });
  const black = new T.MeshStandardMaterial({ color: 0x171617, roughness: .88 });
  const glass = new T.MeshPhysicalMaterial({ color:0x0a1016, roughness:.063, ior:1.62 });
  // Three sliding timber legs with paired rails, clamps and feet.
  for (let i = 0; i < 3; ++i) {
    const leg = group(station,-.156);
    leg.rotation.y = i * 2 * Math.PI / 3;
    for (const side of [-1, 1]) {
      rod(leg,v(.048,1.16,.014*side),v(.263,.48,.014*side),.009,mahogany);
      rod(leg,v(.044,1.16,.014*side),v(.060,1.117,.014*side),.011,brass);
    }
    rod(leg,v(.207,.661,0),v(.414,.027,0),.012,mahogany);
    rod(leg,v(.414,.027,0),v(.424,0,0),.011,brass,.004);
    for (const h of [.501,.664]) {
      plate(leg,.263-.316*(h-.48),h,0,.031,.019,.054,brass).rotation.z=.307;
      const x = .279-.316*(h-.48);
      rod(leg,v(x,h,0),v(x+.008,h+.003,0),.005,black);
      rod(leg,v(x+.008,h+.003,0),v(x+.013,h+.005,0),.011,brass);
    }
  }
  rod(station,v(-.156,1.147,0),v(-.156,1.177,0),.073,mahogany,.071,24);
  rod(station,v(-.156,1.177,0),v(-.156,1.191,0),.045,brass,.045,24);
  plate(station,-.143,1.194,0,.295,.013,.215,mahogany,.003);
  plate(station,-.269,1.30,0,.042,.205,.239,leather,.007);
  plate(station,-.291,1.30,0,.012,.145,.195,mahogany,.003);
  plate(station,-.298,1.30,0,.005,.127,.1778,black);
  bellows(station);
  plate(station,-.065,1.30,0,.017,.143,.171,mahogany,.003);
  for (const side of [-1,1]) {
    plate(station,-.066,1.284,.088*side,.015,.169,.01,brass,.002);
    plate(station,-.12,1.205,.086*side,.24,.008,.028,brass);
    rod(station,v(-.07,1.225,.092*side),v(-.07,1.225,.105*side),.011,brass);
    plate(station,-.058,1.286,.087*side,.006,.162,.005,mahogany);
    plate(station,-.055,1.30,.069*side,.006,.137,.006,brass);
    plate(station,-.055,1.30+.061*side,0,.005,.005,.139,brass);
    for (const h of [1.244,1.356]) {
      rod(station,v(-.057,h,.078*side),v(-.051,h,.078*side),.004,brass);
      rod(station,v(-.051,h-.002,.078*side),v(-.051,h+.002,.078*side),.0006,black);
    }
    plate(station,-.024,1.21,.086*side,.013,.012,.018,brass,.0012);
    plate(station,-.295,1.30,.106*side,.011,.031,.009,brass);
    plate(station,-.269,1.400,.069*side,.028,.007,.023,brass,.002);
    plate(station,-.269,1.30,.119*side,.028,.034,.006,brass,.002);
    rod(station,v(-.269,1.30,.12*side),v(-.269,1.30,.13*side),.009,brass);
  }
  wire(station,[[-.269,1.4,-.072],[-.269,1.425,-.037],[-.269,1.425,.037],[-.269,1.40,.072]],.007,leather);
  for (const [x, r, length, finish] of [[-.059,.036,.008,brass],[-.051,.029,.027,black],
    [-.024,.027,.016,brass],[-.008,.029,.007,black],[-.001,.027,.001,brass],[0,.026,.001,black]])
    rod(station,v(x,1.30,0),v(x+length,1.30,0),r,finish,r,28);
  // A convex element catches the horizon from the site's radiance map.
  part(station,new T.SphereGeometry(1,36,20),glass,0,1.30,0).scale.set(.005,.023,.023);
  for (let i=0; i<36; i++) {
    const angle = i*Math.PI/18;
    const y = 1.30+.027*Math.cos(angle), z = .027*Math.sin(angle);
    rod(station,v(-.018,y,z),v(-.010,y,z),.0006,brass,.0006,5);
  }
  rod(station,v(-.039,1.3,.019),v(-.039,1.3,.041),.006,brass);
  rod(station,v(-.04,1.341,-.012),v(-.04,1.32,-.01),.003,brass);
  const hose = new T.CatmullRomCurve3([
    v(-.039,1.30,.039),v(-.038,1.284,.081),v(-.049,1.031,.139),
    v(-.191,.951,.192),v(-.263,1.004,.241),v(...bulbCentre),
  ]);
  part(station,new T.TubeGeometry(hose,64,.0033,7,false),black);
  bake(station);
  const bulb = part(station,new T.SphereGeometry(.024,16,10),black,...bulbCentre);
  bulb.name = "Pneumatic release";
  return { station, bulb };
}
