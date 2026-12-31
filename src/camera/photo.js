// Camera moves run in presentation time, even with a paused or reversed
// simulation. Hold it for photos, and sample it at each output frame for video.
export function cameraTime(view) {
  return view.photo?.now ?? view.cinematic?.now ?? performance.now();
}

// Each draw sets the camera's base view offset before this call. Put the
// sample in that projection so the sky, geometry and lens stay aligned.
export function frameCapture(camera, { photo, cinematic }) {
  const frame = camera.view;
  if (photo) {
    if (camera.isPerspectiveCamera) camera.fov = photo.fov;
    else camera.zoom = photo.scale;
    frame.offsetX = frame.offsetX * photo.scale - photo.x * frame.fullWidth;
    frame.offsetY = frame.offsetY * photo.scale - photo.y * frame.fullHeight;
  } else if (cinematic?.jitterX || cinematic?.jitterY) {
    // View units differ for each camera. Jitter is in output pixels.
    frame.offsetX += cinematic.jitterX * frame.width / cinematic.width;
    frame.offsetY += cinematic.jitterY * frame.height / cinematic.height;
  } else return;
  camera.updateProjectionMatrix();
}
