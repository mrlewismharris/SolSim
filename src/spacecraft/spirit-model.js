// Ryan NYP, May 1927. All dimensions in metres from the main axle,
// +X forward, +Y up, +Z starboard. See docs/spirit-aircraft.md.
import * as T from "three";
import { v, group, part, plate, rod, wire, ring, bake } from "./griffin-hardware.js";
import { spiritFinishes } from "./spirit-model-skin.js";

const { sin, cos, PI } = Math;
const { lerp, smoothstep } = T.MathUtils;
const sides = [-1,1];

function surface(parent, material, rows, cols, point) {
  const xyz = [], uv = [], index = [];
  for (let i=0; i<=rows; i++) for (let j=0; j<=cols; j++) {
    const [x,y,z,u=i/rows,w=j/cols] = point(i,j);
    const n = xyz.length/3;
    if (i && j) index.push(n-cols-2,n-1,n, n,n-cols-1,n-cols-2);
    xyz.push(x,y,z);
    uv.push(u,w);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  g.computeVertexNormals();
  return part(parent,g,material);
}

// Stations along the Clark Y chord, upper and lower ordinates in chord
// fractions, rounded from UIUC. The trailing seam closes at the last point.
const section = [
  [0,0,0],[.001,.00373,-.00594],[.004,.00892,-.01051],[.008,.01374,-.01429],
  [.012,.01786,-.01697],[.02,.02537,-.02027],[.03,.03302,-.02261],[.04,.03913,-.02452],
  [.06,.04876,-.02713],[.08,.05643,-.02846],[.10,.063,-.02938],[.14,.07344,-.03024],
  [.18,.08107,-.03005],[.22,.08614,-.02914],[.26,.08908,-.02782],[.30,.09068,-.02631],
  [.36,.09163,-.02409],[.42,.09057,-.0219],[.50,.08588,-.01896],[.60,.07576,-.01529],
  [.70,.06143,-.01162],[.80,.04388,-.00794],[.90,.0235,-.00427],[1,0,0],
];

function wing(root, m) {
  const sail = group(root);
  sail.name = "Clark Y wing";
  const halfSpan = 7.0104, chord = 2.1336;
  // Four rounded corners remove 3 square feet from the 46 × 7 ft rectangle.
  const r = Math.sqrt(3*.3048**2/(4-PI));
  const span = [0];
  for (let i=1;i<42;i++) span.push(i*.15);
  for (let i=0;i<=16;i++) span.push(halfSpan-r+r*sin(i*PI/32));
  span.unshift(...span.slice(1).reverse().map(x=>-x));
  function point(i,z,s) {
    const [a,top,bottom] = section[i];
    const d = Math.max(0, Math.abs(z)-halfSpan+r);
    const cut = r - Math.sqrt(Math.max(0,r*r-d*d));
    const x = .33 - cut - a*(chord-2*cut);
    const h = (s>0 ? top : bottom)*(chord-1.8*cut);
    const scallop = .0035*sin(PI*z/.315)**2*sin(PI*a);
    return [x, 2.24 + h - .045*a - scallop*s, z, .5+s*z/(2*halfSpan),1-a];
  }
  const last = section.length-1;
  for (const s of sides) {
    surface(sail,m.wing,last,span.length-1,(i,j)=>point(i,s*span[j],s));
    surface(sail,m.cloth,last,1,(i,j)=>point(i,s*halfSpan,(1-2*j)*s));
    // Lift struts, upper fittings and short jury struts.
    for (const [x,x1] of [[.008,.055],[-1.245,-1.37]]) {
      rod(sail,v(x,.91,.425*s),v(x1,2.185,4.09*s),.036,m.aluminium,.033,14);
      rod(sail,v(x,.91,.425*s),v(x,.979,.62*s),.044,m.steel);
      rod(sail,v(x1,2.13,3.97*s),v(x1,2.21,4.12*s),.042,m.steel);
      rod(sail,v((x+x1)/2,1.544,2.245*s),v((x+x1)/2,2.205,2.245*s),.009,m.steel);
    }
    rod(sail,v(.03,1.549,2.245*s),v(-1.31,1.549,2.245*s),.01,m.steel);
    // Fuel caps over the wing tanks.
    for (const z of [.22,1.32]) {
      rod(sail,v(-.33,2.397,s*z),v(-.33,2.438,s*z),.057,m.steel,.057,24);
      plate(sail,-.33,2.442,s*z,.079,.012,.015,m.dark);
    }
  }
  // Follow the arch of the high wing over the cabin. The skylight
  // framing sits just above the skin, including at its aft edge.
  function panel(x,z,width,depth,material,rise) {
    surface(sail,material,10,2,(i,j)=>{
      const X = x+width*(i/10-.5), Z = z-depth*(j/2-.5);
      const fraction = (.33-X)/chord;
      const index = section.findIndex(([a])=>a>fraction);
      const k = (fraction-section[index-1][0])/(section[index][0]-section[index-1][0]);
      const h = lerp(point(index-1,Z,1)[1],point(index,Z,1)[1],k);
      return [X,h+rise,Z];
    });
  }
  panel(-1.384,0,.738,.39,m.steel,.005);
  for (const z of [-.088,.088]) for (let j=-1;j<=1;j++)
    panel(-1.384+j*.236,z,.215,.157,m.dark,.009);
  bake(sail);
  sail.children.find(mesh=>mesh.material===m.wing).name = "Wing skin";

  // A separate uneven layer wraps the leading edge. Fade it in and out
  // from the same fitted buildup that drives the timed icing warning.
  const frost = group(root);
  frost.name = "Leading edge ice";
  let seed = 211;
  const grain = () => (seed = seed*16807 % 2147483647)/2147483647;
  for (const s of sides) {
    surface(frost,m.frost,16,248,(i,j)=>{
      const z = s*(.52+j*.0238);
      const a = (i-8)/8;
      const amount = (.005 + .011*grain() + .009*sin(j*.13+s)**2)*(1-a*a);
      const [x,y] = point(Math.abs(i-8),z,a<0?-1:1);
      return [x+amount-.003, y+a*amount*1.84, z];
    });
  }
  bake(frost);
  frost.children[0].castShadow=false;
  return ({ice=0}) => {
    frost.visible = ice>0;
    m.frost.opacity = .97*ice;
  };
}

function tail(body,root,m) {
  // The two elevator halves have a central cutout for rudder travel.
  for (const s of sides) {
    const shape = new T.Shape();
    shape.moveTo(-4.906,.16);
    shape.bezierCurveTo(-4.86,1.16,-5.26,1.55,-5.743,1.55);
    shape.bezierCurveTo(-6.14,1.55,-6.45,1.27,-6.45,.57);
    shape.lineTo(-5.87,.12);
    shape.lineTo(-5.76,.064);
    shape.lineTo(-4.906,.16);
    const stab = part(body,new T.ExtrudeGeometry(shape,{
      depth:.022,bevelSize:.013,bevelThickness:.013,bevelSegments:4,
    }),m.cloth,0,1.699+s*.011,0);
    stab.rotation.x=s*PI/2;
    for (const h of [1.411,2.16])
      rod(body,v(-5.733,h,.026*s),v(-5.74,1.7,1.20*s),.005,m.dark);
    rod(body,v(-5.75,1.723,.092*s),v(-5.75,1.723,1.54*s),.004,m.steel);
    rod(body,v(-5.75,1.675,.092*s),v(-5.75,1.675,1.54*s),.004,m.steel);
  }
  const stations = [
    // height, leading edge, trailing edge
    [1.085,-5.762,-5.786],[1.10,-5.757,-5.895],[1.16,-5.754,-6.066],
    [1.33,-5.754,-6.31],[1.52,-5.754,-6.445],[1.697,-5.74,-6.502],
    [1.84,-5.754,-6.5128],[1.93,-5.754,-6.508],[2.06,-5.754,-6.483],
    [2.184,-5.754,-6.44],[2.188,-5.53,-6.439],
    [2.22,-5.494,-6.425],[2.34,-5.49,-6.349],[2.44,-5.547,-6.274],
    [2.514,-5.623,-6.174],[2.574,-5.709,-6.052],
    [2.607,-5.795,-5.979],[2.6162,-5.867,-5.881],
  ];
  const rudder = group(root,-5.754,0,0);
  rudder.name = "Rudder";
  for (const s of sides) {
    surface(rudder,m.fin,stations.length-1,18,(i,j)=>{
      const [y,b,a] = stations[i];
      const k = s>0 ? 1-j/18 : j/18;
      const x = lerp(a,b,k);
      const z = .031*(1-(k*2-1)**8)*Math.min(1,(b-a)/.4);
      const mid = y>2.18 ? -5.924 : -6.089;
      return [x-rudder.position.x,y,z*s,.5+s*(x-mid)/1.07,(y-1.05)/1.584];
    });
  }
  bake(rudder);
  // Fixed fin and hinge.
  const fin = new T.Shape();
  fin.moveTo(-5.728,1.654);
  fin.lineTo(-5.728,2.172);
  fin.lineTo(-5.53,2.172);
  fin.lineTo(-4.878,1.662);
  part(body,new T.ExtrudeGeometry(fin,{
    depth:.032, bevelSize:.009, bevelThickness:.009, bevelSegments:3,
  }),m.cloth,0,0,-.016);
  rod(body,v(-5.753,1.22,0),v(-5.753,2.18,0),.016,m.steel);
  // The reported sideslip needs opposite rudder. No deflection trace
  // survives, so use the replay’s slip angle as a visual estimate.
  return ({yaw=0}) => { rudder.rotation.y = yaw; };
}

// Rounded corners on the square rear fuselage, changing to circular
// sections at the engine. Station columns are x, half-width, floor,
// crown and corner fraction.
function hull(body,material,rows,painted=false) {
  // Split the cowl at the crown and belly to keep both names upright
  // on the metal itself, with no overlapping decal geometry.
  const turns = 48;
  for (const s of sides) surface(body,material,rows.length-1,turns/2,(i,j)=>{
    const [x,w,low,high,corner] = rows[i];
    const a = 2*PI*j/turns-s*PI/2;
    const radius = t => Math.abs(t)<1e-10 ? 0 : Math.sign(t)*Math.abs(t)**corner;
    const y = lerp(low,high,.5+.5*radius(sin(a)));
    const z = w*radius(cos(a));
    return painted
      ? [x,y,z,.5+s*(x-.5095)/1.061,(y-.8)/1.4]
      : [x,y,z,i/(rows.length-1),j/turns];
  });
}

function fuselage(body,m) {
  hull(body,m.cloth,[
    [-5.768,.038,1.41,1.732,.56],[-5.51,.07,1.347,1.748,.41],
    [-4.8,.145,1.247,1.761,.31],[-3.3,.292,.997,1.817,.25],
    [-2.31,.393,.876,1.973,.21],[-1.838,.442,.838,2.105,.19],
  ]);
  hull(body,m.swirl,[
    [-1.838,.442,.838,1.56,.17],[-1.09,.471,.795,1.56,.17],
  ]);
  hull(body,m.swirl,[
    [-1.09,.471,.795,2.18,.16],[-.56,.482,.798,2.197,.18],
    [-.021,.483,.812,2.177,.28],
  ]);
  hull(body,m.name,[
    [-.021,.483,.812,2.177,.28],[.174,.48,.84,2.061,.47],
    [.514,.471,.895,1.96,.72],[.83,.457,.93,1.886,.9],[1.04,.449,.941,1.839,1],
  ],true);
  rod(body,v(1.01,1.39,0),v(1.051,1.39,0),.45,m.steel,.446,48);
  for (const s of sides) {
    // Fabric longerons and the door surrounds.
    for (const h of [0,.36,.7]) {
      rod(body,v(-5.628,1.51+h*.194,s*.05),v(-1.84,1.01+h*1.14,s*.443),.004,m.aluminium);
    }
    rod(body,v(-1.8,.95,s*.443),v(-1.8,1.56,s*.449),.006,m.steel);
    rod(body,v(-1.057,.913,s*.469),v(-1.057,1.56,s*.473),.006,m.steel);
    rod(body,v(-1.805,.94,s*.443),v(-1.057,.91,s*.469),.007,m.steel);
    plate(body,-1.626,1.419,s*.465,.113,.018,.024,m.steel,.007);
    for (const x of [-1.802,-1.048,-.1]) {
      for (let i=0;i<9;i++) {
        rod(body,v(x,.969+.065*i,.41*s),v(x,.969+.065*i,(x<-1.1?.451:x<-.5?.48:.49)*s),.006,m.steel);
      }
    }
  }
  // Open side windows. The tanks occupy the entire forward view.
  plate(body,-1.824,1.818,0,.034,.572,.862,m.leather);
  plate(body,-1.086,1.829,0,.061,.613,.913,m.leather);
  plate(body,-1.45,1.554,0,.717,.026,.886,m.leather);
  plate(body,-1.457,2.111,0,.796,.155,.926,m.cloth,.01);
  // Wicker seat back seen through the open side windows.
  for (let i=-8;i<=8;i++) {
    rod(body,v(-1.644,1.553,i*.029),v(-1.689,1.935,i*.029),.008,m.leather);
  }
  for (let i=0;i<22;i++) {
    const h = i*.0174;
    rod(body,v(-1.647-h*.11,1.563+h,-.24),v(-1.647-h*.11,1.563+h,.24),.007,m.bronze);
  }
  rod(body,v(-1.241,1.53,0),v(-1.296,1.721,0),.013,m.steel);
  rod(body,v(-1.296,1.721,0),v(-1.324,1.799,0),.019,m.leather);
  // Static flight gear in the seat. Only the leather cap, ear pieces
  // and high collar are visible through the side openings.
  const collar = part(body,new T.SphereGeometry(.193,24,16),m.leather,-1.473,1.545,0);
  collar.scale.set(.675,.96,1.19);
  const cap = part(body,new T.SphereGeometry(.123,32,20),m.dark,-1.475,1.816,0);
  cap.scale.set(.97,1.216,.84);
  for (const side of sides) {
    rod(body,v(-1.495,1.806,.089*side),v(-1.495,1.806,.107*side),.056,m.leather,.05,24);
    ring(body,-1.495,1.806,.107*side,.047,.003,m.dark);
    wire(body,[[-1.588,1.836,.018*side],[-1.522,1.864,.09*side],[-1.392,1.852,.071*side]],
      .008,m.leather);
    wire(body,[[-1.602,1.682,.02*side],[-1.485,1.682,.118*side],[-1.393,1.635,.068*side]],
      .035,m.leather);
  }
  // Instrument bezels, side rails and shoulder straps in the cabin.
  for (const z of [-.24,-.08,.08,.24]) for (const y of [1.69,1.86]) {
    rod(body,v(-1.119,y,z),v(-1.137,y,z),.067,m.steel,.067,24);
    rod(body,v(-1.135,y,z),v(-1.14,y,z),.057,m.dark,.057,24);
    plate(body,-1.14,y+.017,z,.004,.045,.004,m.aluminium).rotation.x=z*2;
  }
  for (const s of sides) {
    plate(body,-1.608,1.737,.134*s,.018,.387,.054,m.bronze,.007).rotation.z=.135;
    rod(body,v(-1.818,1.59,.436*s),v(-1.782,2.028,.437*s),.027,m.steel);
  }
  for (const s of sides) {
    for (const y of [1.57,2.026]) rod(body,v(-1.823,y,.442*s),v(-1.063,y,.472*s),.022,m.aluminium);
    for (const x of [-1.816,-1.078])
      rod(body,v(x,1.568,.457*s),v(x,2.055,.457*s),.024,m.aluminium);
    for (const x of [-1.812,-1.072]) for (const y of [1.575,2.024])
      rod(body,v(x,y,.441*s),v(x,y,.49*s),.009,m.steel,.009,8);
  }
  // Port periscope and its hinged housing.
  plate(body,-.968,1.769,-.539,.132,.138,.156,m.steel,.018);
  plate(body,-.897,1.769,-.561,.011,.112,.096,m.dark,.005);
}

function inductor(root,m) {
  // Cup rotor on the rear deck. Its drive ratio to travel is estimated.
  const body = group(root);
  body.name = "Inductor mast";
  rod(body,v(-2.595,1.83,0),v(-2.595,2.16,0),.015,m.steel);
  bake(body);
  const rotor = group(root,-2.595,2.16,0);
  rotor.name = "Earth inductor";
  rod(rotor,v(0,0,-.131),v(0,0,.131),.008,m.dark);
  for (const s of sides)
    part(rotor,new T.SphereGeometry(.041,12,6),m.dark,0,0,.132*s).scale.x=.76;
  bake(rotor);
  return ({range=0}) => { rotor.rotation.y=range*1.73; };
}

function gear(body,root,m) {
  const wheels = sides.map(s=>{
    const wheel = group(root,0,0,s*1.35);
    wheel.name = s<0 ? "Port wheel" : "Starboard wheel";
    // Balloon tyre and two fabric covers over each wire wheel.
    part(wheel,new T.TorusGeometry(.316,.065,20,80),m.rubber).scale.z=.06985/.065;
    for (const side of sides) {
      ring(wheel,0,0,.028*side,.259,.006,m.steel);
      // The cloth covers meet at the rim. Leave the interior hollow.
      part(wheel,new T.CylinderGeometry(.046,.268,.054,64,1,true),
        m.cloth,0,0,side*.027).rotation.x = side*PI/2;
      rod(wheel,v(0,0,side*.05),v(0,0,side*.083),.047,m.steel,.04,24);
      rod(wheel,v(0,0,side*.082),v(0,0,side*.09),.024,m.bronze,.024,6);
      ring(wheel,0,0,side*.061,.306,.002,m.dark);
      plate(wheel,.233,0,side*.016,.023,.014,.008,m.dark);
    }
    bake(wheel);
    // Half axles and radius rods terminate at the inside bearing.
    const hub = v(0,0,s*1.286), join = v(0,.625,s*1.234);
    rod(body,v(-.15,.84,.305*s),hub,.027,m.steel);
    rod(body,v(-1.22,.916,.428*s),hub,.029,m.steel);
    rod(body,hub,join,.04,m.steel);
    rod(body,v(0,.268,1.265*s),v(0,.728,1.227*s),.076,m.cloth,.06,18).scale.x=1.64;
    rod(body,v(0,.675,1.232*s),v(-.006,1.257,s*.473),.036,m.aluminium);
    rod(body,v(0,.675,1.232*s),v(-.015,1.195,s*1.16),.038,m.aluminium);
    rod(body,v(0,.123,1.28*s),v(0,.258,1.268*s),.048,m.bronze);
    return wheel;
  });
  const skid = group(root);
  skid.name = "Tail skid";
  // A round shoe tangent to the turf at the 12° parking angle.
  const pitch = PI/15, y = (5.84*sin(pitch)-.381+.032)/cos(pitch);
  rod(skid,v(-5.293,1.425,0),v(-5.746,y+.066,0),.027,m.steel,.019);
  rod(skid,v(-5.489,1.452,0),v(-5.629,y+.17,0),.023,m.dark);
  rod(skid,v(-5.746,y+.066,0),v(-5.84,y,0),.026,m.steel,.031);
  part(skid,new T.SphereGeometry(.032,20,20),m.steel,-5.84,y,0);
  bake(skid);
  return ({distance=0,wheelTravel=distance,pitch=0})=>{
    for (const wheel of wheels) wheel.rotation.z = -wheelTravel/.381-pitch;
  };
}

function engine(root,m) {
  const radial = group(root,1.23,1.39,0);
  radial.name = "Wright J-5C";
  rod(radial,v(-.2,0,0),v(.176,0,0),.212,m.dark,.19,48);
  rod(radial,v(.168,0,0),v(.258,0,0),.198,m.steel,.132,48);
  rod(radial,v(.253,0,0),v(.361,0,0),.106,m.dark,.102,36);
  ring(radial,.17,0,0,.193,.009,m.aluminium).rotation.y=PI/2;
  for (let i=0;i<9;i++) {
    const piston = group(radial);
    piston.rotation.x=i*2*PI/9;
    rod(piston,v(0,.165,0),v(0,.357,0),.076,m.dark,.086,20);
    // The outermost fin closes the head at .493 m. A second steel
    // disc here flashed through the aluminium in the radial camera.
    part(piston,new T.CylinderGeometry(.106,.099,.131,20,1,true),
      m.steel,0,.356+.131/2,0);
    for (let j=0;j<20;j++) {
      const h = .202+j*.015;
      rod(piston,v(0,h,0),v(0,h+.006,0),j<10?.092:.116,j<10?m.steel:m.aluminium,
        j<10?.092:.116,16);
    }
    for (const s of sides) {
      const box = plate(piston,.006,.5235,.066*s,.124,.083,.064,m.dark,.017);
      box.rotation.x=.37*s;
      rod(piston,v(.18,.13,.042*s),v(.109,.482,.076*s),.009,m.aluminium);
      rod(piston,v(.109,.482,.076*s),v(.096,.542,.092*s),.013,m.dark);
      rod(piston,v(.101,.49,.08*s),v(.01,.531,.061*s),.015,m.steel);
      rod(piston,v(.18,.136,.044*s),v(.196,.129,.05*s),.011,m.bronze,.011,6);
      rod(piston,v(.067,.404,.068*s),v(.092,.397,.096*s),.011,m.bronze,.01,8);
      wire(piston,[[.119,.174,.059*s],[.132,.319,.108*s],[.091,.397,.095*s]],
        .004,m.exhaust);
    }
    wire(piston,[[-.036,.398,.056],[-.114,.42,.109],[-.202,.49,.149],
      [-.354,.479,.185]],.026,m.exhaust);
    rod(piston,v(-.355,.479,.185),v(-.358,.478,.186),.022,m.dark);
    ring(piston,-.353,.479,.185,.024,.003,m.steel).rotation.y=PI/2;
    wire(piston,[[-.056,.40,-.042],[-.125,.404,-.117],[-.162,.294,-.11],[-.188,.183,-.052]],
      .025,m.dark);
  }
  bake(radial);
  return radial;
}

function propeller(root,m) {
  const rotor = group(root,1.59,1.39,0);
  rotor.name = "Propeller";
  // Rounded, engine-turned spinner.
  const cap = group(rotor);
  cap.name = "Spinner";
  surface(cap,m.swirl,16,64,(i,j)=>{
    const x = i/16, a = j*2*PI/64;
    const r = .202*Math.sqrt(1-x*x);
    return [-.089+.419*x,r*sin(a),r*cos(a)];
  });
  rod(cap,v(-.093,0,0),v(-.085,0,0),.205,m.dark,.205,64);
  ring(cap,-.058,0,0,.202,.005,m.aluminium).rotation.y=PI/2;
  for (let j=0;j<12;j++) {
    const a = j*PI/6;
    part(cap,new T.SphereGeometry(.006,8,5),m.steel,-.03,.201*cos(a),.201*sin(a));
  }
  bake(cap);
  const blades = group(rotor), alloy = m.aluminium.clone();
  blades.name = "Standard Steel blades";
  alloy.transparent=true;
  // Radius, half chord, half thickness and pitch. The last station is
  // half the 8 ft 9 in propeller diameter.
  const stations = [
    [.13,.043,.042,.74],[.224,.049,.038,.67],[.39,.079,.028,.54],
    [.62,.094,.019,.395],[.89,.092,.014,.315],[1.07,.078,.011,.27],
    [1.263,.044,.007,.22],[1.315,.026,.005,.213],[1.3335,0,0,.21],
  ];
  for (const s of sides) {
    surface(blades,alloy,stations.length-1,24,(i,j)=>{
      const [r,c,h,angle] = stations[i];
      const a = j*2*PI/24, x=h*cos(a), z=c*sin(a);
      return [x*cos(angle)+z*sin(angle),r*s,s*(z*cos(angle)-x*sin(angle))];
    });
  }
  bake(blades);
  // Shutter integration. At cruise the exposed area of each annulus
  // depends on the local blade chord. Keep the shaft angle seekable.
  const blur = m.aluminium.clone();
  blur.transparent=true;
  blur.color.set(0xbcc1c9);
  blur.metalness=.42;
  blur.depthWrite=false;
  blur.side=T.DoubleSide;
  blur.vertexColors=true;
  const disk = surface(rotor,blur,stations.length-1,80,(i,j)=>{
    const [r] = stations[i], a = 2*PI*j/80;
    return [0,r*cos(a),r*sin(a)];
  });
  disk.name = "Blade sweep";
  const colors=[];
  for (const [r,c] of stations) for (let j=0;j<=80;j++) {
    const sweep = 1+.46*cos(j*4*PI/80);
    colors.push(1,1,1,Math.min(.48,3.5*c*sweep/(PI*r)));
  }
  disk.geometry.setAttribute("color",new T.Float32BufferAttribute(colors,4));
  return ({rpm=0, propeller=0})=>{
    rotor.rotation.x = propeller + PI/2;
    const moving = smoothstep(rpm,30,600);
    alloy.opacity = 1-moving;
    blades.visible = moving<1;
    blades.children[0].castShadow = moving<.25;
    disk.visible = moving>0;
    blur.opacity = moving;
  };
}

export function createSpiritModel() {
  const root = new T.Group(), body = group(root), m = spiritFinishes();
  root.name = "Ryan NYP · Spirit of St. Louis";
  body.name = "Fuselage and empennage";
  fuselage(body,m);
  engine(root,m);
  const updates = [wing(root,m),tail(body,root,m),gear(body,root,m),propeller(root,m),inductor(root,m)];
  bake(body);
  const update = f => {
    for (const apply of updates) apply(f);
  };
  update({});
  return {group:root,update};
}
