import { overlayAlpha } from "./cinematic-overlay.mjs";

// Camera durations are in output seconds. Only simulation time (UTC ms)
// changes speed, stops or jumps at a time action.
export function validTimeAction(action) {
  if (action?.type !== "time") return false;
  const { operation, value } = action;
  if (operation === "pause" || operation === "resume") return true;
  if (!Number.isFinite(value)) return false;
  if (operation === "utc") return Number.isFinite(+new Date(value));
  if (operation === "mission") return Number.isFinite(value * 1000);
  return operation === "speed" && value !== 0;
}

export function compileTimeline(actions, startTime, rate, missionStart) {
  const cuts = [], states = [];
  let start = 0, resume = rate || 1;
  // Sum offsets separately from the large UTC epoch. Avoid rounding away
  // fractional milliseconds at each cut in a slow-motion sequence.
  let epoch = startTime, elapsed = 0;
  for (const action of actions) {
    if (action.type === "time") {
      if (!validTimeAction(action)) epoch = NaN;
      else if (action.operation === "pause") rate = 0;
      else if (action.operation === "resume") rate = resume;
      else if (action.operation === "speed") resume = rate = action.value;
      else {
        epoch = action.operation === "utc" ? action.value
          : Number.isFinite(missionStart) ? missionStart + action.value * 1000 : NaN;
        elapsed = 0;
      }
    }
    const state = { start, startTime: epoch + elapsed, rate };
    states.push(state);
    if (action.type !== "time") {
      cuts.push({ ...state, shot: action });
      start += action.duration;
      elapsed += action.duration * 1000 * rate;
    }
  }
  states.push({ start, startTime: epoch + elapsed, rate });
  return { cuts, states };
}

// Resolve a cut once, so its camera and simulation time always agree,
// including at a decimal boundary such as 0.1 + 0.2 seconds.
export function cutAt(cuts, seconds) {
  if (!cuts?.length) return;
  const index = Math.max(0, cuts.findLastIndex(cut => cut.start <= seconds + 1e-10));
  const cut = cuts[index];
  const time = Math.max(0, Math.min(cut.shot.duration, seconds - cut.start));
  return { ...cut, index, time, utc: cut.startTime + time * 1000 * cut.rate };
}

export function timingError(cuts, bounds, fps) {
  if (!cuts.length) return "Add a camera movement to start the timeline.";
  if (!Number.isInteger(fps) || fps < 1 || fps > 240) return "Choose a whole frame rate from 1 to 240 fps.";
  const inside = time => Number.isFinite(+new Date(time)) && (!bounds || time >= bounds.start && time <= bounds.end);
  for (const [index, { start, startTime, rate, shot }] of cuts.entries()) {
    const label = "Shot " + (index + 1);
    if (!Number.isFinite(rate) || !Number.isFinite(startTime)) return label + " needs a valid time and speed.";
    if (!Number.isFinite(shot.duration) || shot.duration * fps < 1 - 1e-9)
      return label + " must last at least one frame.";
    const o = shot.overlay;
    if (o?.text.trim()) {
      if (o.start >= shot.duration || o.start + (o.duration ?? 0) > shot.duration + 1e-10)
        return label + " text must start and finish within the shot.";
      // The first frame can be transparent at the start of a fade. Check
      // the next frame as well, on the timeline's actual output grid.
      const first = Math.ceil((start + o.start) * fps - 1e-9);
      if (!overlayAlpha(shot, first / fps - start) && !overlayAlpha(shot, (first + 1) / fps - start))
        return label + " text misses every frame. Extend its duration, adjust its start or turn off Fade in.";
    }
    // The frame grid belongs to the whole clip. A cut may land partway
    // through a frame interval. Its first and last samples are inclusive.
    const lastFrame = Math.ceil((start + shot.duration) * fps - 1e-9) - 1;
    const lastTime = startTime + Math.max(0, lastFrame / fps - start) * 1000 * rate;
    if (!inside(Math.round(startTime)) || !inside(Math.round(lastTime)))
      return label + " goes beyond the timeline. Shorten it, change speed or choose another start time.";
  }
}
