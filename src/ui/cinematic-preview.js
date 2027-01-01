import { formatUtc } from "./cinematic-clock.js";

const $ = id => document.getElementById(id);

// The preview has its own playhead in output seconds. The renderer maps
// that to simulation time, including speed, rewind and the selected cut.
export async function playPreview({ duration, cuts }, index, signal, draw) {
  const pause = $("pausePreview"), slider = $("previewScrub"), markers = $("previewCuts");
  const scope = $("previewScope"), timer = $("previewTime");
  const cards = document.querySelectorAll("#shotTimeline .cameraSegment");
  let current;
  let position = 0, paused = false, dragging = null, seeking = false, origin, request;

  slider.max = duration;
  markers.replaceChildren();
  for (const cut of cuts?.slice(1) ?? []) {
    const marker = document.createElement("span");
    marker.style.left = 100 * cut.start / duration + "%";
    markers.append(marker);
  }

  function progress(sample) {
    if (sample) $("previewUtc").textContent = formatUtc(sample.date) + " UTC";
    if (cuts) {
      const number = index ?? sample?.cut.index ?? 0;
      if (current !== cards[number]) {
        current?.classList.remove("playing");
        current = cards[number];
        current?.classList.add("playing");
      }
      const label = index == null
        ? "Timeline · Shot " + (number + 1) + " of " + cuts.length
        : "Shot " + (number + 1);
      if (scope.textContent !== label) scope.textContent = label;
    }
    const text = position.toFixed(1) + " / " + duration.toFixed(1) + " s";
    if (timer.value !== text) {
      timer.value = text;
      slider.setAttribute("aria-valuetext", text);
    }
    if (dragging == null) slider.value = position;
  }

  function showState() {
    const action = paused ? position === duration ? "Replay" : "Resume" : "Pause";
    pause.querySelector("span").textContent = action;
    pause.title = action + " preview (Space)";
    pause.classList.toggle("paused", paused);
  }

  $("previewUtc").textContent = "";
  progress();
  showState();
  pause.focus();
  try {
    await new Promise((resolve, reject) => {
      signal.throwIfAborted();
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      function schedule() {
        request ??= requestAnimationFrame(tick);
      }
      function tick(now) {
        request = null;
        const running = !paused && dragging == null;
        if (running) {
          origin ??= now - position * 1000;
          position = (now - origin) / 1000;
          if (position >= duration) return resolve();
        }
        try {
          const sample = draw(position, seeking);
          seeking = false;
          progress(sample);
          if (running) schedule();
        } catch (error) {
          reject(error);
        }
      }
      function update() {
        // Rebase on the next frame so time spent paused or dragging never
        // advances the clock. A paused seek paints just the requested frame.
        origin = undefined;
        if (dragging == null && position === duration) paused = true;
        showState();
        schedule();
      }
      pause.addEventListener("click", () => {
        paused = !paused;
        if (!paused && position === duration) {
          position = 0;
          seeking = true;
        }
        update();
      }, { signal });
      slider.addEventListener("input", () => {
        position = slider.valueAsNumber;
        seeking = true;
        update();
      }, { signal });
      slider.addEventListener("pointerdown", event => {
        if (!event.isPrimary || event.button !== 0) return;
        dragging = event.pointerId;
        update();
      }, { signal });
      function release(event) {
        if (dragging == null || (event.type !== "blur" && dragging !== event.pointerId)) return;
        dragging = null;
        update();
      }
      for (const event of ["pointerup", "pointercancel", "blur"])
        window.addEventListener(event, release, { signal });
      schedule();
    });
  } finally {
    cancelAnimationFrame(request);
    current?.classList.remove("playing");
  }
}
