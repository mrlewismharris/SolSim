import { Vector3 } from "three";
import { artemis1 } from "../spacecraft/artemis-events.mjs";
import { artemisOrbit } from "../spacecraft/artemis-orbit.js";
import { orionStates } from "../spacecraft/artemis-ephemeris.mjs";
import { artemis2 } from "../spacecraft/artemis2-events.mjs";
import { artemis2Orbit } from "../spacecraft/artemis2-orbit.js";
import { orionStates as crewStates } from "../spacecraft/artemis2-ephemeris.mjs";
import { distance } from "./units.mjs";

// Rotate each sample into the Earth–Moon line of its own date. In this
// view the Moon stays on the right and the retrograde loop is legible.
// Foreshorten the transverse axis and scale by separation, so the two bodies stay still as lunar range varies.
export function artemisProjection({ point, moon }) {
  const line = moon.clone().normalize();
  const transverse = new Vector3(0, 1, 0).cross(line).normalize();
  return { x: 30 + 206 * point.dot(line) / moon.length(),
    y: 63 - 115 * point.dot(transverse) / moon.length() };
}

const courses = new Map();
function samples({ artemis2: crew, e }) {
  const mission = crew ? artemis2 : artemis1;
  if (courses.has(mission)) return courses.get(mission);
  const orbit = crew ? artemis2Orbit : artemisOrbit;
  // Artemis II's position record starts a full checkout orbit before TLI.
  const path = (crew ? crewStates : orionStates).map(row => row[0])
    .filter(t => t > e.tli && t < e.entry);
  const course = [e.tli, ...path, e.entry].map(t => {
    const f = orbit(new Date(mission.start + Math.round(1000 * t))).pos.flight;
    return { t, ...artemisProjection(f) };
  });
  courses.set(mission, course);
  return course;
}

export function createArtemisTrack(canvas, earth) {
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  const dot = (x, y, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  let previous, previousCourse;
  return f => {
    const course = samples(f);
    if (previous === f.t && previousCourse === course) return;
    previous = f.t;
    previousCourse = course;
    const { x, y } = artemisProjection(f);
    ctx.clearRect(0, 0, 310, 150);
    earth(ctx, 30, 63, 14, { latitude: .2, longitude: -1.4 });
    dot(236, 63, 6, "#b5c1d2");
    ctx.strokeStyle = "#61e1ff";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const p of course) {
      if (p.t > f.t) break;
      ctx.lineTo(p.x, p.y);
    }
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (const p of course) if (p.t > f.t) ctx.lineTo(p.x, p.y);
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    dot(x, y, 6, "#082339");
    dot(x, y, 4, "#ffca79");
    ctx.font = "600 12px Inter Variable, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#dbeaff";
    ctx.fillText("Earth", 30, 91);
    ctx.fillText("Moon", 236, 37);
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffca79";
    ctx.fillText(f.artemis2 ? "Integrity" : "Orion", 3, 16);
    ctx.fillStyle = "#dbeaff";
    ctx.fillText("To Moon · " + distance(f.point.distanceTo(f.moon) - 1737.4, 0), 3, 145);
  };
}
