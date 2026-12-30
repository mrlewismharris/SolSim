import * as T from "three";
import { regolith } from "./lunar-regolith.js";
import { rover } from "./griffin-rovers.js";
import { group, tube, box } from "./falcon.js";
import { events as e } from "./griffin-events.mjs";

const smooth = T.MathUtils.smoothstep,
  pi = Math.PI;
const silver = 0xc6c9cb,
  foil = 0xc7913a;
const point = (...p) => new T.Vector3(...p);

// Wheel travel, deployed height and actuator timing are all functions of
// mission time. Scrubbing backwards leaves no residual tracks or cable state.
export function surfaceState(t) {
  const ramp = (a, b) => smooth(t, a, b);
  const fall = ramp(e.flip + 4, e.wheels);
  const drop = ramp(e.cube, e.free - 2);
  const pull = ramp(e.pull, e.pull + 40);
  const flipZ =
    1.46 * ramp(e.flip, e.flip + 4) +
    1.81 * fall +
    1.5 * ramp(e.wheels, e.wheels + 15) +
    7 * ramp(e.drive, e.drive + 90) +
    12 * ramp(e.lidar, e.lidar + 180) +
    6 * ramp(e.metal, e.metal + 90) +
    9 * ramp(e.dust, e.dust + 120);
  const cubeX =
    1.59 +
    2.4 * ramp(e.beacon, e.beacon + 90) +
    0.23 * pull +
    4 * ramp(e.survey, e.survey + 180);
  const tilt = 0.78 * Math.sin(pi * fall);
  // Keep rear tyres on the deck until they clear the edge. The front
  // axle then rotates down as the restraints pay out.
  const clearance = smooth(flipZ - 0.75 * Math.cos(tilt), 1.53, 1.98);
  const height = T.MathUtils.lerp(
    2.087 - 0.75 * Math.sin(tilt),
    2.087 * (1 - fall),
    clearance,
  );
  const flip = point(0, height, flipZ);
  const cube = point(cubeX, 1.42 * (1 - drop), 0);
  const focus = point(0, 1.6, 0);
  let range = 12,
    subject = null;
  for (const [start, end, pos, dist, h] of [
    [e.release, e.cube - 30, flip, 6.4, 0.91],
    [e.cube, e.lidar - 30, cube, 1.8, 0.15],
    [e.lidar, e.pull - 30, flip, 6.4, 0.91],
    [e.pull, e.metal - 30, cube, 1.55, 0.15],
    [e.metal, e.survey - 30, flip, 6.4, 0.91],
    [e.survey, e.dust - 30, cube, 1.7, 0.15],
    [e.dust, e.relay - 30, flip, 6.4, 0.91],
  ]) {
    const f = ramp(start - 25, start) * (1 - ramp(end, end + 20));
    if (f > 0) {
      if (t >= start) subject = pos === flip ? "FLIP" : "CubeRover";
      focus.lerp(pos.clone().add(point(0, h, 0)), f);
      range = T.MathUtils.lerp(12, dist, f);
    }
  }
  return { subject, flip, cube, tilt, fall, drop, pull, focus, range };
}

// Soft contact darkening under hardware supplements the long, nearly
// horizontal polar shadows, including when the sun is behind the lander.
function surfaceMarks(ground, flip, cube) {
  function decal(paint) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    paint(canvas.getContext("2d"));
    const map = new T.CanvasTexture(canvas);
    map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    return new T.MeshBasicMaterial({
      color: 0x131115,
      map,
      transparent: true,
      depthWrite: false,
      // Pull the marks forward by depth units only. A slope bias can
      // put the tracks in front of tyres at grazing camera angles.
      polygonOffset: true,
      polygonOffsetUnits: -2,
    });
  }
  const shade = decal((c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#ffffffcb");
    g.addColorStop(0.55, "#ffffff66");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  function patch(parent, x, z, w, d, mat) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, d), mat);
    mesh.rotation.x = -pi / 2;
    mesh.position.set(x, 0.0002, z);
    parent.add(mesh);
    return mesh;
  }
  const base = group(ground);
  patch(base, 0, 0, 4.4, 4.4, shade);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) patch(base, 1.57 * x, 1.57 * z, 0.76, 0.76, shade);
  function marks(craft, start) {
    const { radius, track, wheels } = craft;
    const ao = group(ground);
    const trail = group(ground);
    const print = decal((c) => {
      c.fillStyle = "#ffffff35";
      c.fillRect(6, 0, 116, 128);
      c.strokeStyle = "#ffffff70";
      c.lineWidth = 9;
      for (let y = 15; y < 128; y += 32) {
        c.beginPath();
        c.moveTo(6, y - 5);
        c.lineTo(64, y + 4);
        c.lineTo(122, y - 5);
        c.stroke();
      }
    });
    for (const s of [-1, 1])
      patch(trail, s * track, 0, 0.84 * radius, 1, print);
    patch(ao, 0, 0, 3 * track, 3 * track, shade);
    for (const { position: p } of wheels)
      patch(ao, p.x, p.z, radius * 1.55, radius * 1.72, shade);
    if (craft === cube) ao.rotation.y = trail.rotation.y = pi / 2;
    return (pos) => {
      ao.visible = pos.y < 0.001;
      ao.position.set(pos.x, 0, pos.z);
      const travel = (craft === cube ? pos.x : pos.z) - start;
      const distance = travel > 0 ? travel + wheels[1].position.z : 0;
      trail.visible = distance > 0;
      if (!trail.visible) return;
      trail.scale.z = distance;
      print.map.repeat.y =
        distance / ((8 * pi * radius) / (craft === cube ? 18 : 40));
      const middle = start + distance / 2;
      if (craft === cube) trail.position.x = middle;
      else trail.position.z = middle;
    };
  }
  const flipMarks = marks(flip, 3.27),
    cubeMarks = marks(cube, 1.59);
  return (f, c, altitude) => {
    base.visible = altitude < 0.0005;
    flipMarks(f);
    cubeMarks(c);
  };
}

export function rovers(lander, materials) {
  const flip = rover(lander, materials, false),
    cube = rover(lander, materials, true);
  cube.root.rotation.y = pi / 2;
  const ground = group(lander);
  let heightAt;
  regolith(ground, {
    seed: 417,
    clearRadius: 2.3,
    relief: 1,
    roverRoutes: true,
    onTerrain: lookup => heightAt = lookup,
  });
  const marks = surfaceMarks(ground, flip, cube);
  const cables = [],
    tethers = [];
  for (const s of [-1, 1]) {
    tethers.push(box(lander, 0, 0, 0, 0.045, 1, 0.009, foil));
    cables.push(tube(lander, 0, 1, 0.004, silver, 0.004, 1.59, s * 0.113));
  }
  const dust = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(new Float32Array(2400), 3),
    ),
    new T.PointsMaterial({
      color: 0xbcb3a5,
      size: 0.05,
      transparent: true,
      depthWrite: false,
    }),
  );
  dust.frustumCulled = false;
  ground.add(dust);
  return ({ t, altitude, surface }) => {
    const { flip: f, cube: c, fall, drop, pull } = surface;
    flip.root.position.copy(f);
    // Illustrative rear-wheel restraint geometry based on FLIP egress tests.
    flip.chassis.rotation.x = surface.tilt;
    for (const [i, tether] of tethers.entries()) {
      tether.visible = t >= e.flip && t < e.wheels;
      const start = point((i ? 1 : -1) * (flip.track + 0.156), 2.113, 1.354);
      const end = point(start.x, 0, -0.75)
        .applyQuaternion(flip.chassis.quaternion)
        .add(f)
        .add(flip.chassis.position);
      tether.position.copy(start).lerp(end, 0.5);
      tether.scale.y = start.distanceTo(end);
      tether.quaternion.setFromUnitVectors(
        point(0, 1, 0),
        end.sub(start).normalize(),
      );
    }
    flip.mast.rotation.y =
      1.2 *
      Math.sin((t - e.lidar) * 0.18) *
      (smooth(t, e.lidar, e.lidar + 3) -
        smooth(t, e.lidar + 175, e.lidar + 180));
    flip.mast.rotation.x =
      0.64 *
      (smooth(t, e.metal, e.metal + 10) -
        smooth(t, e.metal + 80, e.metal + 90));
    cube.root.position.copy(c);
    for (const wheel of flip.wheels)
      wheel.rotation.x = (f.z + 0.94 * fall) / flip.radius;
    for (const wheel of cube.wheels) {
      const rear = wheel.position.z < 0;
      wheel.rotation.x =
        (c.x - 1.59 + pull * (rear ? 0.45 - 0.34 * pull : 0.45)) / cube.radius;
    }
    for (const cable of cables) {
      cable.visible = t >= e.cube && t < e.free;
      cable.scale.y = 0.058 + drop * 1.42;
      cable.position.y = 1.71 - cable.scale.y / 2;
    }
    ground.visible = t >= e.vertical;
    ground.position.y = -altitude * 1000;
    if (ground.visible) marks(f, c, altitude);
    dust.visible = t > e.vertical && t < e.touch + 2;
    if (dust.visible) {
      dust.material.opacity =
        0.55 *
        (smooth(t, e.vertical, e.touch - 4) - smooth(t, e.touch, e.touch + 2));
      const p = dust.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = ((t - e.vertical) * 0.86 + i * 0.618) % 1,
          r = 1 + u * (5 + (i % 7)),
          x = r * Math.sin(i * 32),
          z = r * Math.cos(i * 32);
        const lift = u * (1 - u) * (1 + (i % 3));
        p.setXYZ(i, x, heightAt(x, z) + dust.material.size / 2 + lift, z);
      }
      p.needsUpdate = true;
    }
    if (surface.subject === "FLIP") return flip.chassis;
    if (surface.subject === "CubeRover") return cube.root;
    return lander;
  };
}
