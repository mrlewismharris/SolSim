// Replacing a text node can invalidate styles across the whole flight UI.
// Keep the node for changing readings, including sub-second replay clocks.
export function setText(element, text) {
  if (element.textContent === text) return;
  const child = element.firstChild;
  if (child && child.nodeType === Node.TEXT_NODE && child === element.lastChild && text)
    child.data = text;
  else element.textContent = text;
}
