import { downloadLimit, supportsVideo } from "../rendering/video-export.js";
import { sampleCount } from "../rendering/video-sampling.mjs";
import { previewVideo, supportsVideoSampling } from "../rendering/scene.js";
import { duration as shotDuration } from "../camera/cinematic.mjs";
import { overlayError } from "../rendering/cinematic-overlay.js";
import { timingError } from "../camera/cinematic-time.mjs";
import { setupCinematicTooltips } from "./cinematic-tooltips.js";
import { setupInstruments } from "./cinematic-instruments.js";
import { playPreview } from "./cinematic-preview.js";
import { validateCameraMinimum } from "./cinematic-cards.js";
import { setupTimeline } from "./cinematic-timeline.js";
import { cinematicQuality } from "./panels.js";
import "../styles/cinematic-mode.css";

const $ = id => document.getElementById(id);
const startLabel = time => "Start · " + new Date(time).toISOString().replace("T", " ").replace("Z", " UTC");

function cameraName(view) {
  if (view.system) return "Solar system";
  if (view.broadcast === "auto" || view.broadcast === "staging") return "Auto-switch cameras";
  if (view.broadcast) return $("broadcastCamera").selectedOptions[0]?.text ?? "Mission camera";
  const name = document.querySelector("nav .active")?.textContent.trim() ?? "Current camera";
  const subject = view.mode === "ground" ? $("location").textContent.trim() : view.subject?.name ?? "ISS";
  return subject ? name + " · " + subject : name;
}

function readSettings(shots) {
  const size = $("cinematicSize").value;
  const [width, height] = size === "custom"
    ? [$("cinematicWidth").valueAsNumber, $("cinematicHeight").valueAsNumber]
    : size.split("x").map(Number);
  const fps = $("cinematicFps").valueAsNumber;
  const duration = shots ? shotDuration(shots) : $("cinematicDuration").valueAsNumber;
  // Include the last partial frame so a one-frame shot following a
  // fractional cut always has a frame timestamp of its own.
  const frames = shots ? Math.ceil(fps * duration - 1e-9) : Math.round(fps * duration);
  const quality = $("cinematicQuality").value;
  // Presets scale the target bitrate with the number of pixels per second.
  const mbps = quality === "custom" ? $("cinematicBitrate").valueAsNumber
    : Math.min(500, Math.max(.1, Math.round(width * height * fps * +quality / 1e5) / 10));
  return {
    width, height, fps, duration, shots, frames, bitrate: Math.round(mbps * 1e6),
    cameraMode: $("cinematicBehavior").value,
    rate: $("cinematicRate").valueAsNumber, format: $("cinematicFormat").value,
    spatialSamples: +$("cinematicSpatial").value, temporalSamples: +$("cinematicTemporal").value,
    shutterAngle: $("cinematicShutter").valueAsNumber || 0,
  };
}

function validateTiming({ frames, shots, cuts, startTime, bounds, rate, fps, width, height }) {
  if (!$("cinematicFps").validity.valid) return "Choose a whole frame rate from 1 to 240 fps.";
  if ((!shots && !$("cinematicDuration").validity.valid) || !Number.isSafeInteger(frames) || !frames
      || shots?.some(shot => shot.duration * fps < 1 - 1e-9))
    return "Each shot must last at least one frame.";
  if (!rate) return "Use a positive speed to go forward or a negative speed to rewind.";
  if (cuts) return timingError(cuts, bounds, fps) || overlayError(cuts, width, height);
  const end = startTime + Math.round((frames - 1) * 1000 / fps * rate);
  if (bounds && (end < bounds.start || end > bounds.end))
    return "The clip goes beyond the timeline. Shorten it, change speed or choose another start time.";
}

function validateExport({ frames, fps, bitrate }) {
  if (!globalThis.isSecureContext) return "Open SolSim over HTTPS or on localhost to export video.";
  if (!globalThis.VideoEncoder || !globalThis.VideoFrame) return "This browser doesn’t support WebCodecs video export.";
  if (!$("cinematicShutter").checkValidity()) return "Choose a shutter angle from 0° to 360°.";
  if (!$("cinematicBitrate").checkValidity()) return "Choose 0.1 to 500 Mbps in steps of 0.1.";
  if (frames / fps * bitrate / 8 > downloadLimit)
    return "The estimated size exceeds the 512 MiB download limit. Reduce duration or bitrate.";
}

export function setupCinematicMode(view, freeze, run, previewTimeline, editTimeline) {
  const dialog = $("cinematicMode"), form = $("cinematicForm"), format = $("cinematicFormat");
  const start = $("startCinematic"), cancel = $("cancelCinematic"), close = $("closeCinematic");
  const toggle = $("toggleCinematic"), play = $("previewCinematic"), stop = $("stopPreview");
  const playShot = $("previewShot"), scope = $("previewScope");
  const drawer = $("cinematicDrawer"), playback = $("cinematicPlayback");
  const bar = $("cinematicBar"), status = $("cinematicStatus"), estimate = $("cinematicEstimate");
  const work = $("cinematicWork"), exposure = $("cinematicExposureTime");
  const lens = { exposure: $("cinematicExposure"), bloom: $("cinematicBloom"), dof: $("cinematicDof") };
  let clock, wasHidden, job, settings, restoreQuality, supportedEncoding;
  const instruments = setupInstruments();
  const timeline = setupTimeline(view, editTimeline, capture, initial => {
    preview();
    configure(initial);
  }, message, instruments);
  setupCinematicTooltips(dialog);
  // Validate before the timeline reads the field and stops the input event.
  form.addEventListener("input", event => validateCameraMinimum(event.target), true);

  function capture(index) {
    const shots = timeline.shots;
    const settings = readSettings(index == null ? shots : [shots[index]]);
    settings.instruments = instruments.layout;
    // A single-shot preview inherits all previous jumps and speed changes.
    const cuts = index == null ? timeline.cuts : [{ ...timeline.cuts[index], start: 0 }];
    const startTime = index == null ? timeline.startTime : cuts[0].startTime;
    return { ...settings, ...view.cinematicPreview, startTime, cuts, bounds: clock.bounds };
  }

  function message(text, error = false) {
    status.classList.toggle("error", error);
    status.textContent = text;
  }

  function preview() {
    const photo = { focusX: .5, focusY: .5, focusTarget: $("cinematicFocus").value };
    for (const [key, input] of Object.entries(lens)) {
      const value = photo[key] = input.valueAsNumber;
      const label = key === "exposure" ? value.toFixed(1) + " EV" : value ? value + "%" : "Off";
      input.setAttribute("aria-valuetext", label);
      dialog.querySelector('output[for="' + input.id + '"]').value = label;
    }
    view.cinematicPreview = photo;
  }

  async function configure(initial = false) {
    timeline.updateOutput();
    for (const input of [$("cinematicWidth"), $("cinematicHeight"), $("cinematicBitrate")]) {
      const select = input === $("cinematicBitrate") ? $("cinematicQuality") : $("cinematicSize");
      input.disabled = input.parentElement.hidden = select.value !== "custom";
    }
    const options = settings = capture();
    $("cinematicCamera").textContent = options.cameraMode === "auto" ? "Auto-switch cameras"
      : !options.shots ? cameraName(view)
      : (view.system ? "Solar system" : view.subject?.name ?? "ISS") + " · " +
        options.shots.length + (options.shots.length === 1 ? " shot" : " shots");
    $("cinematicStart").textContent = startLabel(options.startTime);
    playShot.hidden = !options.shots;
    play.querySelector("span").textContent = options.shots ? "Preview timeline" : "Preview";
    const { frames, fps, bitrate, temporalSamples, shutterAngle } = options;
    $("cinematicShutter").disabled = temporalSamples === 1;
    if (temporalSamples === 1) exposure.value = "Off";
    else if (!$("cinematicShutter").validity.valid || !$("cinematicFps").validity.valid) exposure.value = "—";
    else exposure.value = shutterAngle ? Number((1000 * shutterAngle / 360 / fps).toPrecision(3)) + " ms" : "Off";
    playShot.disabled = play.disabled = start.disabled = true;
    work.textContent = estimate.textContent = "";
    if (!$("cinematicWidth").checkValidity() || !$("cinematicHeight").checkValidity())
      return message("Use even dimensions between 16 and 8192 pixels.", true);
    previewVideo(options.width, options.height);
    if (options.shots?.length && timeline.selectedIndex >= 0) {
      const index = timeline.selectedIndex;
      playShot.disabled = !!(timeline.validate(index) || validateTiming(capture(index)));
    }
    const problem = timeline.validate() || validateTiming(options);
    if (problem) return message(problem, true);
    play.disabled = false;
    const exportError = validateExport(options);
    if (exportError) return message(exportError, true);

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

    // Camera and clock edits leave the video encoder configuration intact.
    // Pausing the start clock to render must not disable the submit button.
    const encoding = [options.format, options.width, options.height, fps, bitrate].join("/");
    if (supportedEncoding === encoding) {
      start.disabled = false;
      return message("");
    }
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
        return configure();
      }
      if (settings !== options) return; // A newer edit superseded this check.
      supportedEncoding = encoding;
      message("");
      start.disabled = false;
    } catch (error) {
      if (settings === options) message("Couldn’t check video support. " + error.message, true);
    }
  }
  form.oninput = e => {
    if (e.target.closest("#cinematicPresets, #cinematicInstruments")) return;
    if (e.target.closest("#cinematicLens")) preview();
    else configure();
  };
  toggle.onclick = () => {
    form.hidden = !form.hidden;
    dialog.classList.toggle("controlsHidden", form.hidden);
    toggle.ariaExpanded = String(!form.hidden);
    toggle.title = toggle.ariaLabel = form.hidden ? "Show controls" : "Hide controls";
  };

  function busy(rendering) {
    dialog.classList.toggle("cinematicBusy", rendering);
    $("cinematicSettings").hidden = play.hidden = start.hidden = close.hidden = toggle.hidden = rendering;
    playShot.hidden = rendering || !timeline.shots;
    $("cinematicProgress").hidden = cancel.hidden = !rendering;
    cancel.disabled = false;
    (rendering ? cancel : start).focus();
  }

  play.onclick = playShot.onclick = async event => {
    const button = event.currentTarget;
    if (job || button.disabled) return;
    timeline.pauseClock();
    if (button.disabled) return;
    const index = button === playShot ? timeline.selectedIndex : undefined;
    const options = capture(index);
    scope.hidden = !options.shots;
    scope.title = startLabel(options.startTime);
    timeline.suspend();
    job = new AbortController();
    dialog.classList.add("cinematicBusy", "previewing");
    drawer.inert = true;
    playback.hidden = false;
    try {
      await previewTimeline(options, draw => playPreview(options, index, job.signal, draw));
    } catch (error) {
      if (error.name !== "AbortError") message("Couldn’t preview. " + error.message, true);
    } finally {
      job.abort(); // Release preview controls on natural completion too.
      job = null;
      playback.hidden = true;
      dialog.classList.remove("cinematicBusy", "previewing");
      drawer.inert = false;
      timeline.resume();
      button.focus({ preventScroll: true });
    }
  };
  stop.onclick = () => job?.abort();

  form.onsubmit = async event => {
    event.preventDefault();
    if (job || start.disabled) return;
    timeline.pauseClock();
    if (start.disabled) return;
    const options = capture();
    timeline.suspend();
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
      timeline.resume();
    }
  };

  cancel.onclick = () => {
    cancel.disabled = true;
    message("Cancelling…");
    job.abort();
  };
  dialog.oncancel = event => {
    if (!job && !timeline.placing) return;
    event.preventDefault();
    if (timeline.placing) timeline.cancelPlacement();
    else if (!playback.hidden) stop.click();
    else cancel.click();
  };
  dialog.onclick = e => e.stopPropagation();
  // Cancelling disables the focused button and can send shortcuts to the page.
  const stopShortcut = event => {
    if (event.key.startsWith("Arrow") && event.target.closest("#cinematicInstrumentsLayer")) return;
    if (event.target.closest(".curveHandle, .routeMap, #motionInspector")) return;
    event.stopPropagation();
  };
  dialog.addEventListener("keydown", event => event.stopPropagation());
  // Cinematic playback and the start-time clock never seek the live simulator.
  function editorKeys(event) {
    if (!dialog.open) return;
    if (event.key === " " && event.target.closest("#cinematicInstruments, #outputEditor, #outputPresets, #cinematicPresets, .aimPrompt, .studioChrome, #motionInspector")) {
      // Keep native keyboard activation for checkboxes and the disclosure.
      event.stopImmediatePropagation();
      return;
    }
    if (event.target.matches("textarea")) return;
    if (event.target.matches('input[type="text"]')) {
      if (event.key === "Enter" && form.contains(event.target)) {
        event.preventDefault();
        event.target.blur();
      }
      return;
    }
    if (event.key !== " ") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== "keydown" || event.repeat || event.isComposing
        || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!playback.hidden) $("pausePreview").click();
    else if (!job && !timeline.placing) timeline.toggleClock();
  }
  window.addEventListener("keydown", editorKeys, true);
  window.addEventListener("keyup", editorKeys, true);
  close.onclick = () => dialog.close();
  dialog.onclose = () => {
    window.removeEventListener("keydown", stopShortcut, true);
    timeline.close();
    instruments.close();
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
    supportedEncoding = null;
    restoreQuality = cinematicQuality();
    wasHidden = document.body.classList.contains("ui-hidden");
    document.body.classList.add("ui-hidden");
    $("cinematicRate").value = clock.rate || 1;
    lens.exposure.value = lens.dof.value = 0;
    lens.bloom.value = view.system ? 0 : $("bloomAmount").value;
    if (form.hidden) toggle.click();
    instruments.open(view, clock);
    timeline.open(clock);
    dialog.showModal();
    window.addEventListener("keydown", stopShortcut, true);
    $("cinematicSettings").scrollTop = 0;
  };
}
