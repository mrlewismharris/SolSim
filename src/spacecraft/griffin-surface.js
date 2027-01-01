import * as T from "three";
import { regolith } from "./lunar-regolith.js";
import { rover } from "./griffin-rovers.js";
import { group, tube, box } from "./falcon.js";
import { events as e, driveDurations } from "./griffin-events.mjs";
import { flipRoute, cubeRoute, roverClearance } from "./griffin-traverses.mjs";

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
  const pull = ramp(e.pull, e.pull + driveDurations.pull);
  const flipDrive = flipRoute.at(t), cubeDrive = cubeRoute.at(t);
  const egress = 1.46 * ramp(e.flip, e.flip + 4) + 1.81 * fall;
  const tilt = 0.78 * Math.sin(pi * fall);
  // Keep rear tyres on the deck until they clear the edge. The front
  // axle then rotates down as the restraints pay out.
  const clearance = smooth(egress - 0.75 * Math.cos(tilt), 1.53, 1.98);
  const height = T.MathUtils.lerp(
    2.087 - 0.75 * Math.sin(tilt),
    2.087 * (1 - fall),
    clearance,
  );
  const flip = point(flipDrive.x, height, t < e.wheels ? egress : flipDrive.z);
  const cube = point(cubeDrive.x, 1.42 * (1 - drop), cubeDrive.z);
  const focus = point(0, 1.6, 0);
  let range = 12, driveView = 0, azimuth = 0,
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
      // The low Sun backlights the deployment view. Move to the lit
      // side for each drive and clear Griffin's legs near the first turn.
      const large = pos === flip;
      const first = large ? e.drive : e.beacon;
      driveView = f * ramp(first - 30, first - 5);
      azimuth = driveView * (large ? 153 : -92 - 42 * smooth(pos.x, 2.6, 4.1));
    }
  }
  return { subject, flip, cube, flipDrive, cubeDrive, tilt, fall, drop, pull, focus, range, driveView, azimuth };
}

// FLIP steers its front and rear axles into the same turn. CubeRover
// skid-steers on fixed axles. Integrate each hub's rolling distance once
// and build the four tyre prints in the lander's frame, one strip per hub.
function wheelPaths(ground, craft, route, print, skid) {
  const { radius, wheels } = craft;
  const { samples, step } = route;
  const vertices = [], uvs = [], indices = [];
  const rolls = wheels.map(() => new Float64Array(samples.length));
  const stride = 2 * wheels.length;
  const repeat = 8 * pi * radius / (skid ? 18 : 40);
  const steer = ({ x, z }, k) => skid ? 0 : Math.atan2(z * k, 1 - x * k);
  for (const [i, p] of samples.entries()) {
    const turn = i ? p.yaw - samples[i - 1].yaw : 0;
    const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
    for (const [j, wheel] of wheels.entries()) {
      const { x, z } = wheel.position;
      const roll = rolls[j];
      if (i) roll[i] = roll[i - 1] + Math.hypot(step - x * turn, skid ? 0 : z * turn);
      const angle = p.yaw + steer(wheel.position, p.curvature);
      const a = vertices.length / 3;
      for (const s of [-1, 1]) {
        const offset = s * radius * .42;
        vertices.push(p.x + x * cos + z * sin + offset * Math.cos(angle), .0002,
          p.z + z * cos - x * sin - offset * Math.sin(angle));
        uvs.push((s + 1) / 2, roll[i] / repeat);
      }
      if (i) indices.push(a - stride, a, a - stride + 1, a, a + 1, a - stride + 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  const trail = new T.Mesh(geometry, print);
  trail.name = craft.root.name + " tracks";
  ground.add(trail);
  return (drive, egress, pull) => {
    const i = Math.floor(drive.index);
    geometry.setDrawRange(0, i * wheels.length * 6);
    trail.visible = i > 0;
    for (const [j, wheel] of wheels.entries()) {
      const d = rolls[j];
      const travel = T.MathUtils.lerp(d[i], d[i + 1] ?? d[i], drive.index - i);
      // The drawbar test drives the front pair faster than the rear pair.
      const slip = pull * (wheel.position.z < 0 ? .45 - .34 * pull : .45);
      wheel.rotation.set((egress + travel + slip) / radius, steer(wheel.position, drive.curvature), 0, "YXZ");
    }
  };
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
  function marks(craft, route) {
    const { radius, track, wheels } = craft;
    const ao = group(ground);
    const print = decal((c) => {
      c.fillStyle = "#ffffff22";
      c.fillRect(6, 0, 116, 128);
      c.strokeStyle = "#ffffff58";
      c.lineWidth = 9;
      for (let y = 15; y < 128; y += 32) {
        c.beginPath();
        c.moveTo(6, y - 5);
        c.lineTo(64, y + 4);
        c.lineTo(122, y - 5);
        c.stroke();
      }
    });
    const roll = wheelPaths(ground, craft, route, print, craft === cube);
    patch(ao, 0, 0, 3 * track, 3 * track, shade);
    for (const { position: p } of wheels)
      patch(ao, p.x, p.z, radius * 1.55, radius * 1.72, shade);
    return (pos, drive, egress, pull) => {
      roll(drive, egress, pull);
      craft.root.position.copy(pos);
      craft.root.rotation.y = ao.rotation.y = drive.yaw;
      ao.visible = pos.y < 0.001;
      ao.position.set(pos.x, 0, pos.z);
    };
  }
  const flipMarks = marks(flip, flipRoute),
    cubeMarks = marks(cube, cubeRoute);
  return ({ flip, cube, flipDrive, cubeDrive, fall, pull }, altitude) => {
    base.visible = altitude < 0.0005;
    flipMarks(flip, flipDrive, Math.min(flip.z, flipRoute.samples[0].z) + .94 * fall, 0);
    cubeMarks(cube, cubeDrive, 0, pull);
  };
}

export function rovers(lander, materials) {
  const flip = rover(lander, materials, false),
    cube = rover(lander, materials, true);
  flip.root.name = "FLIP";
  cube.root.name = "CubeRover";
  const ground = group(lander);
  let heightAt, soil;
  const rocks = regolith(ground, {
    seed: 417,
    clearRadius: 2.3,
    relief: 1,
    roverRoutes: roverClearance,
    onTerrain(lookup, floor, mesh) {
      heightAt = lookup;
      soil = mesh;
    },
  });
  // Blend the landing site over the global Moon before drawing the
  // contact shadows, exhaust and dust. All rock batches share one finish.
  const stone = rocks.children[0].material;
  stone.transparent = true;
  for (const batch of rocks.children) batch.renderOrder = -1;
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
  return ({ t, altitude, surface, siteOffset }) => {
    const { flip: f, drop } = surface;
    marks(surface, altitude);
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
    for (const cable of cables) {
      cable.visible = t >= e.cube && t < e.free;
      cable.scale.y = 0.058 + drop * 1.42;
      cable.position.y = 1.71 - cable.scale.y / 2;
    }
    ground.visible = t >= e.divert;
    soil.material.opacity = stone.opacity = smooth(t, e.divert, e.vertical - 10);
    ground.quaternion.identity();
    ground.position.set(0, -altitude * 1000, 0);
    if (ground.visible && t < e.vertical) {
      // The site is in the lander hierarchy. Cancel its pitch and move
      // the ground past the feet until the remaining downrange is zero.
      ground.quaternion.copy(lander.quaternion).invert();
      ground.position.x = siteOffset;
      ground.position.y -= surface.focus.y;
      ground.position.sub(lander.position).applyQuaternion(ground.quaternion);
    }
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
