// Simulation distances stay in kilometres. Round each displayed unit independently.
const formats = new Map();

function paired(value, digits, imperial, metric, conversion = 1.609344) {
  if (!formats.has(digits)) {
    formats.set(digits, new Intl.NumberFormat("en-GB", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }));
  }
  const { format } = formats.get(digits);
  return [format(value / conversion), imperial, `(${format(value)} ${metric})`];
}

// The live instrument panel styles the number, unit and conversion separately.
export const distanceParts = (km, digits = 0) => paired(km, digits, "mi", "km");
export const speedPerSecondParts = (kms, digits = 2) => paired(kms, digits, "mi/s", "km/s");
// Include slow rollout and launch motion that would round to 0.00 mi/s.
export const useSurfaceSpeed = (flight) => !!flight &&
  ((!!flight.landingMotion && flight.altitude < 1) || (flight.speed > 0 && flight.speed < 0.01));
export const surfaceSpeedParts = (kms) =>
  paired(kms * 1000, Math.abs(kms) < 0.001 ? 3 : 2, "ft/s", "m/s", 0.3048);

export const distance = (km, digits) => distanceParts(km, digits).join(" ");
export const speedPerSecond = (kms, digits) => speedPerSecondParts(kms, digits).join(" ");
export const speedPerHour = (kmh, digits = 0) => paired(kmh, digits, "mph", "km/h").join(" ");
