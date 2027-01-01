// Shot fields live in a template. Describe them by their stable field or
// action name, since the selected card can change while a hint is visible.
const hints = {
  cinematicBehavior: "Choose how the camera moves during the video.",
  cinematicDuration: "Set the length of the finished video in seconds.",
  cameraOverview: "View the animated path and aim in 3D, or inspect the numbered cameras of an unkeyframed shot.",
  shotScrub: "Drag to inspect any moment of the timeline without playing the video.",
  shotReadout: "Elapsed and total video time. Time actions change simulation time without adding to the video length.",
  timeValue: "Enter the time or speed to apply at the next shot.",
  type: "Choose how the camera is positioned.",
  duration: "Set how many seconds this shot lasts in the video.",
  target: "Choose the object to attach the camera to or orbit around.",
  fov: "Set the vertical field of view. A smaller angle zooms in.",
  endFov: "Set a smaller field of view for the end of the zoom. The starting angle is halved by default.",
  placeCamera: "Pause at the start of this shot. Move with WASD and look around by dragging or using the arrow keys.",
  pickAnchor: "Click a point on the object to attach the camera there. Drag to orbit and scroll to zoom.",
  axis: "Choose the plane of the camera’s orbit.",
  distance: "Set the orbit radius measured from the centre of the object.",
  speed: "Set degrees of travel per second around the object. Use a negative value to reverse direction.",
  aim: "Choose how the shot is framed as it plays.",
  focus: "Keep the selected object centred in the shot as it moves.",
  direction: "Choose the direction of the pan or tracking shot.",
  angle: "Set the total angle of the pan. Positive values turn right or up, negative values turn left or down.",
  trackSpeed: "Set the average distance travelled per second. Positive values move right or up, negative values move left or down.",
  moveDuration: "Set how long the move takes, then hold the final view. Leave blank to use the full shot.",
  curve: "Choose how the movement speeds up or slows down.",
  cinematicPresets: "Save and reuse individual cameras or complete scenes in this browser.",
  presetName: "Name your camera or scene. Reusing a name lets you replace the saved version.",
  saveCamera: "Save this shot’s placement, movement, aim, duration and text overlay for reuse.",
  saveScene: "Save the timeline, start time, simulation speed, instrument layout and lens settings together.",
  presetList: "Choose a preset saved in this browser.",
  loadPreset: "Append a saved camera or restore a complete scene.",
  deletePreset: "Delete the selected preset from this browser. The current timeline stays intact.",
  cinematicSize: "Choose the dimensions and aspect ratio of the exported video.",
  cinematicFps: "Set frames per second. Higher rates make motion smoother and require more frames to render.",
  cinematicWidth: "Enter an even width from 16 to 8192 pixels.",
  cinematicHeight: "Enter an even height from 16 to 8192 pixels.",
  cinematicRate: "Set simulation seconds per second of video. Use 1 for real time or a negative value to rewind.",
  cinematicFormat: "Choose the video container and codec for export.",
  cinematicQuality: "Balance video detail and file size at the chosen resolution and frame rate.",
  cinematicBitrate: "Set the video data rate in megabits per second. Higher rates produce larger files.",
  cinematicSampling: "Smooth edges and motion during export. More samples take longer to render.",
  cinematicSpatial: "Combine samples from different positions within each pixel to smooth edges.",
  cinematicTemporal: "Combine moments within each frame to blur moving objects.",
  cinematicShutter: "Set the fraction of a frame exposed to motion. Use 0° for no blur or 360° for a full frame.",
  cinematicExposureTime: "Time covered by the motion blur samples in each video frame.",
  cinematicLens: "Adjust brightness, glow and focus for the video.",
  cinematicExposure: "Adjust brightness in stops. Each extra stop doubles the light.",
  cinematicBloom: "Adjust the glow around bright objects such as the Sun and rocket exhaust.",
  cinematicDof: "Blur objects away from the focal distance. Set to zero to turn off the effect.",
  cinematicFocus: "Choose what stays sharp without turning the camera. Set depth of field above zero to see the effect.",
  previewShot: "Play just this shot at low resolution, starting at its position on the timeline.",
  previewCinematic: "Play the whole video at low resolution in real time without saving a file.",
  previewScrub: "Drag to seek through the preview. You can also seek while paused.",
  previewTime: "Elapsed and total time in this preview, in seconds.",
  stopPreview: "End the preview and return to the editor (Esc).",
  startCinematic: "Render every frame at the selected quality and save a silent video.",
  cancelCinematic: "Stop rendering and return to the editor (Esc).",
  placementScale: "Adjust travel speed while placing the camera, or zoom while choosing a mount point.",
  placementValue: "Current speed or zoom. Hold Shift to move five times faster during placement.",
  placementReset: "Return to the starting view and clear any new mount point.",
  placementCancel: "Return to the shot without applying the placement (Esc).",
  placementApply: "Keep the new camera position or mount point and return to the shot.",
};

const choices = {
  cinematicBehavior: {
    simple: "Simple uses the current camera and its existing behaviour.",
    auto: "Use the mission’s broadcast shots and follow each change of subject during the clip.",
    advanced: "Advanced lets you build a timeline of camera movements.",
  },
  type: {
    static: "Static starts at the position you place in the scene.",
    fixed: "Fixed to object moves and turns with a point on the object’s surface.",
    orbit: "Orbit circles an object at a chosen distance and speed.",
  },
  axis: {
    horizontal: "Horizontal circles the object from side to side.",
    vertical: "Vertical passes above and below the object.",
  },
  aim: {
    static: "Static keeps the direction you set during placement, relative to the mount if attached.",
    focused: "Focused turns the camera to follow an object.",
    pan: "Pan turns the camera through a set angle.",
    track: "Track slides the camera sideways or vertically without turning it.",
    zoom: "Zoom in narrows the field of view around the centre of the frame.",
  },
  direction: {
    horizontal: "Horizontal moves left or right.",
    vertical: "Vertical moves up or down.",
  },
  curve: {
    linear: "Linear keeps the speed constant.",
    "ease-in": "Ease in starts slowly and speeds up.",
    "ease-out": "Ease out slows down towards the end.",
    "ease-in-out": "Ease in-out starts and ends slowly, moving fastest in the middle.",
  },
  cinematicSize: {
    "1280x720": "720p landscape keeps the file smaller.",
    "1920x1080": "1080p is full HD in landscape.",
    "2560x1440": "1440p adds detail for larger screens.",
    "3840x2160": "4K uses four times as many pixels as full HD.",
    "7680x4320": "8K uses four times as many pixels as 4K.",
    "1080x1920": "Portrait fits a vertical phone screen.",
    "1080x1080": "Square keeps width and height equal.",
    custom: "Custom lets you enter the width and height in pixels.",
  },
  cinematicFormat: {
    mp4: "MP4 uses H.264 for broad playback support.",
    webm: "WebM uses VP9 for playback in compatible browsers.",
  },
  cinematicQuality: {
    "0.08": "Standard uses the lowest preset bitrate.",
    "0.15": "High keeps more detail than Standard.",
    "0.25": "Ultra uses the highest preset bitrate.",
    custom: "Custom lets you set the bitrate directly.",
  },
};

function optionHint(key, option) {
  const { text, value } = option;
  switch (key) {
    case "target": return "Attach the camera to " + text + " or orbit around it.";
    case "focus": return "Aim the camera at " + text + " throughout this shot.";
    case "cinematicFocus": return value ? "Keep " + text + " sharp." : "Focus at the centre of the frame.";
    case "presetList": return value === "" ? "Save a camera or scene to make it available here."
      : text.startsWith("Camera · ") ? "This camera can be added as another shot." : "This scene restores a saved timeline.";
    case "cinematicSpatial": return value === "1" ? "Off uses one sample per pixel." : "Use " + value + " samples per pixel.";
    case "cinematicTemporal": return value === "1" ? "Off captures a single instant." : "Blend " + value + " moments per frame.";
    case "cinematicAngles": return value === "0" ? "Disable motion blur." : "Expose " + +(value / 3.6).toFixed(1) + "% of each frame.";
    case "cinematicSpeeds": return value === "-1" ? "Play the simulation backwards at real speed."
      : "Advance " + value + " simulation " + (value === "1" ? "second" : "seconds") + " per video second.";
    case "cinematicRates": return "Render " + value + " frames for every second of video.";
    default: return choices[key]?.[value];
  }
}

const keyFor = el => el.dataset.field || el.dataset.role || (el.localName === "summary" ? el.parentElement.id : el.id);

export function setupCinematicTooltips(dialog) {
  function describe(select, option) {
    if (option.localName !== "option" || option.hasAttribute("title")) return;
    const hint = optionHint(keyFor(select), option);
    if (hint) option.title = hint;
  }

  // Listen only to direct card insertions and the few lists whose options
  // are rebuilt. Playback time, slider values and render progress can update
  // every frame without running this observer.
  const cards = dialog.querySelector("#shotTimeline");
  const additions = new MutationObserver(records => {
    for (const { target, addedNodes } of records) {
      for (const node of addedNodes) {
        if (target === cards) {
          if (node.nodeType === Node.ELEMENT_NODE) describeControls(node);
        } else describe(target, node);
      }
    }
  });

  function describeControls(root) {
    for (const el of root.querySelectorAll("input, select, button, summary, output[id], datalist")) {
      const key = keyFor(el);
      if (!el.hasAttribute("title") && hints[key]) el.title = hints[key];
      if (el.options) {
        for (const option of el.options) describe(el, option);
        if (["target", "focus", "cinematicFocus", "presetList"].includes(key))
          additions.observe(el, { childList: true });
      }
    }
  }
  describeControls(dialog);
  for (const template of dialog.querySelectorAll("template")) describeControls(template.content);
  if (cards) additions.observe(cards, { childList: true });
  const motion = {
    Descend: "descend (Q)", Forward: "move forward (W)", Rise: "rise (E)",
    Left: "move left (A)", Back: "move backwards (S)", Right: "move right (D)",
  };
  for (const button of dialog.querySelectorAll(".placementPad button")) {
    const action = motion[button.ariaLabel];
    if (action && !button.hasAttribute("title")) button.title = "Hold to " + action + ".";
  }
}
