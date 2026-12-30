import { geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import land from "world-atlas/land-110m.json";
import { earthOrbit, earthRadius, orbitPoint, jupiterFlyby } from "./orbit-math.mjs";
import { distance, speedPerSecond } from "./units.mjs";
import "../styles/orbit-labs.css";

const dots = Array.from({ length: 20 }, (_, i) => i / 20);
let coast, labId = 0;

function globe(id, jupiter) {
  if (!jupiter && !coast) {
    const map = geoOrthographic().translate([0, 0]).scale(100).rotate([-14, -22]);
    coast = geoPath(map)(feature(land, land.objects.land));
  }
  const surface = jupiter
    ? `<circle r="100" fill="#fbd297"/>
       <path d="M-80 -47H80 M-97 -13H97 M-89 31H89 M-70 62H70" stroke="#ae5429" stroke-width="14"/>`
    : `<circle r="100" fill="#237dbd"/><path fill="#68c6c1" d="${coast}"/>`;
  return `<g class="labPlanet">
    <radialGradient id="${id}" cx=".26" cy=".25" r=".78">
      <stop stop-color="white" stop-opacity=".25"/>
      <stop offset=".42" stop-color="#001121" stop-opacity=".05"/>
      <stop offset="1" stop-color="#010816" stop-opacity=".93"/>
    </radialGradient>
    ${surface}
    <circle r="100" fill="url(#${id})" stroke="${jupiter ? "#ffe4c9" : "#6ac8fc"}" stroke-width="2"/>
  </g>`;
}
function marker(x, y) {
  return `<g transform="translate(${x} ${y})">
    <circle r="7" fill="#ffbf6260"/><circle r="3.8" fill="#ffb356" stroke="white" stroke-width="1.4"/>
  </g>`;
}

function orbitPlot(step, value) {
  const orbit = earthOrbit(step === 0 ? value : 400, step === 2 ? 12000 : value);
  const time = step === 2 ? value / 100 : 0;
  const current = orbitPoint(orbit, time);
  // Fit the whole orbit, keeping Earth at one focus. Marks are 5% of a period apart.
  const a = 46 + 18 * Math.sqrt((orbit.a - earthRadius) / 35800);
  const scale = a / orbit.a;
  const focus = a * orbit.e;
  const x = focus + scale * current.x;
  const y = -scale * current.y;
  const planet = `translate(${focus} 0) scale(${earthRadius * scale / 100})`;
  const image = `<ellipse rx="${a}" ry="${orbit.b * scale}" stroke="#58dafa" fill="none" stroke-opacity=".65"/>
    ${dots.map(f => {
      const p = orbitPoint(orbit, f);
      return `<circle cx="${focus + p.x * scale}" cy="${-p.y * scale}" r="1.7" fill="#65e3ff"/>`;
    }).join("")}
    ${marker(x, y)}`;
  const details = [
    [["Orbital speed", speedPerSecond(current.speed)], ["Orbital period", Math.round(orbit.period / 60) + " min"]],
    [["Speed at perigee", speedPerSecond(current.speed)], ["Speed at apogee", speedPerSecond(orbitPoint(orbit, .5).speed)]],
    [["Altitude", distance(current.altitude)], ["Orbital speed", speedPerSecond(current.speed)]],
  ][step];
  const result = step === 2 ? value + "% · " + Math.round(time * orbit.period / 60) + " min" : distance(value);
  return { image, planet, details, result };
}

function flybyPlot(step, value) {
  const radii = step === 1 ? value : 4;
  const arrival = step === 2 ? value : 16;
  const { e, turn, before, after, position } = jupiterFlyby(step !== 0 || value === 1, radii, arrival);
  const scale = 11 / Math.sqrt(radii);
  // Limit the plotted hyperbola to a circle inside the viewport.
  const span = Math.acos((radii * (1 + e) * scale / 62 - 1) / e);
  const points = Array.from({ length: 81 }, (_, i) => {
    const [x, y] = position(span * (i - 40) / 40);
    return [x * scale, -y * scale];
  });
  function arrow(i) {
    const [x, y] = points[i], [u, v] = points[i - 1];
    const angle = Math.atan2(y - v, x - u) * 180 / Math.PI;
    return `<path d="M5 0L-5 -4L-3 0L-5 4Z" transform="translate(${x} ${y}) rotate(${angle})" fill="#91edff"/>`;
  }
  const planet = `scale(${scale / 100})`;
  const image = `<circle r="${radii * scale}" stroke="#86a2be88" fill="none" stroke-dasharray="2 3"/>
    <polyline points="${points.join(" ")}" stroke="#55e0ff" stroke-width="1.8" fill="none"/>
    ${arrow(8)}${arrow(72)}${marker(...points[40])}`;
  const details = [
    ["Before · Sun frame", speedPerSecond(before)],
    ["After · Sun frame", speedPerSecond(after)],
    ["Turn angle", Math.round(turn * 180 / Math.PI) + "°"],
  ];
  const result = step === 1 ? radii.toFixed(1) + " Jupiter radii" : speedPerSecond(arrival);
  return { image, planet, details, result };
}

export function orbitLab(kind, step) {
  const flyby = kind === "assist";
  const side = flyby && step === 0;
  const id = "orbitShade" + ++labId;
  const [name, min, max, increment, initial] = (flyby ? [
    ["Flyby side", 0, 1, 1, 1],
    ["Closest approach", 1.5, 8, .1, 4],
    ["Approach speed", 8, 35, 1, 16],
  ] : [
    ["Altitude", 400, 35800, 100, 400],
    ["Apogee altitude", 400, 35800, 100, 12000],
    ["Time in orbit", 0, 100, 1, 25],
  ])[step];
  const lab = document.createElement("div");
  lab.className = "orbitLab";
  lab.innerHTML = `<div class="labPlot">
      <svg role="img" viewBox="-74 -68 148 136" aria-label="${flyby
        ? "Spacecraft path in Jupiter’s frame. The gold dot marks closest approach."
        : "Earth orbit with equal time dots. The gold dot marks the spacecraft."}">
        ${globe(id, flyby)}<g class="labPath"></g>
      </svg>
      <span>${flyby ? "Jupiter moves →" : "Equal time intervals"}</span>
    </div>
    <dl aria-live="polite"></dl>
    ${side ? `<div class="labSides" role="group" aria-label="Flyby side">
        <button type="button" value="1">Pass behind</button>
        <button type="button" value="0">Pass ahead</button>
      </div>`
    : `<label><span>${name}</span><strong></strong>
        <input type="range" aria-label="${name}" min="${min}" max="${max}" step="${increment}" value="${initial}">
      </label>`}`;
  const slider = lab.querySelector("input");
  const buttons = lab.querySelectorAll("button");
  function update(value) {
    const { image, planet, details, result } = (flyby ? flybyPlot : orbitPlot)(step, value);
    lab.querySelector(".labPlanet").setAttribute("transform", planet);
    lab.querySelector(".labPath").innerHTML = image;
    lab.querySelector("dl").innerHTML = details.map(([term, amount]) =>
      `<dt>${term}</dt><dd>${amount}</dd>`).join("");
    for (const button of buttons) button.setAttribute("aria-pressed", String(+button.value === value));
    if (slider) {
      slider.setAttribute("aria-valuetext", result);
      lab.querySelector("strong").textContent = result;
    }
  }
  for (const button of buttons) button.onclick = () => update(+button.value);
  if (slider) slider.oninput = () => update(slider.valueAsNumber);
  update(initial);
  return lab;
}
