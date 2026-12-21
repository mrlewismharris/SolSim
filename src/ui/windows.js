import "../styles/windows.css";

// Work in viewport pixels during the gesture. CSS zoom differs between the
// View menu and the simulator while the UI size slider is being dragged.
export function setupWindows() {
  const panels = document.querySelectorAll(
    "#inspect,#viewMenu,#skyPanel,#traffic,#map,#telemetry,#profiler,#mission,#observer,#timePanel,#ui > dialog",
  );
  const ui = document.getElementById("ui");
  const clamp = (value, max) => Math.max(0, Math.min(value, max));
  function place(panel, left, top) {
    const rect = panel.getBoundingClientRect();
    if (!rect.width) return;
    const scale = panel.currentCSSZoom || rect.width / panel.offsetWidth;
    panel.classList.add("placed");
    panel.style.left = clamp(left, innerWidth - rect.width) / scale + "px";
    panel.style.top = clamp(top, innerHeight - rect.height) / scale + "px";
  }
  function constrain() {
    for (const panel of panels) {
      if (!panel.classList.contains("placed")) continue;
      const rect = panel.getBoundingClientRect();
      if (rect.width && (rect.right > innerWidth || rect.bottom > innerHeight))
        place(panel, rect.left, rect.top);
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
      if (resize) {
        const scale = panel.currentCSSZoom || rect.width / panel.offsetWidth;
        const width = Math.min(
          innerWidth - rect.left,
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
      panel.classList.remove("placed");
      for (const key of ["left", "top", "width", "height"])
        panel.style[key] = "";
    }
    window.dispatchEvent(new Event("resize"));
  };
}
