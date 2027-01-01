import * as T from "three";
import { bake, part, plate, rod, ring, v } from "./griffin-hardware.js";
import { group } from "./falcon.js";
import { padHeight } from "./griffin-events.mjs";

const pi = Math.PI;
const deck = padHeight - 7;
const steel = new T.MeshStandardMaterial({ color: 0x69737d, metalness: .35, roughness: .65 });
const paint = color => new T.MeshStandardMaterial({ color, roughness: .78 });
const chalk = paint(0xe4e6df), charcoal = paint(0x21252b), silver = paint(0xbac2c6);
const yellow = paint(0xe9a339), safety = paint(0xc35027), glass = paint(0x283944);
const amber = [1, .52, .19], cool = [.72, .87, 1], red = [1, .045, .01];

// Tile at a fixed metre scale, including on the sloping faces of the berm.
function paving(color, seams = false) {
  const n = 256;
  const pixels = new Uint8Array(n*n*4);
  let seed = 548;
  function grain() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed >>> 24;
  }
  const mottling = Uint8Array.from({length: 32*32}, grain);
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const seam = seams && (x<2 || y%128===0);
    const g = seam ? 78 : 167 + .22*grain() + .12*mottling[(y>>3)*32 + (x>>3)];
    pixels.set([g,g,g,255], (y*n+x)*4);
  }
  const map = new T.DataTexture(pixels,n,n);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const material = paint(color);
  material.map = map;
  return material;
}

function slab(parent, x, y, z, w, h, d, finish, batter = 0) {
  const mesh = plate(parent, x, y, z, w, h, d, finish);
  const { position, normal, uv } = mesh.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const low = position.getY(i) < 0;
    const u = position.getX(i) * (low ? 1 + 2 * batter / w : 1);
    const v = position.getZ(i) * (low ? 1 + 2 * batter / d : 1);
    position.setXYZ(i, u, position.getY(i), v);
    uv.setXY(i, (normal.getX(i) ? v : u) / 9, (normal.getY(i) ? v : position.getY(i)) / 9);
  }
  if (batter) mesh.geometry.computeVertexNormals();
  return mesh;
}

function railing(p, x, y, z, width, angle = 0) {
  const rail = group(p, x, y, z);
  rail.rotation.y = angle;
  for (const h of [.54, 1.08]) plate(rail, 0, h, 0, width - .06, .055, .055, silver);
  const n = Math.ceil(width / 2.5);
  for (let i = 0; i <= n; i++)
    plate(rail, width * (i / n - .5), .53, 0, .065, 1.1, .065, silver);
}

// Box truss shared by the fixed service structure, transporter and crane.
function truss(p, w, d, height, bays, finish, r) {
  const h = height / bays;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const x = w * a / 2, z = d * b / 2;
    plate(p, x, height / 2, z, r * 2.7, height, r * 2.7, finish);
    for (let i = 0; i < bays; i++) {
      const y = h * i;
      // The X-braces pass on opposite faces of each bay and the
      // horizontal beams terminate inside the corner posts.
      const dx = b*r, dz = a*r;
      rod(p, v(x, y, z+dz), v(-x, y+h, z+dz), r, finish, r, 6);
      rod(p, v(x+dx, y, z), v(x+dx, y+h, -z), r, finish, r, 6);
      if (a > 0) plate(p, 0, y+h, z, w-r*2.2, r*2, r*2, finish);
      if (b > 0) plate(p, x, y+h, 0, r*2, r*2, d-r*2.2, finish);
    }
  }
}

function towers(pad, bulbs) {
  const tower = group(pad, -19, deck, -12);
  tower.name = "Fixed service structure";
  truss(tower, 11, 11, 76, 13, steel, .21);
  for (let i = 1; i <= 13; i++) {
    const y = i * 76 / 13;
    plate(tower, 0, y, 0, 11.6, .24, 11.6, steel);
    plate(tower, 0, y-.46, 0, 11.3, .66, 11.3, charcoal);
    railing(tower, 5.72, y+.11, 0, 11.4, pi/2);
    railing(tower, 0, y+.11, 5.72, 11.26);
    plate(tower, -2, y-2.55, 0, 4.5, 4.9, 7.8, charcoal);
    plate(tower, 2.7, y-2.75, 0, 1.6, .3, 9.6, steel).rotation.x = (i%2 ? 1 : -1) * .61;
    for (const s of [-1, 1]) {
      bulbs.push([-13.1, deck + y-1.1, -12+s*4, i%3 ? amber : cool, 1.8]);
      bulbs.push([-19+s*4, deck + y-1.1, -6.2, i%2 ? amber : cool, 1.9]);
    }
  }
  for (let i = 0; i < 5; i++)
    rod(tower, v(4-i*.52, -.08, -5), v(4-i*.52, 76.6, -5), .18, i%2 ? silver : charcoal);
  // Dark weather screens, elevator shaft and stowed crew access arm.
  for (const x of [-5.78, 5.78]) for (let i = 0; i < 6; i++)
    plate(tower, x, 23 + i*8.6, -2.52, .22, 8.5, 6.1, charcoal);
  plate(tower, -3.5, 39.45, 5.45, 3.6, 79.1, 1.8, charcoal);
  const arm = group(tower, -5, 59, 1);
  arm.rotation.z = pi/2;
  truss(arm, 2.8, 3, 18, 7, steel, .11);
  plate(arm, 0, 10, -.2, 2.6, 20, 2.1, charcoal);
  plate(arm, 0, 19, 0, 3.6, 4, 3.8, chalk);
  rod(tower, v(0, 76, 0), v(0, 100, 0), .66, chalk, .25);
  for (const s of [-1,1]) {
    rod(tower, v(s*5,76,4), v(0,81,0), .14, silver);
    bulbs.push([-19+s*5.5, deck+76.7, -6.5, red, 4.8, .15]);
  }
  bulbs.push([-19, deck + 100.3, -12, red, 5.2, 0]);
  bake(tower);

  // The transporter pivots at the launch mount, independent of the FSS.
  const mast = group(pad, -4.8, padHeight - 1, 0);
  mast.name = "Transporter erector";
  truss(mast, 2.7, 3, 58, 10, chalk, .13);
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5)*.65;
    rod(mast, v(-1.52, 0, z), v(-1.52, 56, z), .22, i % 2 ? silver : chalk);
  }
  for (const y of [6, 18, 32, 42, 55]) {
    plate(mast, 2.1, y, 0, 2.05, .55, 2.25, chalk);
    rod(mast, v(1.35, y-2, 0), v(3, y, 0), .16, steel);
  }
  return bake(mast);
}

function waterTower(p, bulbs) {
  const x = 87, z = -85;
  const tank = group(p, x, 0, z);
  rod(tank, v(0,0,0), v(0,71,0), 2.2, silver, 1.1, 20);
  for (let i = 0; i < 6; i++) {
    const foot = (k, y) => v((14-y*.08)*Math.sin(k*pi/3), y, (14-y*.08)*Math.cos(k*pi/3));
    rod(tank, foot(i,0), foot(i,69), .57, chalk, .37);
    plate(tank, foot(i,0).x, .66, foot(i,0).z, 2.6, 1.32, 2.6, silver);
    for (const h of [0,22,44]) {
      for (const s of [-1, 1]) rod(tank, foot(i,h), foot(i+s,h+22), .065, silver);
      rod(tank, foot(i,h+22), foot(i+1,h+22), .16, chalk);
    }
  }
  part(tank, new T.SphereGeometry(10.9, 32, 18), chalk, 0, 73, 0).scale.y = .81;
  rod(tank, v(0,69,0), v(0,77,0), 10.4, chalk, 10.4, 32);
  for (const h of [69,77]) ring(tank, 0,h,0,10.42,.13,silver).rotation.x = pi/2;
  rod(tank, v(0,81,0), v(0,84,0), 1.3, steel);
  bulbs.push([x,84.2,z,red,5,.3]);
  for (const side of [-1,1]) bulbs.push([x + side*10.6,69,z,cool,2.3]);
}

function tankYard(p, concrete, bulbs, pools) {
  // Vacuum-jacketed horizontal tanks, saddle mounts and transfer manifolds.
  for (const [x,z,n] of [[-114,44,4],[105,76,3],[-116,-53,2]]) {
    slab(p, x, .08, z, 64,.27, n*10+12, concrete);
    for (let i=0; i<n; i++) {
      const line = group(p, x, .25, z+(i-(n-1)/2)*10);
      rod(line,v(-18,4,0),v(18,4,0),3.2,chalk,3.2,20);
      for (const s of [-1,1]) {
        part(line,new T.SphereGeometry(3.2,16,10),chalk,s*18,4,0).scale.x = .62;
        plate(line,s*12,1,0,1.4,2,5.2,steel);
        ring(line,s*12,4,0,3.22,.14,silver).rotation.y = pi/2;
        rod(line,v(s*19,4,0),v(s*25,4,0),.35,silver);
        rod(line,v(s*25,4,0),v(s*25,.5,0),.35,silver);
        plate(line,s*23,4,0,.74,1.12,1.1,safety);
      }
    }
    const edge = x - Math.sign(x)*27;
    rod(p,v(edge,1,z-23),v(edge,1,z+23),.56,silver);
    for (const k of [-1,1]) {
      const a = edge-k*1.5;
      rod(p,v(a,0,z+20*k),v(a,9,z+20*k),.14,steel);
      bulbs.push([a,9,z+20*k,cool,3.5]);
      pools.push([a,.28,z+18*k,11,15,cool]);
    }
  }
  const sphere = group(p, -123, 0, -124);
  slab(sphere, 0,.13,0, 49,.26,49,concrete);
  part(sphere,new T.SphereGeometry(15,32,20),chalk,0,20,0);
  ring(sphere,0,20,0,15.1,.27,steel).rotation.x = pi/2;
  for (let i=0;i<12;i++) {
    const leg = group(sphere);
    leg.rotation.y = i*pi/6;
    rod(leg,v(14.5,.19,0),v(14.5,20,0),.44,chalk);
    rod(leg,v(14.5,0,0),v(12.55,13,7.25),.12,silver);
  }
  rod(sphere,v(0,34,0),v(0,37,0),.9,steel);
  bulbs.push([-123,37,-124,red,4,1.4]);
}

function facilities(p, concrete, asphalt, bulbs, pools) {
  // Blend the outer field into the satellite terrain as the camera rises.
  const grass = paving(0x3a5134);
  grass.transparent = true;
  grass.vertexColors = true;
  const field = new T.PlaneGeometry(810,810,26,26).rotateX(-pi/2);
  const edge = [];
  const vertices = field.attributes.position;
  for (let i=0;i<vertices.count;i++) {
    const x = vertices.getX(i), z = vertices.getZ(i);
    const tone = .8 + .16*Math.sin(.071*x+.023*z);
    edge.push(tone,tone,tone,1-T.MathUtils.smoothstep(Math.hypot(x,z),322,400));
    field.attributes.uv.setXY(i,x/40,z/40);
  }
  field.setAttribute("color",new T.Float32BufferAttribute(edge,4));
  const verge = part(p.parent,field,grass,0,-.06,0);
  verge.userData.receiverOnly = verge.receiveShadow = true;
  verge.renderOrder = -3;
  // Let the east/west roads own the junctions. Stop each connecting road
  // and its stripes at the kerb instead of layering two asphalt textures.
  function road(x,z,w,d,across = false) {
    slab(p,x,.018,z,w,.09,d,asphalt);
    for (const s of [-1,1]) {
      plate(p,x+(across?0:s*(w/2-.4)),.078,z+(across?s*(d/2-.4):0),across?w:.13,.02,across?.13:d,silver);
    }
  }
  const crossings = [[-94,415,11],[109,420,12],[300,337,11]];
  for (const [z,w,d] of crossings) road(0,z,w,d,true);
  for (const [x,z,w,d] of [[-161,0,10,398],[159,50,11,472],
    [0,191,32,235],[76,-20,8,148],[-75,26,10,162]]) {
    let start = z-d/2;
    const end = z+d/2;
    for (const [centre,,width] of crossings) {
      const near = centre-width/2, far = centre+width/2;
      if (near >= end || far <= start) continue;
      if (start < near) road(x,(start+near)/2,w,near-start);
      start = far;
    }
    if (start < end) road(x,(start+end)/2,w,end-start);
  }
  waterTower(p, bulbs);
  tankYard(p, concrete, bulbs, pools);

  // Rail approach and integration hangar, low service buildings, works crane.
  for (const [x,z,w,h,d,n] of [[0,255,84,24,107,3],[-115,142,69,9,28,6],
    [81,143,56,8,22,4],[85,-34,19,7,24,2],[-77,-129,25,7,18,2]]) {
    slab(p,x,.15,z,w+11,.29,d+16,concrete);
    plate(p,x,h/2+.08,z,w,h-.16,d,silver);
    plate(p,x,h,z,w+1,.62,d+1,chalk);
    const face = z>0 ? -1 : 1;
    for (let i=0;i<n;i++) {
      const bay = x+w*((i+.5)/n-.5), front = z+face*(d/2+.14);
      plate(p,bay,.41*h,front,w/n*.78,h*.82-.25,.32,steel);
      plate(p,bay,.62*h,front+face*.18,w/n*.77,.68,.12,glass);
      bulbs.push([bay,h*.87,front+face*.32,amber,3.3]);
      pools.push([bay,.34,front+face*4,10,11,amber]);
    }
    for (let i=-w/2;i<=w/2;i+=4)
      plate(p,x+i,h*.5,z-face*d/2,.24,h-.4,.4,steel);
    for (const s of [-1,1]) plate(p,x+s*w/2,h*.77,z,.23,1.25,d-.35,glass);
    // Ribbed cladding, equipment skids, vents and work lights.
    for (const s of [-1,1]) {
      for (let i=1;i<d/2;i++)
        plate(p,x+s*(w/2+.08),.5*h,z-d/2+i*2,.23,h-.4,.14,steel);
      for (const k of [-1,1]) {
        const px = x+s*w*.51, pz = z+k*d*.37;
        bulbs.push([px,h*.76,pz,cool,2.3]);
        pools.push([px+s*2,.36,pz,6,9,cool]);
        plate(p,px,h*.76,pz,.54,.4,.85,steel);
      }
      plate(p,x+w*s*.24,h+.8,z,3,1.1,7,steel);
      for (const k of [-1,1]) {
        const a = v(x+w*s*.24,h+1.35,z+1.7*k);
        rod(p,a,a.clone().add(v(0,.23,0)),1,charcoal,1,14);
      }
    }
  }
  for (const z of [-129,-149]) {
    slab(p,52,.15,z,63,.3,18,concrete);
    part(p,new T.CylinderGeometry(7.5,7.5,54,24,1,false,0,pi),chalk,52,.26,z).rotation.z = pi/2;
    plate(p,79,.26+2,z,.2,4,7,steel);
  }
  const crane = group(p, -142,0,87);
  plate(crane,0,2,0,8,4,14,charcoal);
  plate(crane,0,5,0,7,2,11,yellow);
  const boom = group(crane,0,6,0);
  boom.rotation.z = -.36;
  truss(boom,2.6,2.6,69,19,yellow,.12);
  rod(crane,v(-1,6,-4),v(24.3,70,0),.065,charcoal);
  rod(crane,v(24.3,70,0),v(24.3,38,0),.1,charcoal);
  plate(crane,24.3,38,0,1.3,2,1.3,yellow);
  bulbs.push([-117.7,71,87,red,4,1.6]);
}

export function falconPad() {
  const pad = new T.Group();
  pad.name = "LC-39A · Falcon Heavy";
  const apron = group(pad), yard = group(pad);
  const bulbs = [], pools = [];
  const concrete = paving(0xb9b1a4, true), asphalt = paving(0x454746);
  facilities(yard, concrete, asphalt, bulbs, pools);
  bake(yard);

  // Raised concrete hardstand astride the north/south flame trench.
  for (const s of [-1,1]) {
    const bank = slab(apron, s*27,deck/2,0,38,deck,90,concrete,18);
    // Keep the trench walls vertical along the entire channel.
    const pos = bank.geometry.attributes.position;
    for (let i=0;i<pos.count;i++) if (pos.getX(i)*s < 0) pos.setX(i, -19*s);
    bank.geometry.computeVertexNormals();
    plate(apron, s*8.2,deck/2,0,.5,deck+.2,92,charcoal);
    for (let i=0; i<4; i++)
      rod(apron, v(s*(11+i),deck+.44,-44), v(s*(11+i),deck+.44,44),.34,i%2?steel:silver);
    for (const k of [-1,1]) {
      const support = group(apron,s*6.8,deck,k*9);
      truss(support,3.2,4,6,2,steel,.14);
      plate(support,0,6,0,5,1.5,7,charcoal);
      plate(support,0,6.8,0,5.08,.28,7.08,silver);
      railing(support,0,7,3.35*k,5);
      for (let j=0;j<4;j++) {
        const px = s*(22+j*4.4);
        rod(apron,v(px,deck,k*24),v(px,deck+5+j%2,k*24),1.65,chalk,1.65,16);
        rod(apron,v(px,deck+5+j%2,k*24),v(px,deck+5.7+j%2,k*24),1.67,silver,.61,16);
      }
      bulbs.push([s*8.95,padHeight,k*9,cool,2.8]);
      pools.push([s*16,deck+.12,k*9,9,12,cool]);
    }
    plate(apron,0,deck+3.7,s*9,14,2,3.5,steel);
    plate(apron,s*5.5,deck+5.3,0,1.4,1.8,19,charcoal);
    for (const z of [-4.24,0,4.24]) {
      plate(apron,s*3.95,deck+5.3,z,3.25,1.3,1.2,steel);
      plate(apron,s*2.35,deck+6.2,z,1,1.16,1,silver);
    }
    for (let i=-7;i<=7;i++) {
      const z = i*5.8;
      plate(apron,s*27,deck+.035,z,37,.055,.075,steel);
      plate(apron,s*44,deck+.18,z,.65,.36,5.68,silver);
    }
  }
  // Exhaust deflector below the open mount.
  for (const s of [-1,1]) {
    const deflector = plate(apron,0,2.3,s*5.6,15.5,.8,12.5,charcoal);
    const a = deflector.rotation.x = s*.39;
    // Mitre the two sloping plates at the centre of the trench.
    const p = deflector.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) if (s*p.getZ(i) < 0)
      p.setZ(i, -(s*5.6 + p.getY(i)*Math.sin(a))/Math.cos(a));
    deflector.geometry.computeVertexNormals();
  }
  slab(apron,0,.11,0,15.96,.28,128,asphalt);
  // Bridge the trench for the transporter. Its rails continue down the ramp.
  slab(apron,0,deck-.58,29,16,1.16,32,concrete);
  for (const s of [-1,1]) {
    plate(apron,s*4.8,deck+.15,29,.36,.3,32,steel);
    railing(apron,s*7.6,deck,29,32,pi/2);
    for (let k=0;k<7;k++) {
      const z = 14+k*5;
      if (s > 0) plate(apron,0,deck-1.4,z,15.95,.6,.55,steel);
      for (const x of [s*5.2,s*6.3]) plate(apron,x,deck+.12,z,.5,.23,.5,steel);
    }
    // Feed lines descend the berm to the transfer headers outside the fence.
    for (let k=0;k<4;k++) {
      const z = s*(17+k*1.1);
      const route = [v(s*14,deck+.76,z),v(s*45,deck+.76,z),
        v(s*65,1.2,z),v(s*(78-k),1.2,z),v(s*(78-k),1.2,s*(64+k)),v(s*86,1.2,s*(64+k))];
      for (let j=1;j<route.length;j++) rod(apron,route[j-1],route[j],.24,k%2?silver:steel);
    }
    for (let k=0;k<6;k++) {
      const x = s*(17+k*5.4);
      plate(apron,x,deck+.36,s*18.6,.26,.76,5.4,steel);
      plate(apron,x,deck+.67,s*18.6,.51,.16,5.6,charcoal);
    }
  }
  const ramp = group(apron,0,deck/2,123);
  ramp.rotation.x = Math.atan(deck/156);
  slab(ramp,0,-.56,0,24,1.12,156.4,concrete);
  for (const s of [-1,1]) {
    plate(ramp,s*4.8,.15,0,.36,.3,156,steel);
    plate(ramp,s*9.9,.02,0,.23,.05,156,yellow);
    for (let z=55;z<183;z+=9) {
      const height = deck*(201-z)/156;
      plate(apron,s*9.6,height/2-.04,z,1.5,height+.08,1.75,concrete);
      plate(apron,s*9.6,height-1.2,z,3,.66,2.5,steel);
    }
    for (let i=0;i<15;i++) {
      const z = 47+i*10.65;
      bulbs.push([s*11.4,deck*(201-z)/156+.38,z,amber,1.6]);
    }
  }
  bake(apron);
  const mast = towers(pad,bulbs);
  return { pad, mast, lights: { bulbs, pools, floor: deck } };
}
