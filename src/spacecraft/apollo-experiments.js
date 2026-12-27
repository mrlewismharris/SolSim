import * as T from "three";
import { events as e } from "./apollo-events.mjs";
import { apolloPart } from "./apollo-inspection.js";
import { bake, group, part, plate, rod, texture, v, wire } from "./griffin-hardware.js";

const { smoothstep: smooth, degToRad: rad } = T.MathUtils;
const finish = (color, metalness = 0.22, roughness = 0.56) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const white = finish(0xe9e7da);
const alloy = finish(0xbac1c6, 0.53, 0.39);
const dark = finish(0x292b31);
const copper = finish(0xad5728, 0.58, 0.34);

// Site yaw rotates local +Z (TV lens, illuminated foil, tilt toward Earth)
// around the vertical. Flag cloth, foil width and solar array spans run along X.
export function createExperiments(surface, finishes, sites) {
  function mount({ x, y, z, yaw }, key) {
    const base = group(surface, x, y, z);
    base.rotation.y = yaw;
    base.name = key;
    apolloPart(base, key);
    base.visible = false;
    return base;
  }
  const update = [
    flagAssembly(mount(sites.flag, "flag"), finishes.flag),
    collector(mount(sites.foil, "solarWind")),
    seismometer(mount(sites.seismic, "seismometer")),
    reflector(mount(sites.laser, "reflector")),
    camera(mount(sites.tv, "lunarTV")),
  ];
  return (t) => {
    for (const pose of update) pose(t);
  };
}

// NASA Apollo 11 Photogrammetry §4.4: 18 cm of the 2.35 m staff
// penetrated the soil. The jammed crossbar reached only 1.18 m.
function flagAssembly(base, cloth) {
  const staff = group(base);
  staff.rotation.order = "YXZ";
  // Aldrin reported the flag falling during ascent. Reconstruct the fall
  // away from Eagle, without assigning the flag a continuous wave.
  const away = Math.atan2(base.position.x, base.position.z) - base.rotation.y;
  rod(staff, v(0, -0.18, 0), v(0, 2.17, 0), 0.013, alloy);
  for (const [bottom, top] of [
    [0.045, 0.055],
    [0.115, 0.125],
    [0.66, 0.95],
    [1.07, 1.34],
  ])
    rod(staff, v(0, bottom, 0), v(0, top, 0), 0.016, dark);
  rod(staff, v(0, 2.16, -0.022), v(0, 2.16, 0.022), 0.018, alloy);
  bake(staff);
  const arm = group(staff, 0, 2.16, 0);
  rod(arm, v(), v(1.18, 0, 0), 0.009, alloy);
  const fabric = new T.PlaneGeometry(1, 1, 52, 16);
  const { position, uv } = fabric.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      down = 1 - uv.getY(i);
    // Fixed packing creases deepen away from the hem and tied edge.
    const loose = smooth(u, 0, 0.14) * smooth(down, 0, 0.26);
    const folds = 0.073 * Math.sin(18 * u + 2.2 * down) + 0.023 * Math.sin(39 * u - 4 * down);
    const sag = 0.044 * Math.sin(7 * u - down) + 0.015 * Math.cos(23 * u);
    position.setXYZ(i, 0.014 + 1.166 * u, -0.006 - 0.814 * down + loose * sag, loose * folds);
  }
  fabric.computeVertexNormals();
  part(arm, fabric, cloth);
  bake(arm);
  return (t) => {
    const dt = t - e.flag;
    base.visible = dt >= -15;
    // Seat the staff and let the crossbar settle. No wind-driven motion.
    const planted = smooth(dt, -7, 0);
    const fall = smooth(t - e.ascent, 0.35, 2.1);
    staff.position.y = 0.18 * (1 - planted) + 0.02 * fall;
    staff.rotation.y = away * fall;
    staff.rotation.z = rad(2 + 29 * (1 - smooth(dt, -15, -6))) * (1 - fall);
    staff.rotation.x = fall * rad(86);
    // Turn the crossbar about the pole so both hoist corners stay attached.
    arm.rotation.y =
      -0.64 * (1 - smooth(dt, -14, -4)) +
      0.09 * Math.sin(4 * dt) * smooth(dt, -5, -3) * (1 - smooth(dt, -3, 2));
  };
}

function collector(base) {
  const staff = group(base);
  // Five telescoping tubes and the lower catch. The pole stayed on the Moon.
  for (let i = 0; i < 5; i++) {
    const y = 0.3 * i;
    rod(staff, v(0, y - 0.07, 0), v(0, y + 0.3, 0), 0.02 - i * 0.002, alloy);
    rod(staff, v(0, y + 0.27, 0), v(0, y + 0.29, 0), 0.022 - i * 0.002, dark);
  }
  rod(staff, v(0, 0.15, 0), v(0.04, 0.15, 0), 0.007, alloy);
  bake(staff);
  const assembly = group(staff, 0, 1.47, 0);
  rod(assembly, v(), v(0.349, 0, 0), 0.01, alloy);
  bake(assembly);
  const foil = finish(0xe0dfd5, 0.38, 0.44);
  foil.side = T.DoubleSide;
  const sheet = new T.PlaneGeometry(0.3, 1.3, 8, 36).translate(0.18, -0.65, 0);
  const { position, uv } = sheet.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      h = uv.getY(i);
    position.setZ(i, 0.007 * Math.sin(Math.PI * h) * Math.sin(16 * u + 3 * Math.cos(35 * h)));
  }
  sheet.computeVertexNormals();
  const film = part(assembly, sheet, foil);
  film.castShadow = film.receiveShadow = true;
  const reel = group(assembly);
  rod(reel, v(0.018, 0, 0), v(0.345, 0, 0), 0.016, dark);
  rod(reel, v(0.025, 0, 0), v(0.336, 0, 0), 0.018, alloy);
  bake(reel);
  return (t) => {
    base.visible = t >= e.wind - 15;
    staff.rotation.z = rad(3 + 23 * (1 - smooth(t - e.wind, -15, -9)));
    staff.position.y = 0.07 * (1 - smooth(t - e.wind, -10, -7));
    const exposed = smooth(t - e.wind, -8, 0) * (1 - smooth(t - e.windEnd, -14, -3));
    film.visible = exposed > 0;
    film.scale.y = Math.max(0.001, exposed);
    film.scale.z = Math.max(0.001, smooth(exposed, 0, 0.35));
    reel.position.y = -Math.max(0.03, 1.3 * exposed);
    const lift = smooth(t - e.windEnd, -3, 0);
    assembly.position.set(0.08 * lift, 1.47 - 0.32 * lift, -0.33 * lift);
    assembly.visible = t < e.windEnd;
  };
}

// Map only the exposed face of a solid panel. Edges and back sample
// the plain corner of the same mipmapped image, without decal planes.
function panel(parent, x, width, height, depth, material) {
  const box = plate(parent, x, 0, 0, width, height, depth, material);
  const { normal, uv } = box.geometry.attributes;
  for (let i = 0; i < uv.count; i++) if (normal.getZ(i) < 0.5) uv.setXY(i, 0, 0);
}

function seismometer(base) {
  const body = group(base);
  plate(body, 0, 0.088, 0, 0.51, 0.135, 0.45, white);
  plate(body, 0, 0.16, 0, 0.52, 0.02, 0.46, copper);
  plate(body, 0, 0.176, 0, 0.504, 0.013, 0.454, alloy);
  rod(body, v(0, 0.18, 0), v(0, 0.47, 0), 0.115, copper, 0.115, 32);
  rod(body, v(0, 0.466, 0), v(0, 0.48, 0), 0.119, dark, 0.119, 32);
  for (const s of [-1, 1]) {
    for (const z of [-0.19, 0.19])
      rod(body, v(s * 0.22, -0.012, z), v(s * 0.22, 0.03, z), 0.026, dark);
    rod(body, v(s * 0.177, 0.179, 0.13), v(s * 0.177, 0.27, 0.13), 0.038, copper);
  }
  for (let i = 0; i < 3; i++) {
    const a = (2 * Math.PI * i) / 3;
    rod(body, v(0, 0.49, 0), v(0.115 * Math.cos(a), 0.478, 0.115 * Math.sin(a)), 0.007, alloy);
  }
  rod(body, v(0, 0.48, 0), v(0, 0.56, 0), 0.005, white);
  rod(body, v(0.2, 0.17, 0), v(0.2, 0.39, 0), 0.022, white);
  bake(body);
  const antenna = group(body, 0.2, 0.38, 0);
  rod(antenna, v(), v(0, 0.47, 0), 0.019, white);
  rod(antenna, v(0, 0.06, 0), v(0, 0.092, 0), 0.073, alloy);
  bake(antenna);

  // EASEP Crew Handbook §2.1: six panels, 420 cells each. Each
  // three-leaf bank spans 1.861 m and faces 20° above the horizon.
  const cells = finish(0xffffff, 0.31, 0.37);
  cells.map = texture(512, 256, (c) => {
    c.fillStyle = "#b4b3aa";
    c.fillRect(0, 0, 512, 256);
    for (let row = 0; row < 14; row++) {
      for (let col = 0; col < 30; col++) {
        c.fillStyle = ["#182842", "#263e66", "#152038", "#29487a"][(col * 13 + (row % 3)) % 4];
        c.fillRect(16 + col * 16, 9 + row * 17, 15.5, 16);
      }
    }
  });
  const banks = [-1, 1].map((sign) => {
    const root = group(body, 0, 0.199, sign * 0.22);
    root.rotation.y = sign > 0 ? 0 : Math.PI;
    const linkage = group(root);
    for (const x of [-0.143, 0.143]) {
      rod(linkage, v(x, 0, 0), v(x, 0, 0.56), 0.011, white);
      rod(linkage, v(x, 0, 0.32), v(x, 0.091, 0.528), 0.008, white);
    }
    bake(linkage);
    const bank = group(root);
    panel(bank, 0, 0.615, 0.33, 0.012, cells);
    bake(bank);
    const leaves = [-1, 1].map((side) => {
      // Offset hinges let the leaves nest in front of the centre panel.
      const depth = side < 0 ? 0.01 : 0.023;
      const hinge = group(bank, 0.309 * side, 0, depth);
      const leaf = group(hinge, 0, 0, -depth);
      panel(leaf, 0.314 * side, 0.615, 0.33, 0.012, cells);
      rod(hinge, v(0, -0.156, 0), v(0, 0.156, 0), 0.007, alloy);
      for (const y of [-0.14, 0.14])
        rod(hinge, v(0, y, 0), v(0.012 * side, y, -depth), 0.004, dark);
      return bake(hinge);
    });
    return { linkage, bank, leaves };
  });

  // ALSJ 111:04:57–111:06:34. The package was set down before
  // levelling. One bank needed a manual release. Motion is reconstructed.
  const release = 111 * 3600 + 6 * 60;
  return (t) => {
    base.visible = t >= e.seismic - 15;
    body.position.y = 0.56 * (1 - smooth(t - e.seismic, -15, 0));
    antenna.rotation.x = rad(90 - 67 * smooth(t - release, -3, 9));
    banks.forEach(({ linkage, bank, leaves }, i) => {
      const dt = t - release - i * 22;
      const extension = smooth(dt, -4, 0);
      linkage.scale.z = 0.17 + 0.83 * extension;
      bank.position.z = 0.56 * linkage.scale.z;
      bank.rotation.x = -rad(20) * extension;
      leaves[1].rotation.y = -Math.PI * (1 - smooth(dt, -1, 2));
      leaves[0].rotation.y = Math.PI * (1 - smooth(dt, 1, 4));
    });
  };
}

// ILRS Apollo 11 array: 100 fused-silica corner cubes (38 mm diameter)
// in a 46 cm aluminium panel. Paint the sockets and facets in one map.
function reflector(base) {
  const pallet = group(base);
  plate(pallet, 0, 0.034, 0, 0.563, 0.052, 0.555, white);
  for (const side of [-1, 1]) {
    const x = side * 0.25;
    rod(pallet, v(x, 0, -0.23), v(x, 0.016, -0.23), 0.023, dark);
    rod(pallet, v(x, 0, 0.23), v(x, 0.016, 0.23), 0.023, dark);
    plate(pallet, x, 0.077, 0.221, 0.023, 0.063, 0.056, alloy);
  }
  // A sun compass and a gnomon beside the aiming hinge.
  rod(pallet, v(0.245, 0.059, 0), v(0.245, 0.147, 0), 0.004, dark);
  bake(pallet);
  const pivot = group(pallet, 0, 0.095, 0.221);
  rod(pivot, v(-0.27, 0, 0), v(0.27, 0, 0), 0.011, alloy);
  const face = group(pivot, 0, 0, -0.23);
  face.rotation.x = -Math.PI / 2;
  const array = finish(0xffffff, 0.35, 0.38);
  array.map = texture(736, 736, (c) => {
    c.fillStyle = "#c9c8bf";
    c.fillRect(0, 0, 736, 736);
    c.fillStyle = "#7d8185";
    c.fillRect(8, 8, 720, 720);
    for (let j = 0; j < 10; j++) {
      for (let i = 0; i < 10; i++) {
        const x = 44 + i * 72,
          y = 44 + j * 72;
        c.fillStyle = "#d4d4cf";
        c.beginPath();
        c.arc(x, y, 34, 0, 2 * Math.PI);
        c.fill();
        for (let k = 0; k < 3; k++) {
          c.fillStyle = ["#17202b", "#354352", "#10171e"][k];
          c.beginPath();
          c.moveTo(x, y);
          c.arc(x, y, 30.4, (k * 2 * Math.PI) / 3, ((k + 1) * 2 * Math.PI) / 3);
          c.fill();
        }
      }
    }
  });
  panel(face, 0, 0.46, 0.46, 0.054, array);
  for (const side of [-1, 1])
    rod(pivot, v(0.235 * side, 0, -0.427), v(0.235 * side, 0.042, -0.48), 0.009, white);
  rod(pivot, v(-0.24, 0.042, -0.48), v(0.24, 0.042, -0.48), 0.011, white);
  bake(pivot);
  const brace = group(pallet, 0, 0.063, -0.165);
  for (const side of [-1, 1])
    rod(brace, v(0.23 * side, 0, 0), v(0.23 * side, 0.2, 0), 0.009, alloy);
  bake(brace);
  return (t) => {
    const dt = t - e.laser;
    base.visible = dt >= -15;
    pallet.position.y = 0.51 * (1 - smooth(dt, -15, -8));
    pivot.rotation.x = rad(23.5) * smooth(dt, -8, 0);
    brace.scale.y = (0.032 + 0.386 * Math.tan(pivot.rotation.x)) / 0.2;
  };
}

function camera(base) {
  const tripod = group(base);
  // Short splayed legs below a telescoping mast, as in the EVA training photos.
  for (let i = 0; i < 3; i++) {
    const leg = group(tripod);
    leg.rotation.y = (i * 2 * Math.PI) / 3;
    rod(leg, v(0, 0.315, 0), v(0, 0, 0.592), 0.01, alloy, 0.006);
    rod(leg, v(0, 0.12, 0), v(0, 0.145, 0.325), 0.005, alloy);
  }
  rod(tripod, v(0, 0.075, 0), v(0, 0.8, 0), 0.017, alloy);
  rod(tripod, v(0, 0.79, 0), v(0, 1.21, 0), 0.013, alloy);
  for (const h of [0.31, 0.78, 1.19])
    rod(tripod, v(0, h - 0.025, 0), v(0, h + 0.025, 0), 0.025, dark);
  wire(
    tripod,
    [
      [0, 1.19, -0.022],
      [0.06, 1.11, -0.07],
      [0.048, 0.59, -0.019],
      [0.08, 0.1, -0.06],
      [0.3, 0.012, 0.26],
      [0.42, 0, 0.68],
    ],
    0.005,
    white,
  );
  bake(tripod);
  const head = group(tripod, 0, 1.25, 0);
  head.name = "TV pan head";
  // Westinghouse monochrome TV body, 10.6 × 6.5 × 3.4 inches.
  plate(head, 0, 0, 0, 0.165, 0.086, 0.269, alloy, 0.015);
  plate(head, 0, 0.046, 0, 0.169, 0.009, 0.272, white, 0.004);
  rod(head, v(0, 0, 0.13), v(0, 0, 0.175), 0.042, dark);
  rod(head, v(0, 0, 0.154), v(0, 0, 0.165), 0.044, alloy);
  rod(head, v(0, 0, 0.17), v(0, 0, 0.179), 0.032, finish(0x22364c, 0.46, 0.24));
  bake(head);
  return (t) => {
    // ALSJ 109:59:28–110:02:53: hold each panorama view for Houston,
    // sweep from NNE to south, then correct the final aim left and back.
    const dt = t - e.pan;
    base.visible = dt >= -15;
    tripod.position.y = 0.15 * (1 - smooth(dt, -15, 0));
    const bearing =
      -22.5 -
      38 * smooth(dt, 30, 37) -
      40 * smooth(dt, 44, 51) -
      40 * smooth(dt, 88, 95) -
      39.5 * smooth(dt, 115, 124);
    const adjust = smooth(t - e.tripod, -27, -22) - 0.5 * smooth(t - e.tripod, -19, -14);
    head.rotation.y =
      (rad(bearing + 2.5) - base.rotation.y) * (1 - smooth(dt, 153, 170)) + rad(5 * adjust - 2.5);
  };
}

// Follow the *posed* wrist and chest. The suit uses detached bones in its
// own metre frame, so the tools inherit the landing-frame transform once.
export function crewTools(suit, pilot) {
  const skeleton = suit.children[0].skeleton;
  const body = skeleton.getBoneByName("Torso");
  const wrist = skeleton.getBoneByName("Right wrist");
  const camera = group(suit);
  camera.name = "Hasselblad";
  plate(camera, 0, 0, 0, .126, .119, .119, alloy);
  plate(camera, 0, -.075, .012, .105, .036, .096, dark);
  plate(camera, .072, .008, -.009, .025, .079, .088, dark);
  rod(camera, v(0, 0, .056), v(0, 0, .146), .046, dark, .037, 24);
  for (const d of [.08, .104, .128])
    rod(camera, v(0, 0, d), v(0, 0, d + .007), .046, alloy, .046, 24);
  rod(camera, v(0, 0, .146), v(0, 0, .152), .032, finish(0x162335, .5, .18));
  bake(camera);
  const sampler = group(suit);
  sampler.name = "Contingency sampler";
  // Folding handle, removable ring and sample bag.
  rod(sampler, v(0, .08, 0), v(0, -.98, 0), .011, dark);
  for (let i = 0; i < 5; i++)
    rod(sampler, v(0, -.2*i, 0), v(0, -.2*i - .032, 0), .014, alloy);
  part(sampler, new T.TorusGeometry(.078, .006, 8, 24), alloy, 0, -1.05, 0);
  const bag = part(sampler, new T.CylinderGeometry(.076, .042, .15, 16), white, 0, -1.05, -.075);
  bag.rotation.x = Math.PI / 2;
  bake(sampler);
  return ({ time, bend, walk }) => {
    const t = time;
    // One surface Hasselblad. Handoffs between photo sessions are approximate.
    const handoff = (t >= e.bulk + 140 && t < e.gear - 20) ||
      (t > e.gear + 540 && t < e.bay - 120);
    camera.visible = t >= e.camera && (t < e.flag + 181 || t > e.bulk + 140) &&
      t < e.windEnd + 140 && pilot === handoff;
    if (camera.visible) {
      camera.position.set(0, .39, .319).applyQuaternion(body.quaternion).add(body.position);
      camera.quaternion.copy(body.quaternion);
    }
    sampler.visible = !pilot && t >= e.sample - 12 && t < e.sample + 118;
    if (!sampler.visible) return;
    sampler.position.set(-.064, -.018, .015).applyQuaternion(wrist.quaternion).add(wrist.position);
    // Tilt the shaft as the elbow flexes. Keep the mouth of the bag at
    // the soil on a digging stroke, then lift it before walking.
    const lift = .28 * walk + .32 * (1 - bend) + .13 * (1 - smooth(t, e.sample - 10, e.sample));
    const tilt = Math.acos(T.MathUtils.clamp((sampler.position.y - lift) / 1.13, 0, 1));
    sampler.rotation.set(-tilt, -.23 + .15 * Math.sin(t * .51), 0, "YXZ");
  };
}
