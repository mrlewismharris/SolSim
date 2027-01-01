import { defaultOverlay } from "../camera/cinematic-overlay.mjs";
import "../styles/cinematic-overlay.css";

function showSettings(group, text) {
  // Keep drafts when the text is cleared. Disabled fields are excluded
  // from form validation until the shot actually has a caption again.
  const empty = !text.trim();
  group.querySelector("fieldset").disabled = empty;
  group.querySelector("summary span").hidden = empty;
}

function labelMargins(group, corner) {
  const [vertical, horizontal] = corner.split("-");
  for (const [key, edge] of [["x", horizontal], ["y", vertical]]) {
    const input = group.querySelector('[data-overlay="' + key + '"]');
    input.previousElementSibling.textContent = edge[0].toUpperCase() + edge.slice(1) + " margin (px)";
    input.title = "Leave this many output pixels between the text and the " + edge + " edge.";
  }
}

export function setupOverlayFields(card, shot) {
  const group = document.createElement("details");
  group.className = "shotOverlay wide";
  group.innerHTML = `
    <summary title="Add text to this shot or edit its appearance and timing">Text overlay <span>On</span></summary>
    <label>Text
      <textarea data-overlay="text" rows="2" placeholder="Enter text to enable the overlay"
        title="Press Enter for a new line. Clear the text to remove the overlay."></textarea>
    </label>
    <fieldset aria-label="Text appearance and timing">
      <label>Font
        <select data-overlay="font" title="Choose a font family">
          <option value="sans" title="Use a sans-serif typeface">Sans serif</option>
          <option value="serif" title="Use a typeface with serifs">Serif</option>
          <option value="mono" title="Give each character the same width">Monospace</option>
        </select>
      </label>
      <label>Style
        <select data-overlay="style" title="Choose the weight and slant of the text">
          <option value="regular" title="Use regular upright text">Regular</option>
          <option value="bold" title="Use heavier lettering">Bold</option>
          <option value="italic" title="Use slanted lettering">Italic</option>
          <option value="bold-italic" title="Use heavier, slanted lettering">Bold italic</option>
        </select>
      </label>
      <label>Size (px)
        <input type="number" data-overlay="size" required min="1" max="8192" step="any"
          title="Set the font size in pixels at the selected output resolution">
      </label>
      <label>Colour
        <input type="color" data-overlay="color" title="Choose the text colour">
      </label>
      <label class="overlayCorner">Location
        <select data-overlay="corner" title="Choose the corner to position the text from">
          <option value="top-left" title="Align text to the top and left edges">Top left</option>
          <option value="top-right" title="Align text to the top and right edges">Top right</option>
          <option value="bottom-left" title="Align text to the bottom and left edges">Bottom left</option>
          <option value="bottom-right" title="Align text to the bottom and right edges">Bottom right</option>
        </select>
      </label>
      <label><span></span><input type="number" data-overlay="x" required min="0" max="8191" step="any"></label>
      <label><span></span><input type="number" data-overlay="y" required min="0" max="8191" step="any"></label>
      <label>Start (s)
        <input type="number" data-overlay="start" required min="0" step="any"
          title="Wait this many seconds from the start of the shot before showing the text">
      </label>
      <label>Duration (s)
        <input type="number" data-overlay="duration" min="0" step="any" placeholder="Rest of shot"
          title="Include both fades in the duration. Leave blank to continue to the end of the shot.">
      </label>
      <label>Fade in (s)
        <input type="number" data-overlay="fadeIn" required min="0" step="any"
          title="Set how long it takes for the text to appear. Use zero for an instant cut.">
      </label>
      <label>Fade out (s)
        <input type="number" data-overlay="fadeOut" required min="0" step="any"
          title="Set how long it takes for the text to disappear. Use zero for an instant cut.">
      </label>
    </fieldset>
    <p>Text stays fully visible while editing. Scrub to check fades. Long fades shorten together to fit.</p>`;
  const overlay = shot.overlay ?? defaultOverlay();
  for (const input of group.querySelectorAll("[data-overlay]"))
    input.value = overlay[input.dataset.overlay] ?? "";
  labelMargins(group, overlay.corner);
  showSettings(group, overlay.text);
  card.querySelector(".segmentFields").append(group);
}

export function editOverlay(card, shot, input) {
  const key = input.dataset.overlay;
  if (key === "duration")
    input.setCustomValidity(input.valueAsNumber === 0 ? "Use a positive duration or leave it blank." : "");
  if (!input.validity.valid) return;
  const overlay = shot.overlay ??= defaultOverlay();
  overlay[key] = input.type === "number" ? input.value ? input.valueAsNumber : null : input.value;
  if (key === "corner") labelMargins(card.querySelector(".shotOverlay"), overlay.corner);
  if (key === "text") showSettings(card.querySelector(".shotOverlay"), overlay.text);
}
