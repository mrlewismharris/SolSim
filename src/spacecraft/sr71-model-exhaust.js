import * as T from "three";
import { part } from "./griffin-hardware.js";

// Integrate a translucent jet along the viewing ray so that the shock
// cells remain visible sideways and the nozzle stays lit from behind.
// Distances in this local box are scaled with the burner setting.
export function afterburner(root, s) {
  const glow = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.FrontSide,
    uniforms: { phase: { value: 0 }, power: { value: 0 } },
    vertexShader: `
      varying vec3 p, eye;
      void main() {
        p=position;
        mat4 relative=inverse(modelViewMatrix);
        eye=relative[3].xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 p, eye;
      uniform float phase, power;
      void main() {
        vec3 d=normalize(p-eye);
        vec3 back=(sign(d)*vec3(5.,1.05,1.05)-p)/(d+vec3(.000001));
        float stepSize=min(min(back.x,back.y),back.z)/24.;
        vec3 ray=p+d*.5*stepSize;
        float column=0., core=0.;
        for (int i=0;i<24;i++) {
          float x=5.-ray.x, r=length(ray.yz);
          float lobe=sin(x*3.81-phase*.08)*.14;
          float ripple=sin(x*17.-phase+ray.z*10.)*sin(x*3.5-phase+ray.y*14.);
          float radius=.565+lobe+.052*ripple+.16*smoothstep(2.,8.,x);
          float heat=1.-smoothstep(.05,radius,r);
          float fade=1.-smoothstep(.5,10.,x);
          float cell=1.-smoothstep(.0,.087,abs(r-.4*abs(cos(x*1.9-.06))));
          column+=fade*(.58*heat+.14*cell+.10*(1.-smoothstep(.3,.97,r)));
          core+=fade*fade*(heat*heat+.13*cell);
          ray+=stepSize*d;
        }
        float brightness=column*stepSize*power;
        if (brightness<.002) discard;
        vec3 flame=mix(vec3(.28,.20,.88),vec3(1.,.17,.03),smoothstep(.01,.14,brightness));
        flame=mix(flame,vec3(1.,.85,.52),smoothstep(.06,.57,core*stepSize*power));
        gl_FragColor=vec4(flame,1.-exp(-3.6*brightness));
        #include <colorspace_fragment>
      }`,
  });
  const jet = part(root, new T.BoxGeometry(10, 2.1, 2.1), glow);
  jet.name = s > 0 ? "Starboard afterburner" : "Port afterburner";
  jet.rotation.z = -0.027;
  return (t, power, mach) => {
    jet.visible = power > 0.004;
    if (!jet.visible) return;
    const k = 0.25 + 0.75 * power + 0.017 * sinWave(t, s);
    const centre = 11.32 + 5 * k;
    jet.scale.set(k, 0.85 + 0.16 * k, 0.85 + 0.16 * k);
    jet.position.set(-2.12 - centre * Math.cos(0.027), 0.2 + centre * Math.sin(0.027), 4.22 * s);
    glow.uniforms.phase.value = t * 13 + s * 3.6;
    glow.uniforms.power.value = power * (1 - 0.42 * T.MathUtils.smoothstep(mach, 1, 3));
  };
}

function sinWave(t, s) {
  return Math.sin(24 * t + 3 * s) + 0.4 * Math.cos(41 * t);
}
