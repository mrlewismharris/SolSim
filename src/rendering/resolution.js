const resolution = document.getElementById("resolution");
const filter = document.getElementById("stretchFilter");
const output = document.getElementById("scaledSpace");
let context;

const ticks = document.getElementById("resolutionTicks");
const presets = document.querySelectorAll("#resolutionPresets button");
let percent = 100;
let limit = Infinity;
let nativeWidth, nativeHeight;

function dimensions(value) {
  const width = Math.max(1, Math.round(innerWidth * devicePixelRatio * value / 100));
  const height = Math.max(1, Math.round(innerHeight * devicePixelRatio * value / 100));
  const scale = Math.min(1, limit / Math.max(width, height));
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
}

export function setResolution(value) {
  percent = Number.isFinite(value) && value > 0 ? value : 100;
  [nativeWidth, nativeHeight] = dimensions(100);
  const stops = new Set();
  for (const button of presets) {
    const width = Number(button.dataset.width);
    const value = width ? width * 100 / (innerWidth * devicePixelRatio || 1) : 100;
    const [w, h] = dimensions(value);
    button.title = `${w} × ${h} · ${formatPercent(value)}`;
    button.onclick = () => {
      resolution.value = value;
      resolution.dispatchEvent(new Event("change", { bubbles: true }));
    };
    stops.add(value);
  }
  resolution.min = Math.min(25, ...stops);
  resolution.max = Math.max(...stops);
  ticks.replaceChildren(...Array.from(stops, value => new Option("", value)));
  resolution.value = percent;
  previewResolution();
}

function formatPercent(value) {
  return Number(value.toFixed(2)) + "%";
}

// Preview while dragging. Reallocate the WebGL buffers only on release.
export function previewResolution() {
  const value = resolution.valueAsNumber;
  const [w, h] = dimensions(value);
  const label = formatPercent(value);
  document.getElementById("resolutionValue").value = label;
  resolution.setAttribute("aria-valuetext", `${label}, ${w} by ${h}`);
  const mode = w === nativeWidth && h === nativeHeight ? "Native"
    : value > 100 ? "Supersampling" : "Upscaling";
  document.getElementById("renderInfo").textContent = `${w} × ${h} · ${mode}`;
  for (const button of presets) {
    button.setAttribute("aria-pressed", (Number(button.dataset.width) || nativeWidth) === w);
  }
}

export function sizeDisplay(renderer, previewAspect) {
  limit = renderer.capabilities.maxTextureSize;
  setResolution(percent);
  let [w, h] = dimensions(resolution.valueAsNumber);
  // Fit the shot inside the normal rendering budget. Stretching through
  // scaledSpace would undo the letterboxing on non-native displays.
  if (previewAspect) {
    if (w / h > previewAspect) w = Math.max(1, Math.round(h * previewAspect));
    else h = Math.max(1, Math.round(w / previewAspect));
  }
  const canvas = renderer.domElement;
  if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);

  const direct = !!previewAspect || (w === nativeWidth && h === nativeHeight);
  canvas.style.objectFit = previewAspect ? "contain" : "";
  output.hidden = direct;
  canvas.style.opacity = direct ? "" : "0";
  filter.disabled = direct || resolution.disabled;
  // Release the presentation buffer when rendering directly at display size.
  if (output.width !== (direct ? 0 : nativeWidth)) output.width = direct ? 0 : nativeWidth;
  if (output.height !== (direct ? 0 : nativeHeight)) output.height = direct ? 0 : nativeHeight;
  if (!direct) {
    context ??= output.getContext("2d", { alpha: false });
    context.imageSmoothingEnabled = filter.value !== "nearest";
    if (context.imageSmoothingEnabled) context.imageSmoothingQuality = filter.value;
  }
}

// Copy after all effects, before WebGL discards the drawing buffer.
export function presentFrame(renderer) {
  if (!output.hidden) context.drawImage(renderer.domElement, 0, 0, output.width, output.height);
}
