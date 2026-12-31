import { downloadLimit, supportsVideo } from "../rendering/video-export.js";
import { sampleCount } from "../rendering/video-sampling.mjs";
import { previewVideo, supportsVideoSampling } from "../rendering/scene.js";
import { cinematicQuality } from "./panels.js";
import "../styles/cinematic-mode.css";

const $ = id => document.getElementById(id);

function cameraName(view) {
  if (view.system) return "Solar system";
  if (view.broadcast === "auto" || view.broadcast === "staging") return "Auto-switch cameras";
  if (view.broadcast) return $("broadcastCamera").selectedOptions[0]?.text ?? "Mission camera";
  const name = document.querySelector("nav .active")?.textContent.trim() ?? "Current camera";
  const subject = view.mode === "ground" ? $("location").textContent.trim() : view.subject?.name ?? "ISS";
  return subject ? name + " · " + subject : name;
}

function readSettings() {
  const size = $("cinematicSize").value;
  const [width, height] = size === "custom"
    ? [$("cinematicWidth").valueAsNumber, $("cinematicHeight").valueAsNumber]
    : size.split("x").map(Number);
  const fps = $("cinematicFps").valueAsNumber, duration = $("cinematicDuration").valueAsNumber;
  const quality = $("cinematicQuality").value;
  // Presets scale the target bitrate with the number of pixels per second.
  const mbps = quality === "custom" ? $("cinematicBitrate").valueAsNumber
    : Math.min(500, Math.max(.1, Math.round(width * height * fps * +quality / 1e5) / 10));
  return {
    width, height, fps, duration, frames: Math.round(fps * duration), bitrate: Math.round(mbps * 1e6),
    rate: $("cinematicRate").valueAsNumber, format: $("cinematicFormat").value,
    spatialSamples: +$("cinematicSpatial").value, temporalSamples: +$("cinematicTemporal").value,
    shutterAngle: $("cinematicShutter").valueAsNumber || 0,
  };
}

function validate({ frames, rate, fps, bitrate }, { date, bounds }) {
  if (!globalThis.isSecureContext) return "Open SolSim over HTTPS or on localhost to export video.";
  if (!globalThis.VideoEncoder || !globalThis.VideoFrame) return "This browser doesn’t support WebCodecs video export.";
  if (!$("cinematicFps").validity.valid) return "Choose a whole frame rate from 1 to 240 fps.";
  if (!$("cinematicShutter").checkValidity()) return "Choose a shutter angle from 0° to 360°.";
  if (!$("cinematicBitrate").checkValidity()) return "Choose 0.1 to 500 Mbps in steps of 0.1.";
  if (!$("cinematicDuration").validity.valid || !Number.isSafeInteger(frames) || !frames)
    return "Choose a duration of at least one frame.";
  if (!rate) return "Use a positive speed to go forward or a negative speed to rewind.";
  const end = +date + Math.round((frames - 1) * 1000 / fps * rate);
  if (bounds && (end < bounds.start || end > bounds.end))
    return "The clip goes beyond the timeline. Shorten it, change speed or choose another start time.";
  if (frames / fps * bitrate / 8 > downloadLimit)
    return "The estimated size exceeds the 512 MiB download limit. Reduce duration or bitrate.";
}

export function setupCinematicMode(view, freeze, run) {
  const dialog = $("cinematicMode"), form = $("cinematicForm"), format = $("cinematicFormat");
  const start = $("startCinematic"), cancel = $("cancelCinematic"), close = $("closeCinematic");
  const toggle = $("toggleCinematic");
  const bar = $("cinematicBar"), status = $("cinematicStatus"), estimate = $("cinematicEstimate");
  const work = $("cinematicWork"), exposure = $("cinematicExposureTime");
  const lens = { exposure: $("cinematicExposure"), bloom: $("cinematicBloom"), dof: $("cinematicDof") };
  let clock, wasHidden, job, settings, restoreQuality;

  function message(text, error = false) {
    status.classList.toggle("error", error);
    status.textContent = text;
  }

  function preview() {
    const photo = { focusX: .5, focusY: .5 };
    for (const [key, input] of Object.entries(lens)) {
      const value = photo[key] = input.valueAsNumber;
      const label = key === "exposure" ? value.toFixed(1) + " EV" : value ? value + "%" : "Off";
      input.setAttribute("aria-valuetext", label);
      dialog.querySelector('output[for="' + input.id + '"]').value = label;
    }
    view.cinematicPreview = photo;
  }

  async function configure(initial = false) {
    for (const input of [$("cinematicWidth"), $("cinematicHeight"), $("cinematicBitrate")]) {
      const select = input === $("cinematicBitrate") ? $("cinematicQuality") : $("cinematicSize");
      input.disabled = input.parentElement.hidden = select.value !== "custom";
    }
    const options = settings = readSettings();
    const { frames, fps, bitrate, temporalSamples, shutterAngle } = options;
    $("cinematicShutter").disabled = temporalSamples === 1;
    if (temporalSamples === 1) exposure.value = "Off";
    else if (!$("cinematicShutter").validity.valid || !$("cinematicFps").validity.valid) exposure.value = "—";
    else exposure.value = shutterAngle ? Number((1000 * shutterAngle / 360 / fps).toPrecision(3)) + " ms" : "Off";
    start.disabled = true;
    work.textContent = estimate.textContent = "";
    if (!$("cinematicWidth").checkValidity() || !$("cinematicHeight").checkValidity())
      return message("Use even dimensions between 16 and 8192 pixels.", true);
    previewVideo(options.width, options.height);
    const problem = validate(options, clock);
    if (problem) return message(problem, true);

    const samples = sampleCount(options);
    if (samples > 1) {
      if (!supportsVideoSampling())
        return message("This device can’t combine samples. Turn off supersampling and motion blur.", true);
      work.textContent = samples.toLocaleString() + " renders per frame · up to "
        + (samples * frames).toLocaleString() + " total";
    }
    const seconds = frames / fps;
    const mb = seconds * bitrate / 8e6;
    estimate.textContent = frames.toLocaleString() + (frames === 1 ? " frame" : " frames")
      + " · " + +seconds.toFixed(3) + " s · " + bitrate / 1e6 + " Mbps · ≈ " + +mb.toFixed(1) + " MB";

    message("Checking encoder…");
    try {
      if (!await supportsVideo(options)) {
        if (settings !== options) return;
        const other = Array.from(format.options).find(item => item.value !== options.format);
        const supported = await supportsVideo({ ...options, format: other.value });
        if (settings !== options) return;
        if (!supported) return message("Try a lower resolution, frame rate or bitrate.", true);
        if (!initial) return message("This format is unavailable. Try " + other.text + ".", true);
        format.value = other.value;
      }
      if (settings !== options) return; // A newer edit superseded this check.
      message("");
      start.disabled = false;
    } catch (error) {
      if (settings === options) message("Couldn’t check video support. " + error.message, true);
    }
  }
  form.oninput = e => e.target.closest("#cinematicLens") ? preview() : configure();
  toggle.onclick = () => {
    form.hidden = !form.hidden;
    toggle.ariaExpanded = String(!form.hidden);
    toggle.title = toggle.ariaLabel = form.hidden ? "Show controls" : "Hide controls";
  };

  function busy(rendering) {
    $("cinematicSettings").hidden = start.hidden = close.hidden = toggle.hidden = rendering;
    $("cinematicProgress").hidden = cancel.hidden = !rendering;
    cancel.disabled = false;
    (rendering ? cancel : start).focus();
  }

  form.onsubmit = async event => {
    event.preventDefault();
    if (job || start.disabled) return;
    const options = { ...readSettings(), ...view.cinematicPreview, startTime: +clock.date, bounds: clock.bounds };
    const { width, height, fps, frames } = options;
    const samples = sampleCount(options);
    job = new AbortController();
    bar.max = frames;
    bar.value = 0;
    $("cinematicOutput").textContent = width + " × " + height + " · " + fps + " fps · " + options.format.toUpperCase();
    $("cinematicFrames").textContent = "Preparing " + frames.toLocaleString() + " frames…";
    $("cinematicSpeed").textContent = "Keep this tab open during export.";
    message("");
    busy(true);
    let first;
    function progress(completed, sampled = 0) {
      if (job.signal.aborted) return;
      const done = completed + sampled / samples;
      bar.value = done;
      $("cinematicFrames").textContent = completed.toLocaleString() + " / " + frames.toLocaleString() + " frames"
        + (sampled ? " · " + sampled + " / " + samples + " samples" : "");
      first ??= { time: performance.now(), done };
      const elapsed = (performance.now() - first.time) / 1000;
      if (completed === frames) $("cinematicSpeed").textContent = "Finishing video…";
      else if (done > first.done && elapsed > .5) {
        const speed = (done - first.done) / elapsed;
        const left = Math.round((frames - done) / speed);
        const pace = speed < 1 ? (1 / speed).toFixed(1) + " s/frame" : speed.toFixed(1) + " frames/s";
        $("cinematicSpeed").textContent = pace + " · About " +
          (left >= 60 ? Math.floor(left / 60) + " min " : "") + left % 60 + " s left";
      }
    }
    try {
      const result = await run(options, job.signal, progress);
      message(result === "saved" ? "Video saved." : "Video download started.");
    } catch (error) {
      if (error.name === "AbortError") message("Render cancelled.");
      else message("Couldn’t export video. " + error.message, true);
    } finally {
      job = null;
      busy(false);
    }
  };

  cancel.onclick = () => {
    cancel.disabled = true;
    message("Cancelling…");
    job.abort();
  };
  dialog.oncancel = event => {
    if (!job) return;
    event.preventDefault();
    cancel.click();
  };
  dialog.onclick = e => e.stopPropagation();
  // Cancelling disables the focused button and can send shortcuts to the page.
  const stopShortcut = event => event.stopPropagation();
  close.onclick = () => dialog.close();
  dialog.onclose = () => {
    window.removeEventListener("keydown", stopShortcut, true);
    settings = view.cinematicPreview = null;
    previewVideo();
    restoreQuality?.();
    document.body.classList.toggle("ui-hidden", wasHidden);
    clock.resume();
    if (!wasHidden) $("menuBtn").focus();
  };

  return () => {
    if (dialog.open) return;
    clock = freeze();
    restoreQuality = cinematicQuality();
    wasHidden = document.body.classList.contains("ui-hidden");
    document.body.classList.add("ui-hidden");
    $("cinematicStart").textContent = "Start · " + clock.date.toISOString().replace("T", " ").replace("Z", " UTC");
    $("cinematicCamera").textContent = cameraName(view);
    $("cinematicRate").value = clock.rate || 1;
    lens.exposure.value = lens.dof.value = 0;
    lens.bloom.value = view.system ? 0 : $("bloomAmount").value;
    if (form.hidden) toggle.click();
    preview();
    configure(true);
    dialog.showModal();
    window.addEventListener("keydown", stopShortcut, true);
    dialog.scrollTop = 0;
  };
}
