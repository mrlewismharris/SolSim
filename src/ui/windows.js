import "../styles/windows.css";
import { record } from "./history.js";

// The UI rectangle already excludes the ribbon, side dock and settings
// drawer. The bottom timeline is inside that rectangle. A touch keyboard
// or pinch zoom may further reduce the visible part of the viewport.
export function windowBounds(panel, area) {
  if (panel.id !== "inspect") return area;
  const viewport = window.visualViewport;
  const x = viewport?.offsetLeft ?? 0, y = viewport?.offsetTop ?? 0;
  const bottom = document.body.dataset.missionDock === "bottom"
    ? document.getElementById("mission").getBoundingClientRect().top
    : area.bottom;
  return {
    left: Math.max(area.left, x),
    top: Math.max(area.top, y),
    right: Math.min(area.right, x + (viewport?.width ?? innerWidth)),
    bottom: Math.min(area.bottom, bottom || area.bottom, y + (viewport?.height ?? innerHeight)),
  };
}

// Work in viewport pixels during the gesture, then convert to UI coordinates.
export function setupWindows() {
  const panels = document.querySelectorAll(
    "#inspect,#skyPanel,#traffic,#map,#telemetry,#navball,#profiler,#guide,#observer,#timePanel,#systemPanel,#ui > dialog",
  );
  const ui = document.getElementById("ui");
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  // Fixed windows use viewport coordinates. Preserve the user's preferred
  // horizontal position while the drawer limits the available space.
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
    const area = windowBounds(panel, ui.getBoundingClientRect());
    const x = clamp(left, area.left, area.right - rect.width) / scale;
    preferredLeft.set(panel, x);
    panel.style.left = x + "px";
    panel.style.top = clamp(top, area.top, area.bottom - rect.height) / scale + "px";
  }
  function constrain() {
    const frame = ui.getBoundingClientRect();
    for (const panel of panels) {
      if (!panel.classList.contains("placed")) continue;
      const rect = panel.getBoundingClientRect();
      if (!rect.width) continue;
      const scale = panel.currentCSSZoom || rect.width / panel.offsetWidth;
      const area = windowBounds(panel, frame);
      const left = clamp(preferredLeft.get(panel) * scale, area.left, area.right - rect.width);
      panel.style.left = left / scale + "px";
      if (rect.top < area.top || rect.bottom > area.bottom)
        panel.style.top = clamp(rect.top, area.top, area.bottom - rect.height) / scale + "px";
    }
  }
  const bounds = new ResizeObserver(constrain);
  bounds.observe(ui);
  bounds.observe(document.getElementById("mission"));
  window.visualViewport?.addEventListener("resize", constrain);
  window.visualViewport?.addEventListener("scroll", constrain);
  // Switching sides moves the UI without changing its width.
  document.getElementById("missionDock").addEventListener("change", () => requestAnimationFrame(constrain));
  window.addEventListener("resize", constrain);
  for (const panel of panels) {
    panel.classList.add("floatingWindow");
    bounds.observe(panel);
    const handle = panel.querySelector("h1,h2,#elevation");
    handle.classList.add("windowTitle");
    const moveHint = "Drag to move · Resize from the bottom right";
    handle.title = moveHint;
    if (panel.id === "guide") {
      const updateHint = () => { handle.title = ui.hasAttribute("data-shared-guide") ? "" : moveHint; };
      new MutationObserver(updateHint).observe(ui, { attributeFilter: ["data-shared-guide"] });
      updateHint();
    }
    const snapshot = () => placement(panel);
    let gesture;
    panel.addEventListener("pointerdown", (event) => {
      if (panel.id === "guide" && ui.hasAttribute("data-shared-guide")) return;
      if (event.button || !event.isPrimary) return;
      const rect = panel.getBoundingClientRect();
      // Match the painted corner after UI zoom, including larger touch grips.
      const scale = panel.currentCSSZoom || rect.width / panel.offsetWidth;
      const grip = parseFloat(getComputedStyle(panel).getPropertyValue("--resize-grip")) * scale;
      const resize = rect.right - event.clientX <= grip && rect.bottom - event.clientY <= grip;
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
        if (!resize && panel.id === "map" && !panel.classList.contains("placed")) {
          // The automatic track layout only applies until the first drag.
          const scale = panel.currentCSSZoom || rect.width / panel.offsetWidth;
          panel.style.width = rect.width / scale + "px";
          panel.style.height = rect.height / scale + "px";
        }
      }
      if (resize) {
        const scale = panel.currentCSSZoom || rect.width / panel.offsetWidth;
        const area = windowBounds(panel, ui.getBoundingClientRect());
        const width = Math.min(
          area.right - rect.left,
          Math.max(180 * scale, rect.width + dx),
        );
        const height = Math.min(
          area.bottom - rect.top,
          Math.max(100 * scale, rect.height + dy),
        );
        panel.style.width = width / scale + "px";
        panel.style.height = height / scale + "px";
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
      // A fresh selection reanchors the inspector but keeps a custom size.
      const sized = panel.id === "inspect" && panel.style.width;
      if (!panel.classList.contains("placed") && !sized) continue;
      record(() => placement(panel));
      panel.classList.remove("placed");
      for (const key of ["left", "top", "width", "height"])
        panel.style[key] = "";
    }
    window.dispatchEvent(new Event("resize"));
  };
}
