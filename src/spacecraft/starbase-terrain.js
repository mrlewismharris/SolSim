import * as T from "three";
import { starlink313 } from "./starship-flight.js";

// The National Map imagery covers 4096 m centred on Pad 2. The wider
// Mercator patch on the globe takes over outside this local relief mesh.
export function coastalFlats(pad) {
  const ground = new T.PlaneGeometry(4096, 4096, 256, 256);
  ground.rotateX(-Math.PI / 2);
  const { position, uv } = ground.attributes;
  const course = Math.acos(
    Math.cos(T.MathUtils.degToRad(30.5)) / Math.cos(T.MathUtils.degToRad(starlink313.lat)),
  );
  const east = Math.cos(course),
    south = Math.sin(course);
  function relief(x, z) {
    const e = x * east - z * south,
      n = -x * south - z * east;
    const inland = 385 - e - 0.05 * n;
    const dunes = Math.sin(e * 0.21 + n * 0.03) * 0.4 + Math.cos(n * 0.09 - e * 0.04) * 0.3 + 0.6;
    const apron = Math.max(0, x - 71, -x - 398, z - 60, -z - 142);
    const height =
      T.MathUtils.smoothstep(apron, 0, 135) *
      T.MathUtils.smoothstep(inland, 10, 100) *
      (0.78 + 2.2 * Math.exp(-((inland - 118) ** 2) / 9300)) *
      dunes;
    return height - 0.58 - (x * x + z * z) / 12742000;
  }
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i);
    const e = x * east - z * south,
      n = -x * south - z * east;
    position.setY(i, relief(x, z));
    uv.setXY(i, 0.5 + e / 4096, 0.5 + n / 4096);
  }
  ground.computeVertexNormals();
  const fade = { value: 1 };
  const aerial = new T.TextureLoader().load("/starbase.jpg");
  aerial.colorSpace = T.SRGBColorSpace;
  aerial.anisotropy = 8;
  const material = new T.ShaderMaterial({
    uniforms: { aerial: { value: aerial }, fade },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 mapUV;
      varying vec3 land;
      varying float relief;
      void main() {
        mapUV=uv;
        land=position;
        relief=dot(normal,normalize(vec3(-.55,.5,-.3)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float fade;
      uniform sampler2D aerial;
      varying vec2 mapUV;
      varying vec3 land;
      varying float relief;
      void main(){
        vec3 ground=texture2D(aerial,mapUV).rgb;
        vec2 p=land.xz;
        float r=length(p);
        float lagoon=smoothstep(.04,.16,ground.b-ground.r);
        float shore=smoothstep(360.,440.,(mapUV.x-.5)*4096.);
        vec3 color=ground*(.78+.41*relief);
        color=mix(color,vec3(.015,.176,.25)+.4*color,lagoon*shore*.54);
        // Unpaved apron margins, sun-bleached gravel and salt grass.
        vec2 d=abs(p+vec2(52.,40.))-vec2(123.,99.);
        float dist=length(max(d,0.))+min(max(d.x,d.y),0.);
        float grit=fract(52.982*fract(dot(floor(p*3.),vec2(.0671,.0058))));
        // Average the gravel as its 1/3 m cells shrink below a pixel.
        vec2 footprint=fwidth(p)*3.;
        grit=mix(grit,.5,smoothstep(.35,1.,max(footprint.x,footprint.y)));
        float edge=1.-smoothstep(1.,32.,dist+grit*4.);
        color=mix(color,vec3(.32,.28,.205)*(.85+grit*.22),edge*.7);
        float mist=smoothstep(240.,2100.,r);
        color=mix(color,vec3(.36,.53,.7),.16*mist);
        gl_FragColor=vec4(color,fade*(1.-smoothstep(1510.,2040.,r)));
        #include <colorspace_fragment>
      }`,
  });
  const surface = new T.Mesh(ground, material);
  surface.renderOrder = -2;
  pad.add(surface);
  saltGrass(pad, relief);
  return fade;
}

// Tufts in the strip of dunes between the apron and the low pad camera.
// One draw, with a repeatable seed so scrubbing never changes the cover.
function saltGrass(pad, heightAt) {
  const vertices = [],
    colors = [];
  const shade = new T.Color();
  let seed = 313;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let patch = 0; patch < 190; patch++) {
    const cx = 100 + random() * 139,
      cz = -170 + random() * 236;
    const reed = 0.19 + random() * 0.42;
    for (let i = 0; i < 36; i++) {
      const x = cx + (random() - 0.5) * 16,
        z = cz + (random() - 0.5) * 8;
      const y = heightAt(x, z) - 0.2;
      shade.setHex(i % 3 === 0 ? 0x84783c : 0x757743).multiplyScalar(0.5 + random() * 0.64);
      for (let j = 0; j < 5; j++) {
        const dx = random() - 0.5,
          dz = random() - 0.5;
        vertices.push(
          x - dx * 0.28,
          y,
          z - dz * 0.28,
          x + dx * 0.28,
          y,
          z + dz * 0.28,
          x + 0.82 * dz,
          y + reed * (0.7 + random()),
          z - 0.82 * dx,
        );
        for (const a of [0.42, 0.42, 1.35]) colors.push(shade.r * a, shade.g * a, shade.b * a);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  pad.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
}
