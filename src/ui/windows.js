import "../styles/windows.css";
import { record } from "./history.js";

// Work in viewport pixels during the gesture, then convert to UI coordinates.
export function setupWindows() {
  const panels = document.querySelectorAll(
    "#inspect,#skyPanel,#traffic,#map,#telemetry,#profiler,#guide,#mission,#observer,#timePanel,#systemPanel,#ui > dialog",
  );
  const ui = document.getElementById("ui");
  const clamp = (value, max) => Math.max(0, Math.min(value, max));
  // Preserve the user's horizontal placement while the drawer takes space.
  const preferredLeft = new WeakMap();
  function placement(panel) {
    const placed = panel.classList.contains("placed");
    const { left, top, width, height } = panel.style;
    const x = preferredLeft.get(panel);
    return () => {
      panel.classList.toggle("placed", placed);
      Object.assign(panel.style, { left, top, width, height });
      if (placed) preferredLeft.set(panel, x);
      constrain();
    };
  }
  function place(panel, left, top) {
    const rect = panel.getBoundingClientRect();
    if (!rect.width) return;
    const scale = panel.currentCSSZoom || rect.width / panel.offsetWidth;
    panel.classList.add("placed");
    const x = clamp(left, ui.getBoundingClientRect().right - rect.width) / scale;
    preferredLeft.set(panel, x);
    panel.style.left = x + "px";
    panel.style.top = clamp(top, innerHeight - rect.height) / scale + "px";
  }
  function constrain() {
    const right = ui.getBoundingClientRect().right;
    for (const panel of panels) {
      if (!panel.classList.contains("placed")) continue;
      const rect = panel.getBoundingClientRect();
      if (!rect.width) continue;
      const scale = panel.currentCSSZoom || rect.width / panel.offsetWidth;
      const maxLeft = Math.max(0, (right - rect.width) / scale);
      panel.style.left = Math.min(preferredLeft.get(panel), maxLeft) + "px";
      if (rect.bottom > innerHeight)
        panel.style.top = Math.max(0, innerHeight - rect.height) / scale + "px";
    }
  }
  const bounds = new ResizeObserver(constrain);
  bounds.observe(ui);
  window.addEventListener("resize", constrain);
  for (const panel of panels) {
    panel.classList.add("floatingWindow");
    bounds.observe(panel);
    const handle = panel.querySelector("h1,h2,#missionTitle,#elevation");
    handle.classList.add("windowTitle");
    handle.title = "Drag to move · Resize from the bottom right";
    const snapshot = () => placement(panel);
    let gesture;
    panel.addEventListener("pointerdown", (event) => {
      if (event.button || !event.isPrimary) return;
      const rect = panel.getBoundingClientRect();
      const resize =
        rect.right - event.clientX <= 16 && rect.bottom - event.clientY <= 16;
      if (!resize && !handle.contains(event.target)) return;
      event.preventDefault();
      panel.setPointerCapture(event.pointerId);
      gesture = {
        rect,
        resize,
        x: event.clientX,
        y: event.clientY,
        id: event.pointerId,
      };
      panel.classList.add("moving");
    });
    panel.addEventListener("pointermove", (event) => {
      if (event.pointerId !== gesture?.id) return;
      const { rect, resize, x, y } = gesture;
      const dx = event.clientX - x,
        dy = event.clientY - y;
      if (!gesture.started) {
        if (!dx && !dy) return;
        record(snapshot);
        gesture.started = true;
      }
      if (resize) {
        const scale = panel.currentCSSZoom || rect.width / panel.offsetWidth;
        const width = Math.min(
          ui.getBoundingClientRect().right - rect.left,
          Math.max(180 * scale, rect.width + dx),
        );
        const height = Math.min(
          innerHeight - rect.top,
          Math.max(100 * scale, rect.height + dy),
        );
        panel.style.width = width / scale + "px";
        panel.style.height = height / scale + "px";
      } else if (
        !panel.classList.contains("placed") &&
        panel.id === "mission"
      ) {
        // The timeline normally stretches between two viewport insets.
        panel.style.width = panel.offsetWidth + "px";
      }
      place(panel, rect.left + (resize ? 0 : dx), rect.top + (resize ? 0 : dy));
    });
    panel.addEventListener("lostpointercapture", (event) => {
      if (event.pointerId !== gesture?.id) return;
      gesture = null;
      panel.classList.remove("moving");
    });
  }
  return () => {
    for (const panel of panels) {
      if (!panel.classList.contains("placed")) continue;
      record(() => placement(panel));
      panel.classList.remove("placed");
      for (const key of ["left", "top", "width", "height"])
        panel.style[key] = "";
    }
    window.dispatchEvent(new Event("resize"));
  };
}
