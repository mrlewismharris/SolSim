export default [
  ["camera", null, "Camera views", "Pick an angle, move around and frame the scene.", "views", [
    "Choose a view along the bottom. Start with [third] to orbit a subject.",
    "Try [bird] to look down, [horizon] to face the horizon or [free] to look around.",
    "Choose [ground|Ground] to stand on the surface.",
    "Use [movement|drag controls] and [zoom]. Select [reset-view] to start again.",
    "Save a still in [photo] or export a video with [cinematic]."
  ], {"Make movement easier": [
    "Turn on [smooth] for softer starts and stops.",
    "Adjust [scroll] or change how long [flights|camera flights] take."
  ]}],
  ["photo", "camera", "Photo mode", "Pause the view, focus on a subject and save a PNG.", "photo", [
    "Press `P` or choose *☰ → Photo mode*. You can change the shortcut in [keys].",
    "Drag or use the arrow keys to pan. Scroll towards a detail to zoom in, or adjust *Field of view*. Turn on *Thirds grid* to line up the shot.",
    "Adjust *Exposure* for brightness and *Bloom* for the glow around bright objects. Raise *Depth of field*, then tap the part of the preview you want to keep sharp."
  ], {"Save the shot": [
    "Tick *Subject* or *UTC time* to include those labels. The grid, focus marker and controls stay out of the image.",
    "Choose *Display* or a longer edge of 1920, 2560 or 3840 pixels. Select *Save PNG* to download the image in the preview’s proportions.",
    "Press `Esc` or select *×* to restore the camera. Live views return to the current time. A replay resumes at its previous speed or stays paused."
  ]}],
  ["cinematic", "camera", "Cinematic render mode", "Export a silent MP4 or WebM at a fixed frame rate, even when playback runs slowly.", "cinematic", [
    "Open *☰ → Cinematic render mode*. Choose a resolution or enter custom dimensions and check the crop in the viewer. Hover over a control or use Tab for help.",
    "Use *Start time* to play, pause, rewind or fast-forward. Step by 30 seconds, 1, 5 or 10 minutes, or jump between mission stages. Enter a UTC date and time or a mission time such as `T-00:00:10` and press Enter.",
    "Keep *Simple* to use the current camera and one duration under *Camera Movement*. Set the frame rate and simulation speed. At 60 fps and 5× speed, a 10-second clip covers 50 seconds of flight in 600 frames. Use a negative speed to rewind.",
    "In a [timeline|mission replay], choose *Auto-switch cameras* to follow the same shots and subjects as [auto]. Set the duration and speed. Your live camera returns when you close the editor.",
    "Choose *MP4* (H.264) or *WebM* (VP9) and a quality preset or custom bitrate. Available formats depend on your browser and resolution."
  ], {"Build a sequence": [
    "Choose *Advanced* and select *+ Camera* to add a shot. The slider scrubs the sequence and the ruler scrubs the selected shot. Click the shot name to return to its settings. Each shot starts when the previous one ends. The solar-system overview uses perspective and scaled map units.",
    "Use the *+* between segments or above the first one to insert a camera or time action there. Click the overlapping squares to make an independent copy just below the original.",
    "Choose *Static* and select *Place camera*. Move with WASD and rise or descend with E or Q. Drag or use the arrow keys to look around. Choose *Set camera* to keep the position.",
    "Choose *Fixed to object* to ride along as a vehicle turns or a planet spins. Use *Pick anchor* to click a surface point. Select *Overview* to see numbered cameras and their attachments before adding keyframes.",
    "Choose *Orbit* to circle an object at a set distance and speed. Use *Look at* to keep the original direction, follow a subject, pan or slide the camera with *Track*.",
    "Choose *Look at → Zoom in* to tighten the view around the centre of the frame. Set *End field of view* below the starting angle. Leave *Move time* blank for a full-shot zoom or enter a shorter time to hold the final view.",
    "Choose *+ Time action* before the next shot to jump to UTC or mission time, change speed, pause the simulation or resume it. The camera keeps moving when the simulation is paused.",
    "For example, start at `T-00:00:10` with a 20-second shot at 1×. Add *Go to mission time* and enter `T+00:20:00`, then add a camera. The camera and time switch together at 20 seconds of video.",
    "Scrub to check your cuts. Drag a segment or use the arrows to move it. Check the new times before confirming.",
    "Open *Cameras & scenes* to save a reusable shot or a timeline with its time actions, start time, speed, instrument layout and lens settings. Load it in the matching view in this browser."
  ], "Animate a shot": [
    "Select *Mounted on* for the camera position and *Aim at* for its direction. Choose an object or use the crosshair to pick it. A globe offers coordinates and altitude. A vehicle offers an anchor and local offsets.",
    "At the start of your move, choose *Animate mount*. Move the playhead to the arrival time, click the amber diamond and select a destination. Place the camera and choose whether to keep looking at the current target, turn towards the new mount or choose another target.",
    "Try Apollo 11 at `T+110:03:00`. Make a 12-second shot above Earth looking at Earth. Animate the mount from 4 s to 8 s, arriving 15 m from Eagle. Turn towards Eagle from 6 s to 8 s.",
    "Drag the diamonds to adjust timing. Select a move or turn to set its duration and easing, switch to a cut or edit the curve. Changing the shot duration scales the keyframe times.",
    "Expand *More properties* for orbit angles, zoom, pan, tilt and tracking offsets. Click a diamond at two different times to animate a value. Zoom can use the current aim or a separate object. Lens focus controls sharpness.",
    "Open *Overview* to orbit the path diagram, drag the amber ring and watch the shot preview. The diagram uses the current positions of moving objects.",
    "Open the output menu beside *Render*. Save a resolution and frame rate as a named preset for use across scenes. Use *Custom* for one render or *Manage presets* to edit and delete saved formats."
  ], "Add instruments": [
    "Open *Instrument panels* in any camera mode. Choose *Telemetry*, *Ground track map* or *Gimbal* for a vehicle or satellite. *Mission time* shows the replay clock and stage. *UTC clock* shows the date and time in every view.",
    "Drag a panel in the viewer and resize it with its slider. For precise placement, select its *Move* button and use the arrow keys. Hold Shift to move 10 video pixels at once. *Reset positions* preserves the sizes.",
    "Preview the clip to check that the panels leave room for your subject and captions. They keep their positions throughout the video and follow the simulation time at each cut."
  ], "Label a shot": [
    "Open *Text overlay* in a camera segment and type a caption. Press Enter for another line. Choose a font, style, colour and corner. Clear the text to remove it.",
    "Set size and margins in pixels at the final video resolution. For example, choose *Bottom left* with a left margin of 84 px and a bottom margin of 72 px.",
    "Set the start in seconds from the beginning of this shot. Duration includes both fades. Leave it blank for the rest of the shot. Use zero for an instant fade or let longer fades shorten to fit.",
    "Text stays visible while you edit it. Scrub to check the fades, even with the simulation paused. Both camera and scene presets keep the text."
  ], "Fine-tune the image": [
    "Open *Lens settings* for exposure, bloom and depth of field. Raise the blur amount and choose *Keep in focus* to follow an object independently of your aim.",
    "In *Advanced*, select a shot and choose *Preview shot* to play it from its original start time. Choose *Preview timeline* to watch all the shots in order. In *Simple* or *Auto-switch cameras*, choose *Preview*.",
    "Use *Pause* or press `Space` to pause or resume a preview. Drag the slider to scrub through the shot or timeline. Tick marks show where the camera changes.",
    "Previews play at low resolution. Press Esc or *Stop preview* to return to your editing position. The red PREVIEW MODE label stays out of the export.",
    "Open *Supersampling & motion blur* to smooth edges or blend motion during export. Try a 180° shutter for a half-frame exposure. Lower the angle for sharper movement.",
    "Both effects require floating-point rendering support. Their sample counts multiply. Four spatial samples and eight motion samples can take 32 renders per frame."
  ], "Render and save": [
    "Use a browser with WebCodecs on HTTPS or localhost. Check the workload and file size, then select *Start rendering*. Try a short clip first.",
    "Choose a destination if prompted. Otherwise the file downloads when rendering finishes, with a 512 MiB limit. The video excludes sound and interface overlays.",
    "Keep the tab open until the export finishes or select *Cancel render*. Close the panel to restore playback."
  ]}],
  ["third", "camera", "3rd person", "Orbit a spacecraft or rotate a planet.", "start", [
    "Select *3rd person* at the bottom.",
    "Drag across the subject to see another side.",
    "Hold the middle mouse button and drag sideways to turn the camera.",
    "Scroll in for detail. Try [focus] to frame a second object.",
    "Choose [reset-view] to centre the subject again."
  ]],
  ["bird", "camera", "Bird’s eye", "Look straight down at the ground passing below.", "bird", [
    "View the *ISS*. Select *Bird’s eye*.",
    "Hold `Shift` and drag to slide the view. A plain drag keeps the downward angle.",
    "Middle-drag sideways to rotate, or use `←` and `→`.",
    "Compare the view with the [track]. Use `Space` to pause over a place."
  ]],
  ["horizon", "camera", "Horizon", "Look along the edge of the world as you fly.", "horizon", [
    "View a satellite and select *Horizon*.",
    "Drag sideways to turn. The view stays level.",
    "Scroll toward the horizon for a closer look.",
    "Switch to [free] to look higher or lower."
  ]],
  ["free", "camera", "Free look", "Look around from your current position.", "free", [
    "Choose *Free look* at the bottom.",
    "Drag up to the stars or down toward the surface.",
    "Use the arrow keys for small adjustments.",
    "Try [zoom-to] for a distant object. Drag again to let go."
  ]],
  ["movement", "camera", "Rotate and pan", "Move the camera while the clock runs or stays paused.", "clean", [
    "Drag to orbit in [third] or turn in [free].",
    "Hold `Shift` and drag to pan. On a globe this still turns the world.",
    "Middle-drag sideways to turn the camera.",
    "Use arrows to rotate or `Shift` + arrows to pan.",
    "Can’t drag? Release [iss-lock] or leave [bird]."
  ]],
  ["zoom", "camera", "Zoom", "Move closer to a detail or pull back for context.", "zoom-bar", [
    "Point at the detail. Scroll in or double-click to double the zoom.",
    "Use the right-hand *+* and *−* buttons or drag the slider.",
    "Try `Shift` + `.` to zoom in and `Shift` + `,` to zoom out.",
    "Alternatively use `Ctrl` + `↑` or `↓`.",
    "Zoom far out from a planet, then keep scrolling for [solar-system|the full system]."
  ], {"Adjust the response": ["Change [scroll] if a wheel step moves too far."]}],
  ["reset-view", "camera", "Reset View", "Recover the starting angle and zoom for this view.", "start", [
    "Look below the zoom slider on the right.",
    "Select the bottom circular arrow, *Reset View*.",
    "In [solar-system], this resets the whole system view.",
    "If the controls are missing, press `H` or turn on *Settings → Panels & overlays → Zoom*.",
    "For your previous position, choose [history|Undo]."
  ]],
  ["smooth", "camera", "Smooth camera", "Ease into turns, pans and zooms.", "motion", [
    "Press `C` to turn smoothing on.",
    "Open *Settings → Camera & zoom*.",
    "Raise *Smoothness* for more glide. Lower it for a quicker response.",
    "Try a turn and a scroll. Press `C` again for direct movement."
  ]],
  ["scroll", "camera", "Scroll speed", "Set separate wheel speeds for spacecraft and worlds.", "motion", [
    "Press `S`. Find *Camera & zoom*.",
    "Adjust *Object scroll speed* for close work around a craft.",
    "Adjust *Planetary scroll speed* for globes and the solar system.",
    "Try a lower value if you overshoot. Use the reset arrow beside either slider to undo that setting."
  ]],
  ["flights", "camera", "Camera flights", "Choose how quickly the view moves between subjects.", "motion", [
    "Open *Settings → Camera & zoom*.",
    "Tick *Animate camera flights*. Set *Flight duration*.",
    "Try *Search → Saturn → Go to*.",
    "Untick for instant changes. For manual movement, use [smooth]."
  ]],

  ["ground", null, "Ground view", "Look up from Earth, the Moon or another world.", "ground", [
    "From the ISS, choose *Ground* along the bottom.",
    "Select the pin and place name to [location|set your location].",
    "Drag to look around. Try [iss-lock] to track the station.",
    "For a view on another planet, [surfaces|visit that world] first.",
    "Select *3rd person* to leave the ground."
  ]],
  ["location", "ground", "Observer location", "Set an Earth viewpoint by name or coordinates.", "coords", [
    "Select *Ground*, then the pin in the ground controls.",
    "Use [places|Place name] or enter [coordinates|latitude and longitude].",
    "Select *Set location*. Read the ISS elevation in the corner.",
    "For an instant overhead pass, try [under|Use position beneath ISS]."
  ]],
  ["places", "location", "Find a place", "Visit a city, country or launch site.", "places", [
    "In *Ground*, select the location pin.",
    "Type *London* in *Place name*. Compare the coordinates for similar names.",
    "Click a match or use `↓` and `Enter`. Select *Set location*.",
    "For an overhead view first, use *Search → Go to* and then *Ground*.",
    "No match? Use [coordinates]."
  ]],
  ["coordinates", "location", "Coordinates", "Place yourself at an exact latitude and longitude.", "coords", [
    "Open the location pin in *Ground*.",
    "Enter latitude first, from −90 to 90. Use a minus sign for south.",
    "Enter longitude from −180 to 180. Use a minus sign for west.",
    "Try *28.57* and *−80.65* near Kennedy Space Center.",
    "Choose *Set location*. The same fields work on [surfaces|other worlds]."
  ]],
  ["under", "location", "Stand beneath the ISS", "Move straight under the station for a pass overhead.", "observer", [
    "Press `Space` to pause. Select *Ground* on Earth.",
    "Open the pin. Choose *Use position beneath ISS*.",
    "Check that [iss-lock] is on. Elevation should be near *90°*.",
    "Resume. Your location stays fixed as the station moves away."
  ]],
  ["iss-lock", "ground", "ISS lock", "Follow the International Space Station from the ground.", "observer", [
    "Select *Ground* on Earth. Tick *ISS lock* beside the location.",
    "Read *Elevation*. 0° is the horizon. 90° is overhead.",
    "Below 0°? [under|Stand beneath the ISS] or [date|change the time].",
    "Scroll in toward the station. Untick *ISS lock* before looking around."
  ]],
  ["marker", "iss-lock", "ISS marker", "Spot the station in a wide ground view.", "overhead", [
    "Choose [under|Use position beneath ISS] for a clear first test.",
    "Open *Settings → Panels & overlays*. Enable *ISS marker*.",
    "Close Settings. Look for the marker at the station’s position.",
    "Hide the marker here for a clean view. Use [iss-lock] to move the camera with the ISS."
  ]],
  ["teleport", "ground", "Teleport to Location", "Jump from a point on Earth to a view of the ISS.", "station", [
    "Click a place on Earth or the station square on the [track].",
    "In the information card, select *Teleport to Location*.",
    "Check [iss-lock] and read the station’s elevation.",
    "Untick the lock to look around. Use [history|Undo] to return."
  ]],
  ["surfaces", "ground", "Other worlds and landing sites", "Stand on Mars or visit an Apollo landing site.", "mars", [
    "Search for *Jezero Crater* or *Tranquility Base*. Choose *Go to*.",
    "Select *Ground* to move from above the site to the surface.",
    "Drag to look around. Try *Sky* to aim at a nearby moon.",
    "Open the pin to [sites|change sites] or enter [coordinates]."
  ], {"Other views": [
    "From a probe, *Ground* takes you to its parent world.",
    "Gas giants use a cloud-top viewpoint. The Sun uses its visible surface."
  ]}],
  ["sites", "surfaces", "Choose a landing site", "Switch between saved landmarks on Mars or the Moon.", "sites", [
    "Visit *Mars* or the *Moon*. Select *Ground* and open the pin.",
    "Pick a site from the top list. Its coordinates fill in below.",
    "On Mars try *Jezero Crater* or *Olympus Mons*. On the Moon try *Apollo 15*.",
    "Select *Set location*. To replay a landing, open [apollo] instead."
  ]],

  ["time", null, "Time and playback", "Pause, run backwards or jump to a date.", "time", [
    "Find the clock at the top. Press `Space` to [pause|pause or resume].",
    "Choose a [speed|speed] beside the play button. Negative values [reverse|run backwards].",
    "Select the date to [date|jump in time] or [step|move by ten minutes].",
    "Select the status beside the clock to [live|return to live time]."
  ]],
  ["pause", "time", "Play and pause", "Freeze the action while you move the camera.", "clock", [
    "Press `Space` or select the pause icon. Look for *PAUSED*.",
    "Drag or zoom to change the framing.",
    "Select a speed in the top bar, then press play to resume.",
    "In search and text fields, `Space` inserts a space. Use the play button to change playback while typing."
  ]],
  ["speed", "time", "Playback speed", "Slow a separation or fast-forward through a long coast.", "time", [
    "Select the rate beside play. Try *0.25×* for slow motion or *100×* for an orbit.",
    "In [solar-system|Solar system], try *10k×* to watch Earth spin or *1m×* to see it orbit the Sun.",
    "Press `.` to go faster and `,` to step down.",
    "While paused, these keys set the next speed. Resume with `Space`.",
    "Choose *1×* for guided audio and [highlights]. Use [live] to catch up to now."
  ], {"Fast playback": [
    "The speed labels use *k* for thousand, *m* for million, *b* for billion and *t* for trillion. The maximum is *100t×*.",
    "The clock loops from 6001 BC to AD 8000. At very high speeds, entire orbits can pass between frames."
  ]}],
  ["reverse", "time", "Reverse playback", "Watch an event unfold backwards.", "clock", [
    "Open the rate list. Choose *−1×* or press `,` until the rate is negative.",
    "Press play if paused. Check that the clock counts down.",
    "Use *−10×* to cover more time. Pause just before the event.",
    "Choose *1×* and resume. Guided recordings wait for normal speed."
  ]],
  ["date", "time", "Date and time", "Go to a precise moment using the UTC clock.", "time", [
    "Select the date in the top bar.",
    "Choose *AD* or *BC*. Enter the date and time in *UTC*. AD uses your browser’s date format. For BC use *YYYY-MM-DD HH:MM:SS*.",
    "Select *Go* to pause at that instant or *View March equinox for this year* to [ages|compare the Sun against the stars].",
    "Use `Space` to play. For Apollo 11 mission events, open [apollo|its replay]."
  ], {"Date limits": [
    "Playback runs from 1 January 6001 BC to 31 December AD 8000. The clock shows *LOOPING* after crossing either boundary.",
    "AD 1 follows 1 BC directly. The separate [calendar] covers 1900–2299.",
    "Satellite positions become less reliable far from the [about|orbit data date]."
  ]}],
  ["step", "time", "Ten-minute jumps", "Check where a satellite was or where it goes next.", "time", [
    "Pause. Select the date to open *Simulation time*.",
    "Select *−10 min* for earlier or *+10 min* for later.",
    "Repeat to compare positions on the [track]. The current play or pause state stays the same.",
    "Choose *Return to live* when finished."
  ]],
  ["live", "time", "Return to live", "Reset the clock to the present at normal speed.", "live", [
    "Select the status beside the rate or open the date and choose *Return to live*.",
    "Check for *LIVE* and *1×*. A running guide closes.",
    "For the opening view, search for *ISS* and select *Go to*."
  ], {"Read the status": [
    "*REPLAY* is earlier than now. *PREDICTION* is later.",
    "*LIVE* estimates positions using available orbit data. It is not a camera feed.",
    "See [about] for the latest update and source."
  ]}],
];
