import { setText as write } from "./readout.js";
import "../styles/navball.css";
import { drawGimbal, gimbalReading } from "../rendering/gimbal.mjs";
import { navigation } from "../spacecraft/navigation.mjs";

const panel = document.getElementById("navball");
const primary = document.getElementById("navBody");
const topRow = document.getElementById("navTop");
const travelRow = document.getElementById("navTravel");
const canvas = panel.querySelector("canvas");
const ctx = canvas.getContext("2d");

function reading(row, angles) {
  const [, bearing, elevation] = row.cells;
  if (elevation.hidden !== !angles) {
    elevation.hidden = !angles;
    bearing.colSpan = angles ? 1 : 2;
  }
  const [heading, pitch] = gimbalReading(angles);
  write(bearing, heading);
  write(elevation, pitch);
}

export function updateGimbal(view, date, state, sample) {
  const unavailable = !state || state.pos.absent || view.mode === "ground" ||
    (view.body && !view.subject?.parent) || (state.pos.flight && !state.pos.flight.top);
  if (panel.hidden !== !!unavailable) panel.hidden = !!unavailable;
  if (panel.hidden || panel.classList.contains("suppressed") ||
      document.body.classList.contains("ui-hidden") || document.body.hasAttribute("data-chaptered")) return;
  const frame = navigation(date, state, view.subject?.parent, sample);
  write(primary, frame.body);
  reading(topRow, frame.top);
  reading(travelRow, frame.travel);
  ctx.setTransform(2, 0, 0, 2, 200, 200);
  ctx.clearRect(-100, -100, 200, 200);
  drawGimbal(ctx, frame);
}
