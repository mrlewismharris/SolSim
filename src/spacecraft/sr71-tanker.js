import * as T from "three";
import { bake, group, part, plate, rod, texture, v } from "./griffin-hardware.js";
import { events as e } from "./sr71-events.mjs";

// Representative KC-135Q, with the slim J57 pods of the original
// Stratotanker. Origin halfway between nose and tail, axes as for 958.
function buildTanker(body) {
  const finish = (color, metalness = .33, roughness = .46) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide });
  const white = finish(0xeff2ef), silver = finish(0xb0b7bd, .58), grey = finish(0x69727e);
  const dark = finish(0x1a2734, .38, .18), blue = finish(0x253e6b), red = finish(0xc4322a);
  const lettering = typeof document === "undefined" ? null : new T.MeshBasicMaterial({
    map: texture(512,64, ctx => {
      ctx.fillStyle = "#1e2a37";
      ctx.font = "bold 42px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("U.S. AIR FORCE",256,49);
    }), transparent:true, depthWrite:false,
  });
  // Rings around the cabin and the taper to the boom operator's position.
  const sections = [
    [-20.76,1,.08], [-19.4,.85,.38], [-17,.59,.82], [-10,.11,1.58],
    [-7,0,1.83], [14.9,0,1.83], [16.4,-.07,1.72], [17.8,-.27,1.48],
    [19.3,-.5,1.04], [20.32,-.59,.66], [20.68,-.59,.31], [20.77,-.59,.04],
  ];
  const shell = new T.LatheGeometry(sections.map(([x,,r]) => new T.Vector2(r, x)), 64);
  const p = shell.attributes.position;
  for (let i = 0; i < p.count; ++i) {
    const [, dy] = sections[i % sections.length];
    p.setXYZ(i, p.getY(i), dy - p.getX(i), p.getZ(i));
  }
  shell.computeVertexNormals();
  part(body, shell, white);
  // Swept surfaces. Each station is [semispan, leading edge, chord,
  // thickness, rise]. Warp the contour of a cylinder into an airfoil.
  function foil(parent, stations, s, material) {
    const shape = new T.CylinderGeometry(1, 1, 1, 24, stations.length - 1);
    const a = shape.attributes.position;
    for (let i = 0; i < a.count; ++i) {
      const [z,x,c,h,y] = stations[Math.round((.5 - a.getY(i)) * (stations.length - 1))];
      const u = (1 - a.getX(i)) / 2;
      a.setXYZ(i, x - c*u, y + a.getZ(i)*h*(.75 - .54*u), s*z);
    }
    shape.computeVertexNormals();
    part(parent, shape, material);
  }
  const fin = group(body);
  fin.rotation.x = -Math.PI / 2;
  foil(fin, [[.8,-8,11,.57,0],[2,-11.9,7.5,.52,0],[8.88,-17.9,2.8,.17,0]], 1, white);
  plate(body,-19.22,8.5,0,2.08,.24,.19,blue);
  // A single star replaces five overlapping strips on each roundel.
  const star = new T.ShapeGeometry(new T.Shape(Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? .138 : .36, a = i * Math.PI / 5;
    return new T.Vector2(r * Math.sin(a),r * Math.cos(a));
  })));
  for (const s of [-1,1]) {
    foil(body, [[1.18,7,11,1.07,-.8],[7.8,2.34,6.62,.62,-.03],[19.94,-6.16,1.9,.18,1.34]],s,silver);
    foil(body, [[.38,-11.8,6,.46,.96],[7.2,-17.35,2.2,.15,1.86]],s,white);
    rod(body,v(6.3,-.8,1.9*s),v(-6.12,1.34,19.9*s),.113,grey,.032);
    rod(body,v(14.95,.29,1.816*s),v(-7,.29,1.816*s),.07,blue);
    if (lettering) {
      const title = part(body,new T.PlaneGeometry(6,.75),lettering,10.8,.95,s*1.64);
      title.rotation.y = s===1 ? 0 : Math.PI;
      title.rotateX(-.53);
    }
    for (const x of [13,12.4,11.8,7,3,-3,-5])
      plate(body,x,.37,s*1.804,.285,.355,.06,dark,.028);
    plate(body,-2.05,.12,s*1.83,1.83,.25,.023,blue);
    rod(body,v(-2.05,.12,s*1.83),v(-2.05,.12,s*1.852),.50,blue,.50,32);
    plate(body,-2.05,.12,s*1.868,1.70,.08,.01,red);
    part(body,star,white,-2.05,.12,s*1.886);
    plate(body,-18.84,7.6,s*.154,1.66,.76,.036,red);
    for (let i=1;i<5;i++) plate(body,-18.84,7.95-.145*i,s*.18,1.66,.078,.012,white);
    plate(body,-19.3,7.75,s*.189,.77,.45,.012,blue);
    for (let j = 0; j < 4; j++) {
      const glass = plate(body,18.07 - j*.43,.807 + j*.055,s*(.31 + j*.314),.69,.105,.56,dark);
      glass.rotation.set(s*.42, s*.17, -.57);
    }
    for (const z of [6.75,12.5]) {
      const x = 3.55 - .7 * (z - 6.75), y = -1.93 + .114 * (z - 6.75);
      const nacelle = group(body,x,y,s*z);
      plate(nacelle,-.38,1.01,0,3.3,1.65,.29,grey,.1).rotation.z=-.32;
      // Continuous shell with recessed openings and no internal caps.
      function skin(material, ...profile) {
        const points = profile.map(([x,r]) => new T.Vector2(r,x));
        part(nacelle,new T.LatheGeometry(points,32),material).rotation.z = -Math.PI / 2;
      }
      skin(dark,[-2.32,0],[-2.32,.425],[-2.35,.445]);
      skin(grey,[-2.35,.445],[-2.35,.52],[-1.4,.755]);
      skin(silver,[-1.4,.755],[2.05,.724]);
      skin(white,[2.05,.724],[2.3,.685],[2.3,.612]);
      skin(dark,[2.3,.612],[2.22,.585],[2.22,0]);
    }
  }
  // Boom pod and fins. The lower section telescopes to the receptacle.
  // Fair the observation blister into the rising rear fuselage.
  part(body,new T.SphereGeometry(1,28,18),silver,-16.24,-.35,0).scale.set(2.8,1.04,.76);
  part(body,new T.SphereGeometry(1,24,12),dark,-17.86,-.65,0).scale.set(1.02,.56,.58);
  rod(body,v(-17.9,-.82,0),v(-14,-.82,0),.48,grey,.48);
  const pivot = v(-17.3,-1.06,0);
  bake(body);
  if (lettering) for (const mesh of body.children) {
    if (mesh.material === lettering) mesh.castShadow = false;
  }
  const boom = group(body, ...pivot);
  rod(boom,v(),v(0,10,0),.226,grey,.16,24);
  for (const s of [-1,1]) {
    const tail = group(boom,0,8.8,0);
    tail.rotation.z = Math.PI / 2;
    tail.rotation.y = s * .62;
    foil(tail, [[0,-.8,2.85,.19,0],[2,.9,1.1,.08,0]],s,grey);
  }
  const tube = group(boom);
  rod(tube,v(0,.1,0),v(0,1,0),.114,silver,.114,24);
  for (const y of [.84,.87,.94,.97]) rod(tube,v(0,y,0),v(0,y+.013,0),.116,red,.116);
  return { boom, tube, pivot };
}

const smooth = T.MathUtils.smoothstep;
export function rendezvous(t) {
  // In the receiver's frame, approach slowly, hold station and then
  // separate. Keep the contact point fixed while the tanker moves.
  const before = Math.max(0, e.refuel - t);
  const after = Math.max(0, t - e.release);
  const gap = before + after;
  const drift = Math.min(1, .025*before + .065*after);
  const departure = Math.max(0,gap-35);
  const x = 34.8 + 9*drift + departure**2 * .96;
  const offset = v(x, 10.95 + 2.2*drift + .17*Math.sin(t*.19), .25*Math.sin(t*.1) + departure*5);
  const away = smooth(before,0,8) + smooth(after,0,4);
  const tip = v(4.9 + away*(x-31.8), 1.07 + away*3.4, offset.z * away);
  return { offset, tip };
}

export function createTanker() {
  const body = new T.Group();
  const { boom, tube, pivot } = buildTanker(body);
  const axis = v(0,1,0);
  body.userData.inspection = {
    name: "KC-135Q Stratotanker", facts: "Illustrative rendezvous",
    description: "A boom operator guides a telescoping tube into the port behind the second cockpit. Specially equipped tankers supplied the Blackbird with JP-7.",
    source: { label: "Tinker Air Force Base", url: "https://www.tinker.af.mil/News/Article-Display/Article/1229539/tinker-history-boeing-kc-135-stratotanker/" },
    viewOnly: true,
  };
  return { body, update({t}) {
    body.visible = t > e.refuel - 265 && t < e.release + 265;
    if (!body.visible) return;
    const { offset, tip } = rendezvous(t);
    body.position.copy(offset);
    const arm = tip.sub(offset).sub(pivot);
    tube.scale.y = arm.length();
    boom.quaternion.setFromUnitVectors(axis, arm.normalize());
  } };
}
