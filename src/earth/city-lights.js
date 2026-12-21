import * as T from "three";

// Procedural emission pattern, independent of the geographic light mask.
// Generate once so mipmaps and anisotropic filtering integrate distant lamps.
export function streetTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  let seed = 183;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  c.fillStyle = "black";
  c.fillRect(0, 0, size, size);
  c.globalCompositeOperation = "lighter";
  function lamp(x, y, r) {
    const cool = random() < 0.21;
    const power = 0.3 + 0.7 * random();
    c.fillStyle = cool ? "#cce3ff" : "#ffb958";
    c.globalAlpha = power * 0.13;
    c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    c.globalAlpha = power;
    c.fillRect(x - r * 0.5, y - r * 0.5, r, r);
  }
  // Neighbourhoods with different block sizes, street angles and dark lots.
  for (let i = 0; i < 300; i++) {
    c.save();
    c.translate(random() * size, random() * size);
    c.rotate(Math.floor(random() * 6) * 0.26 + random() * 0.09);
    const w = 28 + random() * 118,
      h = 24 + random() * 99;
    for (let y = 0; y < h; y += 5 + random() * 10) {
      if (random() < 0.16) continue;
      for (let x = 0; x < w; x += 2 + random() * 3)
        if (random() < 0.76) lamp(x - w / 2, y - h / 2, 0.85 + random() * 1.65);
    }
    c.restore();
  }
  // Longer arterial routes crossing the neighbourhood grids.
  for (let i = 0; i < 34; i++) {
    let x = random() * size,
      y = random() * size,
      a = random() * Math.PI * 2;
    for (let j = 0; j < 140; j++) {
      a += (random() - 0.5) * 0.14;
      x = (x + 2.3 * Math.cos(a) + size) % size;
      y = (y + 2.3 * Math.sin(a) + size) % size;
      lamp(x, y, 1.05 + random());
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
