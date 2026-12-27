import { geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import land from "world-atlas/land-110m.json";

let continents;
const tau = Math.PI * 2;
const colours = {
  Moon: "#c8d3e4", Mercury: "#bbab98", Venus: "#fdeaba",
  Mars: "#ed9874", Jupiter: "#efccab", Saturn: "#f9e1b7",
};

// A schematic for the event card. The simulator supplies the actual sky view.
export function eventArt(event) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 360;
  canvas.setAttribute("aria-hidden", "true");
  const c = canvas.getContext("2d");
  function circle(x, y, r, colour) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fillStyle = colour;
    c.fill();
  }
  function glow(x, y, r, colour) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, colour.slice(0, 7) + "00");
    circle(x, y, r, g);
  }
  c.fillStyle = "#040c1c";
  c.fillRect(0, 0, 960, 360);
  glow(695, 170, 600, event.type === "meteor" ? "#433269" : "#10335d");
  let seed = 346;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const x = random() * 960, y = random() * 360, r = random() ** 5 * 1.3 + .38;
    c.globalAlpha = .25 + random() * .7;
    if (r > 1.58) glow(x, y, 10, "#77bbffd0");
    circle(x, y, r, "#f3fbff");
  }
  c.globalAlpha = 1;
  if (event.type === "launch") {
    const hasSite = Number.isFinite(event.lat) && Number.isFinite(event.lon);
    const radius = 306;
    const globe = geoOrthographic().scale(radius).translate([703, 341])
      .rotate([-(event.lon ?? 0), -(event.lat ?? 0) + 31]);
    const map = geoPath(globe, c);
    glow(703, 341, 364, "#44bfff");
    const sea = c.createRadialGradient(703, 341, 220, 703, 341, radius);
    sea.addColorStop(0, "#0a3062");
    sea.addColorStop(.92, "#105486");
    sea.addColorStop(1, "#90ecff");
    circle(703, 341, radius, sea);
    continents ??= feature(land, land.objects.land);
    c.beginPath();
    map(continents);
    c.fillStyle = "#428baf";
    c.fill();
    c.strokeStyle = "#98dcffb0";
    c.stroke();
    c.beginPath();
    map(geoGraticule10());
    c.strokeStyle = "#b4e2ff55";
    c.stroke();
    glow(617, 466, 440, "#020c22");
    if (hasSite) {
      const [x, y] = globe([event.lon, event.lat]);
      glow(x, y, 65, "#ff9334d0");
      circle(x, y, 28, "#ffb95542");
      c.strokeStyle = "#ffc678"; c.lineWidth = 2; c.stroke();
      circle(x, y, 10, "#ffac51");
      c.strokeStyle = "white"; c.lineWidth = 4; c.stroke();
    }
  } else if (event.type === "meteor") {
    glow(730, 440, 360, "#feb5a6");
    for (let i = 0; i < 15; i++) {
      const x = random() * 690 + 290, y = random() * 310, length = 60 + random() * 200;
      const gradient = c.createLinearGradient(x, y, x + length, y - length * .6);
      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(.18, "#a6eeff");
      gradient.addColorStop(1, "#61c1fe00");
      c.strokeStyle = gradient;
      c.lineWidth = i % 3 ? 1.5 : 3;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + length, y - length * .6); c.stroke();
      glow(x, y, 12, "#c1deffcc");
    }
  } else if (event.type === "eclipse" && event.target === "Sun") {
    glow(692, 178, 258, "#ff8a28");
    glow(692, 178, 145, "#fff3bf");
    circle(692, 178, 97, "#ffcf71");
    circle(692, 178, 92, "#fff9e6");
    circle(event.kind === "partial" ? 752 : 694, 178, event.kind === "annular" ? 83 : 98, "#040713");
    if (event.kind === "total") {
      glow(614, 118, 70, "#ff9d46");
      glow(614, 118, 30, "#ffffff");
      circle(614, 118, 7, "white");
    }
  } else {
    function planet(body, x, y, r) {
      const colour = event.type === "eclipse" ? "#e0794f" : colours[body] ?? "#abbff7";
      glow(x, y, r * 1.65, colour + "70");
      circle(x, y, r, colour);
      c.save();
      c.clip();
      if (body === "Jupiter" || body === "Saturn") {
        for (let i = 0; i < 30; i++) {
          c.fillStyle = i % 3 ? "#ffd6c555" : "#8b583755";
          c.fillRect(x - r, y - r + i * r / 15, 2 * r, random() * r / 10);
        }
      } else {
        for (let i = 0; i < 210; i++)
          circle(x + (random() * 2 - 1) * r, y + (random() * 2 - 1) * r, random() ** 3 * .24 * r, "#1014261c");
      }
      const shadow = c.createRadialGradient(x - r * .61, y - r * .4, r * .25, x, y, r * 1.06);
      shadow.addColorStop(0, "#fff8e51a");
      shadow.addColorStop(.6, "#06182b22");
      shadow.addColorStop(1, "#010916ed");
      circle(x, y, r, shadow);
      c.restore();
      if (body === "Saturn") {
        c.beginPath();
        c.ellipse(x, y, r * 1.85, r * .36, -.36, -.97, Math.PI + .97);
        c.lineWidth = r * .21; c.strokeStyle = "#eddbbece"; c.stroke();
      }
    }
    if (event.other) {
      planet(event.target, 598, 205, 79);
      planet(event.other, 793, 110, 43);
    } else planet("Moon", 697, 178, 102);
  }
  return canvas;
}
