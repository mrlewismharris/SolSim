import * as T from "three";
import { equatorialToWorld, starDirection } from "./stars.js";
import { drawEcliptic } from "./ecliptic.mjs";
import { planets } from "./planets.js";
import { cultures, stars } from "../../data/sky-data.json";

const sets = [
  ["modern", "Modern Western", "#65dfff"],
  ["chinese", "Chinese", "#ffaf65"],
  ["norse", "Norse", "#ce94ff"],
  ["hawaiian_starlines", "Hawaiian starlines", "#64edaf"],
];
const list = document.getElementById("cultureList");
const toggle = document.getElementById("patterns");
const summary = document.getElementById("selectedCultures");
const active = new Set(["modern"]);
// Missing catalogue matches are null breaks in the rendered lines.
export const constellations = sets.flatMap(([culture, label]) =>
  cultures[culture]
    .map(([name, lines]) => ({
      name, culture, label,
      ids: [...new Set(lines.flat().filter((id) => id != null))],
    }))
    .filter(({ ids }) => ids.length),
);
export function showCulture(culture) {
  if (!active.has(culture)) list.querySelector(`input[value="${culture}"]`).click();
  toggle.checked = true;
}
function displaySelection() {
  summary.replaceChildren();
  for (const [key, name, color] of sets)
    if (active.has(key)) {
      const dot = document.createElement("i");
      dot.style.background = color;
      dot.title = name;
      summary.append(dot);
    }
}
for (const [key, name, color] of sets) {
  const label = document.createElement("label");
  label.style.color = color;
  const input = document.createElement("input");
  input.type = "checkbox";
  input.value = key;
  input.checked = active.has(key);
  input.style.accentColor = color;
  input.onchange = () => {
    if (input.checked) active.add(key);
    else active.delete(key);
    toggle.checked = active.size > 0;
    displaySelection();
  };
  label.append(name, input);
  list.append(label);
}
toggle.onchange = () => {
  if (toggle.checked && !active.size) list.querySelector("input").click();
};
displaySelection();

// Draw into a transparent sky layer so the Earth and station still occult
// the lines. Every endpoint uses the same stellar motion as the point shader.
const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d");
const texture = new T.CanvasTexture(canvas);
texture.generateMipmaps = false;
texture.minFilter = T.LinearFilter;
const overlay = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms: { map: { value: texture } },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader:
      "varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:
      "uniform sampler2D map;varying vec2 p;void main(){gl_FragColor=texture2D(map,p);}",
  }),
);
overlay.frustumCulled = false;
const direction = new T.Vector3(),
  rotation = new T.Matrix3(),
  skyToView = new T.Matrix3();
export function drawPatterns(renderer, camera, zodiacDate, chart) {
  if (!toggle.checked) return;
  const w = innerWidth,
    h = innerHeight;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    texture.dispose();
  }
  ctx.clearRect(0, 0, w, h);
  ctx.font = "500 12px 'Inter Variable', sans-serif";
  ctx.textAlign = "center";
  const projection = camera.projectionMatrix.elements;
  const focal = (h * projection[5]) / 2;
  const cx = ((1 - projection[8]) * w) / 2,
    cy = ((1 + projection[9]) * h) / 2;
  rotation.setFromMatrix4(camera.matrixWorldInverse);
  const points = new Map(),
    labels = [];
  const obstacles = Array.from(
    document.querySelectorAll(
      "header,footer,#traffic,#observer,#map,#telemetry,#zoom,#viewMenu,#timePanel,#skyPanel,#ageBar,#learnGuide",
    ),
    (el) => el.getBoundingClientRect(),
  ).filter((r) => r.width && r.height);
  function addLabel(name, x, y, color) {
    const half = ctx.measureText(name).width / 2 + 6;
    if (x < half || x > w - half || y < 18 || y > h - 8) return false;
    if (labels.some(l => (zodiacDate && l.name === name) ||
        (Math.abs(l.x - x) < half + l.half && Math.abs(l.y - y) < 18))) return false;
    if (obstacles.some(r => x + half > r.left && x - half < r.right &&
        y + 6 > r.top && y - 16 < r.bottom)) return false;
    labels.push({ x, y, name, color, half });
    return true;
  }
  if (zodiacDate) {
    // The zodiac camera tracks the Sun on its optical axis. Replace the
    // cinematic glare with a compact halo so the border stays legible.
    const radius = .00465 * focal;
    if (chart?.target && chart.target !== "Sun") {
      // A locator also makes the fainter planets and Pluto visible on a wide chart.
      const name = chart.target;
      if (chart.constellation) {
        ctx.strokeStyle = "#a5f3ff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, 2 * Math.PI);
        ctx.stroke();
      }
      addLabel(name, cx, cy - Math.max(15, radius + 12), "#ebf8ff");
      function labelObject(name, vector) {
        if (!vector) return;
        const p = direction.copy(vector).applyMatrix3(rotation);
        if (p.z >= 0) return;
        const x = cx - focal * p.x / p.z, y = cy + focal * p.y / p.z;
        if (!addLabel(name, x, y - 15, "#ebf8ff")) addLabel(name, x, y + 24, "#ebf8ff");
      }
      labelObject("Pleiades", starDirection(stars.Alcyone, direction));
      for (const planet of Object.values(planets)) if (planet.name !== name) labelObject(planet.name, planet.dir);
    } else if (radius < 45) {
      const glow = Math.max(20, radius * 4);
      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, glow);
      halo.addColorStop(0, "#ffdf90e6");
      halo.addColorStop(.46, "#ffb1564a");
      halo.addColorStop(1, "#ff951300");
      ctx.fillStyle = halo;
      ctx.fillRect(cx - glow, cy - glow, 2 * glow, 2 * glow);
      addLabel("Sun", cx, cy - radius - 12, "#fff0c8");
    }
    skyToView.multiplyMatrices(rotation, equatorialToWorld);
    drawEcliptic(ctx, zodiacDate, skyToView, cx, cy, focal, addLabel);
  }
  function project(id) {
    if (points.has(id)) return points.get(id);
    if (!starDirection(id, direction)) return null;
    direction.applyMatrix3(rotation);
    const point =
      direction.z >= -0.0001
        ? null
        : [
            cx - (focal * direction.x) / direction.z,
            cy + (focal * direction.y) / direction.z,
          ];
    points.set(id, point);
    return point;
  }
  for (const [key, , color] of sets) {
    if (!active.has(key)) continue;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.15;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    for (const [name, lines] of cultures[key]) {
      let sx = 0,
        sy = 0,
        n = 0;
      for (const line of lines) {
        let last = null;
        for (const id of line) {
          const pt = project(id);
          if (pt) {
            const [x, y] = pt;
            if (last) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
            sx += x;
            sy += y;
            n++;
          }
          last = pt;
        }
      }
      if (!n) continue;
      const x = sx / n,
        y = sy / n - 10;
      addLabel(name, x, y, color);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 0.97;
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#020812dd";
  for (const { x, y, name, color } of labels) {
    ctx.fillStyle = color;
    ctx.strokeText(name, x, y);
    ctx.fillText(name, x, y);
  }
  texture.needsUpdate = true;
  renderer.render(overlay, camera);
}
