import * as T from "three";
import { bake, part, plate, rod, v } from "./griffin-hardware.js";
import { j2Exit } from "./apollo-launch.mjs";

// Periodic across the cylindrical seam. Different scales keep some variation
// visible at replay distance without making the tank look dirty in close-up.
function grainField() {
  let seed = 506;
  const grid = Float32Array.from({ length: 128 * 128 }, () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647 - 0.5;
  });
  const at = (x, y, mask) => grid[(x & mask) + ((y & 127) << 7)];
  const { lerp } = T.MathUtils;
  return (x, y, mask = 127) => {
    const i = Math.floor(x),
      j = Math.floor(y);
    return lerp(
      lerp(at(i, j, mask), at(i + 1, j, mask), x - i),
      lerp(at(i, j + 1, mask), at(i + 1, j + 1, mask), x - i),
      y - j,
    );
  };
}

// Use the existing Saturn V unwrap (256 rows per GLB height unit). Only
// the portion from 8 to 12 needs a second map. Its clamped edges preserve
// the original paint response elsewhere on the vehicle.
export function upperStageFinish(canvas) {
  const c = canvas.getContext("2d");
  const row = (h) => Math.round((13 - h) * 256);
  const band = (x, w, lo, hi, color) => {
    c.fillStyle = color;
    c.fillRect(x, row(hi), w, row(lo) - row(hi));
  };
  // Four adapter petals, recessed joint strips and fastener heads.
  for (let x = 0; x < 1024; x += 256) {
    band(x, 256, 10.2, 11.01, x % 512 ? "#b6ac961a" : "#8394aa12");
    band(x + 58, 12, 10.2, 11.01, "#a2a5a2");
    band(x + 60, 7, 10.2, 11.01, "#e4e1d8");
    for (let y = row(11) + 4; y < row(10.2); y += 9) {
      c.fillStyle = "#626967";
      c.fillRect(x + 62, y, 3, 2);
    }
    // Flush skirt access covers and latch recesses.
    for (const h of [8.61, 9.63]) {
      band(x + 105, 46, h - 0.067, h + 0.067, "#7d8487");
      band(x + 107, 42, h - 0.058, h + 0.058, "#deded9");
      band(x + 113, 8, h - 0.016, h + 0.016, "#545a60");
    }
    // Radiator panels on the service module above the tapered adapter.
    band(x, 256, 11.03, 11.37, "#bdc2c5");
    band(x + 11, 99, 11.045, 11.35, "#eaeae5");
    for (let j = 18; j < 110; j += 9) band(x + j, 2, 11.05, 11.345, "#b1b5b5");
    band(x + 128, 4, 11.03, 11.37, "#797e81");
    band(x + 142, 94, 11.11, 11.14, "#888e91");
  }
  // Narrow reflective strips on the command module.
  for (let x = 0; x < 1024; x += 16)
    band(x, 16, 11.4, 11.69, x % 32 ? "#c2c5c6" : "#cdd0d0");

  const pixels = c.getImageData(0, row(12), 1024, 1024);
  const noise = grainField();
  const packed = new Uint8Array(512 * 512 * 4);
  for (let y = 0; y < 1024; y++) {
    const h = 12 - y / 256;
    const upper = h >= 8.45 && h < 11.69;
    const lip = Math.max(0, 1 - (h - 8.45) / 0.09) ** 2;
    const service = h > 11.02,
      capsule = h > 11.39;
    for (let x = 0; x < 1024; x++) {
      let roughness = 0.56,
        metalness = 0.09;
      if (upper) {
        const broad = noise(x / 32, y / 36, 31);
        const grain = noise(x / 4, y / 6);
        const streak = noise(x / 8, y / 96);
        const variation = 0.5 * broad + 0.25 * grain + 0.25 * streak;
        // A narrow, uneven shadow under the aft lip. Keep the white
        // tank free of long soot trails from the hydrogen-burning J-2.
        const shade =
          8 + 36 * variation + 7 * noise(x, y) + lip * (38 + 42 * streak);
        const i = 4 * (y * 1024 + x);
        for (let k = i; k < i + 3; k++) pixels.data[k] -= shade;
        roughness = (capsule ? 0.31 : service ? 0.48 : 0.71) + 0.32 * variation;
        metalness = capsule ? 0.76 : service ? 0.44 : 0.08;
      }
      if ((x | y) & 1) continue;
      // MeshStandardMaterial reads roughness from green and metalness from blue.
      const j = 4 * ((511 - y / 2) * 512 + x / 2);
      packed[j + 1] = Math.round(255 * roughness);
      packed[j + 2] = Math.round(255 * metalness);
      packed[j + 3] = 255;
    }
  }
  c.putImageData(pixels, 0, row(12));
  const map = new T.DataTexture(packed, 512, 512);
  map.repeat.y = 13 / 4;
  map.offset.y = -8 / 4;
  map.wrapS = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// The GLB ends at an open cut through the aft skirt. Fill it with the
// thrust structure, a single J-2 and the two opposed auxiliary engine pods.
export function thirdStageHardware(third, alloy) {
  const hardware = new T.Group();
  const finish = (color, metalness, roughness) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const paint = finish(0xe0dfd9, 0.1, 0.69);
  const recess = finish(0x292a2d, 0.32, 0.76);
  const collar = finish(0x85756a, 0.66, 0.53);
  const steel = finish(0x686771, 0.71, 0.47);
  steel.side = T.DoubleSide;
  const axis = (y) => v(0, y, 0);
  rod(hardware, axis(73.27), axis(73.44), 3.64, recess, 3.64, 48);
  rod(hardware, axis(72.87), axis(73.28), 0.77, collar, 1.43, 32);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    rod(
      hardware,
      v(0.66 * Math.sin(a), 72.94, 0.66 * Math.cos(a)),
      v(3.35 * Math.sin(a), 73.3, 3.35 * Math.cos(a)),
      0.08,
      steel,
    );
  }
  // Keep subtle straw and violet heat tones on the hot metal only.
  const profile = [
    [1.04, 0],
    [0.97, 0.45],
    [0.83, 1],
    [0.59, 1.64],
    [0.3, 1.99],
    [0.36, 2.24],
  ];
  const bell = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    48,
  );
  part(hardware, bell, steel, 0, j2Exit, 0);
  for (const [r, y] of profile) {
    const band = new T.TorusGeometry(r, 0.041, 6, 48).rotateX(Math.PI / 2);
    part(
      hardware,
      band,
      y === 0 || y === 1.64 ? collar : alloy,
      0,
      j2Exit + y,
      0,
    );
  }
  for (const s of [-1, 1]) {
    plate(hardware, 0, 74.49, s * 3.78, 1.02, 2.38, 0.87, paint, 0.2);
    plate(hardware, 0, 74.06, s * 3.79, 1.04, 0.085, 0.89, alloy);
    for (const d of [-1, 1])
      rod(
        hardware,
        v(d * 0.43, 73.79, s * 3.89),
        v(d * 0.68, 73.79, s * 3.89),
        0.085,
        recess,
        0.16,
      );
    plate(hardware, s * 3.64 - 0.085, 79.1, 0, 0.15, 10.2, 0.31, paint, 0.045);
    for (let y = 75; y <= 84; y += 1.5)
      plate(hardware, s * 3.64 - 0.085, y, 0, 0.18, 0.06, 0.38, alloy);
  }
  third.add(bake(hardware));
}
