import { distance } from "./units.mjs";
import "../styles/learn-diagrams.css";

const cyan = "#69ddff", amber = "#ffc26d", white = "#e6f3ff", green = "#6affb4";
let serial = 0;

function text(x, y, label, colour = white, anchor = "middle") {
  return `<text x="${x}" y="${y}" fill="${colour}" text-anchor="${anchor}">${label}</text>`;
}
function line(path, colour = cyan, width = 1.3, dash = "") {
  return `<path d="${path}" stroke="${colour}" stroke-width="${width}" fill="none" stroke-dasharray="${dash || "none"}"/>`;
}
function dot(x, y, r, colour) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}"/>`;
}
function sun(x, y, r, id) {
  return dot(x, y, r + 15, `url(#${id}halo)`) + dot(x, y, r, `url(#${id}sun)`);
}
function earth(x, y, radius, id, tilt = 0) {
  return `<g transform="translate(${x} ${y}) scale(${radius / 50})">
    ${dot(0, 0, 50, `url(#${id}sea)`)}
    <g transform="rotate(${tilt})" opacity=".55">
      ${line("M-50 0H50 M-43 -25H43 M-43 25H43 M0 -50V50", "#98ebff", 1)}
      <ellipse rx="28" ry="50" fill="none" stroke="#98ebff"/>
    </g>
    <path d="M0 -50A50 50 0 0 1 0 50Z" fill="#00091abb"/>
    <circle r="50" stroke="#74caff" stroke-width="1.4" fill="none"/>
  </g>`;
}

function aurora(step, id) {
  if (step === 1) {
    const bands = [[37, 250, "Oxygen", "#ff8b90"], [87, 110, "Oxygen", green],
      [108, 90, "Nitrogen", "#baaeff"]];
    return bands.map(([y, height, gas, colour]) =>
      line(`M117 ${y}H236`, colour, 1, "2 4") + text(110, y + 4, distance(height), colour, "end") +
      text(244, y + 4, gas, colour, "start")).join("") +
      Array.from({ length: 71 }, (_, i) => {
        const edge = 104 + 7 * Math.sin(i / 8) + 3 * Math.sin(i / 3);
        return `<rect x="${124 + 1.5 * i}" y="${edge - 92}" width="1.7" height="92"
          fill="url(#${id}curtain)" opacity="${.54 + .4 * Math.cos(i * i)}"/>`;
      }).join("") +
      `<path d="M0 145Q164 116 328 145V152H0Z" fill="#174e76" stroke="#6be6ff"/>`;
  }
  const south = step === 2;
  const y = south ? 108 : 44;
  const loops = [60, 91, 131].map(size =>
    line(`M152 46C${164 - size} -13 ${164 - size} 165 152 106
          M176 46C${164 + size} -13 ${164 + size} 165 176 106`, "#55bce899")).join("");
  return loops + earth(164, 76, 34, id) +
    `<g transform="translate(164 ${y})">
      <ellipse rx="14" ry="4" fill="none" stroke="#6affb43c" stroke-width="10"/>
      <ellipse rx="14" ry="4" fill="none" stroke="${green}" stroke-width="3"/>
    </g>` +
    line(`M178 ${y}L211 ${south ? 135 : 17}H221`, green) +
    text(225, south ? 139 : 21, south ? "South oval" : "North oval", green, "start") +
    text(12, 71, "Field", cyan, "start") + text(12, 86, "lines", cyan, "start") +
    line("M47 77H64", cyan) +
    `<g transform="${south ? "translate(0 152) scale(1 -1)" : ""}" fill="${amber}">
      <path d="M97 29L108 34L98 38Z M231 29L220 34L230 38Z"/>
    </g>`;
}

// Simplified HYG star patterns in ecliptic longitude and latitude, 2026.
// Ticks are the IAU intersections with the ecliptic, rounded to 0.1°.
const patterns = [
  [[49,10],[38,10],[34,8],[34,7]],
  [[83,5],[73,1],[69,-3],[70,-5],[85,-2]], [[70,-5],[66,-6],[61,-8],[52,-9]],
  [[69,-3],[67,-4],[61,4]], [[99,-7],[105,-2],[109,0],[109,-6],[102,-10]],
  [[109,0],[112,5],[114,3]], [[112,5],[106,8],[111,10]], [[106,8],[100,2],[97,-3]],
  [[100,2],[96,-1],[91,0]], [[127,10],[128,3],[129,0],[125,-10]], [[128,3],[121,7]],
  [[263,36],[266,28],[258,7],[264,-1]], [[263,36],[252,32],[244,16],[250,11],[258,7]],
  [[265,-14],[267,-16],[268,-17],[266,-20],[261,-20],[257,-20],[257,-15],[256,-12],[252,-6],[250,-5],[243,-2]],
  [[250,-5],[243,-5]], [[250,-5],[244,1]], [[275,-6],[277,-2],[274,2]],
  [[274,-13],[275,-11],[272,-7],[268,-4]], [[272,-7],[275,-6],[275,-11],[284,-7],[281,-4],[275,-6]],
];
function zodiac(step, id) {
  const winter = step === 2, y = winter ? 81 : 66;
  const centre = [72, 94, 259][step], scale = winter ? 5.7 : 4.2;
  // Match the south-facing ground camera, with ecliptic east to the left.
  const x = angle => 164 - (angle - centre) * scale;
  const track = winter ? [241.4, 248, 266.6] : [53.8, 90.5, 118.4];
  const names = [
    [[44,"Aries"], [72,"Taurus"], [101,"Gemini"]],
    [[73,"Taurus"], [104,"Gemini"], [125,"Cancer"]],
    [[244,"Scorpius"], [257,"Ophiuchus"], [275,"Sagittarius"]],
  ][step];
  const figure = patterns.map(points => {
    const path = points.map(([lon, lat]) => [x(lon), y - lat * (winter ? 1.9 : 4)]);
    return line("M" + path.join("L"), "#68d9faab") +
      path.map(([a,b]) => dot(a,b,2,white)).join("");
  }).join("");
  return figure + line(`M0 ${y}H328`, amber, 1.5, "5 4") +
    track.map(angle => line(`M${x(angle)} ${y - 8}v16`, amber, 2)).join("") +
    sun(x([63.34, 93, 258.43][step]), y, 7, id) +
    names.map(([lon, name]) => text(x(lon), 141, name, name === names[1][1] ? amber : white)).join("") +
    text(12, 19, ["24 May", "24 June", "10 December"][step], white, "start");
}

function precession(step, id) {
  // Angular displacements in a fixed frame, relative to the 2026 equinox.
  const angle = [30.94, 0, -4.2, -7.99][step];
  const x = degrees => 207 - degrees * 4.6;
  const phase = (57 + angle) * Math.PI / 180;
  const px = 59 + 28 * Math.cos(phase), py = 22 + 7 * Math.sin(phase);
  return line("M59 13V90", "#9abbd5", 1, "3 3") +
    `<ellipse cx="59" cy="22" rx="28" ry="7" stroke="${cyan}" fill="#47bcff18"/>` +
    line(`M59 79L${px} ${py}`, cyan, 2) + earth(59, 79, 20, id, 23 * Math.cos(phase)) +
    dot(px, py, 3, amber) + text(110, 29, "Axis cycle ≈ 26,000 years", cyan, "start") +
    text(110, 57, ["200 BC", "2026", "2326", "2598"][step] + " · March equinox", white, "start") +
    text(110, 78, ["31° east of 2026", "8° to Aquarius", "3.8° to Aquarius", "At the Aquarius border"][step], amber, "start") +
    line("M14 114H314M306 109L314 114L306 119", amber, 1.5) +
    [x(-7.98),x(29.06)].map(t => line(`M${t} 103v22`, white)).join("") +
    sun(x(angle), 114, 5.5, id) +
    text(45,141,"Aries") + text(158,141,"Pisces") + text(282,141,"Aquarius");
}

function seasons(step, id) {
  const tilt = [0, -23.4, 23.4][step];
  return sun(35, 76, 21, id) +
    [44, 76, 108].map(y => line(`M75 ${y}h64m-7 -4l7 4l-7 4`, amber)).join("") +
    text(14, 22, "Sunlight", amber, "start") + earth(222,76,48,id,tilt) +
    `<g transform="translate(222 76) rotate(${tilt})">
      ${line("M0 -65V65", cyan, 1.8)}
      ${line("M-48 0H48", "#d5f3ff", 1.4, "4 3")}
      <g transform="translate(0 -63) rotate(${-tilt})">${text(14,4,"N",cyan)}</g>
      <g transform="translate(0 63) rotate(${-tilt})">${text(14,4,"S",cyan)}</g>
    </g>` +
    text(14,140,["Equal day and night", "Longer days north", "Longer days south"][step], white, "start");
}

function eclipse(step, id) {
  const lunar = step === 2;
  const mask = [166, 134, 144][step], r = lunar ? 18 : 9;
  const end = lunar ? 239 : 219, reach = (end - 37) / (mask - 37);
  const core = 30 - (30 - r) * reach, edge = (30 + r) * reach - 30;
  return `<path d="M${mask} ${76-r}L${end} ${76-edge}V${76+edge}L${mask} ${76+r}Z" fill="#a9c8fb29"/>
    <path d="M${mask} ${76-r}L${end} ${76-core}V${76+core}L${mask} ${76+r}Z" fill="#010710" stroke="#79a5cc"/>
    ${line(`M37 46L${end} ${76-core}M37 106L${end} ${76+core}`, "#ffc36ba1")}
    ${sun(37,76,30,id)}
    ${earth(lunar ? mask : 219,76,18,id)}
    ${dot(lunar ? 219 : mask,76,9,lunar ? "#db7855" : "#8194ab")}
    ${text(37,28,"Sun",amber)}${text(mask,34,lunar ? "Earth" : "Moon")}${text(219,34,lunar ? "Moon" : "Earth")}
    ${line("M250 18V134", "#45617f")}
    ${lunar ? dot(289,76,20,`url(#${id}red)`) : sun(289,76,20,id) + dot(289,76,step ? 16 : 20,"#020814")}
    ${text(289,121,["Total","Annular","Lunar"][step],amber)}
    ${text(12,140,"Diagram not to scale", "#a9c3dd", "start")}`;
}

const descriptions = {
  aurora: [
    "Magnetic field lines converge around the northern auroral oval.",
    "Red oxygen light above green oxygen light, with violet nitrogen along the lower edge.",
    "Magnetic field lines also converge around the southern auroral oval.",
  ],
  zodiac: [
    "On 24 May the Sun lies between the ecliptic boundaries of Taurus.",
    "By 24 June the Sun has crossed into Gemini.",
    "On 10 December the Sun lies in Ophiuchus, between Scorpius and Sagittarius.",
  ],
  precession: [
    "In 200 BC the March Sun was in Aries, 31 degrees east of its 2026 position.",
    "In 2026 the March Sun lies in Pisces, eight degrees from Aquarius.",
    "In 2326 the March Sun is still in Pisces, 3.8 degrees from Aquarius.",
    "In 2598 the March Sun is just across the border in Aquarius.",
  ],
  seasons: [
    "The line between day and night goes through both poles.",
    "The northern pole tilts towards sunlight from the left.",
    "The southern pole tilts towards sunlight from the left.",
  ],
  eclipse: [
    "The Moon’s central shadow reaches Earth and the Sun is completely covered.",
    "The shadow cone ends before reaching Earth, leaving a ring of sunlight.",
    "Earth casts a shadow across the Moon, which looks red.",
  ],
};

export function lessonDiagram(id, step) {
  const key = "lesson" + ++serial;
  const content = { aurora, zodiac, precession, seasons, eclipse }[id](step, key);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "lessonDiagram");
  svg.setAttribute("viewBox", "0 0 328 152");
  svg.setAttribute("role", "img");
  function gradient(name, colours, linear = false) {
    const tag = linear ? "linearGradient" : "radialGradient";
    const direction = linear ? 'x2="0" y2="1"' : name === "halo" ? "" : 'cx=".2" cy=".3" r=".9"';
    return `<${tag} id="${key}${name}" ${direction}>${colours.map((colour,i) =>
      `<stop offset="${i / (colours.length-1)}" stop-color="${colour}"/>`).join("")}</${tag}>`;
  }
  svg.innerHTML = `<defs>
    ${gradient("sea", ["#49bcf5", "#11639b", "#051729"])}
    ${gradient("sun", ["#fffbd1", "#ffe285", "#ff9639"])}
    ${gradient("halo", ["#ff9426", "#ffac3977", "#ff933000"])}
    ${gradient("red", ["#ffa369", "#aa4429", "#4a161b"])}
    ${gradient("curtain", ["#ff837a00", "#ff62588a", "#ec937480", "#77f6a8bb", "#58ffad", "#9177ff"], true)}
  </defs>${content}`;
  svg.setAttribute("aria-label", descriptions[id][step]);
  return svg;
}
