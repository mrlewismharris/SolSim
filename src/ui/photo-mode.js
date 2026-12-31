import { isTracking } from "../camera/targets.js";
import { pickFrame, renderPhoto } from "../rendering/scene.js";
import { systemFov } from "../rendering/system-view.js";
import "../styles/photo-mode.css";

const $ = id => document.getElementById(id);
const tangent = degrees => Math.tan(degrees * Math.PI / 360);

function subjectName(view) {
  if (view.system) return "Solar system";
  if (view.skyEvent?.title) return view.skyEvent.title;
  if (isTracking() && !view.pair?.apollo) return $("object").selectedOptions[0]?.text ?? "Sky";
  if (view.mode === "ground") return view.body ? view.surfaceSite[0] : view.site.name;
  return view.subject?.name ?? "ISS";
}

function dimensions(longEdge) {
  const scale = longEdge ? longEdge / Math.max(innerWidth, innerHeight) : devicePixelRatio;
  return [innerWidth, innerHeight].map(value => Math.max(1, Math.round(value * scale)));
}

// Use the same typography and placement on the preview and exported canvas.
// The preview grid, focus indicator and controls never enter this layer.
function caption(ctx, subject, date) {
  const { width, height } = ctx.canvas;
  const unit = width < height ? width / 32 : height / 48;
  const x = unit * 1.7;
  let y = unit * 1.6;
  ctx.save();
  ctx.textBaseline = "top";
  ctx.shadowColor = "#000";
  ctx.shadowBlur = unit * .3;
  ctx.shadowOffsetY = unit * .08;
  ctx.fillStyle = "white";
  if ($("photoSubject").checked) {
    ctx.font = '650 ' + unit * 1.4 + 'px "Inter Variable", sans-serif';
    ctx.fillText(subject, x, y, width - x * 2);
    y += 1.85 * unit;
  }
  if ($("photoTime").checked) {
    const time = date.toLocaleString("en-GB", {
      year: "numeric", month: "short", day: "numeric", timeZone: "UTC",
      era: date.getUTCFullYear() < 1 ? "short" : undefined,
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
    ctx.font = '500 ' + unit + 'px "IBM Plex Mono", monospace';
    ctx.fillText(time + " UTC", x, y, width - x * 2);
  }
  ctx.restore();
}

function download(blob, date) {
  const link = document.createElement("a");
  link.download = "SolSim-" + date.toISOString().replaceAll(":", "-") + ".png";
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function setupPhotoMode(view, freeze) {
  const dialog = $("photoMode"), frame = $("photoFrame"), overlay = $("photoCaption");
  const save = $("capturePhoto"), toggle = $("togglePhoto"), status = $("photoStatus");
  const fov = $("photoFov"), focus = $("photoFocus"), size = $("photoSize");
  let clock, subject, initialFov, wasHidden, drag, timer;
  const inputs = {
    exposure: $("photoExposure"), fov, bloom: $("photoBloom"), dof: $("photoDof"),
  };

  function resize() {
    if (!dialog.open) return;
    for (const option of size.options) {
      option.textContent = (+option.value ? "" : "Display · ") + dimensions(+option.value).join(" × ");
    }
    previewCaption();
  }
  function previewCaption() {
    overlay.hidden = !$("photoSubject").checked && !$("photoTime").checked;
    if (overlay.hidden) return;
    [overlay.width, overlay.height] = dimensions(0);
    caption(overlay.getContext("2d"), subject, clock.frameDate);
  }
  addEventListener("resize", resize);
  $("photoSubject").onchange = $("photoTime").onchange = previewCaption;
  $("photoGrid").onchange = () => frame.classList.toggle("grid", $("photoGrid").checked);

  function setFocus(x, y) {
    view.photo.focusX = x;
    view.photo.focusY = y;
    focus.style.left = x * 100 + "%";
    focus.style.top = y * 100 + "%";
  }
  function update(key, x = .5, y = .5) {
    const input = inputs[key], value = input.valueAsNumber;
    const photo = view.photo;
    photo[key] = value;
    if (key === "fov") {
      // Zoom around the cursor (centre for the slider), even after panning.
      const scale = tangent(initialFov) / tangent(value);
      const ratio = scale / photo.scale;
      photo.x = photo.x * ratio + (x - .5) * (1 - ratio);
      photo.y = photo.y * ratio + (y - .5) * (1 - ratio);
      photo.scale = scale;
    }
    if (key === "dof") {
      focus.hidden = !value;
      const touch = matchMedia("(pointer: coarse)").matches;
      $("photoHint").textContent = value
        ? touch ? "Drag to pan. Tap to focus." : "Drag to pan. Scroll to zoom. Click to focus."
        : touch ? "Drag to pan. Adjust Field of view to zoom." : "Drag or use arrow keys to pan. Scroll to zoom.";
    }
    const text = key === "exposure" ? (value > 0 ? "+" : "") + value.toFixed(1) + " EV"
      : key === "fov" ? Number(value.toPrecision(3)) + "°"
      : !value ? "Off" : value + "%";
    input.setAttribute("aria-valuetext", text);
    document.querySelector('output[for="' + input.id + '"]').value = text;
  }
  for (const key in inputs) inputs[key].oninput = () => update(key);

  function reset() {
    Object.assign(view.photo, { x: 0, y: 0, scale: 1 });
    setFocus(.5, .5);
    inputs.exposure.value = inputs.dof.value = 0;
    inputs.bloom.value = view.system ? 0 : $("bloomAmount").value;
    // Telescope views can begin at a fraction of a degree.
    fov.min = Math.min(1, initialFov / 5);
    fov.max = Math.max(initialFov, Math.min(110, initialFov * 8));
    fov.value = initialFov;
    for (const key in inputs) update(key);
  }
  $("resetPhoto").onclick = reset;
  function expand(show) {
    toggle.ariaExpanded = String(show);
    toggle.title = toggle.ariaLabel = show ? "Hide controls" : "Show controls";
    $("photoControls").hidden = !show;
  }
  toggle.onclick = () => expand($("photoControls").hidden);

  frame.onpointerdown = e => {
    if (e.button !== 0 || !e.isPrimary) return;
    frame.focus({ preventScroll: true });
    frame.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: view.photo.x, top: view.photo.y };
  };
  frame.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    view.photo.x = drag.left + dx / innerWidth;
    view.photo.y = drag.top + dy / innerHeight;
  };
  frame.onpointerup = e => {
    if (drag?.id === e.pointerId && !drag.moved)
      setFocus(e.clientX / innerWidth, e.clientY / innerHeight);
  };
  frame.onlostpointercapture = () => { drag = null; };
  frame.onwheel = e => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    fov.value = Math.atan(tangent(view.photo.fov) * Math.exp(e.deltaY * unit * .0015)) * 360 / Math.PI;
    update("fov", e.clientX / innerWidth, e.clientY / innerHeight);
  };
  // While encoding the disabled Save button can leave focus on <body>.
  // Keep shortcuts from reaching the simulation even in that case.
  function photoKey(e) {
    e.stopPropagation();
    if (e.target === frame && e.key.startsWith("Arrow")) {
      e.preventDefault();
      const step = e.shiftKey ? 1 : 12;
      view.photo.x += (Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft")) * step / innerWidth;
      view.photo.y += (Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp")) * step / innerHeight;
    }
  }
  dialog.onclick = e => e.stopPropagation();
  $("closePhoto").onclick = () => dialog.close();
  dialog.onclose = () => {
    window.removeEventListener("keydown", photoKey, true);
    document.body.classList.toggle("ui-hidden", wasHidden);
    view.photo = drag = null;
    overlay.width = overlay.height = 0;
    clock.resume();
  };

  function message(text) {
    clearTimeout(timer);
    status.textContent = text;
    timer = setTimeout(() => { status.textContent = ""; }, 3500);
  }
  save.onclick = () => {
    const photo = view.photo;
    const date = clock.frameDate;
    save.disabled = true;
    save.querySelector("span").textContent = "Saving…";
    function complete(blob) {
      if (blob) download(blob, date);
      if (view.photo !== photo) return;
      save.disabled = false;
      save.querySelector("span").textContent = "Save PNG";
      message(blob ? "PNG ready" : "Couldn’t save this shot. Try a smaller resolution.");
    }
    // The next frame has fresh positions for the paused instant. Render a
    // full-resolution copy before the usual preview, then encode off-thread.
    photo.capture = draw => {
      photo.capture = null;
      try {
        const ctx = renderPhoto(...dimensions(+size.value), draw);
        caption(ctx, subject, date);
        ctx.canvas.toBlob(complete, "image/png");
      } catch (error) {
        console.warn("Photo export failed", error);
        complete(null);
      }
    };
  };

  return () => {
    if (dialog.open) return;
    clock = freeze();
    subject = subjectName(view);
    initialFov = view.system ? systemFov : pickFrame().camera.fov;
    wasHidden = document.body.classList.contains("ui-hidden");
    document.body.classList.add("ui-hidden");
    view.photo = { now: performance.now() };
    save.disabled = false;
    save.querySelector("span").textContent = "Save PNG";
    status.textContent = "";
    expand(true);
    reset();
    dialog.showModal();
    $("photoControls").scrollTop = 0;
    window.addEventListener("keydown", photoKey, true);
    resize();
  };
}
