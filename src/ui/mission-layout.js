import "../styles/mission-layout.css";

const $ = id => document.getElementById(id);

// Keep the player, media and keyboard focus in the same DOM nodes when a
// guide and timeline need to share a dock. A hidden pane keeps its state.
export function setupMissionLayout() {
  const ui = $("ui"), mission = $("mission"), guide = $("guide");
  const action = $("guideAction"), start = $("guideStart"), fold = $("guideFold");
  const cue = $("cameraCue"), notice = $("replayNotice");
  let timeline = false, outside = "";
  const preview = $("jumpPreview");
  let target;
  const previewChanges = new MutationObserver(positionPreview);
  function hidePreview() {
    target = null;
    preview.hidden = true;
    previewChanges.disconnect();
  }
  function update() {
    const dock = document.body.dataset.missionDock;
    const compact = ui.clientWidth < (dock === "bottom" ? 1100 : 890) || ui.clientHeight < 665;
    const shared = compact && !!dock && !guide.hidden;
    if (guide.hidden) timeline = false;
    hidePreview();
    ui.toggleAttribute("data-compact-mission", compact);
    ui.toggleAttribute("data-shared-guide", shared);
    ui.toggleAttribute("data-timeline-pane", shared && timeline);
    // Keep the current subject and manual-camera recovery action beside
    // playback even while the other camera settings are behind Timeline.
    const anchor = compact ? $("missionScrub") : $("broadcastControls");
    if (cue.previousElementSibling !== anchor) anchor.after(cue);
    const restart = guide.hidden && (outside || $("live").dataset.status === "LIVE");
    const label = shared ? (timeline ? "Guide" : "Timeline")
      : restart ? "Start guided replay" : "Guided mission";
    if (action.textContent !== label) action.textContent = label;
    start.setAttribute("aria-controls", shared && !timeline ? "events" : "guide");
    if (shared) start.removeAttribute("aria-pressed");
    else start.setAttribute("aria-pressed", String(!guide.hidden));
    start.title = shared ? "Show " + label.toLowerCase()
      : guide.hidden ? label : "End guided mission";
  }
  new ResizeObserver(update).observe(ui);
  const changes = new MutationObserver(update);
  changes.observe(document.body, { attributeFilter: ["data-mission-dock"] });
  window.addEventListener("blur", hidePreview);
  mission.addEventListener("scroll", hidePreview);
  changes.observe(guide, { attributeFilter: ["hidden"] });
  changes.observe($("live"), { attributeFilter: ["data-status"] });
  update();
  function foldDetails(folded) {
    guide.classList.toggle("folded", folded);
    fold.setAttribute("aria-expanded", String(!folded));
    fold.textContent = folded ? "More" : "Less";
    fold.title = (folded ? "Expand" : "Collapse") + " guide details";
  }
  fold.onclick = () => foldDetails(!guide.classList.contains("folded"));

  // A seek while the event list is hidden has no scroll extent. Restore
  // the current event on reveal without interrupting keyboard browsing.
  const events = $("events");
  new ResizeObserver(() => {
    if (!events.clientWidth) return;
    const active = events.contains(document.activeElement) ? document.activeElement
      : events.querySelector('[aria-current="step"]');
    if (!active) return;
    events.scrollTo({
      top: active.offsetTop - (events.clientHeight - active.offsetHeight) / 2,
      left: active.offsetLeft - (events.clientWidth - active.offsetWidth) / 2,
      behavior: "instant",
    });
  }).observe(events);

  // Playback can advance the destination while the pointer or keyboard
  // stays on the button. Observe only the currently displayed hint.
  function positionPreview() {
    if (!target?.title || target.disabled || !target.getClientRects().length) return hidePreview();
    preview.textContent = target.title;
    preview.hidden = false;
    const rect = target.getBoundingClientRect(), area = ui.getBoundingClientRect();
    const scale = ui.currentCSSZoom || 1;
    const { width, height } = preview.getBoundingClientRect();
    const x = Math.max(5, Math.min(innerWidth - width - 5, rect.left + (rect.width - width) / 2));
    const y = rect.top >= height + 8 ? rect.top - height - 6 : rect.bottom + 6;
    preview.style.left = (x - area.left) / scale + "px";
    preview.style.top = (y - area.top) / scale + "px";
  }
  for (const id of ["previousEvent", "nextEvent", "guidePrev", "guideNext", "eventBack", "eventForward"]) {
    const button = $(id);
    const show = () => {
      hidePreview();
      target = button;
      previewChanges.observe(button, { attributeFilter: ["title", "disabled"] });
      positionPreview();
    };
    button.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") show(); });
    button.addEventListener("focus", () => { if (button.matches(":focus-visible")) show(); });
    for (const event of ["click", "blur", "pointerleave"])
      button.addEventListener(event, () => { if (target === button) hidePreview(); });
  }
  const boundary = $("replayBoundary");
  $("boundaryHide").onclick = () => $("exitReplay").click();
  $("boundaryAction").onclick = () => {
    $(boundary.dataset.edge === "end" ? "restartReplay" : "nextEvent").click();
    $("playReplay").focus();
  };
  return {
    setOutside(mission, edge, showNotice) {
      if (outside !== edge) {
        outside = edge;
        update();
      }
      if (notice.hidden === showNotice) notice.hidden = !showNotice;
      if (!showNotice || (notice.dataset.mission === mission.id && notice.dataset.edge === edge)) return;
      notice.dataset.mission = mission.id;
      notice.dataset.edge = edge;
      const before = edge === "before";
      notice.querySelector("strong").textContent = mission.title + (before ? " hasn't started yet" : " has ended");
      const limit = mission.start + mission.events.at(before ? 0 : -1)[1] * 1000;
      notice.querySelector("span").textContent = "Replay " + (before ? "starts " : "ends ") +
        new Date(limit).toUTCString().slice(5, -4) + " UTC";
    },
    startGuide() {
      timeline = false;
      foldDetails(false);
      mission.scrollTop = 0;
      update();
    },
    focusPane() {
      if (ui.hasAttribute("data-timeline-pane"))
        events.querySelector('[tabindex="0"]')?.focus({ preventScroll: true });
      else if (!guide.hidden) fold.focus({ preventScroll: true });
    },
    switchPane() {
      if (!ui.hasAttribute("data-shared-guide")) return false;
      timeline = !timeline;
      mission.scrollTop = 0;
      update();
      return true;
    },
    setBoundary(edge) {
      if ((boundary.dataset.edge || "") === edge) return;
      boundary.dataset.edge = edge;
      boundary.hidden = !edge;
      boundary.querySelector("span").textContent = edge === "end" ? "Replay complete" : "First event";
      $("boundaryAction").textContent = edge === "end" ? "Replay" : "Next event";
    },
  };
}
