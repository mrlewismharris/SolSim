// Metres, or normalised model units after handover to the satellite train.
// In a perspective projection the depth step grows as distance² / near.
// Keep it below a millimetre at the vehicle even in wide exterior views.
export function missionNear(distance, shot, cameraId, clearance = Infinity) {
  if (shot?.ground) {
    // Tower and deck cameras aim away from the stack centre. Long lenses
    // can usually move the near plane much farther out. The R-7 tracker
    // also needs the foreground steppe to occlude the excavated trench.
    const foreground = cameraId === "tracker" ? 0 : shot.range - 1200;
    return Math.max(0.08, shot.range * 0.1, foreground);
  }
  if (shot?.subjectRadius != null) {
    // An exterior mount has a known empty gap in front of the lens.
    // Measure from the model origin, even when the aim point moves.
    return Math.max(0.04, shot.position.length() - shot.subjectRadius);
  }
  if (shot && cameraId !== "orbit" && cameraId !== "chase") {
    // An onboard lens can be just centimetres from the fairing or nozzle.
    return 0.04;
  }
  // Allow a low orbit camera to look across the terrain under its feet.
  return Math.max(0.08, Math.min(distance * 0.1, clearance * 0.5), distance - 16000);
}
