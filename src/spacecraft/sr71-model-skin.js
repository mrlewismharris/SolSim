// Painted in local metres. No imagery from the later NASA test aeroplanes
// is used as a texture. See docs/sr71-aircraft.md for the marking choices.
import * as T from "three";
import { texture } from "./griffin-hardware.js";

function finish(color, roughness = 0.64, metalness = 0.26, options) {
  return new T.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    side: T.DoubleSide,
    ...options,
  });
}

// A little contrast variation between titanium sheets, a dark joint and
// the edge catching the light. Deterministic, including after a restart.
function skin(w, h, width, height, x, y, paint) {
  if (typeof document === "undefined") return finish(0x23252b);
  const map = texture(w, h, (ctx) => {
    let seed = 7958;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    ctx.fillStyle = "#24272c";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 48; i++) {
      ctx.fillStyle = random() < 0.5 ? "#aaa49c0a" : "#00000010";
      ctx.fillRect(random() * w, random() * h, random() * 28, random() * 3);
    }
    ctx.scale(w / width, h / height);
    ctx.translate(x, y);
    const line = (points, stroke = "#101116", size = 0.017) => {
      ctx.beginPath();
      for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
      ctx.lineWidth = size;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    };
    const joint = (points) => {
      ctx.save();
      ctx.translate(0.018, 0.018);
      line(points, "#515258", 0.012);
      ctx.restore();
      line(points);
    };
    const sheets = (rows, columns) => {
      for (let k = 1; k < rows.length; k++)
        for (let i = 1; i < columns.length; i++) {
          const light = random();
          ctx.fillStyle = light < 0.22 ? "#03061038" : light > 0.81 ? "#94847519" : "#4c586b0d";
          ctx.fillRect(rows[k - 1], columns[i - 1], rows[k] - rows[k - 1], columns[i] - columns[i - 1]);
        }
    };
    paint(ctx, line, joint, sheets);
  });
  return finish(0xffffff, 0.54, 0.34, { map, bumpMap: map, bumpScale: 0.003 });
}

function plan(ctx, line, joint, sheets, upper = true) {
  const stations = [
    -14, -12.9, -12.4, -10.5, -9.6, -8, -6.3, -4.5, -2.4, -0.25, 2.1, 4.3, 5.9, 8.35, 9.8, 11.6, 12.1,
    14.38, 14.74,
  ];
  sheets(stations, [-8.5, -6.8, -3.48, -2.73, -1.82, -0.8, 0.8, 1.82, 2.73, 3.48, 6.8, 8.5]);
  for (const x of stations) {
    joint([x, -1.84, x, 1.84]);
    for (let z = -1.72; z < 1.8; z += 0.11) {
      ctx.fillStyle = "#999893";
      ctx.fillRect(x + 0.036, z, 0.017, 0.015);
    }
  }
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(1, s);
    joint([-13.65, 0.45, -11.27, 0.39, -10.95, 0.23, -10.95, 0]);
    joint([-10.76, 0, -10.76, 0.39, -9.12, 0.39, -8.9, 0.197, -8.9, 0]);
    for (const x of [-7.87, -4.22, -2.12, 1.4, 4.97]) {
      joint([x, 0.32, x + 0.54, 0.32, x + 0.625, 0.255, x + 0.625, 0]);
      for (let i = 0; i < 7; i++) line([x + 0.065 * i, 0.232, x + 0.065 * i, 0.006], "#686967", 0.015);
    }
    joint([-15, 0.8, 9, 0.8, 12, 0.62, 15, 0.2]);
    joint([-13, 1.63, 6, 1.63, 11, 1.36, 13, 0.97, 15.4, 0.1]);
    for (const z of [1.82, 2.73, 3.48, 5.3, 6.8, 7.92]) joint([-13, z, 0, z]);
    // Corrugated skin of the inboard wing and the triangular edges.
    for (let z = 1.88; z < 3.41; z += 0.061) {
      line([-11.55, z, -1.22 - (z - 1.85) * 1.8, z], "#5b59544f", 0.018);
    }
    for (const x of [-11.7, -9.2, -7.91, -6.2, -4.5]) joint([x, 1.85, x, 4]);
    for (const [a, b, c, d, count] of [
      [-0.1, 1.86, -2.72, 3.62, 5],
      [-8.06, 5.56, -12.45, 8.48, 10],
      [-14.53, 2.93, -13.84, 0.8, 5],
      [-14.65, 5.32, -13.58, 8.31, 8],
    ]) {
      const sign = a < -13 ? 1 : -1;
      for (let i = 0; i < count; i++) {
        const x = a + ((c - a) * i) / count,
          z = b + ((d - b) * i) / count;
        joint([
          x,
          z,
          x + sign * 0.97,
          z + ((d - b) * 0.5) / count,
          x + (c - a) / count,
          z + (d - b) / count,
        ]);
      }
      joint([a + sign * 0.97, b, c + sign * 0.97, d]);
    }
    joint([-13.3, 5.2, -12.3, 8.35]);
    joint([-13.05, 3.41, -12.43, 0.8]);
    for (const z of [6.1, 7.25, 7.8]) joint([-14.5, z, -7.7, z]);
    if (!upper) {
      // Closed bays and access panels beneath the aircraft.
      joint([6.25, 0, 6.25, 0.338, 8.97, 0.338, 8.97, 0]);
      joint([-5.33, 0.086, -5.33, 2.206, -4.06, 2.206, -4.06, 0.086, -5.33, 0.086]);
      joint([-5.33, 1.47, -4.06, 1.47]);
      line([-5.34, 0.08, -4.07, 0.08], "#15161a", 0.045);
      ctx.restore();
      continue;
    }
    // Walkway boundary and service panels.
    line([-3.7, 0.95, -2.7, 1.21, -2.7, 1.88, -10.42, 1.46, -12.21, 1.24], "#d95533", 0.047);
    line([-12.02, 1.29, -12.6, 3.37, -11.43, 3.37], "#b14425", 0.035);
    for (const x of [3, 5.25, 7.21, 9.58, 12.53]) {
      joint([x, 0.92, x + 0.48, 0.92, x + 0.48, 1.27, x, 1.27, x, 0.92]);
      line([x + 0.09, 0.99, x + 0.24, 0.99], "#a08d6e", 0.032);
    }
    ctx.translate(2.78, 0.529);
    ctx.scale(s, 0.68);
    ctx.fillStyle = "#d9d7ca";
    ctx.font = "bold .306px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("UNITED STATES AIR FORCE", 0, 0.104, 5.2);
    ctx.restore();
    ctx.save();
    ctx.scale(s, s);
    for (const x of [8.51, 10.26]) {
      const a = s * x;
      line([a - 0.124, 0.838, a + 0.124, 0.838, a, 0.624, a - 0.124, 0.838], "#de4223", 0.026);
      line([a - 0.16, 0.889, a + 0.16, 0.889], "#dac9a1", 0.029);
      line([a - 0.19, 0.941, a + 0.19, 0.941], "#b29c78", 0.017);
    }
    line([s * 10.69, 1.25, s * 11.42, 1.25, s * 11.42, 1.14], "#edbf64", 0.044);
    ctx.restore();
  }
}

function insignia(ctx) {
  ctx.fillStyle = "#d3d2c8";
  ctx.fillRect(-0.64, -0.131, 1.28, 0.262);
  ctx.fillStyle = "#bb2b27";
  ctx.fillRect(-0.64, -0.043, 1.28, 0.086);
  ctx.fillStyle = "#172436";
  ctx.strokeStyle = "#dad9d1";
  ctx.lineWidth = 0.016;
  ctx.beginPath();
  ctx.arc(0, 0, 0.318, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = (Math.PI * k) / 5,
      r = k % 2 ? 0.118 : 0.298;
    ctx.lineTo(r * Math.sin(a), -r * Math.cos(a));
  }
  ctx.fillStyle = "#dddcd7";
  ctx.fill();
}

function nacelle(ctx, line, joint, sheets) {
  const stations = [0, 0.21, 0.95, 1.62, 3.84, 4.6, 5.49, 6.49, 8.33, 9.15, 9.4, 9.72, 10.1];
  sheets(
    stations,
    Array.from({ length: 17 }, (_, k) => (k * Math.PI) / 8),
  );
  for (const x of stations) joint([x, 0, x, 6.3]);
  for (let i = 0; i < 16; i++) {
    const y = (i * Math.PI) / 8;
    joint([0.22, y, 9.25, y]);
    for (const x of [1.63, 2.5, 9.1]) {
      for (let k = 0; k < 8; k++) {
        line([x + k * 0.058, y + 0.046, x + k * 0.058, y + 0.329], "#0b0d11", 0.035);
      }
    }
    for (let k = 0; k < 10; k++) {
      ctx.fillStyle = "#6f6c64";
      ctx.fillRect(0.15, y + k * 0.04, 0.007, 0.011);
    }
  }
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.translate(5.55, Math.PI * 0.5 + sign * 1.187);
    ctx.scale(sign, sign * 1.125);
    insignia(ctx);
    ctx.restore();
  }
}

function tail(ctx, line, joint, sheets) {
  sheets([0, 1.3, 4.68, 6], [0, 1, 2.29, 3]);
  joint([0, 1, 3, 1, 5, 1.64]);
  joint([1.3, 3, 1.74, 0]);
  joint([4.68, 3, 4.68, 0.04]);
  ctx.fillStyle = "#d6d4c9";
  ctx.font = "bold .45px monospace";
  ctx.textAlign = "center";
  ctx.fillText("17958", 2.55, 1.91);
  ctx.fillStyle = "#a13332";
  ctx.fillRect(0, 0.14, 6, 0.063);
}

export function sr71Finishes() {
  return {
    lower: skin(1024, 512, 34, 17, 17, 8.5, (...args) => plan(...args, false)),
    upper: skin(2048, 1024, 34, 17, 17, 8.5, plan),
    intake: skin(1024, 512, 12, 2 * Math.PI, 0, 0, nacelle),
    tail: skin(512, 256, 6, 3, 0, 0, tail),
    panel: finish(0x21242a),
    edge: finish(0x34363b, 0.46, 0.44),
    gasket: finish(0x383943, 0.56, 0.31),
    seam: finish(0x101114),
    inlet: finish(0x060609, 0.92, 0.06),
    quartz: finish(0x63819b, 0.088, 0.57, {
      transparent: true,
      opacity: 0.61,
      envMapIntensity: 3.25,
      depthWrite: false,
    }),
    alloy: finish(0x999996, 0.32, 0.72),
    strut: finish(0x7a7c80, 0.42, 0.46),
    wheel: finish(0x666567, 0.85, 0.22),
    platinum: finish(0xccc7b8, 0.28, 0.72),
    petal: finish(0x594c45, 0.5, 0.6),
    trim: finish(0x383431, 0.51, 0.62),
    orange: finish(0xd17127),
    visor: finish(0x88582c, 0.17, 0.75),
  };
}
