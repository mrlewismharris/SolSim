import * as T from "three";
import { mapTexture } from "../rendering/map-texture.js";

// Both National Map exports are centred on 28.627161 N, 80.620850 W.
// Equal angular pixel spacing means unequal distances on the ground.
// +X runs south and +Z west in the launcher's metre frame.
export function artemisTerrain(root, daylight = false) {
  if (!globalThis.document?.createElementNS) return;
  const photo = mapTexture("/cape/39b.webp");
  const elevation = mapTexture("/cape/39b-height.png");
  photo.colorSpace = T.SRGBColorSpace;
  photo.anisotropy = 8;
  const land = new T.PlaneGeometry(1108.4, 977.87, 144, 128).rotateX(-Math.PI / 2);
  const material = new T.ShaderMaterial({
    defines: daylight ? { EVENING: 1 } : {},
    uniforms: { photo: { value: photo }, elevation: { value: elevation } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 st;
      varying vec2 metres;
      uniform sampler2D elevation;
      void main(){
        metres = position.xz;
        st = .5 - metres.yx / vec2(977.87,1108.4);
        // The 3DEP crop is twice as wide as this aerial. One greyscale
        // unit encodes 1/15 m. Cut the unresolved buildings out of the
        // elevation mesh under the surveyed launch platform and trench.
        float h = texture2D(elevation, .25+.5*st).r*17.;
        float edge = max(abs(position.x)-71.,abs(position.z)-55.);
        h = mix(1.6,h,smoothstep(0.,22.,edge));
        vec3 p = position;
        p.y = h-30.16-dot(metres,metres)/12742000.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec2 metres;
      uniform sampler2D photo;
      void main(){
        float r=length(metres);
        vec3 albedo=texture2D(photo,st).rgb;
        // Suppress the daytime shadows surrounding the full 3D hardware.
        vec3 terrain=mix(vec3(.24,.22,.18),albedo,smoothstep(68.,210.,r));
        // Flight photographs show the brightest pools along access roads,
        // with much darker unlit grass. Feather by both range and material
        // so the oblique launch camera cannot see a circular photo edge.
        float light=dot(terrain,vec3(.34,.61,.05));
        float road=smoothstep(.18,.65,light);
        // Hand the inset back to the Cape map before the 3D pad leaves
        // the scene at T+75. Reciprocal clip w gives optical depth in
        // metres, so the blend stays local to the actual viewing camera.
        float weight=(1.-smoothstep(108.,483.,r))*(1.-smoothstep(5000.,12500.,1./gl_FragCoord.w));
        #ifdef EVENING
        // The second flight leaves in low afternoon Sun. Keep the
        // surveyed surface legible outside the civil works.
        vec3 tint=terrain*vec3(.85,.76,.67);
        float drop=.90+.10*road;
        #else
        vec3 tint=terrain*vec3(.053,.067,.094)+vec3(.003,.004,.008);
        float drop=.49+.51*road;
        #endif
        gl_FragColor=vec4(tint,weight*drop);
        #include <colorspace_fragment>
      }`,
  });
  const ground = new T.Mesh(land, material);
  ground.name = "LC-39B · 3DEP terrain";
  ground.renderOrder = -3;
  root.add(ground);
}
