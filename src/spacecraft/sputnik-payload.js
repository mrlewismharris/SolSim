import * as T from "three";
import { aralShader } from "../rendering/sputnik-atlas.js";
import { entrySphere, plasmaField } from "../shaders/engine-exhaust.js";
import { bake, group, part, plate, rod, ring, v } from "./griffin-hardware.js";
import { events as e } from "./sputnik-events.mjs";
import { sputnikAttitude, sputnikCentre } from "./sputnik-power.mjs";

const pi = Math.PI;
const rad = pi / 180;

export function inspect(node, name, facts, description) {
  node.name = name;
  node.userData.inspection = { name, facts, description, article: "Sputnik 1", viewOnly: true };
  return node;
}

// Use the same Earth-fixed coordinates and textures as the main sky pass.
// A reflection traced from orbit sees a changing disc, horizon and terminator.
// No extra scene renders or cube camera needed, even at high replay speeds.
function polishedShell() {
  const material = new T.MeshStandardMaterial({
    color: 0xe5e7e6,
    metalness: 0.83,
    roughness: 0.22,
  });
  const uniforms = {
    psUp: { value: v(0, 1, 0) },
    psSun: { value: v(1, 0, 0) },
    psRadius: { value: 1 },
    psOpening: { value: 0 },
    psLengths: { value: new T.Vector4() },
    psLand: { value: null },
    psLights: { value: null },
    psClouds: { value: null },
    psAtlas: { value: null },
    psFlow: { value: new T.Matrix4() },
    psHeat: { value: 0 },
    psWear: { value: 0 },
    turbulence: { value: null },
    seconds: { value: 0 },
  };
  material.customProgramCacheKey = () => "ps-1-polished-shell";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader =
      /* glsl */ `
      uniform vec3 psUp, psSun;
      uniform float psRadius, psOpening;
      uniform mat4 modelViewMatrix;
      uniform vec4 psLengths;
      uniform sampler2D psLand, psLights, psClouds, psAtlas;
      uniform mat4 psFlow;
      uniform float psHeat, psWear, seconds;
      uniform highp sampler3D turbulence;
      ${aralShader}
      ${plasmaField}

      // Trace outwards from the mirror through the detached shock. Pack
      // samples close to the metal and spread them out into the wake.
      vec3 reflectedPlasma(vec3 n, vec3 ray) {
        vec3 origin = sphereCentre + ${entrySphere.radius} * n * vec3(1.,-1.,1.);
        vec3 d = ray * vec3(1.,-1.,1.);
        vec3 light = vec3(0.);
        for (int i=0; i<12; i++) {
          float s = float(i)+.5;
          vec3 q = origin + d*(.05*s*s);
          if (q.y <= 0.) break;
          float h = max(0.,q.y-.08);
          light += .1*s * smoothstep(0.,.1,q.y) * plasmaEmission(q,h,length(q.xz),sphereShock(h));
        }
        return 1. - exp(-light * psHeat);
      }

      // The uneven loss of polish stays attached to the spinning shell.
      float mottling(vec3 p) {
        vec4 patches = texture(turbulence, p*.45) - .5;
        vec4 grain = texture(turbulence, p*1.8 + .07*patches.xyz) - .5;
        float fine = texture(turbulence, p*6.5).z - .5;
        return patches.x + .5*grain.y + .25*fine;
      }

      vec3 reflectedEarth(vec3 ray) {
        float mu = dot(-ray, psUp);
        float horizon = sqrt(max(0., 1. - 1./(psRadius*psRadius)));
        float width = max(.003, fwidth(mu)*.65);
        float rim = mu-horizon;
        float depth = psRadius*psRadius*(mu*mu-1.)+1.;
        float hit = psRadius*mu - sqrt(max(0., depth));
        vec3 ground = normalize(psRadius*psUp + ray*hit);
        vec2 st = vec2(.5-atan(ground.z,ground.x)/6.2831853,
                       .5+asin(clamp(ground.y,-1.,1.))/3.1415927);
        float light = smoothstep(-.11,.48,dot(ground,psSun));
        float air = 1.-smoothstep(.0,.24,rim);
        // Unwrap texture derivatives on the antimeridian so the pole
        // doesn't acquire a bright line when it crosses the mirror.
        vec2 dx = dFdx(st), dy = dFdy(st);
        dx.x -= round(dx.x);
        dy.x -= round(dy.x);
        vec3 land = textureGrad(psLand, st, dx, dy).rgb;
        float cloud = textureGrad(psClouds, st, dx, dy).r;
        vec3 glow = textureGrad(psLights, st, dx, dy).rgb;
        vec4 lake = historicAral(psAtlas, st);
        land = mix(land, lake.rgb, lake.a);
        glow *= 1. - lake.a;
        vec3 daylight = mix(land*land,vec3(.93,.95,1.),smoothstep(.04,.73,cloud));
        daylight = daylight * vec3(.83,.97,1.12) + vec3(.016,.06,.14);
        vec3 night = vec3(.012,.031,.063) + glow*vec3(.73,.42,.16) + cloud*.096;
        vec3 earth = mix(night,daylight,light);
        earth = mix(earth,vec3(.18,.51,.95)*(.29+.71*light),.78*air);
        float limb = exp(-abs(rim)/max(width,.013));
        return .82*earth*smoothstep(-width,width,rim)
            + vec3(.35,.77,1.)*limb*(.38+.62*light);
      }

      // The ferrules and rods are the nearest objects to the mirror.
      // Distance between the reflected ray and a finite segment gives
      // their changing silhouettes without any offscreen rendering.
      vec3 reflectedRods(vec3 color, vec3 p, vec3 d) {
        vec3 rod = vec3(0., -cos(psOpening), sin(psOpening));
        for (int i=0; i<4; i++) {
          vec3 rel = p - vec3(0., .063, .317);
          float alignment = dot(d, rod);
          float along = (dot(rel,rod) - alignment*dot(rel,d)) / max(.00001,1.-alignment*alignment);
          along = clamp(along, 0., psLengths[i]);
          float reach = max(0., dot(rod*along-rel,d));
          float delta = length(rel + d*reach - rod*along);
          float radius = mix(.016,.008, smoothstep(.10,.15,along));
          float blur = .0008 + .029*reach + .5*fwidth(delta);
          float weight = (1.-smoothstep(radius-blur,radius+blur,delta))*min(1.,radius/blur);
          float diffuse = .063 + .37*smoothstep(.03,.044,along)*(1.-smoothstep(.08,.095,along));
          color = mix(color,vec3(diffuse) + .19*color,weight * smoothstep(0.,.07,psLengths[i]));
          p.xz = vec2(-p.z,p.x);
          d.xz = vec2(-d.z,d.x);
        }
        return color;
      }
    ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        /* glsl */ `
      vec3 eye = normalize(vViewPosition);
      vec3 reflection = transpose(mat3(viewMatrix)) * reflect(-eye, normal);
      float edge = pow(1.-max(0.,dot(normal,eye)), 3.);
      // Soft reflected light from the rest of the sky and a narrow grazing
      // highlight keep the aluminium contour legible in Earth's shadow.
      vec3 bounce = vec3(.009,.014,.024) + vec3(.36,.47,.64)*edge;
      mat3 local = transpose(mat3(modelViewMatrix));
      vec3 p = normalize(local*normal) * .29;
      vec3 ray = normalize(local*reflect(-eye, normal));
      float dip = sqrt(max(0., 1. - 1./(psRadius*psRadius)));
      float sunlight = smoothstep(-.012, .012, dot(psUp,psSun) + dip);
      // Fade the studio fill reflected in the clear sky during eclipse.
      outgoingLight *= mix(.007, .95, sunlight);
      outgoingLight = reflectedRods(outgoingLight + 1.09*reflectedEarth(reflection) + bounce, p, ray);
      if (psHeat > 0. || psWear > 0.) {
        vec3 n = mat3(psFlow) * (transpose(mat3(viewMatrix)) * normal);
        vec3 gas = reflectedPlasma(n, mat3(psFlow) * reflection);
        float grain = mottling(p);
        float wear = smoothstep(.02,.98,psWear*(1. + .6*grain));
        float polish = (1.-wear)*(1.-wear);
        // As the mirror dulls, the windward side still scatters light
        // from the hot cap. The cooler, sheltered side stays much darker.
        float front = smoothstep(-.2,1.,n.y);
        vec3 matte = vec3(.016,.018,.022) + psHeat * vec3(.23,.052,.009)*front*front;
        outgoingLight = mix(matte*(1.-grain), outgoingLight, polish);
        outgoingLight += gas * gas * mix(.036*(1.-grain),.92,polish);
      }
      #include <opaque_fragment>
    `,
      );
  };
  return {
    material,
    lengths: uniforms.psLengths.value,
    update({ altitude = 0, up, sun, dayMap, nightMap, clouds, atlas, plasma }, angle) {
      uniforms.psRadius.value = 1 + Math.max(0, altitude) / 6371;
      uniforms.psOpening.value = angle;
      if (up) uniforms.psUp.value.copy(up).normalize();
      if (sun) uniforms.psSun.value.copy(sun).normalize();
      uniforms.psLand.value = dayMap;
      uniforms.psLights.value = nightMap;
      uniforms.psClouds.value = clouds;
      uniforms.psAtlas.value = atlas;
      // Dulling lags first light and persists as the plasma fades at breakup.
      const wear = plasma ? 1 - T.MathUtils.smoothstep(altitude, 78, 105) : 0;
      material.roughness = .22 + .48 * wear;
      uniforms.psWear.value = wear;
      uniforms.psHeat.value = plasma?.heat ?? 0;
      if (plasma) {
        uniforms.psFlow.value.copy(plasma.worldToFlow);
        uniforms.turbulence.value = plasma.turbulence;
        uniforms.seconds.value = plasma.seconds;
      }
    },
  };
}

function flange(body, { steel, graphite, alloy, copper }) {
  // A vacuum rubber gasket sits between the two equatorial flanges.
  // The 36 M8 × 25 studs clamp them axially, parallel to the heel contact.
  rod(body, v(0, -0.0012, 0), v(0, 0.0012, 0), 0.303, graphite, 0.303, 128);
  for (const sign of [-1, 1])
    rod(body, v(0, sign * 0.001, 0), v(0, sign * 0.0065, 0), 0.3035, steel, 0.3035, 128);
  for (let i = 0; i < 36; i++) {
    const joint = group(body);
    joint.rotation.y = ((i + 0.5) * pi) / 18;
    rod(joint, v(0, -0.0125, 0.297), v(0, 0.0125, 0.297), 0.004, alloy, 0.004, 8);
    for (const sign of [-1, 1])
      rod(joint, v(0, sign * 0.0064, 0.297), v(0, sign * 0.011, 0.297), 0.0063, steel, 0.0063, 6);
  }
  for (let i = 0; i < 4; i++) {
    const foot = group(body);
    foot.rotation.y = (i * pi) / 2;
    const base = group(foot, 0, 0.132, 0.26);
    base.rotation.x = 1.07;
    plate(base, 0, 0, 0, 0.046, 0.011, 0.09, steel, 0.004);
    // Forks hold the transverse hinge pin just clear of the equator.
    for (const s of [-1, 1]) {
      plate(foot, s * 0.017, 0.112, 0.292, 0.008, 0.12, 0.035, alloy, 0.002).rotation.x = -0.53;
      rod(foot, v(s * 0.017, 0.063, 0.317), v(s * 0.025, 0.063, 0.317), 0.011, copper);
      rod(foot, v(s * 0.025, 0.063, 0.317), v(s * 0.027, 0.063, 0.317), 0.0075, steel, 0.0075, 6);
      for (const z of [-0.031, 0.031])
        rod(base, v(s * 0.015, 0.005, z), v(s * 0.015, 0.008, z), 0.0038, graphite, 0.0038, 6);
    }
    rod(foot, v(-0.017, 0.063, 0.317), v(0.017, 0.063, 0.317), 0.009, steel);
  }

  // Rear separation heel, concentric electrical contacts and a recessed
  // radial connector. The front shield has a much smaller central plug.
  for (const [a, b, radius, finish] of [
    [-0.276, -0.287, 0.085, alloy],
    [-0.287, -0.292, 0.072, graphite],
    [-0.292, -0.297, 0.064, steel],
    [-0.297, -0.299, 0.052, graphite],
    [-0.299, -0.302, 0.035, copper],
    [-0.302, -0.306, 0.029, alloy],
    [0.288, 0.291, 0.027, steel],
    [0.291, 0.292, 0.021, graphite],
    [0.292, 0.293, 0.018, alloy],
  ])
    rod(body, v(0, a, 0), v(0, b, 0), radius, finish, radius, 48);
  for (let i = 0; i < 12; i++) {
    const contact = group(body);
    contact.rotation.y = (i * pi) / 6;
    rod(contact, v(0, -0.299, 0.044), v(0, -0.302, 0.044), 0.0037, copper);
    rod(contact, v(0, -0.287, 0.078), v(0, -0.289, 0.078), 0.0037, steel, 0.0037, 6);
  }
  const port = group(body);
  port.rotation.x = pi / 4;
  rod(port, v(0, -0.282, 0), v(0, -0.292, 0), 0.034, alloy, 0.034, 32);
  rod(port, v(0, -0.292, 0), v(0, -0.297, 0), 0.028, graphite, 0.028, 32);
  ring(port, 0, -0.297, 0, 0.025, 0.003, steel).rotation.x = pi / 2;
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      rod(port, v(0.01 * i, -0.297, 0.01 * j), v(0.01 * i, -0.3, 0.01 * j), 0.002, copper);
  bake(body);
}

// The model whip tapers down to 10.4 mm across. Once that projects to
// less than a pixel it can blink in and out as the sphere spins. Give
// only its visible shaft minimum pixel coverage, leaving the hinge,
// inspection geometry, length and shadow at physical scale.
function antennaMetal(steel, pixels) {
  const rod = steel.clone();
  rod.emissive.setRGB(.14, .165, .2);
  rod.roughness = .37;
  rod.customProgramCacheKey = () => "ps-1-antenna";
  rod.onBeforeCompile = shader => {
    shader.uniforms.psPixels = pixels;
    shader.vertexShader = "uniform float psPixels;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", `#include <begin_vertex>
        float depth = -(modelViewMatrix * vec4(0., position.y, 0., 1.)).z;
        float radius = min(.015, 1.32 * depth / (projectionMatrix[1][1] * psPixels));
        transformed.xz *= max(1., radius / max(.0001, length(position.xz)));`);
  };
  return rod;
}

function whip(arm, length, shaftMetal, { steel, graphite, ivory, copper, alloy }) {
  // Antenna ferrule, ribbed insulator, contact collar and tapered whip.
  const shaft = (a, b, r, finish, top = r) => rod(arm, v(0, -a, 0), v(0, -b, 0), r, finish, top, 16);
  shaft(0, 0.034, 0.012, graphite);
  shaft(0.023, 0.028, 0.015, copper);
  shaft(0.034, 0.087, 0.016, ivory);
  for (let i = 0; i < 5; i++) shaft(0.037 + i * 0.009, 0.04 + i * 0.009, 0.018, ivory);
  shaft(0.087, 0.102, 0.018, steel);
  shaft(0.102, 0.13, 0.014, alloy, 0.01);
  shaft(0.13, 0.148, 0.011, graphite);
  // The whip spans the collars. Each end has just one exposed cap.
  shaft(0.23, length - 0.028, 0.0087, shaftMetal, 0.0052);
  shaft(0.148, 0.23, 0.0102, alloy);
  shaft(0.92, 0.955, 0.009, alloy);
  shaft(length - 0.028, length, 0.0065, shaftMetal);
  bake(arm);
}

export function createPayload(parent, materials) {
  const satellite = inspect(
    group(parent),
    "Sputnik 1 · PS-1",
    "83.6 kg · 58 cm diameter",
    "Thirty-six studs clamped the aluminium hemispheres against a rubber gasket. Dry nitrogen filled the sealed shell. The polished front shield helped control the temperature inside.",
  );
  const shell = polishedShell();
  const sphere = part(satellite, new T.SphereGeometry(0.29, 144, 96), shell.material);
  sphere.castShadow = sphere.receiveShadow = true;
  flange(group(satellite), materials);

  const pixels = { value: 720 };
  const shaftMetal = antennaMetal(materials.steel, pixels);
  const arms = [];
  for (let i = 0; i < 4; i++) {
    const anchor = group(satellite);
    anchor.rotation.y = (i * pi) / 2;
    const length = i % 2 ? 2.4 : 2.9;
    const arm = inspect(
      group(anchor, 0, 0.063, 0.317),
      "Sputnik 1 · Antenna",
      length + " m · One of four rods",
      "Springs opened each pair to 70°. The crossed antennas carried alternating radio pulses at 20.005 and 40.002 MHz.",
    );
    whip(arm, length, shaftMetal, materials);
    arms.push(arm);
  }
  function update(t, context) {
    const dt = Math.max(0, t - e.deploy);
    pixels.value = context.viewport ?? 720;
    satellite.position.y = sputnikCentre(t);
    satellite.quaternion.copy(sputnikAttitude(t));
    // Eight clips hold the rods against the transfer cone. Each spring
    // pivots its rod through 12 degrees as the nose cap clears the sphere.
    const opening = T.MathUtils.smoothstep(dt, 0, 0.5);
    const settle =
      dt < 2 ? 0.75 * opening * Math.sin(23 * (dt - 0.5)) * Math.exp(-5 * Math.max(0, dt - 0.5)) : 0;
    const angle = (23 + 12 * opening + settle) * rad;
    // Illustrative ablation. Lose the thin antenna rods before the
    // pressure vessel, including their changing reflections on its surface.
    for (let i = 0; i < arms.length; i++) {
      const end = e.end - 34 + 4 * i;
      const remaining = 1 - T.MathUtils.smoothstep(t, end - 17, end);
      arms[i].rotation.x = -angle;
      arms[i].visible = remaining > .001;
      arms[i].scale.y = Math.max(.001, remaining);
      shell.lengths.setComponent(i, (i % 2 ? 2.4 : 2.9) * remaining);
    }
    shell.update(context, angle);
  }
  return { satellite, update };
}
