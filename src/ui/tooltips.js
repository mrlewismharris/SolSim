// Use the control's current shortcut/description, including controls created
// after startup. The timeline, camera reset and engine gauges have live hints.
export function setupTooltips() {
  const tip = document.createElement("div");
  if (!tip.showPopover) return; // Native titles still work on older browsers.
  tip.id = "uiTooltip";
  tip.popover = "manual";
  tip.setAttribute("role", "tooltip");
  document.body.append(tip);

  let owner, timer, original, description;
  const changes = new MutationObserver(hide);
  function hide() {
    if (!owner) return;
    clearTimeout(timer);
    changes.disconnect();
    if (tip.matches(":popover-open")) tip.hidePopover();
    if (tip.parentElement !== document.body) document.body.append(tip);
    // A control can change its own title during playback or a key rebind.
    if (original && !owner.hasAttribute("title")) owner.title = original;
    if (description && owner.getAttribute("aria-describedby") === tip.id) owner.removeAttribute("aria-describedby");
    owner = original = description = null;
  }

  function show(keyboard) {
    const modal = owner?.closest("#cinematicMode[open]");
    if (!owner?.title || !owner.getClientRects().length || (!modal && owner.ariaExpanded === "true")) return hide();
    original = owner.title;
    // Keep the description inside the active modal's accessibility tree.
    // Native select menus do not consistently show individual option hints.
    if (modal) modal.append(tip);
    const choice = modal && owner.selectedOptions?.[0]?.title;
    tip.textContent = choice ? original + " " + choice : original;
    // Suppress the browser's second tooltip only during the visible hint.
    if (!keyboard) owner.removeAttribute("title");
    if (!owner.hasAttribute("aria-describedby") && owner.ariaLabel !== original) {
      owner.setAttribute("aria-describedby", tip.id);
      description = true;
    }
    changes.observe(owner, { attributeFilter: ["title", "hidden", "disabled"] });
    const scale = owner.currentCSSZoom || 1;
    tip.style.setProperty("--tip-scale", scale);
    tip.showPopover();
    const r = owner.getBoundingClientRect();
    const { width, height } = tip.getBoundingClientRect();
    const x = Math.min(innerWidth - width - 8, r.left + (r.width - width) / 2);
    const y = r.top >= height + 14 ? r.top - height - 6 : r.bottom + 6;
    tip.style.left = Math.max(8, x) / scale + "px";
    tip.style.top = Math.max(6, Math.min(innerHeight - height - 6, y)) / scale + "px";
  }

  function enter(event) {
    if (event.pointerType === "touch" || owner?.contains(event.target)) return;
    hide();
    if (event.type === "focusin" && !event.target.matches(":focus-visible")) return;
    const el = event.target.closest("button[title], label[title], input[title], textarea[title], select[title], [title].windowTitle, summary[title], #cinematicMode [title]");
    if (!el?.title || el.closest("#events, #engineStatus, #reset, #previousEvent, #nextEvent, #eventForward, #eventBack, #guideNext, #guidePrev")) return;
    owner = el;
    const keyboard = event.type === "focusin";
    timer = setTimeout(() => show(keyboard), keyboard ? 0 : 350);
  }
  function leave(event) {
    if (owner?.contains(event.target) && !owner.contains(event.relatedTarget)) hide();
  }
  document.addEventListener("pointerover", enter);
  document.addEventListener("focusin", enter);
  document.addEventListener("pointerout", leave);
  document.addEventListener("focusout", leave);
  // Capture before modal shortcuts stop propagation at the window.
  window.addEventListener("keydown", hide, true);
  for (const type of ["pointerdown", "click", "close", "wheel"])
    document.addEventListener(type, hide, { capture: true, passive: true });
  window.addEventListener("blur", hide);
  window.addEventListener("resize", hide);
}
