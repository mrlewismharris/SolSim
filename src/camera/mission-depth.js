// Metres, or normalised model units after handover to the satellite train.
// In a perspective projection the depth step grows as distance² / near.
// Use the lens-to-subject range. A detached stage may be many kilometres
// from the model origin while only metres from the lens.
export function missionNear(distance, shot, cameraId, clearance = Infinity) {
  if (shot?.ground) {
    // Tower and deck cameras aim away from the stack centre. Long lenses
    // can usually move the near plane much farther out. The R-7 tracker
    // also needs the foreground steppe to occlude the excavated trench.
    const foreground = cameraId === "tracker" ? 0 : shot.range - 1200;
    return Math.max(0.08, Math.min(shot.nearLimit ?? Infinity, Math.max(shot.range * 0.1, foreground)));
  }
  if (shot?.subjectRadius != null) {
    // An exterior mount has a known empty gap in front of the lens.
    // Measure from the model origin, even when the aim point moves.
    return Math.max(0.04, shot.position.length() - shot.subjectRadius);
  }
  if (shot) {
    // Mounts beside a nozzle or wing need the close plane even while
    // following a distant subject. Partial poses have no known gap.
    if (shot.onboard || !shot.position || !shot.range) return 0.04;
    // Exterior shots inherit the precision fix without an ID allowlist.
    // Keep foreground terrain and any closer secondary subject in front.
    return Math.max(0.04, Math.min(shot.range / 8, clearance / 2, shot.nearLimit ?? Infinity));
  }
  // Allow a low orbit camera to look across the terrain under its feet.
  return Math.max(0.08, Math.min(distance * 0.1, clearance * 0.5), distance - 16000);
}
