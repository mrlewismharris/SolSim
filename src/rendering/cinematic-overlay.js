import "@fontsource-variable/inter/wght-italic.css";
import "@fontsource/ibm-plex-mono/latin-500-italic.css";
import "@fontsource/ibm-plex-mono/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-700-italic.css";
import { overlayAlpha } from "../camera/cinematic-overlay.mjs";
import { hasInstruments } from "../camera/cinematic-instruments.mjs";
import { drawPanels } from "./cinematic-panels.js";

const families = {
  sans: '"Inter Variable", sans-serif',
  mono: '"IBM Plex Mono", monospace',
  serif: 'Georgia, serif',
};
const measure = document.createElement("canvas").getContext("2d");
const layer = document.getElementById("cinematicOverlay");
let displayed, layouts = new WeakMap();

function font(o) {
  const style = o.style.includes("italic") ? "italic " : "";
  const weight = o.style.includes("bold") ? 700 : o.font === "mono" ? 500 : 400;
  return style + weight + " " + o.size + "px " + families[o.font];
}

// Canvas measurements can initially use a fallback while a face is loading.
document.fonts.addEventListener("loadingdone", () => { layouts = new WeakMap(); });
export async function prepareOverlays({ cuts, width, height, instruments }) {
  if (hasInstruments(instruments)) {
    await Promise.all([document.fonts.load('500 14px "IBM Plex Mono"'), document.fonts.load('600 14px "Inter Variable"')]);
  }
  if (!cuts) return;
  await Promise.all(cuts.map(({ shot: { overlay: o } }) =>
    o?.text.trim() && document.fonts.load(font(o), o.text)));
  const error = overlayError(cuts, width, height);
  if (error) throw new Error(error);
}

// Measure the visible glyphs so that a baseline, descender or italic
// overhang doesn't silently change an inset chosen in output pixels.
function layout(o, width, height) {
  const face = font(o);
  const key = [width, height, face, o.color, o.corner, o.x, o.y, o.text].join("|");
  const saved = layouts.get(o);
  if (saved?.key === key) return saved;
  measure.font = face;
  const left = o.corner.endsWith("left"), top = o.corner.startsWith("top");
  const lines = [];
  const advance = Math.ceil(o.size * 1.25);
  let maxWidth = 0;
  for (const text of o.text.trim().split(/\r?\n/)) {
    const metrics = measure.measureText(text);
    const x = left ? o.x + metrics.actualBoundingBoxLeft : width - o.x - metrics.actualBoundingBoxRight;
    maxWidth = Math.max(maxWidth, metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight);
    lines.push({ text, x, metrics });
  }
  const ascent = lines[0].metrics.actualBoundingBoxAscent;
  const descent = lines.at(-1).metrics.actualBoundingBoxDescent;
  const span = (lines.length - 1) * advance;
  const baseline = top ? o.y + ascent : height - o.y - descent - span;
  const fits = o.x + maxWidth <= width && o.y + ascent + span + descent <= height;
  const result = { key, face, lines, advance, baseline, fits };
  layouts.set(o, result);
  return result;
}

export function overlayError(cuts, width, height) {
  for (const [index, { shot }] of cuts.entries()) {
    const o = shot.overlay;
    if (!o?.text.trim()) continue;
    if (!layout(o, width, height).fits)
      return "Shot " + (index + 1) + " text exceeds the video frame. Add a line break or reduce the font size or margins.";
  }
}

function paint(context, o, arrangement, opacity) {
  const { face, lines, baseline, advance } = arrangement;
  context.font = face;
  context.fillStyle = o.color;
  context.globalAlpha = opacity;
  context.shadowColor = "rgba(0,0,0,.9)";
  context.shadowBlur = Math.max(2, o.size * .1);
  context.shadowOffsetY = Math.max(1, o.size * .045);
  for (const [i, { text, x }] of lines.entries())
    context.fillText(text, x, baseline + i * advance);
}

// The transparent layer follows the same letterboxing as the WebGL canvas.
// Use CSS opacity to avoid repainting 4K text on every preview frame.
export function displayOverlay(cut, { width, height }, editing = false) {
  const o = cut?.shot.overlay;
  const composing = editing && document.activeElement?.matches(".segment.selected [data-overlay]");
  const alpha = composing ? 1 : cut ? overlayAlpha(cut.shot, cut.time) : 0;
  if (!alpha || !o?.text.trim() || !(width > 0 && width <= 8192 && height > 0 && height <= 8192)) {
    if (!layer.hidden) layer.hidden = true;
    return;
  }
  const arrangement = layout(o, width, height);
  if (displayed !== arrangement) {
    layer.width = width;
    layer.height = height;
    paint(layer.getContext("2d"), o, arrangement, 1);
    displayed = arrangement;
  }
  layer.style.opacity = alpha;
  if (layer.hidden) layer.hidden = false;
}

export function clearOverlay() {
  layer.hidden = true;
  if (displayed) layer.width = layer.height = 0;
  displayed = null;
}

// Composite only after resolving all spatial and temporal samples. Use
// the cut at the frame timestamp, never the final shutter subsample.
export function overlayCompositor() {
  let ctx;
  return (source, cut, instruments, frame) => {
    const alpha = cut && overlayAlpha(cut.shot, cut.time);
    if (!alpha && !frame) return source;
    const { width, height } = source;
    if (!ctx) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      ctx = canvas.getContext("2d", { alpha: false });
    }
    ctx.save();
    ctx.drawImage(source, 0, 0);
    if (alpha) {
      ctx.save();
      paint(ctx, cut.shot.overlay, layout(cut.shot.overlay, width, height), alpha);
      ctx.restore();
    }
    if (frame) drawPanels(ctx, instruments, frame);
    ctx.restore();
    return ctx.canvas;
  };
}
