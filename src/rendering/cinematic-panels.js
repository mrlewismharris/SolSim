import { instrumentRect, instrumentSizes } from "../camera/cinematic-instruments.mjs";
import { drawInstrument } from "./cinematic-instruments.js";

// Draw the same instrument on an editor canvas or on the resolved video
// frame. Each panel has its own coordinate system and drawing state.
export function drawPanel(ctx, id, rect, frame) {
  const size = instrumentSizes[id];
  ctx.save();
  ctx.translate(rect.x, rect.y);
  ctx.scale(rect.width / size.width, rect.height / size.height);
  drawInstrument(ctx, id, frame);
  ctx.restore();
}

export function drawPanels(ctx, layout, frame) {
  const { width, height } = ctx.canvas;
  for (const id of Object.keys(instrumentSizes)) {
    if (layout[id]?.enabled) drawPanel(ctx, id, instrumentRect(id, layout[id], width, height), frame);
  }
}
