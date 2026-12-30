import * as T from "three";
import { group, part, texture, v } from "./griffin-hardware.js";

// A Soviet round percale canopy, using the D-1-5U as a reference.
// https://aviatus.ru/parachuting/parachutes/d-1-5u/specification/ fig. 7
// No source identifies the equipment carried by the actual search party.
const { PI, cos, sin, sqrt } = Math;
const { lerp, smoothstep: smooth } = T.MathUtils;
const cords = 28, length = 8.87, steps = 6, columns = cords * steps, rings = 25;
const stride = columns + 1;
const cordSteps = 24;
const up = v(0, 1, 0);

let fabric;
function percale() {
  if (fabric) return fabric;
  // Seven tapes per quadrant. Narrow twin stitch rows, five panels,
  // reinforced binding, packing number and cloth grain in one draw.
  const map = typeof document === "undefined" ? null : texture(1120, 1024, ctx => {
    const rect = (color, x, y, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    rect("#fffbed", 0, 0, 1120, 1024);
    for (let x = 0; x < 1120; x++) {
      const grain = .05 + .021 * sin(x * .911) + .025 * cos(x * .485);
      rect("rgba(117,94,59," + grain + ")", x, 0, 1, 1024);
    }
    for (let i = 0; i <= 5; i++) {
      const y = Math.round(1024 * i / 5), w = i === 0 || i === 5 ? 12 : 3;
      rect("#b9ad94", 0, y - w, 1120, 2 * w);
      rect("#e4d8bd", 0, y - w + 1, 1120, 2 * w - 2);
      for (let x = 0; x < 1120; x += 6) rect("#9c8d6e", x, y - w + 1, 3, 1);
    }
    for (let i = 0; i <= 7; i++) {
      const x = 160 * i;
      rect("#bfaf8b", x - 5, 0, 10, 1024);
      rect("#e3d8bf", x - 3, 0, 6, 1024);
      for (let y = 1; y < 1024; y += 6) {
        rect("#776f60", x - 3, y, 1, 3);
        rect("#776f60", x + 2, y, 1, 3);
      }
      rect("#b6a580", x - 9, 986, 18, 38);
    }
    ctx.fillStyle = "#57584e";
    ctx.font = "bold 25px monospace";
    ctx.fillText("Д-1", 55, 977);
  });
  if (map) map.wrapS = T.RepeatWrapping;
  return fabric = new T.MeshStandardMaterial({
    map, color: 0xf5f0e6, side: T.DoubleSide, vertexColors: true, roughness: .94,
    emissive: 0x292720,
  });
}

function dome(parent, seed) {
  const geo = new T.BufferGeometry(), faces = [], uv = [], colors = [], sheet = [];
  for (let j = 0; j <= rings; j++) {
    const u = j / rings;
    const b = lerp(.05975, 1.50, u), r = 3.60 * sin(b);
    for (let i = 0; i <= columns; i++) {
      const cell = i % steps, sector = Math.floor(i / steps);
      const a = 2 * PI * (i % columns) / columns;
      const ca = cos(a), sa = -sin(a), puff = sin(PI * cell / steps) ** 2;
      const seam = cell === 0 ? .87 : .999;
      const pocket = j === rings - 1 && sector > 1 && sector < 27;
      // The three steering slots sit between lines 27–28, 28–1, 1–2.
      const slit = sector === 0 || sector >= 26;
      const slot = slit && j >= 12 && j < 22 && cell >= 2 && cell < 4;
      const edge = slit && j >= 12 && j <= 22 && (cell === 2 || cell === 4);
      const value = (edge ? .62 : seam) * (.964 + .034 * cos(5 * a + seed));
      colors.push(value, value, value * .965);
      uv.push(i * 4 / columns, 1 - u);
      if (i < columns && j < rings && !slot) {
        const k = j * stride + i;
        faces.push(k, k + stride, k + 1, k + 1, k + stride, k + stride + 1);
      }
      const bulge = u * puff * (.151 + (pocket ? .05 : 0));
      // Body coordinates for each fold at rest. Keep the apex downwind,
      // spreading the skirt first, then letting the crown settle over it.
      const crease = 28 * a + seed + 2.7 * u + .62 * sin(20 * u + 4 * a);
      const fold = sin(crease) * .5 + .5;
      const rip = sin(32 * u + 6 * a + seed);
      sheet.push({
        ca, sa, u, i, r: r + bulge * sin(b),
        h: 3.60 * (cos(b) - cos(1.50)) + bulge * cos(b),
        x: 11.64 - 4.42 * u + u * (.59 * ca + .15 * sin(9 * a) + .22 * rip),
        y: .027 + (.056 + .365 * fold * fold + .064 * rip) * (.79 + .21 * ca) * (.2 + .8 * sqrt(u))
          + .074 * (1 - u) + .051 * sin(PI * u) ** 2,
        z: u * (1.92 * sa + .135 * cos(16 * a) + .13 * rip) + .16 * sin(7 * u + seed),
        flutter: 3 * a + seed - 8 * u,
      });
    }
  }
  geo.setIndex(faces);
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const cloth = part(parent, geo, percale());
  cloth.name = "Vented percale canopy";
  cloth.frustumCulled = false;
  cloth.castShadow = cloth.receiveShadow = true;
  const position = dynamic(geo, sheet.length);
  return { sheet, geo, position };
}

function dynamic(geo, count) {
  const data = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", data);
  return data;
}

function suspension(parent) {
  const geo = new T.BufferGeometry(), color = [], indices = [];
  for (let i = 0; i < cords; i++) {
    // Line 14 identifies the middle during packing. The two green
    // lines bracket the centre of the steering openings.
    const dye = new T.Color(i === 13 ? 0xa64632 : i === 0 || i === 27 ? 0x426342 : 0xa4977a);
    for (let j = 0; j <= cordSteps; j++) {
      const k = color.length / 3;
      if (j) indices.push(k - 1, k);
      const mark = j === cordSteps - 1 ? .42 : 1;
      color.push(dye.r * mark, dye.g * mark, dye.b * mark);
    }
  }
  geo.setIndex(indices);
  geo.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  const points = dynamic(geo, color.length / 3);
  const lines = new T.LineSegments(geo, new T.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: .6, depthWrite: false,
  }));
  lines.name = "28 suspension cords";
  lines.frustumCulled = false;
  parent.add(lines);
  return points;
}

function risers(parent) {
  const webbing = new T.MeshStandardMaterial({ color: 0x686144, roughness: .92 });
  const metal = new T.MeshStandardMaterial({ color: 0xa19270, metalness: .56, roughness: .37 });
  const strap = new T.BoxGeometry(.041, 1, .009);
  const buckle = new T.TorusGeometry(.025, .005, 5, 12);
  return Array.from({ length: 4 }, (_, i) => {
    const tape = part(parent, strap, webbing), ring = part(parent, buckle, metal);
    tape.name = "Riser " + (i + 1);
    ring.name = "Connector " + (i + 1);
    const start = v(), end = ring.position, axis = v();
    function update(shoulder, age, tilt) {
      const side = i < 2 ? -1 : 1, fore = i % 2 ? -1 : 1;
      const since = age - (i < 2 ? 2.3 : 3.15);
      const release = smooth(since, 0, .67);
      const fall = Math.min(1, Math.max(0, since / .5) ** 2);
      tilt = lerp(tilt, PI / 2, release);
      start.set(.52 + .08 * fore, .028, side * .24).lerp(shoulder, 1 - release);
      start.y = lerp(.028, shoulder.y, 1 - fall);
      end.copy(start);
      end.x += .093 * fore * (1 - release) + .49 * sin(tilt);
      end.y += .49 * cos(tilt);
      end.z += side * .11 + .069 * fore * release;
      tape.position.lerpVectors(start, end, .5);
      axis.subVectors(end, start);
      tape.scale.y = axis.length();
      tape.quaternion.setFromUnitVectors(up, axis.normalize());
      ring.quaternion.copy(tape.quaternion);
      ring.rotateY(PI / 3 * side);
    }
    return { update, end };
  });
}

export function createRescueChute(parent, index) {
  const root = group(parent), seed = 2.39 * index;
  root.name = "Rescue parachute " + (index + 1);
  const { sheet, geo, position } = dome(root, seed);
  const lines = suspension(root), straps = risers(root);
  const p = v(), delta = v(), mid = v();
  const sag = Array.from({ length: cordSteps + 1 }, () => v());
  // Solve each cord's arc length after clipping it to the snow.
  // The excess length first goes into vertical sag and then loose bends.
  function hang(i, a, b, clock) {
    const ground = 1 - smooth(b.y, .1, 3);
    const breeze = .023 * sin(clock + .65 * i) * (1 - ground);
    for (let j = 0; j <= cordSteps; j++) {
      const u = j / cordSteps, arc = 4 * u * (1 - u);
      sag[j].set(.24 * arc, -arc,
        arc * (breeze + (.032 + .22 * ground) * sin(21 * u + i)));
    }
    const k = i * (cordSteps + 1);
    function curve(scale, write) {
      let x = a.x, y = a.y, z = a.z, total = 0;
      if (write) lines.setXYZ(k, x, y, z);
      for (let j = 1; j <= cordSteps; j++) {
        const u = j / cordSteps;
        const nx = lerp(a.x, b.x, u) + scale * sag[j].x;
        const ny = Math.max(.015, lerp(a.y, b.y, u) + scale * sag[j].y);
        const nz = lerp(a.z, b.z, u) + scale * sag[j].z;
        if (write) lines.setXYZ(k + j, nx, ny, nz);
        else total += sqrt((nx - x) ** 2 + (ny - y) ** 2 + (nz - z) ** 2);
        x = nx;
        y = ny;
        z = nz;
      }
      return total;
    }
    let lo = 0, hi = 6;
    if (a.distanceTo(b) < length - .0001) {
      for (let j = 0; j < 11; j++) {
        const scale = (lo + hi) / 2;
        if (curve(scale, false) > length) hi = scale;
        else lo = scale;
      }
    }
    curve(lo, true);
  }
  // Each quadrant feeds a separate buckle. Line 1 faces aft in the +X
  // breeze. Two risers share each shoulder of the harness.
  const anchors = [straps[0], straps[1], straps[3], straps[2]];
  const riser = i => anchors[Math.floor((i % columns) / (steps * 7))].end;
  function update({ t, age, left, right }) {
    const clock = 2.1 * t + seed;
    const bend = smooth(age, 0, 3.6);
    const lateral = .035 * sin(clock * .47) + .019 * cos(clock * .72);
    const tilt = lerp(.033 + .029 * sin(clock * .33), 1.25, bend);
    straps.forEach((s, i) => s.update(i < 2 ? left : right, age, tilt));
    mid.lerpVectors(left, right, .5).multiplyScalar(1 - smooth(age, .1, 1.6));
    const skew = sin(tilt), rise = cos(tilt);
    const drift = mid.x + 8.41 * skew;
    const altitude = mid.y + 8.7 * rise;
    const cross = mid.z + 8.5 * lateral;
    const pressure = 1 + .012 * sin(1.3 * clock) + .006 * cos(2.72 * clock);
    const slack = smooth(age, 0, 1.76);
    const lift = .022 + .008 * sin(clock);
    for (let k = 0; k < sheet.length; k++) {
      const q = sheet[k];
      const ripple = sin(clock * 2.2 + q.flutter);
      const down = smooth(age, .23 + .93 * (1 - q.u), 3.75 - .54 * q.ca + .72 * (1 - q.u));
      const r = q.r * pressure * (1 + q.u * ripple * (.006 + .09 * slack));
      const x = r * q.ca, z = r * q.sa;
      const h = q.h + q.u * (.034 * ripple - lateral * z);
      p.set(drift + x * rise + h * skew, altitude + h * rise - x * skew, cross + z);
      // Tension holds the skirt at line length. Once unloaded, preserve
      // the upper bound as adjacent folds descend at different rates.
      const join = riser(q.i);
      if (q.u > .7) {
        delta.subVectors(p, join);
        const excess = delta.length() - length;
        p.addScaledVector(delta.normalize(), -excess * smooth(q.u, .7, 1) * (1 - slack));
      }
      p.x = lerp(p.x, q.x, down);
      p.y = Math.max(.026, lerp(p.y, q.y + lift * ripple, down));
      p.z = lerp(p.z, q.z, down);
      if (q.u === 1) {
        delta.subVectors(p, join);
        if (delta.lengthSq() > length ** 2) p.copy(join).add(delta.setLength(length));
      }
      position.setXYZ(k, p.x, p.y, p.z);
    }
    position.needsUpdate = true;
    geo.computeVertexNormals();
    for (let i = 0; i < cords; i++) {
      p.fromBufferAttribute(position, rings * stride + i * steps);
      hang(i, riser(i * steps), p, clock);
    }
    lines.needsUpdate = true;
  }
  return { root, update };
}
