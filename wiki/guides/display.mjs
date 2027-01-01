export default [
  ["tracking", null, "Tracking and maps", "Read an orbit, follow a ground path and check signal routes.", "map", [
    "Use *Search → ISS → Go to*.",
    "Check [telemetry|telemetry] on the left, then find the ISS on the [track].",
    "Compare the map with [orbit-lines] in 3D.",
    "Select a [relay|relay marker] for the estimated route to Earth.",
    "Switch to a Starlink to see [links|estimated links], or to Apollo for [mission-map|Mission track]."
  ]],
  ["telemetry", "tracking", "Telemetry", "Read height, speed and position as the craft moves.", "telemetry", [
    "Open *Settings → Panels & overlays → Telemetry*.",
    "*Altitude* shows height above the reference world. *Velocity* shows speed.",
    "*Latitude* and *Longitude* locate the point below the craft.",
    "Near the Moon, check whether the label says Earth or Moon. Watch for changes in units.",
    "Press `B` or turn on *Gimbal* under *Panels & overlays*. Amber wings mark the craft’s top. Cyan shows travel relative to the surface. *AFT* means the craft is moving backwards.",
    "Heading runs clockwise from north. Pitch is the angle above or below the local horizon. The gimbal names the reference body.",
    "*Extrapolated orbit* means the position is far from the orbit data date. Check [about]."
  ]],
  ["track", "tracking", "Ground track", "Follow the point directly below a spacecraft.", "map", [
    "Enable *Settings → Panels & overlays → Ground track*. Small windows may hide it.",
    "Find the bright dot on the flat map. Solid blue is the past path. Dashes show what comes next.",
    "The circle marks the area in sight. The wedge shows which way the camera faces.",
    "Compare the rotating globe or [centre|centre the flat map] on the craft.",
    "For the ISS, select the [relay|gold route]. For a Starlink launch, find the [train|gold payload dots]."
  ]],
  ["centre", "track", "Centre the map", "Keep the spacecraft in the middle of the flat map.", "centre", [
    "Find the checkbox under [track].",
    "Tick *Centre ISS* or the checkbox labelled with the tracked object’s name. During a replay, use *Centre selected object*. The map moves beneath the marker.",
    "Play at *100×* to see the ground move. Untick to return to the whole map."
  ]],
  ["orbit-lines", "tracking", "Satellite orbit lines", "See a satellite’s path in the 3D view.", "orbiter", [
    "Visit *Mars* in *3rd person*. [focus|Focus] on *Mars Reconnaissance Orbiter*.",
    "Open *Settings → Panels & overlays*. Tick *Satellite orbit lines*.",
    "Close Settings. Follow the line around the globe.",
    "For planet paths around the Sun, use [planet-lines]."
  ]],
  ["relay", "tracking", "Estimated TDRS link", "Trace a possible ISS signal through a relay satellite.", "map", [
    "View the *ISS*. Show both *Ground track* and *Estimated TDRS link* under *Panels & overlays*.",
    "Follow the gold line. Select the diamond for the relay region.",
    "Select the square or the text below the map for [station|station details].",
    "Try [step|a ten-minute jump] to compare routes. Actual assignments may differ."
  ]],
  ["station", "relay", "Ground station details", "Find the receiving station and trace the signal direction.", "station", [
    "On the ISS map, select the gold square or the route text.",
    "Read the location and link status. Cyan is downlink. Gold is uplink.",
    "Use *Focus* to aim at the site or [teleport] to visit.",
    "Select *×* to clear the details and signal overlay."
  ]],
  ["links", "tracking", "Estimated Starlink links", "Look for possible connections between neighbouring satellites.", "links", [
    "Use *Search → STARLINK-30107 → Go to*. Open *Sky*.",
    "Tick *Starlink links · estimated*. This option appears while viewing a Starlink.",
    "Follow the lines to up to three neighbours in sight. Arrows point to distant or off-screen craft.",
    "Early in a replay, neighbours come from the launch group. Later they come from the wider catalogue.",
    "These are possible links. For the rocket’s view, try [signals]."
  ]],

  ["settings", null, "Settings and shortcuts", "Make the controls easier to read, move or hide.", "interface", [
    "Press `S` or open *☰ → Settings*.",
    "Adjust [ui-density|UI density] for spacing or [ui-size|UI size] for overall scale.",
    "Choose [panels|visible panels] or [windows|move a window].",
    "Toggle windows from the [ribbon|bottom ribbon]. Change shortcuts in [keys|Keybindings].",
    "For a clear screen, [hide|hide the interface] or enter [fullscreen].",
    "Use a circular arrow to [defaults|reset one setting]."
  ], {"Also in Settings": [
    "Tune [smooth|camera movement] and [history-limit|history length].",
    "Change [graphics|graphics], [atmosphere|atmosphere] or [performance|performance]."
  ]}],
  ["ui-density", "settings", "UI density", "Adjust button height and spacing while keeping text the same size.", "interface", [
    "Press `S`. Under *Interface*, open *UI density*.",
    "Choose *Ultra-Compact* to fit more controls on screen. Choose *Standard* or *Comfortable* for more space between controls.",
    "The layout changes immediately. SolSim remembers your choice the next time you open it.",
    "Use the reset arrow beside *UI density* to return to *Compact*, the default.",
    "To resize text and controls together, adjust [ui-size|UI size]."
  ]],
  ["ui-size", "settings", "UI size", "Make buttons and text larger or fit more on screen.", "interface", [
    "Press `S`. Under *Interface*, drag *UI size*.",
    "Choose 75% to 150%. Release to resize the Settings menu too.",
    "Use the reset arrow beside the slider to return to 90%.",
    "For a sharper scene, change [resolution] separately."
  ]],
  ["panels", "settings", "Panels and overlays", "Choose which controls and data stay on the screen.", "panels", [
    "Press `S`. Scroll to *Panels & overlays*.",
    "Toggle a row. Close Settings to see the result.",
    "Some panels appear only in their own view. Open *Ground* to see ground controls.",
    "Use the row’s reset arrow for automatic behaviour on different screen sizes."
  ], {"Choose what to show": [
    "[panel-controls|Toolbars and camera hints] — Sky, Zoom, views, clock and ground controls.",
    "[ribbon|Hotkey ribbon] — hide the bottom strip and keep using shortcuts.",
    "[labels] and [marker] — names on the scene and the station in the sky.",
    "[telemetry|telemetry], [track], [orbit-lines] and [relay] — spacecraft data.",
    "Move or resize [windows] if panels overlap."
  ]}],
  ["panel-controls", "panels", "Toolbars and camera hints", "Put missing controls back on screen.", "panels", [
    "Press `H` if everything is hidden. Otherwise open *Settings → Panels & overlays*.",
    "*Sky controls* restores the Sky button. *Clock & time controls* restores playback.",
    "*Camera views* shows the bottom row. [hint] shows the gesture tip above it.",
    "*Zoom* restores the slider, system icon and reset button.",
    "*Ground controls* shows the location pin in Ground. *Info & fullscreen* restores both top buttons."
  ]],
  ["hint", "panel-controls", "Camera hint", "Find the gestures for the current view.", "start", [
    "Turn on *Settings → Panels & overlays → Camera hint*.",
    "Read the tip near the bottom of the scene.",
    "Switch from *3rd person* to *Bird’s eye* to see the gesture change.",
    "When tracking, check the same spot for how to release the target."
  ]],
  ["labels", "panels", "Place labels", "Show city names and landmarks on worlds with named sites.", "planet", [
    "Visit Earth, Mars or the Moon. Open *Settings → Panels & overlays*.",
    "Enable *Place labels*. Turn the globe or zoom closer to separate names.",
    "Click a visible label to [inspect|inspect the place].",
    "Use the row’s reset arrow to restore view-dependent labels."
  ]],
  ["windows", "panels", "Move and resize windows", "Keep the part of the scene you care about clear.", "map", [
    "Drag a window by its title. Try *Ground track* or *Guided mission*.",
    "Drag its bottom-right corner to resize.",
    "Use [history|Undo] to reverse a move. [defaults|Restore defaults] resets the layout and other settings.",
    "Use the [dock|position list] for Mission control."
  ]],
  ["hide", "settings", "Hide the interface", "Get an unobstructed view for a picture.", "clean", [
    "Frame the view. Pause with `Space` if needed.",
    "Press `H` to hide the controls. Playback keeps its current state.",
    "Press `H` again or `Esc` to bring them back.",
    "For a wider view, try [fullscreen] first."
  ]],
  ["fullscreen", "settings", "Fullscreen", "Fill the screen with SolSim.", "buttons", [
    "Select the four corners at the top right.",
    "Use [hide|H] to hide the interface if you want a clear view.",
    "Select the corners again or press `Esc` to exit.",
    "Missing the button? Enable *Settings → Panels & overlays → Info & fullscreen*."
  ]],
  ["ribbon", "settings", "Window shortcuts", "Show or hide a window from the black strip at the bottom.", "ribbon", [
    "Click *Telemetry* or press its underlined letter, `T`.",
    "Light grey means visible. Darker grey means hidden.",
    "Click or press the same key again to switch back.",
    "On a small screen, swipe along the strip for more windows.",
    "To hide the strip, turn off *Settings → Panels & overlays → Hotkey ribbon*. Shortcuts still work."
  ], {"Custom keys": [
    "[keys|Change a shortcut] to update the strip.",
    "If the key isn’t in the name, look for it in brackets.",
    "No shortcut? Click the name."
  ], "Extra controls": [
    "Choose [ground|Ground] for *Ground controls*.",
    "Start a [missions|mission] for *Mission control*."
  ]}],
  ["keys", "settings", "Keyboard shortcuts", "Find an action or give it a new key.", "keys", [
    "Open *☰ → Keybindings* or choose the keyboard icon.",
    "Search by action or key. Try *zoom*.",
    "Select the shortcut or *Unbound*. Press the new key combination.",
    "If it’s taken, choose another. Press `Esc` to cancel.",
    "Changes save in this browser. Close the window to try the key."
  ], {"More controls": [
    "Check the [ribbon|bottom ribbon] for window shortcuts.",
    "You can [clear-keys|clear or restore shortcuts] at any time.",
    "Check [gestures|Fixed controls] for mouse and keyboard gestures."
  ]}],
  ["clear-keys", "keys", "Clear or restore shortcuts", "Free up a key for another action or recover the defaults.", "keys", [
    "Open *☰ → Keybindings*. Search for the action.",
    "Select a shortcut and press `Backspace` or `Delete` to clear it.",
    "Look for *Unbound*. You can now [keys|assign the key] elsewhere.",
    "Use *Restore defaults* inside Keybindings to reset all shortcuts."
  ]],
  ["gestures", "keys", "Fixed controls", "Look up the gestures that stay the same when you reassign keys.", "fixed", [
    "Open *☰ → Keybindings*. Search for *Fixed controls*.",
    "Click to [inspect|inspect an object]. Double-click to [zoom|zoom in].",
    "Drag to turn. Hold `Shift` and drag to [movement|pan or orbit a globe].",
    "Use `Tab` to move between controls and `Esc` to close or cancel."
  ]],
  ["defaults", "settings", "Restore defaults", "Reset a single setting or the full layout.", "performance", [
    "Press `S`. Use the circular arrow beside one setting to reset only that row.",
    "For the full layout, select *Restore defaults* at the bottom. This also resets window positions and history limit.",
    "Reset [keys|shortcuts] in Keybindings separately.",
    "A saved [maptiler|MapTiler key] stays until you remove it with its own button."
  ]],

  ["graphics", null, "Graphics and performance", "Balance sharp detail and smooth motion.", "graphics", [
    "Press `S`. Try [low|Low quality] first if movement stutters.",
    "For individual controls, turn it off and scroll to *Graphics*.",
    "Set [resolution], then choose a [filter|Stretch filter].",
    "Use [fxaa] for jagged edges and [bloom] for glow.",
    "Check [performance] as you adjust. Try [atmosphere] for clouds and light effects."
  ]],
  ["low", "graphics", "Low quality", "Reduce the work needed to draw each frame.", "low", [
    "Press `S`. Tick *Low quality* at the top.",
    "The 3D scene uses 75% resolution. Clouds and extra effects switch off.",
    "Some devices start in this mode. Grey controls are temporarily unavailable.",
    "Untick to restore your previous choices. Use [fps] to compare."
  ]],
  ["resolution", "graphics", "3D resolution", "Change scene detail while keeping the controls readable.", "graphics", [
    "Turn off [low]. Open *Settings → Graphics*.",
    "Drag *3D resolution* or select a preset from *720p* to *8K*.",
    "Read the actual pixel dimensions below the buttons. They depend on the window and device.",
    "Try a lower value for speed. Choose *Native* for the display’s own resolution."
  ]],
  ["filter", "graphics", "Stretch filter", "Choose how a resized image fills the screen.", "graphics", [
    "Turn off *Low quality*. Try a [resolution] below *Native*.",
    "Open *Stretch filter*. Compare the high, medium and low smooth options.",
    "Try *Nearest neighbor* to see individual pixels.",
    "At native size the control may be grey because no stretching is needed."
  ]],
  ["fxaa", "graphics", "FXAA", "Soften jagged edges on thin objects.", "graphics", [
    "Pause beside the ISS. Look at the diagonal edges of its panels.",
    "Turn off *Low quality*. Open *Settings → Graphics*.",
    "Toggle *FXAA* and compare the same edges.",
    "Leave it on for smoother outlines or check [fps] with it off."
  ]],
  ["bloom", "graphics", "Bloom", "Control the glow around bright objects.", "intro", [
    "Frame the Sun near Earth’s edge. Pause.",
    "Open *Settings → Graphics*. Turn off *Low quality* if needed.",
    "Set *Bloom amount* to 0% to remove glow, or raise it for a stronger effect.",
    "Use the reset arrow to return to 100%."
  ]],
  ["performance", "graphics", "Performance", "Check frame speed and what’s loading.", "performance", [
    "Open *Settings → Performance* near the bottom.",
    "Turn on [fps] for a quick reading, [profiler] for timing or [traffic] for downloads.",
    "Keep the same scene while changing one setting at a time.",
    "Turn the panels off after comparing."
  ]],
  ["fps", "performance", "FPS counter", "Check how many frames appear each second.", "fps", [
    "Press `F` or tick *Settings → Performance → FPS counter*.",
    "Move the camera. A higher, steadier number usually feels smoother.",
    "Try [low] and compare the same view.",
    "Press `F` again to hide the reading."
  ]],
  ["profiler", "performance", "Frame profiler", "Find which parts of the scene take the most time.", "profiler", [
    "Press `R` or turn on *Settings → Performance → Frame profiler*.",
    "Read the average and peak frame interval at the top. At 60 FPS, each frame has about 16.7 ms.",
    "*Total* shows CPU and GPU averages and peaks. The eight busiest stages appear below.",
    "*Clouds & shadows* shows the separate cloud pass when active. *Earth & clouds* includes compositing those clouds or drawing them directly. *FXAA + bloom* applies both effects in one final draw.",
    "GPU timers sample whole frames and individual passes on alternate samples. Passes can overlap, so use *Total* for frame cost. A dash means no measurement."
  ], {
    "Record a stutter": [
      "Choose *Record*, repeat the movement or replay, then choose *Stop* and *Save .txt*. Save before starting another recording or reloading.",
      "Recording stops at 3,600 frames or when you close the profiler or switch tabs. Reopen the panel to save the log.",
      "Find a slow frame number near the top of the file. Look up that frame for every stage, draw counts, camera and replay time. CPU timings still work if GPU timing is unavailable.",
      "A large gap can include waiting for the display, GPU work or other browser tasks. Compare the same scene after changing one setting. Recording itself can slow rendering."
    ]
  }],
  ["traffic", "performance", "Network activity", "Check whether orbit data or imagery is loading.", "traffic", [
    "Enable *Settings → Performance → Network activity*.",
    "Zoom toward Earth. Look for activity in *Imagery*.",
    "Read each row’s request count for the last 30 seconds and its latest source.",
    "The charts follow real seconds, even when the simulation is paused."
  ]],

  ["atmosphere", null, "Atmosphere and imagery", "Adjust clouds, light effects and surface detail.", "atmosphere", [
    "Press `S`. Turn off *Low quality* to unlock atmosphere effects.",
    "Scroll to *Atmosphere*. Choose [clouds|cloud layers], [wind|wind] and [shadows|shadows].",
    "Try [lightning] on the night side or [aurora|auroras] near a pole.",
    "Use [rayleigh] to watch a blood moon during a lunar eclipse.",
    "Scroll further to [imagery] for close-up surface images."
  ]],
  ["clouds", "atmosphere", "Cloud layers", "Reveal Earth under low, middle and high clouds.", "atmosphere", [
    "Open *Settings → Atmosphere*. Look for the cloud map source.",
    "Toggle *Low · 0.9 mi (1.5 km)*, *Middle · 2.6 mi (4.2 km)* or *High · 5.7 mi (9.2 km)* separately.",
    "Drag the slider below an enabled layer to change its opacity.",
    "Try just the high layer, then switch the others back on.",
    "The source may be a local reference map. The scene is illustrative."
  ]],
  ["shadows", "clouds", "Cloud shadows", "See where clouds shade Earth’s surface.", "clouds", [
    "Look down over sunlit Earth in [bird]. Leave at least one [clouds|cloud layer] visible.",
    "Under *Settings → Atmosphere*, toggle *Cloud shadows*.",
    "Compare the ground beside the clouds with the effect on and off."
  ]],
  ["wind", "clouds", "Wind drift", "Watch cloud layers move over the surface.", "clouds", [
    "Show a cloud layer. Tick *Settings → Atmosphere → Wind drift*.",
    "Read the wind source just below the switch.",
    "Use a fixed Earth view and [speed|speed up the clock].",
    "Untick to compare with a still cloud pattern."
  ]],
  ["lightning", "atmosphere", "Lightning flashes", "Watch simulated flashes in storm clouds.", "intro", [
    "Keep clouds visible. Tick *Settings → Atmosphere → Lightning flashes*.",
    "Look toward Earth’s night side and play. Flashes are brief and occasional.",
    "Untick to avoid flashes. Reduced-motion preferences can start this setting off.",
    "The optional clip below contains flashes."
  ]],
  ["aurora", "atmosphere", "Planetary auroras", "Look for coloured light near a planet’s poles.", "aurora", [
    "Turn off *Low quality*. Tick *Settings → Atmosphere → Planetary auroras*.",
    "Visit *Saturn* or *Earth*. Drag toward a pole and look along the dark edge.",
    "Compare the view with the switch off.",
    "All eight planets use simulated colours. Some stand for invisible light."
  ]],
  ["rayleigh", "atmosphere", "Rayleigh scattering", "Watch Earth’s shadow turn the Moon copper red during a total lunar eclipse.", "blood-moon", [
    "Turn off [low]. Under *Settings → Atmosphere*, tick *Rayleigh scattering*. Hide the [clouds|cloud layers] for a clear view.",
    "On Earth, select [ground|Ground] and set your [coordinates] to latitude *35* and longitude *−100*.",
    "Set the [date] to *14 March 2025, 06:59 UTC*. In *Sky*, choose *Moon* as the camera target and select [zoom-to|Zoom to].",
    "Jump back to *05:40 UTC* to see the shadow partway across the Moon.",
    "Try *16 March 2025, 02:42 UTC* from the same spot. The rising Moon looks warmer because its light travels through more air."
  ], {"Other worlds": [
    "Look for the same horizon effect from [surfaces|a world with an atmosphere]. Airless sites like the Moon have no local haze.",
    "SolSim estimates colours from the light path and the parent planet’s shadow. Low quality temporarily switches the effect off."
  ]}],
  ["imagery", "atmosphere", "Earth imagery", "Choose a source for close-up views of Earth.", "imagery", [
    "Press `S`. Scroll to *Earth imagery*. Open the provider list.",
    "*Auto* tries government imagery first. *Government only* excludes MapTiler.",
    "*NASA only* keeps NASA coverage. *Prefer MapTiler* uses your [maptiler|optional key].",
    "Zoom in on [earth] and wait for detail. Read the image credits or check [traffic]."
  ]],
  ["maptiler", "imagery", "MapTiler key", "Use an optional browser key for detailed imagery.", "imagery", [
    "Open *Settings → Earth imagery*. Select *Prefer MapTiler*.",
    "Paste your browser key. Click outside the field to save it in this browser.",
    "Check the message below. Without a key this option uses NASA imagery.",
    "Tile requests use your quota. Use a key restricted to your site.",
    "Select the circular arrow beside the key to remove it. Check for *no key saved*."
  ]],
];
