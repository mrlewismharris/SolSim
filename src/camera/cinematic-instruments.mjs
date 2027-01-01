// Positions are fractions of the *remaining* space after sizing a panel.
// A right-aligned panel therefore stays on the edge when changing formats.
export const instrumentSizes = {
  telemetry: { width: 280, height: 190 },
  map: { width: 300, height: 184 },
  gimbal: { width: 200, height: 246 },
  clock: { width: 264, height: 76 },
  mission: { width: 264, height: 84 },
};

function panel(x, y) {
  return { enabled: false, x, y, scale: 1 };
}

export function defaultInstruments() {
  return {
    telemetry: panel(.025, .04),
    map: panel(.975, .04),
    gimbal: panel(.975, .96),
    clock: panel(.5, .035),
    mission: panel(.025, .965),
  };
}

export function hasInstruments(layout) {
  return !!layout && Object.keys(instrumentSizes).some(id => layout[id]?.enabled);
}

export function validInstruments(layout) {
  // Scene presets saved before instruments were introduced have no layout.
  return layout === undefined || !!layout && Object.keys(instrumentSizes).every(id => {
    const item = layout[id];
    return typeof item?.enabled === "boolean" && [item.x, item.y].every(n => Number.isFinite(n) && n >= 0 && n <= 1)
      && Number.isFinite(item.scale) && item.scale >= .5 && item.scale <= 2;
  });
}

export function instrumentRect(id, item, width, height) {
  const size = instrumentSizes[id];
  const factor = Math.min(width / 1024, height / 720) * item.scale;
  const w = Math.max(1, Math.round(size.width * factor));
  const h = Math.max(1, Math.round(size.height * factor));
  return { x: Math.round(item.x * (width - w)), y: Math.round(item.y * (height - h)), width: w, height: h };
}
