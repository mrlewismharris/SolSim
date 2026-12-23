// The response is measured in real milliseconds, independent of playback rate.
// Exponential decay consumes the same fraction over equal intervals at any FPS.
export function response(ms, timeConstant) {
  return -Math.expm1(-ms / timeConstant);
}

export function cameraMotion(apply) {
  const pending = new Map();
  return {
    clear() {
      pending.clear();
    },
    queue(dx, dy, middle, pan, x, y) {
      // Different actions can overlap as the previous movement settles.
      const kind = middle ? "turn" : pan ? "pan" : x == null ? "keys" : "drag";
      const motion = pending.get(kind) ?? { dx: 0, dy: 0, middle, pan };
      motion.dx += dx;
      motion.dy += dy;
      motion.x = x;
      motion.y = y;
      pending.set(kind, motion);
    },
    advance(ms, strength) {
      if (!pending.size) return;
      const fraction = strength ? response(ms, 260 * strength) : 1;
      for (const [kind, m] of pending) {
        const done = fraction === 1 || Math.hypot(m.dx, m.dy) < 0.05;
        const dx = done ? m.dx : m.dx * fraction;
        const dy = done ? m.dy : m.dy * fraction;
        m.dx -= dx;
        m.dy -= dy;
        if (done) pending.delete(kind);
        // Follow the virtual pointer. Using the final pointer on every
        // frame would grab a different surface point on a globe each time.
        if (dx || dy) apply(dx, dy, m.middle, m.pan,
          m.x == null ? undefined : m.x - m.dx,
          m.y == null ? undefined : m.y - m.dy);
      }
    },
  };
}
