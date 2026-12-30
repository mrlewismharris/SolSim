// The working surface was recently inundated. The 1903 plates show a dark,
// hard flat with lighter drift sand blowing across it, not grassed parkland.
import * as T from "three";
import { trials } from "./wright-events.mjs";
import { attitude, wrightFlight } from "./wright-flight.js";
import { part } from "./griffin-hardware.js";

const { lerp, smoothstep } = T.MathUtils;

function noiseGrid(size, seed) {
  // Periodic lattice. Using the same seed before and after a reload keeps
  // the wind streaks and dune profiles fixed relative to the camera.
  const samples = Float32Array.from({ length: size ** 2 }, () =>
    ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) - .5);
  const sample = (i, j) => samples[(i & (size-1)) + (j & (size-1)) * size];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y);
    const a = smoothstep(x-i, 0, 1), b = smoothstep(y-j, 0, 1);
    return lerp(lerp(sample(i,j), sample(i+1,j), a), lerp(sample(i,j+1), sample(i+1,j+1), a), b);
  };
}

const n = noiseGrid(256, 19031217);

// WGS84 NOAA T03538, northing -1400 to +1600 m at 200 m intervals.
// Coarser extrapolation outside the atmospheric visibility range.
const coastline = [1778,1676,1586,1482,1393,1293,1198,1103,1008,907,796,712,608,492,399,289];
function shoreline(x) {
  const u = (x+1400)/200;
  const i = T.MathUtils.clamp(Math.floor(u), 0, coastline.length-2);
  return lerp(coastline[i], coastline[i+1], u-i);
}

function dune(x, z, h, length, width) {
  // Shallow north face and steeper slip face on the lee side.
  const u = x - .18*z;
  const dx = u / (u > 0 ? length : length * .52);
  const dz = z / width;
  const shoulder = 1 + .18 * Math.sin(3.4*dz) + .08 * Math.sin(9*dz)
    + .17*n(x/68,z/45) + .09*n(x/22,z/18);
  return h * Math.max(0, 1 - dx*dx*shoulder - dz*dz) ** 2;
}

export function wrightGroundHeight(x, z) {
  const d = Math.max(Math.abs(z)-18, x-291, -x-22);
  const hummock = .36 * Math.max(0, 1 - ((x-256)/5)**2 - (z/7)**2)**2;
  if (d <= 0 || (Math.abs(x) < 23 && z > 0 && z < 83)) return hummock;
  const coast = shoreline(x) - z;
  const patch = smoothstep(d, 0, 18) * smoothstep(Math.max(Math.abs(x)-23, z-83, -z), 0, 16);
  const r = n(x/54, z/47) + .48*n(x/19,z/12) + .19*n(x/8,z/6);
  // Wind gathers the loose sand into shallow, discontinuous transverse banks
  // around the perimeter of the hard level field. Leave the whole flight
  // corridor, the observers, the camera and both buildings on the datum.
  const crest = Math.max(0, 1 - 4.5*Math.abs(n((x+4*r)/32,z/73)-.09));
  const relief = (.44 + 2.63*smoothstep(d, 36, 174)) * Math.max(0, .47+r) ** 2
    + (.68+1.05*smoothstep(d,23,146))*crest**2*Math.max(0,.56+n(x/33,z/38));
  // Wilbur's 1903 measurements of the Big, West and Little hills.
  const sand = dune(x+402, z-61, 30.48, 229, 194)
    + dune(x+380, z+345, 18.288, 142, 125)
    + dune(x+136, z+290, 9.144, 111, 97);
  const face = (.5*r + 1.78*n(x/59,z/77)) * smoothstep(sand,0,4) * (1-smoothstep(sand,5,9));
  const height = lerp(relief, .38*r, smoothstep(sand, 0, 6)) + sand + face + .09*n(x/5,z/4);
  return lerp(-3, patch*height, T.MathUtils.clamp(coast/42, -.8, 1));
}

function repeatedTexture(size, pixels) {
  const tex = new T.DataTexture(pixels, size, size);
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function woodGrain() {
  const size = 256, data = new Uint8ClampedArray(size*size*4);
  const grain = noiseGrid(8, 5281);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i/size, w = j/size;
    const knot = Math.hypot(14*(u-.58),7*(w-.62));
    const warp = grain(8*u,8*w) + 1.48*Math.max(0,1-knot)**2;
    const v = 13*w + warp + .4*Math.sin(2*Math.PI*u);
    const ring = Math.sin(2*Math.PI*v + 3*grain(8*u,16*w));
    const fibre = 187 + 114*grain(8*u, 8*v) + 57*grain(16*u,24*v) + 43*n(i,j)
      - 39*Math.max(0,ring)**4 + 46*grain(8*u,32*w) - 97*Math.max(0,1-2*knot);
    data.set([fibre, fibre*.972, fibre*.92, 255], 4*(j*size+i));
  }
  return repeatedTexture(size, new Uint8Array(data.buffer));
}

// R is the wet/dry boundary, G the windward ripple slope, B grain albedo and
// A finer streaks. Mipmapping the field is important at glancing angles.
function sandMap() {
  const size = 512, data = new Uint8ClampedArray(size*size*4);
  const tile = noiseGrid(8, 121317);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = 8*i/size, z = 8*j/size;
    const coarse = tile(x,z), broad = tile(2*x,2*z);
    const fine = tile(4*x,4*z), speckle = n(i,j);
    const phase = 6*Math.PI*x + 8.5*coarse + 3*broad + 1.35*fine + 1.5*tile(3*x,z);
    const ripple = Math.sin(phase) + .58*Math.sin(phase*2-.32);
    const streaks = tile(x,8*z+coarse) + .44*tile(3*x,26*z+coarse);
    data.set([
      128 + 169*coarse + 84*broad + 48*fine + 33*tile(11*x,11*z) + 19*tile(24*x,24*z),
      128 + 103*ripple + 17*speckle,
      150 + 148*speckle + 60*fine - (speckle < -.398 ? 73 : 0),
      128 + 156*streaks + 38*speckle,
    ], 4*(i+j*size));
  }
  return repeatedTexture(size, new Uint8Array(data.buffer));
}

// Boot tracks in the hard sand. Bake the rounded toe, separated heel and
// rough raised lip once, avoiding coplanar stamps and expensive overdraw.
function bootTracks() {
  const size = 1536, data = new Uint8ClampedArray(size*size).fill(192);
  const scale = size / 36;
  function stamp(x,z,heading,strength) {
    const X = (x+14)*scale, Z = (z+16)*scale;
    const c = Math.cos(heading)/scale, s = Math.sin(heading)/scale;
    for (let i = Math.floor(X)-8; i <= X+8; i++) for (let j = Math.floor(Z)-8; j <= Z+8; j++) {
      if (i < 0 || j < 0 || i >= size || j >= size) continue;
      const u = (i-X)*c + (j-Z)*s, w = (j-Z)*c - (i-X)*s;
      const r = Math.min(((u-.055)/.094)**2 + (w/.056)**2, ((u+.091)/.047)**2 + (w/.046)**2);
      const edge = r + n(i/2,j/2)*.53;
      const dip = (1 - smoothstep(edge, .27, 1.08)) * (.86 + 2.6*u);
      const lip = Math.max(0, 1 - Math.abs(edge-1.48)*1.6);
      data[i+j*size] += strength*(lip*48 - dip*117)*(1+.73*n(i,j));
    }
  }
  function walk(x,z,X,Z,wear) {
    const count = Math.ceil(Math.hypot(X-x,Z-z)/.69), t = Math.atan2(Z-z,X-x);
    for (let i = 0; i <= count; i++) {
      const u = i/count, side = i%2 ? -.105 : .105, scatter = side + .12*n(i,x) + .26*n(i/5,z);
      const dx = .07*n(i,z/2)*Math.cos(t) - scatter*Math.sin(t);
      const dz = .07*n(i,z/2)*Math.sin(t) + scatter*Math.cos(t);
      stamp(lerp(x,X,u)+dx, lerp(z,Z,u)+dz, t + side + .38*n(x,i), wear*(1+n(i,z)));
    }
  }
  walk(-2.5,21,-2.7,-10.3,.78);
  walk(1.7,21,1.3,-7,.5);
  walk(-1.1,19,-.34,1.5,.66);
  walk(-8.4,19,-10.3,10.6,.74);
  walk(-9.8,10.1,-1,6.6,.56);
  walk(-2,.66,18,.72,.73);
  walk(17,-.62,-2,-.81,.63);
  walk(-1.4,6.2,4,7.8,.8);
  for (const [x,z] of [[-3,-8],[-.2,.9],[1.6,-.62],[-1,6.7],[3.72,7.76],[-10,10.2]]) {
    for (let j = 0; j < 36; j++)
      stamp(x + 2.8*n(j,z), z + 2*n(j,x+10), 5*n(j,j), .64);
  }
  // Churned patches in the 17 December plate cluster beside the wing
  // rest, around the battery and along both sides of the launch track.
  for (const [x,z,w,d] of [[.36,5.58,2.9,1.75],[3.74,7.6,2.1,1.33],[5,0,8,1.8],[-3,0,2.2,1.23]]) {
    for (let i=0; i<420; i++) {
      const u = x+w*(n(1.31*i,12*z)+n(i,3.7+x)), v = z+d*(n(8.2+x,1.13*i)+n(z,i));
      const X=Math.floor((u+14)*scale), Z=Math.floor((v+16)*scale);
      const strength = .48+.87*n(4,i);
      for (let a=-3; a<=3; a++) for (let b=-2; b<=2; b++) {
        const r = Math.max(0,1-a*a/13-b*b/5);
        data[X+a+size*(Z+b)] += strength*r*(132*n(X+a,Z+b) + (a>0 ? 35 : -108));
      }
    }
  }
  // Static contact darkening at the rail, timber legs and starting tools,
  // including when these are outside the moving aircraft shadow frustum.
  const shade = (x,z,w,d,strength) => {
    const X=(x+14)*scale, Z=(z+16)*scale;
    for (let i = Math.floor(X-w*scale); i <= X+w*scale; i++) {
      for (let j = Math.floor(Z-d*scale); j <= Z+d*scale; j++) {
        const r = Math.max(0,1-((i-X)/(w*scale))**2)*Math.max(0,1-((j-Z)/(d*scale))**2);
        data[i+j*size] *= 1 - strength*r;
      }
    }
  };
  for (let i=-1; i<=35; i++) shade(.5*i,0,.53,.13,.34);
  shade(3.72,7.76,.245,.29,.62);
  shade(4.51,7.40,.29,.36,.24);
  shade(4.02,7.96,.32,.79,.20);
  shade(.39,5.58,.47,.26,.28);
  for (const side of [-1,1]) shade(.39+.266*side,5.58+.088*side,.09,.19,.58);
  shade(4.41,7.22,.153,.154,.62);
  shade(4.39,7.42,.14,.084,.56);
  shade(4.09,7.51,.22,.22,.51);
  const map = new T.DataTexture(new Uint8Array(data.buffer), size, size, T.RedFormat);
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

// Outside the aircraft shadow camera, project the silhouettes of the
// buildings onto the flat sand. The light vector is the one used in the sky.
const projectedShadow = `
  uniform float clock;
  uniform vec2 shadowDirection;
  float postShadow(vec2 p, vec2 v) {
    vec2 d = p-clamp(dot(p,v)/max(.001,dot(v,v)),0.,1.)*v;
    return 1.-smoothstep(.024,.082,length(d));
  }
  float shadowOnSand(vec2 p, vec2 halfSize, float h) {
    vec2 d = vec2(max(.001, shadowDirection.x),min(-.001, shadowDirection.y))*h;
    vec2 a = (p-halfSize)/d, b=(p+halfSize)/d;
    vec2 lo=min(a,b), hi=max(a,b);
    float enter=max(0.,max(lo.x,lo.y));
    float leave=min(1.,min(hi.x,hi.y));
    return smoothstep(-.016,.016,leave-enter);
  }
`;

function duneMaterial(time, direction) {
  const m = new T.MeshStandardMaterial({ color: 0xdac6a5, roughness: .93, map: sandMap(), aoMap: bootTracks() });
  m.onBeforeCompile = shader => {
    shader.uniforms.clock = time;
    shader.uniforms.shadowDirection = direction;
    shader.fragmentShader = projectedShadow + shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 p = vMapUv;
      // Warp and rotate the different wavelengths independently. A single
      // stretched noise field looked like parallel lanes in the chase view.
      vec4 banks = texture2D(map, mat2(.83,.55,-.55,.83)*p/vec2(103.,75.));
      vec4 middle = texture2D(map, mat2(.91,-.4,.4,.91)*p/vec2(32.,17.) + .081*banks.ra);
      vec4 eddies = texture2D(map, mat2(.73,.68,-.68,.73)*p/vec2(8.5,6.2) + .067*middle.ra);
      vec4 small = texture2D(map, (p+vec2(.20,-.34)*middle.r)/vec2(5.4,6.9) + .032*eddies.ra);
      vec4 grit = texture2D(map, mat2(.97,.23,-.23,.97)*p/2.47 + .046*eddies.ra);
      vec4 grains = texture2D(map, mat2(.71,-.70,.70,.71)*p/.79);
      float scuff = texture2D(aoMap, (p+vec2(14.,16.))/36.).r * (255./192.);
      float disturbance = smoothstep(.69,1.,scuff);
      float ridge = .39*banks.r + .25*middle.r + .18*eddies.r + .11*small.r + .07*banks.a;
      float dry = smoothstep(.30,.71,ridge);
      float flake = 1. - smoothstep(.11,.26,grit.b);
      float fleck = .52*(grains.b-.51) + .30*(grit.b-.51) - .24*flake;
      float gravel = .48*(small.b-.51) + .44*(eddies.b-.51) + .23*(middle.b-.51) + .15*(eddies.a-.5) + .12*(grit.r-.5);
      // Steep fronts of small wind ripples catch the low winter sun.
      float ripples = (small.g-.5)*(.21+.79*dry) + .41*(grit.g-.5);
      float ridges = (.7*middle.g+.3*eddies.g-.5)*smoothstep(.26,.76,eddies.r);
      float slope = disturbance*(ripples+.58*ridges);
      // Broken dark rims of exposed moist sand, with a thin pale upwind lip.
      float edge = abs(.49*middle.r+.16*banks.r+.17*eddies.r+.12*small.r+.06*grit.r-.39);
      float rim = 1.-smoothstep(0.,.09,edge);
      float strata = (1.-smoothstep(.002,.024,edge)) * (.24+.76*grit.r);
      vec2 wind = vec2(p.x + clock * 6.9, p.y);
      vec4 drift = texture2D(map,wind/vec2(45.,11.)+.017*middle.ra);
      float veil = smoothstep(.58,.94,.57*drift.r + .5*drift.a) * (1.-smoothstep(20.,90.,vViewPosition.z));
      diffuseColor.rgb *= mix(vec3(.54,.57,.62),vec3(1.11,1.08,1.0),dry);
      diffuseColor.rgb *= max(.29,1.+fleck+gravel+.23*slope-.14*rim+.19*strata+.19*veil) * scuff;
      if (abs(p.x)<24. && abs(p.y-60.96)<24.) {
        vec2 local = mat2(.70710678,-.70710678,.70710678,.70710678) * (p-vec2(0.,60.96));
        vec2 workshop = local+vec2(1.52,-8.3);
        float shade = max(shadowOnSand(local,vec2(6.706,2.44),2.74),
                          shadowOnSand(workshop,vec2(6.096,2.44),2.13));
        vec2 awning = local-2.50*shadowDirection+vec2(8.02,0.);
        shade = max(shade,1.-smoothstep(-.04,.085,max(abs(awning.x)-1.32,abs(awning.y)-2.44)));
        // Braces against the long wall and two props under the raised door.
        vec2 foot = vec2(local.x-clamp(floor(local.x/2.85+.5),-2.,2.)*2.85,abs(local.y)-4.18);
        float footing = length(foot);
        vec2 base = vec2(local.x+9.26,local.y-1.75);
        shade = max(shade,postShadow(base,2.49*shadowDirection));
        shade = max(shade,postShadow(base+vec2(0.,3.5),2.49*shadowDirection));
        shade = max(shade,postShadow(foot,1.93*shadowDirection*vec2(1.,sign(local.y))-vec2(0.,1.72)));
        float floorAO = min(length(max(abs(local)-vec2(6.73,3.17),0.)),
                            length(max(abs(workshop)-vec2(6.10,2.48),0.)));
        floorAO = min(floorAO,min(footing,length(vec2(base.x,abs(local.y)-1.75))));
        diffuseColor.rgb *= mix(vec3(1.),vec3(.48,.53,.61),shade) * (.60+.40*smoothstep(0.,.78,floorAO));
      }
    `).replace('#include <aomap_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = .82 + dry*.17;')
      .replace('#include <normal_fragment_maps>', `
        vec3 variation = vec3(-.43*slope-.11*gravel-.34*fleck, 0.,
                              .18*(grit.r-.5)+.22*(grains.b-.51));
        normal = normalize(normal + mat3(viewMatrix)*variation);
      `);
  };
  return m;
}

// Sparse disturbed sand and shallow compression marks. Sample the attitude
// and position at contact, even when seeking directly into a later flight.
function touchdown(root) {
  const tracks = [], count = 12, size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const r2 = ((i-32)/32)**2 + ((j-32)/32)**2;
    const opacity = 255 * Math.max(0, 1-r2)**2 * (.74 + .46*n(i/5,j/5));
    pixels.set([255,255,255,opacity],4*(i+size*j));
  }
  const map = repeatedTexture(size,pixels);
  const marks = new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({ map, color:0x48311c, transparent:true, opacity:.74,
      polygonOffset:true, polygonOffsetFactor:-1, depthWrite:false }),16);
  const puffs = new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({ map, color:0xe8d6b7, transparent:true, opacity:.3,
      side:T.DoubleSide, depthWrite:false }),4*count);
  marks.name = "Ground contact marks";
  puffs.name = "Sand disturbed at touchdown";
  // Bounding volumes would otherwise be cached across flights.
  marks.frustumCulled = puffs.frustumCulled = false;
  root.add(marks,puffs);
  const point = new T.Vector3(), matrix = new T.Matrix4(), scale = new T.Vector3();
  for (const run of trials) {
    const strike = (local, width, strength) => {
      const at = dt => {
        const f = wrightFlight(run.land+dt);
        return new T.Vector3(...local).applyEuler(attitude(f)).add(point.set(f.x,f.y,f.z));
      };
      let t = 0, first = at(0);
      while (first.y>.001 && t<.5) first = at(t+=.01);
      if (first.y>.001) return;
      const last = at(Math.max(t,.26));
      tracks.push({ time:run.land+t, first, dx:Math.max(.065,last.x-first.x), strength, width });
    };
    strike([2.8,-.0972,0], .17, run.trial === 4 ? 1.45 : .85);
    for (const s of [-1,1]) strike([-1.33,0,s*.724], .116, .52);
    if (run.trial === 3) strike([.528548,.238211,-5.994067], .39, 1.02);
  }
  return ({time}) => {
    marks.count = puffs.count = 0;
    for (const {time:start,first,dx,strength,width} of tracks) {
      const age = time-start;
      if (age<0) continue;
      const length = dx*(1-Math.max(0,1-age/.26)**2);
      matrix.makeScale(.29+length*1.26,1,width).setPosition(first.x+length*.5,.002,first.z);
      marks.setMatrixAt(marks.count++,matrix);
      if (age>.88) continue;
      for (let i=0; i<count; i++) {
        const t = age-i*.009, life = .57 + .3*n(i,first.x);
        if (t<0 || t>=life) continue;
        const factor = strength * Math.sin(Math.PI*t/life);
        const x = first.x + length*(i/count) + .21*n(i,4) - (2.3 + n(i,3))*t*t;
        const y = .03 + factor*(.146+.15*n(i,5));
        const z = first.z + (.21+t)*n(i,9);
        matrix.makeRotationY(2.8*n(i,7)).scale(scale.set(.23+factor*.62,factor*.39,1));
        puffs.setMatrixAt(puffs.count++,matrix.setPosition(x,y,z));
      }
    }
    marks.instanceMatrix.needsUpdate = puffs.instanceMatrix.needsUpdate = true;
  };
}

// Short banks against the cabin boards and around the external wind braces,
// as visible in the November assembly photographs. Sink the patch boundary
// below the same plane, and keep texture coordinates in site metres.
function sandAtCamp(root, surface) {
  const mesh = new T.PlaneGeometry(21,19,120,114);
  const {position,uv} = mesh.attributes;
  const edge = (a,b,half) => {
    const d=Math.hypot(Math.max(0,Math.abs(a)-half),Math.abs(Math.abs(b)-2.52));
    return Math.max(0,1-d/1.96)**2 * smoothstep(Math.abs(b),2.35,2.65);
  };
  for (let i=0; i<position.count; i++) {
    const u=position.getX(i)-1, w=3.65-position.getY(i);
    const x=(u-w)*Math.SQRT1_2, z=(u+w)*Math.SQRT1_2+60.96;
    const bank = Math.max(edge(u,w,6.75),edge(u+1.52,w-8.3,6.1));
    const y = -.024 + (.18+.27*n(x/2,z/3)+.13*n(3*x,2*z))*bank;
    position.setXYZ(i,x,y,z);
    uv.setXY(i,x,z);
  }
  // Drop fully buried triangles. Preserve shared vertices along each lip.
  const kept = [], ids=mesh.index.array;
  for (let i=0; i<ids.length; i+=3) {
    const a=ids[i], b=ids[i+1], c=ids[i+2];
    if (Math.max(position.getY(a),position.getY(b),position.getY(c))>0) kept.push(a,b,c);
  }
  mesh.setIndex(kept);
  mesh.computeVertexNormals();
  const banks = part(root,mesh,surface);
  banks.name = "Sand against the camp";
  banks.receiveShadow = true;
}

export function buildDunes(root) {
  // Nonuniform but conforming grid. Keep the launch, landing and hill
  // control points as explicit vertices and coarsen toward the horizon.
  function axis(knots) {
    const values = [];
    for (let i = 0; i < knots.length-1; i++) {
      const [a,s] = knots[i], b = knots[i+1][0], count = Math.ceil((b-a)/s);
      for (let j = 0; j < count; j++) values.push(lerp(a,b,j/count));
    }
    values.push(knots.at(-1)[0]);
    return values;
  }
  const X = axis([[-2200,110],[-900,29],[-595,9],[-402,7],[-380,7],[-136,4],[-22,5],[0,5],
    [251,.5],[261,5],[291,3],[450,14],[810,90],[2200]]);
  const Z = axis([[-2200,110],[-790,36],[-460,9],[-345,8],[-290,8],[-150,4],[-18,1.8],
    [-7,1],[7,1.8],[18,3],[61,4],[200,10],[760,70],[2200]]);
  // Pin a vertex to each surveyed waterline crossing to avoid smearing the
  // shoreline across the larger grid cells at the edge of the scene.
  coastline.forEach((z,i) => {
    Z.push(z);
    X.push(i*200-1400);
  });
  const unique = a => [...new Set(a)].sort((a,b)=>a-b);
  const northings = unique(X), eastings = unique(Z);
  const geo = new T.PlaneGeometry(1, 1, northings.length-1, eastings.length-1);
  const {position, uv} = geo.attributes;
  let i = 0;
  for (const z of eastings) for (const x of northings) {
    position.setXYZ(i, x, wrightGroundHeight(x,z), z);
    uv.setXY(i++, x, z);
  }
  geo.computeVertexNormals();
  const time = {value:0};
  const land = touchdown(root);
  const direction = {value:new T.Vector2(.7,-1.53)};
  const flats = part(root, geo, duneMaterial(time,direction));
  flats.name = "Level sand, hummock and shifting dunes";
  flats.receiveShadow = true;
  sandAtCamp(root, flats.material);
  const sea = part(root, new T.PlaneGeometry(4500,4500).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({color:0x668292, roughness:.41}), 0,-3,0);
  sea.name = "Atlantic";
  return (frame, sun) => {
    time.value = frame.time;
    land(frame);
    if (sun?.y>0) direction.value.set(-sun.x-sun.z, sun.x-sun.z).multiplyScalar(Math.SQRT1_2 / sun.y);
  };
}
