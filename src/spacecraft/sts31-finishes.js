// Flight-specific paint in metres, including TPS breaks. One mipmapped
// finish per panel keeps markings attached at grazing camera angles.
import * as T from "three";
import { texture, blanketNormals, reflectionProbe } from "./griffin-hardware.js";

function flag(ctx, x, y, width, reverse = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width * (reverse ? -1 : 1), width / 1.9);
  ctx.fillStyle = "#f4f2e9";
  ctx.fillRect(-0.5, -0.5, 1, 1);
  ctx.fillStyle = "#ae2636";
  for (let i = 0; i < 13; i += 2) ctx.fillRect(-0.5, i / 13 - 0.5, 1, 1 / 13);
  ctx.fillStyle = "#233658";
  ctx.fillRect(-0.5, -0.5, 0.4, 7 / 13);
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 9; i++)
    for (let j = i % 2; j < 11; j += 2) ctx.fillRect(-0.476 + j / 30, -0.46 + i / 18, 0.015, 0.028);
  ctx.restore();
}

function lettering(ctx, x, y, text, width, height) {
  ctx.save();
  ctx.translate(x, y);
  ctx.font = "bold 100px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.scale(width / ctx.measureText(text).width, height / 73);
  ctx.fillStyle = "#181c20";
  ctx.fillText(text, 0, 35);
  ctx.restore();
}

function tiles(ctx, w, h, black = false) {
  const d = black ? 0.154 : 0.35;
  let seed = 103;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  ctx.fillStyle = black ? "#18191c" : "#9d9c97";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += d)
    for (let j = 0; j < h; j += d) {
      const v = Math.floor((black ? 35 : 222) + random() * (black ? 26 : 18));
      ctx.fillStyle = black ? `rgb(${v},${v + 1},${v + 4})` : `rgb(${v + 2},${v},${v - 7})`;
      ctx.fillRect(i, j, d - 0.006, d - 0.006);
    }
}

// Unwrap the sides in longitudinal stations and distance around a
// section, starting at the crown. Different port and starboard stencils.
function fuselage(ctx, s) {
  ctx.save();
  ctx.beginPath();
  for (const [x, y] of [
    [0, 0],
    [6, 0],
    [6, 5.8],
    [23.6, 6.1],
    [26, 6.1],
    [26, 4.4],
    [30.1, 4.4],
    [30.25, 1.8],
    [30.5, 1.8],
    [30.6, 3.9],
    [33, 3.75],
    [33.4, 0],
    [35, 0],
    [35, 11],
    [0, 11],
  ])
    ctx.lineTo(x, y);
  ctx.clip();
  tiles(ctx, 35, 11, true);
  ctx.restore();
  ctx.translate(16, 0);
  ctx.fillStyle = "#16181a";
  for (let i = 0; i < 10; i++) ctx.fillRect(-11.08 + 0.118 * i, 4.37, 0.081, 0.4);
  for (let i = 0; i < 22; i++) ctx.fillRect(1.1 + 0.13 * i, 5.84, 0.085, 0.18);
  // RCS ports on the forward module.
  for (const [x, y] of [
    [15, 4.12],
    [15.48, 4.18],
    [15.96, 4.23],
    [16.5, 0.44],
    [16.42, 1.22],
  ]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 0.21, 0.35, 0.1, 0, 2 * Math.PI);
    ctx.fillStyle = "#111215";
    ctx.strokeStyle = "#838383";
    ctx.lineWidth = 0.033;
    ctx.fill();
    ctx.stroke();
  }
  // Forward thruster module TPS and ceramic windshield tiles.
  ctx.fillStyle = "#292a2d";
  ctx.beginPath();
  for (const xy of [
    [11.96, 0],
    [12, 1.3],
    [11.84, 2.23],
    [11.98, 2.43],
    [12.94, 2.63],
    [13.4, 1.52],
    [13.75, 0.35],
    [13.75, 0],
  ])
    ctx.lineTo(...xy);
  ctx.fill();
  ctx.fillRect(15.97, 0, 0.122, 2.16);
  ctx.fillRect(15.91, 2.15, 0.95, 0.125);
  // Pressure glass with a dark TPS surround, two overhead panes.
  for (const corners of [
    [
      [10, 0.16],
      [10.6, 0.16],
      [10.6, 0.74],
      [10, 0.74],
    ],
    [
      [12.63, 0.1],
      [13.55, 0.16],
      [13.27, 1.16],
      [12.52, 1.04],
    ],
    [
      [12.52, 1.32],
      [13.21, 1.44],
      [12.65, 2.34],
      [12.18, 2.1],
    ],
    [
      [11.25, 2.25],
      [11.95, 2.3],
      [12.34, 2.79],
      [11.35, 3.09],
    ],
  ]) {
    ctx.beginPath();
    for (const p of corners) ctx.lineTo(...p);
    ctx.closePath();
    ctx.lineJoin = "round";
    const glass = ctx.createLinearGradient(12, 1, 12.8, 3.2);
    glass.addColorStop(0, "#132537");
    glass.addColorStop(0.55, "#45617c");
    glass.addColorStop(0.62, "#1c2b3c");
    glass.addColorStop(1, "#0b1521");
    for (const [c, w] of [
      ["#16181b", 0.215],
      ["#908980", 0.055],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    ctx.fillStyle = glass;
    ctx.fill();
  }
  ctx.scale(s, 1);
  flag(ctx, -1.63 * s, 4.91, 1.43, s > 0);
  lettering(ctx, -5.55 * s, 4.91, "United States", 5.48, 0.68);
  lettering(ctx, 11.03 * s, 3.88, "Discovery", 1.88, 0.34);
  if (s === -1) {
    for (const [r, c] of [
      [0.68, "#252729"],
      [0.57, "#c0b9a7"],
      [0.54, "#f5f1df"],
      [0.237, "#2e3539"],
      [0.16, "#304a59"],
    ]) {
      ctx.beginPath();
      ctx.arc(-11.45, 5.16, r, 0, 2 * Math.PI);
      ctx.fillStyle = c;
      ctx.fill();
    }
  }
}

function wings(ctx) {
  ctx.translate(12, 10);
  for (const s of [-1, 1]) {
    ctx.strokeStyle = "#292829";
    ctx.lineWidth = 0.126;
    ctx.beginPath();
    ctx.moveTo(3.1 * s, 10.5);
    ctx.lineTo(11.86 * s, 10.5);
    ctx.moveTo(7.85 * s, 10.5);
    ctx.lineTo(7.85 * s, 13.25);
    ctx.stroke();
    for (let i = 0; i < 18; i++) {
      ctx.lineWidth = 0.023;
      ctx.strokeRect((3.1 + 0.48 * i) * s, 10.5, 0.48 * s, 0.58);
    }
  }
  lettering(ctx, -5.76, 7.33, "USA", 3.36, 1.04);
  flag(ctx, -5.76, 8.97, 2.57);
  // 1990 worm marking above the name.
  ctx.save();
  ctx.translate(3.92, 6.78);
  ctx.beginPath();
  ctx.moveTo(0, 1.08);
  ctx.lineTo(0, 0.16);
  ctx.bezierCurveTo(0, -0.24, 0.21, -0.24, 0.35, 0.15);
  ctx.lineTo(0.61, 0.92);
  ctx.bezierCurveTo(0.72, 1.19, 0.89, 1.08, 0.89, 0.91);
  ctx.lineTo(0.89, -0.09);
  for (const x of [1.07, 2.98]) {
    ctx.moveTo(x, 1.08);
    ctx.lineTo(x + 0.29, 0.09);
    ctx.bezierCurveTo(x + 0.33, -0.07, x + 0.5, -0.07, x + 0.54, 0.09);
    ctx.lineTo(x + 0.82, 1.08);
  }
  ctx.moveTo(2.99, 0);
  ctx.lineTo(2.38, 0);
  ctx.bezierCurveTo(2, 0, 2, 0.5, 2.38, 0.5);
  ctx.lineTo(2.58, 0.5);
  ctx.bezierCurveTo(2.92, 0.5, 2.92, 1.01, 2.58, 1.01);
  ctx.lineTo(2.02, 1.01);
  ctx.lineWidth = 0.184;
  ctx.strokeStyle = "#5b5c60";
  ctx.stroke();
  ctx.restore();
  lettering(ctx, 5.78, 9.1, "Discovery", 4.17, 0.77);
}

export function shuttleFinishes() {
  const browser = typeof document !== "undefined";
  const probe = browser ? reflectionProbe() : null;
  const finish = (color, roughness = 0.72, metalness = 0.05, options) =>
    new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      side: T.DoubleSide,
      envMap: metalness > 0.25 ? probe : null,
      ...options,
    });
  function skin(w, h, draw, black = false) {
    if (!browser) return finish(black ? 0x303035 : 0xe4e2dc);
    const map = texture(w > 22 ? 2048 : 1024, h > 15 ? 2048 : 768, (ctx) => {
      ctx.scale(ctx.canvas.width / w, ctx.canvas.height / h);
      tiles(ctx, w, h, black);
      draw?.(ctx);
    });
    return finish(0xffffff, 0.8, 0.04, { map, bumpMap: map, bumpScale: 0.004 });
  }
  const normalMap = blanketNormals();
  return {
    hull: [-1, 1].map((s) => skin(35, 11, (c) => fuselage(c, s))),
    wing: skin(24, 24, wings),
    tile: skin(6, 6, null, true),
    blanket: skin(6, 6),
    door: skin(18.3, 4, (c) => {
      c.strokeStyle = "#696861";
      c.lineWidth = 0.024;
      for (let i = 0; i < 4; i++) c.strokeRect(i * 4.575, 0, 4.575, 4);
    }),
    rudder: skin(2, 6, (ctx) => {
      ctx.lineWidth = 0.146;
      ctx.strokeStyle = "#32343a";
      ctx.strokeRect(0.056, 0.11, 1.86, 5.81);
      ctx.lineWidth = 0.038;
      ctx.strokeRect(0.12, 0.14, 1.8, 2);
    }),
    radiator: finish(0xced7e3, 0.35, 0.52, {
      map: browser
        ? texture(1536, 384, (ctx) => {
            ctx.fillStyle = "#edefed";
            ctx.fillRect(0, 0, 1536, 384);
            for (let i = 0; i < 8; i++) {
              const x = 192 * i;
              ctx.lineWidth = 1;
              ctx.strokeStyle = "#9b9e9e";
              ctx.strokeRect(x + 5, 8, 181, 368);
              for (let j = 0; j < 13; j++) {
                ctx.strokeStyle = "#b6b7b7";
                ctx.strokeRect(x + 10 + 13 * j, 14, 5, 353);
              }
            }
          })
        : null,
    }),
    white: finish(0xe4e3dc),
    black: finish(0x1a1c20),
    edge: finish(0x777876, 0.74, 0.12),
    steel: finish(0xb8bbc1, 0.44, 0.62),
    nickel: finish(0x544f4b, 0.43, 0.53),
    glass: finish(0x213047, 0.22, 0.44),
    gold: finish(0xe3a333, 0.36, 0.52),
    foil: finish(0xdbdfe5, 0.23, 0.83, { normalMap, normalScale: new T.Vector2(0.32, 0.32) }),
    ribbon: finish(0xa5b7cb, 0.25, 0.73),
    cell: skin(2.4, 6.05, (ctx) => {
      ctx.fillStyle = "#eaab41";
      ctx.fillRect(0, 0, 2.4, 6.05);
      for (let i = 0; i < 60; i++)
        for (let j = 0; j < 200; j++) {
          ctx.fillStyle = (i + j) % 2 ? "#96521f" : "#764221";
          ctx.fillRect(i * 0.04, j * 0.03025, 0.036, 0.027);
        }
      ctx.fillStyle = "#ffbe45";
      for (let i = 0; i < 6; i++) ctx.fillRect(0, (i * 6.05) / 6, 2.4, 0.029);
      ctx.fillRect(1.19, 0, 0.02, 6.05);
    }),
  };
}
