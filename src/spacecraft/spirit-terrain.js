import * as T from "three";
import { surfaceGrain } from "./sr71-terrain-grain.js";
import { bourget, roosevelt, tower } from "./spirit-site.mjs";
import { regions } from "./spirit-terrain-height.js";
import { metresPerRadian } from "./earth-flight.js";
import { createAirfields, createLandmarks } from "./spirit-terrain-sites.js";

// Flight-centred mesh in metres. Cells grow continuously from 6 m near
// the wheels to several km beyond the visible horizon. The area under
// the landing gear stays flat and receives the aircraft shadow.
function surface() {
  const geometry = new T.PlaneGeometry(2, 2, 288, 288);
  geometry.rotateX(-Math.PI / 2);
  const p = geometry.attributes.position;
  const spread = x => 850*x + 6800*x**3 + 245000*x**9;
  for (let i=0; i<p.count; i++) p.setXYZ(i, spread(p.getX(i)), 0, spread(p.getZ(i)));
  return geometry;
}

const common = `
  uniform vec4 area, runway, inset, shore;
  const float stripCentre = ${roosevelt.centre.toFixed(1)};
  const float halfLength = ${(roosevelt.length/2).toFixed(1)};
  uniform vec2 phase, towerOffset;
  varying vec3 local;
  varying vec2 geo, site;
  float border(vec2 uv) {
    vec2 edge = min(uv, 1.-uv);
    return smoothstep(0.,.075,min(edge.x,edge.y));
  }
`;
const vertex = `
  uniform sampler2D dem, coastalDEM;
  uniform vec4 degreesXY;
  uniform float altitude;
`;
const relief = `
  geo = degreesXY.xy + position.xz * degreesXY.zw;
  site = runway.xy + runway.z * position.xz;
  vec2 uvDEM = (geo - area.xy) / area.zw;
  float value = texture2D(dem, uvDEM).r * 255.;
  float msl = value * value / 40.;
  if (any(lessThan(uvDEM, vec2(0.))) || any(greaterThan(uvDEM, vec2(1.)))) msl = 0.;
  vec2 coastUV = (geo-shore.xy)/shore.zw;
  float cliff = texture2D(coastalDEM,coastUV).r*255.;
  msl = mix(msl,cliff*cliff/40.,border(coastUV));
  float radius = length(site - vec2(max(0., runway.z)*stripCentre, 0.));
  // The city DEM includes roof returns. Level the monument's four piers.
  float base = length(towerOffset+position.xz);
  msl = mix(34.,msl,smoothstep(110.,430.,base));
  msl -= dot(position.xz, position.xz)/12742000.;
  transformed.y = mix(runway.w, msl, smoothstep(1900.,3300.,radius)) - altitude;
  local = transformed;
`;

const fragment = `
  uniform sampler2D grain, detail, regional, coastal;
  uniform vec3 sunRay;
  uniform float elapsed;
  uniform vec3 gear;
  uniform vec2 boatOffset;
  float noiseAt(vec2 uv) {
    return texture2D(grain,uv).r - .5;
  }
`;
const colour = `
  vec2 regionUV = (geo-area.xy)/area.zw;
  vec2 insetUV = (geo-inset.xy)/inset.zw;
  vec3 wide = texture2D(regional,regionUV).rgb;
  vec3 town = texture2D(detail,insetUV).rgb;
  vec2 coastUV = (geo-shore.xy)/shore.zw;
  vec3 cliffs = texture2D(coastal,coastUV).rgb;
  float headlands = border(coastUV);
  vec3 viewDir = normalize(cameraPosition-local);
  vec2 p = local.xz + phase;
  float nearby = border(insetUV);
  vec3 terrain = mix(vec3(.01,.037,.058),wide,border(regionUV));
  float land = smoothstep(.0,.004, terrain.g-terrain.b*.94);
  float coast = smoothstep(.003,.021,town.g);
  land = mix(land,coast,nearby);
  land = mix(land,smoothstep(.0,.008,cliffs.g-.88*cliffs.b),headlands);
  float low = noiseAt(p/2048.);
  float hill = noiseAt(p/512.);
  float brush = noiseAt(p/128.);
  float fine = noiseAt(p/16.);
  vec3 ground = mix(terrain * vec3(3.9,3.25,2.8),town * vec3(1.6,1.43,1.15),nearby);
  ground = mix(ground,cliffs*vec3(1.23,1.6,1.19),headlands);
  ground += vec3(.015,.026,.01);
  ground *= 1. + .62*low + .45*hill + .46*brush + .55*fine;
  vec3 slope = normalize(cross(dFdx(local),dFdy(local)));
  ground *= clamp(1.+.91*(dot(slope,sunRay)-sunRay.y),.49,1.42);
  float night = 1.-smoothstep(-.12,.08,sunRay.y);

  // Break up urban footprints with individually lit blocks and dark gaps.
  // The airfield and its perimeter cover the modern runways and shopping centre.
  vec3 lights = vec3(0.);
  if (runway.z < 0. && nearby > .0) {
    float city = smoothstep(.038,.131, town.r) * nearby;
    vec2 block = mat2(.766,.643,-.643,.766)*(towerOffset+local.xz);
    vec2 grid = abs(fract(block/vec2(58.,96.))-.5);
    float boulevard = pow(2.*max(grid.x,grid.y),14.);
    float street = smoothstep(-.07,.19,noiseAt(p/1024.));
    float lamps = smoothstep(.12,.48,noiseAt(p/113.+.62));
    float pools = smoothstep(.19,.49,noiseAt(p/64.+.18));
    lights = night*city*vec3(1.,.46,.118)*
      (.016+.14*lamps+.56*pools*street+boulevard*(.094+1.7*lamps));
    ground *= 1.-nearby*night*.64;
  }
  float range = length(site - vec2(max(0.,runway.z)*stripCentre,0.));
  float field = 1.-smoothstep(1100.,1900.,range);
  float wet = 0.;
  if (field > 0.) {
    float t = noiseAt(site/2.) + noiseAt(site/.32)*.7;
    vec3 pasture = vec3(.142,.181,.069)*(1.+.32*brush+.36*low+.41*hill+.5*fine+.38*t);
    vec3 glow = vec3(0.);
    if (runway.z > 0.) {
      // Wet clay, broken edges, parallel wheel marks, pooled water.
      float edge = max(abs(site.y)-18.+2.*fine,abs(site.x-stripCentre)-halfLength);
      float dirt = 1.-smoothstep(-2.,4., edge+2.*brush);
      float channel = noiseAt(site*vec2(.022,.21));
      float wheel = abs(abs(site.y)-1.35);
      float ruts = 1.-smoothstep(.034,.14+fwidth(site.y),wheel);
      float grooves = noiseAt(site*vec2(.023,1.14));
      float stones = smoothstep(.21,.54,noiseAt(site/.62));
      wet = smoothstep(.22,.37, .39*channel+.98*fine+.13*ruts+.1*t)*dirt;
      vec3 mud = vec3(.214,.139,.091)*(1.+.8*fine+.52*channel+.6*t+.24*brush-.44*ruts+.39*grooves);
      mud = mix(mud,vec3(.37,.29,.174),stones*.45);
      pasture = mix(pasture,mud,dirt);
      float road = min(abs(site.x-1419.), abs(site.y+336.));
      pasture = mix(pasture,vec3(.265,.221,.171)*(1.+.3*t),1.-smoothstep(3.5,5.,road));
    } else {
      // A grass aerodrome. Floodlighting falls away towards the perimeter.
      float pool = exp(-dot(site*vec2(.003,.009),site*vec2(.003,.009)));
      float blades = noiseAt(site*vec2(1.42,6.));
      pasture *= .34+.65*pool+.14*blades;
      glow = vec3(.08,.061,.029)*pool*(.49+.55*t+.63*fine+.51*blades);
    }
    ground = mix(ground,pasture,field);
    lights = mix(lights,glow,field);
    land = mix(land,1.,field);
  }

  vec3 sea = vec3(.015,.056,.096);
  vec3 glint = vec3(0.);
  if (land < 1.) {
    // Filtered moving wave trains. Offset long and short swells at
    // different velocities and vary the slope before testing specularity.
    vec2 flow = vec2(-1.,.4375);
    vec2 longWave = (p+flow*elapsed*2.) / 256.;
    vec2 shortWave = (p+flow.yx*elapsed) / 32.;
    vec2 rippleUV = (p-.54*vec2(.78125,.3125)*elapsed)*vec2(.0625,.125);
    float r = noiseAt(longWave), s = noiseAt(shortWave);
    float chop = noiseAt(rippleUV);
    float a = r+.54*s, b = noiseAt(longWave+.17)+.54*noiseAt(shortWave+.28);
    vec3 normalSea = normalize(vec3(.42*a-.24*chop,1.,.36*b+.28*chop));
    float rim = pow(1.-clamp(dot(normalSea,viewDir),0.,1.),3.);
    float spec = max(0.,dot(normalSea,normalize(viewDir+sunRay)));
    sea *= 1.+.72*a+.59*b+.28*hill;
    sea += rim*vec3(.233,.28,.31);
    sea += vec3(.49,.58,.62)*smoothstep(.41,.66,a+.32*hill+.36*chop);
    float hull = length((boatOffset+local.xz)*vec2(.156,.45))+.091*s;
    sea *= .44+.56*smoothstep(.99,1.37,hull);
    sea += vec3(.23,.32,.34)*smoothstep(.21,.52,s+chop)*(1.-smoothstep(.0,.22,abs(hull-1.)));
    glint = (vec3(1.,.84,.67)*(.19*pow(spec,50.)+2.25*pow(spec,640.))
      +vec3(.038,.061,.105)*rim) * (1.-night);
  }
  glint *= 1.-land;
  vec3 puddle = mix(vec3(.09,.078,.061),vec3(.34,.398,.46),1.-max(0.,viewDir.y));
  vec2 body = mat2(gear.x,gear.y,-gear.y,gear.x)*local.xz;
  float contact = 1.-smoothstep(.39,.8,gear.z);
  vec2 wheels = vec2(body.x,abs(body.y)-1.35)*vec2(4.2,6.);
  float shade = contact*.85*exp(-dot(wheels,wheels));
  vec2 fuselage = (body+vec2(1.6,0.))*vec2(.28,.79);
  shade = max(shade,.44*exp(-dot(fuselage,fuselage))*(1.-smoothstep(.4,4.,gear.z)));
  diffuseColor.rgb = mix(sea,mix(ground,puddle,wet),land);
  totalEmissiveRadiance += lights+glint;
`;

// Reuse the airport detail sampler along the route. Bounds are degrees
// west/south plus spans. Switch well clear of the detailed coast.
export const routeInsets = {
  cape: [-70.47, 41.79, .47, .42],
  nova: [-66.42, 44.005, .42, .38],
  johns: [-52.98, 47.4, .54, .36],
  dingle: [-10.65, 51.75, .65, .53],
  cornwall: [-5.89, 50, .56, .4],
  plymouth: [-4.36, 50.21, .36, .3],
  cherbourg: [-1.92, 49.48, .54, .36],
};

function createLandscape() {
  const textures = new T.TextureLoader();
  const loading = [];
  const load = (file, elevation=false) => {
    let texture;
    loading.push(new Promise((resolve,reject) => {
      texture = textures.load("/spirit/"+file,resolve,undefined,reject);
    }));
    if (elevation) {
      texture.generateMipmaps = false;
      texture.minFilter = T.LinearFilter;
    } else {
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 4;
    }
    return texture;
  };
  const maps = regions.map(({ name, detail, coast }) => ({
    regional: load(name+".webp"), detail: load(detail+".webp"), dem: load(name+".png",true),
    coastal: load(coast+".webp"), coastalDEM: load(coast+".png",true),
  }));
  const insets = Object.entries(routeInsets).map(([name, bounds]) => ({
    bounds, texture: load(name+".webp"),
  }));
  const uniforms = {
    area: { value: new T.Vector4() }, inset: { value: new T.Vector4() },
    degreesXY: { value: new T.Vector4() }, runway: { value: new T.Vector4() },
    phase: { value: new T.Vector2() }, elapsed: { value: 0 }, altitude: { value: 0 },
    towerOffset: { value: new T.Vector2() }, boatOffset: { value: new T.Vector2() },
    gear: { value: new T.Vector3() },
    sunRay: { value: new T.Vector3() }, grain: { value: surfaceGrain() },
    regional: { value: null }, detail: { value: null }, dem: { value: null },
    coastal: { value: null }, coastalDEM: { value: null }, shore: { value: new T.Vector4() },
  };
  const material = new T.MeshLambertMaterial();
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader = common+vertex+shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>"+relief);
    shader.fragmentShader = common+fragment+shader.fragmentShader
      .replace("#include <map_fragment>",colour)
      .replace("#include <opaque_fragment>","outgoingLight *= 1.-shade;\n#include <opaque_fragment>");
  };
  const mesh = new T.Mesh(surface(),material);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return {
    mesh, ready: Promise.all(loading),
    update(f,daylight) {
      const paris = f.runway === bourget, region = +(f.longitude > -32*T.MathUtils.DEG2RAD);
      const u = uniforms;
      for (const [key,map] of Object.entries(maps[region])) u[key].value = map;
      u.runway.value.set(f.runwayX,f.runwayZ,paris?-1:1,f.runway.elevation);
      u.sunRay.value.copy(daylight);
      u.gear.value.set(Math.sin(f.heading+f.yaw),Math.cos(f.heading+f.yaw),f.agl);
      u.towerOffset.value.set(f.towerX,f.towerZ);
      u.boatOffset.value.set(f.boatX,f.boatZ);
      u.area.value.fromArray(regions[region].bounds);
      const degree = T.MathUtils.RAD2DEG;
      const lon = f.longitude*degree, lat = f.latitude*degree;
      const inset = insets.find(({ bounds: [x,y,w,h] }) =>
        Math.abs(lon-x-w/2) < .7 && Math.abs(lat-y-h/2) < .6);
      if (inset) u.detail.value = inset.texture;
      u.inset.value.fromArray(inset?.bounds ?? regions[region].inset);
      u.shore.value.fromArray(regions[region].shore);
      u.altitude.value = f.altitude*1000;
      const scale = metresPerRadian(f.latitude);
      u.degreesXY.value.set(lon, lat, degree/scale.east, -degree/scale.north);
      // One continuous chart across the ocean, independent of the change
      // of airport at dawn. All texture scales divide the wrap distance.
      u.phase.value.set((f.longitude*4400000)%2048,(-f.latitude*6371000)%2048);
      u.elapsed.value = f.t;
    },
  };
}

export function createSpiritTerrain() {
  const group = new T.Group();
  const landscape = createLandscape();
  const fields = createAirfields();
  const { vessel, eiffel } = createLandmarks();
  group.add(landscape.mesh, fields.newYork, fields.paris, vessel, eiffel);
  return {
    group, ready: landscape.ready,
    update(f,camera,daylight) {
      landscape.update(f,daylight);
      const h = f.altitude*1000;
      for (const [field,airport,sign] of [[fields.newYork,roosevelt,1],[fields.paris,bourget,-1]]) {
        field.visible = f.runway === airport && Math.hypot(f.runwayX,f.runwayZ)<22000;
        if (field.visible) field.position.set(-sign*f.runwayX,airport.elevation-h,-sign*f.runwayZ);
      }
      if (fields.paris.visible) fields.arrival(f);
      vessel.visible = Math.hypot(f.boatX,f.boatZ) < 10500;
      if (vessel.visible) {
        vessel.position.set(-f.boatX,.13*Math.sin(f.t*1.6)-h,-f.boatZ);
        vessel.rotation.x = .037*Math.sin(f.t*1.84);
        vessel.rotation.z = .025*Math.cos(f.t*1.12);
      }
      eiffel.visible = Math.hypot(f.towerX,f.towerZ) < 32000;
      if (eiffel.visible) eiffel.position.set(-f.towerX,tower.elevation-h,-f.towerZ);
    },
  };
}

let terrain;
export function prepareSpiritTerrain() {
  if (!terrain) {
    terrain = createSpiritTerrain();
    terrain.ready.catch(error => console.warn("Spirit terrain unavailable",error));
  }
  return terrain;
}
