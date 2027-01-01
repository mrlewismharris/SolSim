// Sizes and insets are always in pixels of the final video, including
// when working in a smaller viewer or a low-resolution preview.
export function defaultOverlay() {
  return {
    text: "", corner: "bottom-left", font: "sans", style: "bold", size: 48,
    color: "#ffffff", x: 48, y: 48, start: 0, duration: null, fadeIn: .5, fadeOut: .5,
  };
}

export function validOverlay(o) {
  return o == null || (typeof o.text === "string"
    && ["top-left", "top-right", "bottom-left", "bottom-right"].includes(o.corner)
    && ["sans", "mono", "serif"].includes(o.font)
    && ["regular", "bold", "italic", "bold-italic"].includes(o.style)
    && typeof o.color === "string" && /^#[a-f\d]{6}$/i.test(o.color)
    && Number.isFinite(o.size) && o.size >= 1 && o.size <= 8192
    && [o.x, o.y, o.start, o.fadeIn, o.fadeOut].every(v => Number.isFinite(v) && v >= 0)
    && o.x <= 8191 && o.y <= 8191
    && (o.duration === null || (Number.isFinite(o.duration) && o.duration > 0)));
}

// Fade in output seconds. A simulation jump, freeze or reversal never
// changes this clock. Compress overlapping fades to meet at full opacity.
export function overlayAlpha({ overlay: o, duration }, time) {
  if (!o?.text.trim()) return 0;
  const length = Math.min(o.duration ?? Infinity, duration - o.start);
  const elapsed = time - o.start;
  if (elapsed < -1e-10 || elapsed >= length - 1e-10) return 0;
  const scale = Math.min(1, length / (o.fadeIn + o.fadeOut));
  return Math.max(0, Math.min(1, o.fadeIn ? elapsed / (scale * o.fadeIn) : 1,
    o.fadeOut ? (length - elapsed) / (scale * o.fadeOut) : 1));
}
