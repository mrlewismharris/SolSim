// Invented figures in early twentieth-century dress. +X forward, +Z right.
// Cut the clothes directly around the joints in the bind pose. Continuous
// weighted sleeves and trousers keep the silhouette intact at bent joints.
import * as T from "three";

const V = T.Vector3;
const { sin, cos, PI, exp } = Math;
const { smoothstep } = T.MathUtils;
const colour = hex => new T.Color(hex);
const tint = (hex, scale) => colour(hex).multiplyScalar(scale);
const sides = [-1, 1];

export function wool() {
  // A small herringbone repeat with uneven spun fibres. Only the garments
  // are unwrapped. All the other surfaces sample the neutral first texel.
  const n = 128, data = new Uint8Array(n * n * 4);
  let seed = 19031217;
  for (let i = 0; i < n * n; ++i) {
    const x = i % n, y = i >> 7;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const wale = (x + (x & 16 ? y : -y)) & 7;
    const slub = 8*sin(PI*x/8+.4*sin(PI*y/16))+5*cos(PI*(x+y)/16);
    const shade = i ? Math.min(255,220+64*(seed/4294967296-.5)+slub+(wale<3 ? 22 : -13)) : 220;
    data.set([shade, shade, shade, 255], i * 4);
  }
  const map = new T.DataTexture(data, n, n);
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const material = new T.MeshStandardMaterial({ vertexColors:true, map, bumpMap:map, bumpScale:.0008 });
  // Keep a single draw per figure. The weave, polished leathers, skin and
  // wet eyes have different highlights even in deep shade below the wing.
  material.onBeforeCompile = shader => {
    const varying = "varying vec3 vFinish;\n";
    shader.vertexShader = "attribute vec3 finish;\n" + varying + shader.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vFinish = finish;");
    shader.fragmentShader = varying + shader.fragmentShader
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = vFinish.y;")
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        // Broad sky fill and grazing fibre sheen. Keep them proportional
        // to ambient light so cloth still goes dark inside cast shadows.
        vec3 sky = mat3(viewMatrix) * normalize(vec3(.46,.81,-.39));
        float fill = dot(sky,normal);
        float rim = 1.-saturate(dot(normal,normalize(vViewPosition)));
        reflectedLight.indirectDiffuse *= .94 + .45*fill
          + vec3(.16,.045,.01)*vFinish.z*max(0.,-fill)
          + (1.15*vFinish.x+.32)*rim*rim;
      `);
  };
  return material;
}

// Indexed surfaces, with material variations baked into vertex colours.
// Each section is [height, half-depth, half-width, forward offset, side
// offset, tint]. Angles run from the front around to the right.
class Cut {
  xyz = [];
  rgb = [];
  uv = [];
  finishes = [];
  index = [];
  joints = [];
  weights = [];
  at(joint) {
    this.joint = joint;
    this.blend = null;
    this.cloth = false;
    this.skin = false;
    this.roughness = .67;
  }

  vertex(x, y, z, c, u = .5 / 128, v = .5 / 128) {
    const { rest, id } = this.joint;
    const [a, w, base = id] = this.blend ? this.blend(y,z,x) : [this.joint, 0];
    this.xyz.push(x + rest.x, y + rest.y, z + rest.z);
    this.rgb.push(c.r, c.g, c.b);
    this.uv.push(u, v);
    this.finishes.push(+this.cloth, this.cloth ? .86 : this.roughness, +this.skin);
    this.joints.push(base, a.id, 0, 0);
    this.weights.push(1 - w, w, 0, 0);
  }

  rings(hex, rows, n = 18, detail) {
    const first = this.xyz.length / 3;
    for (let j = 0; j < rows.length; j++) {
      const [y, rx, rz, x = 0, z = 0, k = 1] = rows[j];
      const c = tint(hex, k);
      for (let i = 0; i < n; i++) {
        const t = 2 * PI * i / n, p = new V(x + rx * cos(t), y, z + rz * sin(t));
        const shading = detail?.(p, t, j) ?? 1;
        const col = shading.isColor ? shading : c.clone().multiplyScalar(shading);
        if (this.cloth) this.vertex(p.x, p.y, p.z, col, (p.z + p.x * .62) * 5, p.y * 5);
        else this.vertex(p.x, p.y, p.z, col);
        if (j) {
          const a = first + (j - 1) * n + i, b = i === n - 1 ? a + 1 - n : a + 1;
          this.index.push(a, a + n, b, b, a + n, b + n);
        }
      }
    }
    const last = first + n * (rows.length - 1);
    for (let i = 1; i < n - 1; ++i)
      this.index.push(first, first + i, first + i + 1, last, last + i + 1, last + i);
  }

  oval(hex, x, y, z, dx, dy, dz, n = 10, slope = 0) {
    const rows = [];
    for (let i = -3; i <= 3; ++i) {
      const t = i * PI / 6.1;
      rows.push([y + dy * sin(t), dx * cos(t), dz * cos(t), x, z]);
    }
    this.rings(hex, rows, n, p => { p.x += (p.z-z)*slope; });
  }

  cord(hex, radius, points, n = 6, jointWeights) {
    const first = this.xyz.length / 3, c = colour(hex);
    const path = points.map(p => new V(...p));
    const across = new V();
    for (let j = 0; j < path.length; j++) {
      // Keep each cross-section rigid when a curled finger opens.
      if (jointWeights) this.blend = () => jointWeights(j);
      const d = new V().subVectors(path[Math.min(j + 1, path.length - 1)], path[Math.max(j - 1, 0)]).normalize();
      if (!j) across.set(0, Math.abs(d.y) > .9 ? 0 : 1, Math.abs(d.y) > .9 ? 1 : 0);
      const b = new V().crossVectors(d, across).normalize();
      across.crossVectors(b, d).normalize();
      const r = points[j][3] ?? radius;
      for (let i = 0; i < n; i++) {
        const t = -2 * PI * i / n;
        const p = path[j].clone().addScaledVector(across, cos(t) * r).addScaledVector(b, sin(t) * r);
        this.vertex(p.x, p.y, p.z, c);
        if (j) {
          const a = first + (j - 1) * n + i, e = i === n - 1 ? a + 1 - n : a + 1;
          this.index.push(a, a + n, e, e, a + n, e + n);
        }
      }
    }
    if (jointWeights) this.blend = null;
  }

  panel(hex, ...points) {
    const a = this.xyz.length / 3;
    for (const p of points) {
      if (this.cloth) this.vertex(...p, colour(hex), p[2]*5, p[1]*5);
      else this.vertex(...p, colour(hex));
    }
    for (let i = 1; i < points.length - 1; ++i) this.index.push(a, a + i, a + i + 1);
  }

  finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.rgb, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("finish", new T.Float32BufferAttribute(this.finishes, 3));
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(this.joints, 4));
    g.setAttribute("skinWeight", new T.Float32BufferAttribute(this.weights, 4));
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}

function head(m, b, style) {
  const { skin, hair, hat, cap, beard } = style;
  const lip = tint(skin, .62);
  m.at(b.head);
  m.skin = true;
  m.roughness = .56;
  // The pivot is just below the ear. Model the planes of the temples,
  // cheek, recessed orbit and jaw separately from the nasal cartilage.
  m.rings(skin, [
    [-.058,.020,.026,.068,0,.65],[-.051,.036,.040,.060,0,.78],
    [-.032,.064,.058,.034,0,.87],[-.012,.085,.064,.014],
    [.010,.089,.070,.009],[.021,.093,.074,.006],[.031,.092,.075,.004],
    [.042,.089,.074,.003,0,.87],[.051,.092,.074,.003,0,.92],
    [.061,.096,.076,.004],[.082,.096,.077,.003,0,.90],
    [.103,.082,.068,0,0,.65],[.117,.061,.051],[.123,.012,.018],
  ], 48, (p, a, j) => {
    if (beard && j<4 && p.y < -.020 + .020*sin(a)**2) return tint(hair,.8);
    if (cos(a) < .2) return .93;
    const orbit = exp(-(((Math.abs(p.z) - .033) / .018) ** 2));
    if (j === 7 || j === 8) {
      p.x -= orbit * .003;
      return 1 - .57 * orbit;
    }
    if (j === 5 || j === 6) {
      p.x += .006 * orbit;
      const cheeks = exp(-(((Math.abs(p.z)-.043)/.021)**2));
      return colour(skin).lerp(colour(0xba5943),cheeks*(j===5 ? .36 : .26));
    }
    if (j === 4 || j === 3) p.x += .004 * cos(4 * a);
    if (j < 4) return colour(skin).lerp(colour(0x77594c),.18+.11*sin(a)**2).multiplyScalar(.72+.085*j);
    if (j >= 9) return .96-.36*smoothstep(p.y,.057,.084);
    return 1 + .06 * cos(3 * a);
  });
  m.rings(skin, [
    [.004,.009,.008,.105,0,.65],[.010,.015,.016,.108],
    [.014,.017,.015,.108],[.019,.016,.014,.108],[.023,.014,.012,.106],
    [.030,.012,.011,.104],[.053,.008,.009,.095],[.068,.006,.013,.092],
  ], 20,(p,a)=>1-.14*sin(a)**2);
  m.oval(0xb87056,.101,-.018,0,.0034,.0030,.017,20);
  m.oval(0x9b5948,.101,-.012,0,.0031,.0027,.018,16);
  m.cord(0x723c31,.001,[[.092,-.016,-.024,.0004],[.101,-.015,-.012],
    [.104,-.015,0],[.101,-.015,.012],[.092,-.016,.024,.0004]]);
  if (beard) {
    m.skin = false;
    m.roughness = .85;
    m.rings(hair,[[-.07,.017,.027,.065],[-.060,.033,.042,.064],
      [-.045,.056,.055,.047],[-.030,.068,.062,.035],[-.022,.065,.063,.032],
      [-.021,.058,.058,.032]],48,
      (p,a,j) => {
        p.y += .001*sin(11*a)+.021*sin(a)**2*Math.min(1,j/4)**2;
        p.x += .0008*cos(17*a);
        if (j>=3 && cos(a)<0) {
          p.z *= 1-.22*cos(a)**2;
          p.y -= .005*cos(a);
        }
        return .86+.34*cos(8*a-.12*j)+.24*sin(15*a);
      });
    m.skin = true;
    m.roughness = .56;
  }
  for (const s of sides) {
    m.oval(skin,.105,.010,.012*s,.010,.007,.007);
    m.oval(tint(skin,.32),.112,.006,.012*s,.004,.002,.003);
    m.oval(skin,.001,.024,s*.074,.016,.028,.011,18);
    m.oval(lip,.002,.025,s*.082,.009,.017,.004,14);
    m.cord(skin,.002,[[.007,.016,s*.085,.001],[.008,.026,s*.085],[.007,.035,s*.085],
      [.001,.039,s*.085],[-.005,.038,s*.084],[-.009,.031,s*.085],[-.009,.022,s*.085,.0006]],8);
    m.cord(hair,.005,[[.001,.099,.064*s,.017],[.018,.056,.069*s,.010],
      [.020,.022,.069*s,.006],[.021,beard ? .002 : .016,.065*s,.002]]);
    if (beard) for (let i=0;i<5;i++) {
      const k = i*.003;
      m.cord(tint(hair,.82+.27*sin(5*i)),.0045,[[.021,.024-k,.066*s],
        [.028,.010-k,.064*s],[.042,-.003-k,.059*s],[.064,-.014-k,.050*s],[.094,-.025-k,.026*s,.001]]);
    }
    m.cord(hair,.009,[[.024,.065,.068*s],[-.005,.060,.071*s],[-.026,.050,.071*s],
      [-.052,.038,.061*s],[-.076,.034,.032*s,.001]]);
    m.cord(hair,.0036,[[.096,style.prone ? .053 : .056,.012*s,.002],[.094,.057,.024*s],
      [.088,.058,.033*s,.003],[.080,.057,.044*s,.0025],[.068,.053,.055*s,.0006]]);
    m.cord(lip,.0017,[[.090,.043,.017*s],[.089,.047,.025*s],
      [.086,.048,.031*s],[.080,.046,.039*s],[.073,.042,.046*s,.0006]]);
    m.cord(tint(skin,.91),.0017,[[.088,.040,.019*s],[.086,.038,.031*s],[.073,.041,.046*s]]);
    m.cord(tint(skin,.84),.0012,[[.082,.037,.038*s],[.074,.037,.046*s],[.069,.039,.05*s,.0004]]);
    if (beard || style.whiskers) {
      m.cord(hair,.006,[[.107,-.002,-.001*s],[.106,-.003,.011*s,.007],
        [.103,-.005,.017*s,.006],[.098,-.009,.026*s,.004],[.092,-.015,.031*s,.001]]);
    }
  }
  m.rings(hair,[[.004,.028,.035,-.051],[.016,.041,.048,-.050],[.029,.047,.059,-.044],
    [.057,.055,.076,-.040],[.083,.081,.077,-.019],[.105,.083,.068,-.004]],28);
  // Separate wool crown, piped band, peak and radial panel seams.
  m.skin = false;
  m.cloth = true;
  if (cap === "knit") {
    m.rings(hat,[[.058,.099,.085,-.006],[.064,.107,.09,-.006],[.095,.109,.088,-.007],
      [.099,.099,.087,-.006],[.13,.094,.077,-.009],[.164,.064,.058,-.019],[.181,.012,.011,-.02]]);
  } else {
    const peak = cap === "service";
    m.rings(tint(hat,.62),[[.069,.101,.081],[.071,.107,.085],[.094,.104,.084],[.096,.098,.078]],32,
      (p,a) => { p.y += .013*cos(a); });
    m.rings(peak ? 0x251f1d : tint(hat,.71),[[.068,.054,.079,.081],[.073,.065,.079,.081],[.079,.056,.079,.081]],28,
      p => { p.y += .025 - .19 * p.x + 1.7 * p.z ** 2; });
    m.rings(hat, peak ? [[.092,.104,.082],[.114,.116,.099],[.135,.123,.102],[.141,.116,.095],[.144,.02,.018]]
      : [[.078,.098,.078,.003,0,.6],[.088,.121,.095,.010],[.102,.125,.096,.012],
        [.123,.106,.088,.002],[.143,.072,.068,-.011],[.152,.022,.021,-.019]],24,
      (p,a) => {
        p.y += peak ? .022*cos(a) : -.008*cos(a);
        p.x += .002*cos(8*a);
        return .97 - .09*cos(8*a);
      });
    if (peak) {
      m.cord(0x281e1a,.005,[[.027,.096,-.079],[.079,.105,-.059],[.104,.109,0],
        [.079,.105,.059],[.027,.096,.079]],10);
      for (const s of sides) m.oval(0x96845e,.034,.097,.079*s,.006,.006,.003);
      m.oval(0xb49d67,.111,.126,0,.006,.008,.013);
    } else m.oval(tint(hat,.8),-.018,.153,0,.009,.006,.009);
    if (!peak) for (let i=0; i<8; i++) {
      const a = i * PI/4, x=cos(a), z=sin(a);
      m.cord(tint(hat,.64),.0012,[[-.018,.153,0],[-.01+.074*x,.144-.008*x,.069*z],
        [.003+.107*x,.123-.008*x,.089*z],[.014+.125*x,.102-.008*x,.097*z],[.010+.12*x,.088-.008*x,.095*z]]);
    }
  }
  m.at(b.eyes);
  m.roughness = .28;
  for (const s of sides) {
    m.oval(0xd0bda4,.081,0,.031*s,.006,.0042,.014,16,-.51*s);
    m.oval(0x483c32,.0867,.0006,.031*s,.0016,.0043,.0046,12,-.51*s);
    m.oval(0x221c18,.0881,.0007,.031*s,.0009,.0025,.0024,10,-.51*s);
    m.oval(0xfff5d8,.089,.002,.031*s,.0007,.0007,.0007,6);
    m.cord(tint(hair,1.2),.00085,[[.091,.0007,.017*s,.0004],[.089,.0037,.026*s],
      [.084,.0045,.035*s],[.079,.0018,.042*s,.0004]]);
  }
}

function jacket(m, b, style) {
  const { coat, shirt, skin, scarf, heavy, prone, service } = style;
  const lapel = tint(coat,1.34), seam = tint(coat,.55);
  const hem = prone ? -.062 : heavy ? -.183 : -.129;
  m.at(b.body);
  m.cloth = true;
  // Below the waist, each side of the skirt follows the corresponding
  // thigh. Fade across the centre back, leaving room for the stride.
  m.blend = (y,z) => y < 0
    ? [b.legs[z<0 ? 0 : 1].upper, smoothstep(-y,0,.13)*smoothstep(Math.abs(z),0,.06), b.pelvis.id]
    : [b.pelvis, 1 - smoothstep(y, .007, .25)];
  m.rings(coat,[
    [hem,.128,.194,-.005,0,.6],[hem+.008,.13,.199,-.005],
    [-.036,.124,.195,-.004],[.03,.117,.177],[.084,.119,.166,.002],
    [.113,.107,.157,.002,0,.85],[.129,.111,.162,.003],[.158,.109,.159,.003],
    [.19,.106,.156,.005],[.241,.112,.163,.005],[.285,.118,.173,.008],
    [.325,.131,.187,.009],[.398,.143,.20,.006],[.457,.14,.211],
    [.497,.112,.217,-.008],[.531,.092,.184,-.016],[.555,.082,.13,-.011],
    [.569,.065,.076,0,0,.74]
  ], 36, (p,a,i) => {
    const fold = sin(8*a+4*p.y)+.37*cos(16*a-9*p.y);
    const k = i < 8 ? .004 : .003;
    p.x += k * fold;
    p.x *= 1 + .33*smoothstep(-p.y,-.049,.035)*sin(a)**2;
    if (heavy) p.z *= 1+.07*smoothstep(.48-p.y,0,.27);
    if (i < 4) p.y += .006*fold;
    if (i >= 4 && i < 9) p.y += .012*sin(a*3+i*.31);
    const underarm = exp(-((p.y-.38)**2/.019)) * sin(a)**6;
    return 1 + .13*fold - .46*underarm - (Math.abs(a-PI)<.001 ? .22 : 0);
  });
  m.cord(seam,.0024,[[.13,hem,.026],[.127,-.036,.017],[.125,.058,.014],[.116,.144,.01],
    [.114,.19,.01],[.124,.26,.009],[.143,.341,.009]]);
  m.cloth = false;
  m.roughness = .38;
  for (let j=0;j<4;j++) {
    const x = [.124,.117,.123,.143][j];
    for (const z of heavy && !service ? [-.059,.059] : [.003]) {
      const d = x-(Math.abs(z)>.01 ? .006 : 0), h=.102+.071*j;
      m.oval(0x261e19,d-.003,h,z,.005,.011,.011,12);
      m.oval(service ? 0x917344 : 0x554639,d+.001,h,z,.004,.009,.009,12);
    }
  }
  m.cloth = true;
  for (const s of sides) {
    const w = heavy ? 1.07 : 1;
    m.cord(seam,.006,[[.106,.085,.081*w*s],[.077,.087,.132*w*s],[.040,.092,.159*w*s]]);
    m.cord(lapel,.009,[[.106,.096,.081*w*s],[.077,.098,.132*w*s],[.040,.103,.159*w*s]]);
  }
  m.blend = null;
  m.cloth = false;
  m.roughness = .72;
  m.rings(skin, [[.530,.069,.071],[.565,.066,.064,.01],[.628,.053,.057,.018]]);
  m.rings(scarf || tint(shirt,.75),[[.521,.075,.079],[.531,.082,.082],[.566,.076,.076,.008],[.572,.072,.073,.011]]);
  if (!scarf) m.rings(shirt,[[.541,.085,.083,.006],[.568,.081,.079,.009]],28);
  if (scarf) {
    m.rings(scarf,[[.498,.096,.114],[.534,.106,.119],[.552,.099,.107],[.58,.098,.093]],24,
      (p,a,j)=>{p.y+=.012*cos(a*2+j*.62);});
  }
  // Pressed lapels are raised above the curved chest in short strips.
  const vest = tint(coat,.73);
  for (const s of sides) {
    const front = (c, ...v) => m.panel(c, ...(s === 1 ? v : v.reverse()));
    m.cloth = false;
    front(scarf || tint(shirt,.78),[.157,.421,0],[.148,.458,0],[.145,.458,.036*s]);
    front(scarf || tint(shirt,.83),[.148,.458,0],[.090,.551,0],[.087,.551,.052*s],[.145,.458,.036*s]);
    if (!scarf) front(shirt,[.144,.477,.032*s],[.117,.534,.010*s],[.092,.553,.055*s]);
    m.cloth = true;
    front(vest,[.145,.324,0],[.160,.403,0],[.155,.403,.049*s]);
    front(vest,[.160,.403,0],[.166,.428,0],[.154,.458,.034*s],[.145,.458,.066*s],[.155,.403,.049*s]);
    front(vest,[.149,.458,.034*s],[.087,.55,.046*s],[.084,.55,.074*s],[.145,.458,.066*s]);
    front(lapel,[.145,.31,0],[.158,.401,.040*s],[.14,.378,.085*s]);
    front(lapel,[.158,.401,.040*s],[.150,.457,.057*s],[.125,.441,.116*s],[.14,.378,.085*s]);
    front(lapel,[.150,.457,.057*s],[.091,.544,.060*s],[.078,.524,.111*s],[.127,.465,.096*s]);
    m.cord(seam,.0023,[[.145,.31,0],[.158,.401,.040*s],[.150,.457,.057*s],[.091,.544,.060*s]]);
    if (service) {
      m.rings(lapel,[[.515,.019,.018,0,.180*s],[.527,.020,.025,0,.171*s],
        [.545,.020,.025,.008,.149*s],[.554,.017,.015,.012,.119*s]],16);
      m.cloth = false;
      m.roughness = .37;
      m.oval(0x968055,.012,.555,.12*s,.008,.003,.008);
    }
  }
  m.cord(seam,.004,[[.130,.36,-.096],[.109,.366,-.135],[.081,.371,-.161]]);
  m.cord(lapel,.006,[[.130,.368,-.096],[.109,.374,-.135],[.081,.379,-.161]]);
  m.cloth = false;
  m.roughness = .48;
  m.oval(0x423529,.159,.387,0,.003,.007,.007);
  const tie = scarf || (service ? 0x293446 : 0x6f3c2b);
  m.rings(tie,[[.418,.005,.014,.151],[.429,.004,.015,.159],[.458,.005,.013,.149],
    [.481,.005,.010,.136],[.502,.005,.012,.128]],12);
  m.rings(tint(tie,1.13),[[.492,.009,.011,.134],[.513,.012,.017,.125],[.531,.011,.017,.116]]);
}

// Continuous tapered breeches/sleeves with gathered cloth at the hinges.
function clothes(m, limb, style, arm, body) {
  const { upper, lower, sign } = limb;
  const fabric = arm ? style.coat : style.trousers;
  const d = arm ? .30 : .433;
  m.at(upper);
  m.cloth = true;
  m.blend = y => arm && y > -.045
    ? [body, .63*smoothstep(y,-.045,.06)]
    : [lower, 1-smoothstep(y,-d-.076,-d+.076)];
  const folds = arm ? [
    [-.566,.051,.047],[-.559,.052,.049],[-.548,.05,.047],[-.49,.054,.048],
    [-.421,.061,.055],[-.387,.061,.055],[-.366,.067,.061],[-.352,.061,.058],
    [-.329,.071,.061],[-.301,.067,.060],[-.28,.073,.068],[-.26,.064,.060],
    [-.232,.071,.063],[-.169,.072,.065],[-.08,.077,.071],[-.018,.080,.074],
    [.016,.078,.072],[.041,.068,.064],[.055,.052,.051],[.061,.026,.026]] : [
    [-.826,.073,.067],[-.817,.074,.069],[-.793,.067,.067],[-.775,.076,.072],
    [-.746,.068,.065],[-.695,.067,.066],[-.603,.075,.073],[-.53,.076,.073],
    [-.497,.079,.076],[-.473,.073,.073],[-.45,.084,.075],[-.428,.078,.076],
    [-.41,.088,.083],[-.383,.082,.075],[-.344,.087,.082],[-.288,.091,.083],
    [-.194,.098,.087],[-.109,.101,.089],[-.044,.088,.077],[.053,.054,.048]];
  m.rings(fabric, folds, 20, (p, a, j) => {
    const h = p.y + d;
    const weave = .5 * cos(6*a + 2*h) + .28*cos(10*a + h*8);
    const gather = exp(-80*h*h) + (!arm ? exp(-350*(p.y+.776)**2) : 0);
    p.y += .017*gather*sin(2*a+.42*j+sign);
    if (arm) p.y -= .024*smoothstep(p.y,-.018,.058)*(1+.65*sign*sin(a));
    p.x += .005*weave;
    const seam = Math.abs(sin(a)-sign) < .001 ? .17 : 0;
    return 1 + .13*weave + .28*gather*sin(3.2*j+sin(a)) - seam;
  });
  m.at(lower);
  if (arm) {
    m.rings(style.shirt,[[-.28,.035,.034],[-.27,.039,.038],[-.25,.041,.039]]);
    for (let j=0;j<3;j++) m.oval(0x332e2a,-.016,-.25+.016*j,sign*.046,.006,.006,.004,7);
  }
}

function boot(m, limb, leather) {
  const { end } = limb;
  m.at(end);
  m.roughness = .47;
  m.rings(0x201c19,[[-.10,.062,.046,-.019],[-.078,.067,.047,-.018]]);
  m.rings(0x2b2421,[[-.099,.089,.051,.113],[-.088,.147,.054,.064],[-.076,.148,.055,.064]],24);
  m.rings(tint(leather,1.65),[[-.079,.147,.056,.064],[-.073,.148,.056,.065]],24);
  m.rings(leather,[[-.073,.144,.054,.065],[-.047,.143,.055,.065],
    [-.031,.126,.054,.05],[-.019,.099,.052,.028],[.012,.071,.05,.004],[.05,.062,.05],
    [.067,.054,.047],[.078,.047,.044],[.084,.037,.039]],24,
    (p,a,j)=>{if(j<3)p.z*=1+.12*cos(a);});
  m.cord(tint(leather,.57),.0023,[[.144,-.069,-.051],[.143,-.036,-.033],[.142,-.028,0],[.143,-.036,.033],[.144,-.069,.051]]);
  for(let j=0;j<5;j++) {
    const x = [.123,.093,.075,.067,.063][j], y = -.021+j*.015;
    m.cord(0x231e19,.002,[[x-.008,y,-.027],[x+.003,y+.003,0],[x-.008,y+.006,.027]]);
  }
}

function hand(m, limb, glove) {
  // Hand origin is the centre of a vertical handle. Fingers curl from
  // the outside around its front and the opposing thumb hooks inwards.
  const { end, fingers, sign:s } = limb;
  m.at(end);
  m.roughness = .53;
  m.oval(glove,-.043,0,.017*s,.053,.046,.029);
  m.oval(glove,-.009,.001,.028*s,.036,.047,.023);
  // Raised piping and a wrist seam on the back of the leather glove.
  const seam = tint(glove,.57);
  m.cord(seam,.0016,[[-.064,.039,.019*s],[-.064,.026,.038*s],[-.064,0,.044*s],
    [-.064,-.026,.038*s],[-.064,-.039,.019*s]]);
  for (let i=-1;i<=1;i++) {
    const t = Math.abs(i)*.004;
    m.cord(tint(glove,1.32),.0017,[[-.059,i*.011,.044*s,.0008],[-.039,i*.016,(.046-t)*s],
      [-.023,i*.018,(.049-t)*s],[-.005,i*.019,(.051-t)*s],[.014,i*.020,(.046-t)*s,.0005]]);
  }
  for (let i=0;i<4;i++) {
    const y = .030-i*.0205, r = .0107-i*.00045, tip = [.036,.039,.036,.031][i];
    const c = tint(glove,1.03-i*.05);
    m.cord(c,r,[[-.026,y,.035*s],[.014,y,.037*s],[tip-.009,y,.031*s],
      [tip-.005,y,.019*s],[tip-.006,y,.007*s,r*.91],[tip-.011,y,-.006*s],
      [.016,y,-.016*s,r*.91],[.010,y,-.018*s,.005],[.008,y,-.018*s,.001]],10,
      j => [fingers, smoothstep(j,1,4)*(1-i*.066)]);
    m.oval(c,.014,y,.037*s,.012,r,r,8);
  }
  m.blend = null;
  m.cord(tint(glove,1.07),.014,[[-.06,.012,.01*s],[-.039,.025,-.012*s],
    [-.023,.034,-.022*s],[.002,.035,-.025*s],[.016,.030,-.017*s,.010],[.022,.028,-.014*s,.002]],10);
}

export function tailor(name, style, material) {
  const bones = [], m = new Cut();
  function joint(label, x, y, z) {
    const bone = new T.Bone();
    bone.name = name + " · " + label;
    bone.position.set(x,y,z);
    bone.updateMatrixWorld();
    return { bone, id: bones.push(bone)-1, rest: bone.position.clone() };
  }
  const body = joint("coat",0,0,0), pelvis = joint("pelvis",0,0,0);
  const skull = joint("head",.025,.60,0), eyes = joint("eyes",.025,.642,0);
  const b = { body, pelvis, head: skull, eyes };
  function limb(sign, arm) {
    const side = sign === 1 ? "right " : "left ";
    const y = arm ? .487 : 0, z = (arm ? .195 : .095)*sign;
    const upper = joint(side + (arm ? "shoulder" : "hip"),0,y,z);
    const lower = joint(side + (arm ? "elbow" : "knee"),0,y-(arm ? .30 : .433),z);
    const end = joint(side + (arm ? "grip" : "boot"),0,y-(arm ? .651 : .865),z);
    const part = { sign, upper, lower, end };
    clothes(m,part,style,arm,body);
    if (arm) {
      part.fingers = joint(side + "fingers",.027,end.rest.y,z+.027*sign);
      hand(m,part,style.glove);
    }
    else boot(m,part,style.leather);
    return part;
  }
  const arms = sides.map(s => limb(s,true)), legs = sides.map(s => limb(s,false));
  jacket(m,{ ...b, legs },style);
  head(m,b,style);
  const mesh = new T.SkinnedMesh(m.finish(), material);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  // Detached rig so all transforms stay in the figure's metre frame.
  mesh.bindMode = T.DetachedBindMode;
  mesh.bind(new T.Skeleton(bones),new T.Matrix4());
  mesh.boundingSphere = new T.Sphere(new V(0,.85,0),1.42);
  return { ...b, mesh, arms, legs, bones };
}
