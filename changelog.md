# SolSim changelog

[Back to the README](README.md)

Entries follow commit order, newest first. Major changes cover features and substantial project changes. Minor changes cover smaller fixes, tests, documentation and assets. Changes appear in **Added**, **Modified**, **Removed** order, with empty categories omitted.

## 2027-01-02 · Focus ring alignment

### Minor changes

- **Added** replay checks for the focus ring on Earth and the Moon with Mission control in all three positions.
- **Modified** the focus ring to use the camera’s final projection so it stays centred on the selected object.

## 2027-01-02 · STS-31, catalogue filters and replay performance · [`7a2d61f`](https://github.com/mrlewismharris/SolSim/commit/7a2d61f5c0c09375739c44a8bc4e43a1fe124823)

### Major changes

- **Added** [STS-31](docs/missions.md#sts-31) from the countdown hold at Kennedy through Discovery’s deployment of Hubble and landing at Edwards.
- **Added** 40 guided chapters, four equipment inspections, 19 camera views and [12 NASA TV excerpts](docs/sts31-tv.md) with automatic cuts.
- **Added** category filters and replay counts to the flight catalogue, plus a link from Hubble to STS-31.
- **Modified** Earth rendering to reuse unchanged cloud lighting, decode large maps asynchronously and allocate terrain textures as tiles arrive.
- **Modified** launch replays to prepare booster flames before ignition, share the steam and smoke shader and reduce instrument update costs.

### Minor changes

- **Added** [STS-31 flight and hardware checks](docs/sts31-audit.md), a [comparison with Apollo 11](docs/media/sts31-comparison.mp4) and a User Guide page.
- **Added** a [CPU and GPU audit](docs/frame-performance.md), a six-view benchmark and checks for paused clouds, hardware meshes, shadows and replay readouts.
- **Modified** the Kennedy pad and exhaust helpers to support the Shuttle’s launcher and booster timing.
- **Modified** profiler rows, spacecraft meshes, eclipse shadows and Starlink peer selection to reduce repeated work.
- **Modified** the Mission ideas label to Concept Missions in the catalogue and guide.

## 2027-01-01 · Griffin-1 lunar descent and rover drives · [`1f90871`](https://github.com/mrlewismharris/SolSim/commit/1f908712b93c73cadfbbd97e9fb4aa44f7de7a38)

### Major changes

- **Added** turning routes for FLIP and CubeRover with individual wheel motion, curved tyre tracks and all seven drives in [Guided mission](docs/missions.md#griffin-1).
- **Modified** Griffin’s descent to match its pitch to braking and vertical support. The lander turns upright when horizontal travel stops.

### Minor changes

- **Added** checks for descent attitude, gimbal readings, wheel motion, terrain alignment, rewind and guided playback.
- **Modified** the default descent and rover views, the transition to the landing site and the active rover’s position and speed readouts.

## 2027-01-01 · Advanced cinematic editor and output presets · [`8ab5f84`](https://github.com/mrlewismharris/SolSim/commit/8ab5f8412b6db7ae2236fc33e15dbaee5da177c4)

### Major changes

- **Added** a full-width [shot timeline](README.md#animate-a-camera) with independently timed mount, aim, orbit, zoom, pan, tilt and tracking keyframes. Edit cuts, curves and camera paths in the inspector and 3D overview.
- **Added** globe coordinates, vehicle offsets and an aim choice when changing mounts. Pick objects in the viewer or use the list, including Eagle and Columbia during Apollo 11’s separate flight.
- **Added** named resolution and frame rate presets with aspect locking, framing previews and management across scenes.
- **Added** **Zoom in** to the [Advanced camera timeline](README.md#cinematic-render-mode). Choose the end field of view, move time and easing curve, then hold the final framing for the rest of the shot.

### Minor changes

- **Added** camera and scene thumbnails, plus tests for interpolation, target selection, preset persistence, preview and export.
- **Added** a [roadmap follow-up](docs/roadmap/missions-and-cameras.md) to clarify how camera types and animated mounts work together.
- **Modified** motion blur sampling to stop at property cuts. Updated the user guide and cinematic controls.

## 2027-01-01 · Mission recordings and automatic cameras · [`77f42b8`](https://github.com/mrlewismharris/SolSim/commit/77f42b8daf5a58a1979998093ec66d8315780058)

### Major changes

- **Added** [Apollo 11 spacecraft, lunar and recovery TV](docs/apollo-tv.md) to the guide, with automatic views from Columbia, the ladder camera, the surface tripod and a ship at sea.
- **Added** [Vostok 1 cabin TV and Soyuz 5 spacewalk excerpts](docs/baikonur-tv.md), the [Starlink 6-2 webcast](docs/starlink-tv.md) and **Jump to recording** for gaps in coverage.
- **Modified** the automatic cameras for all five flights with new coverage or timing checks, including Flight 16’s launch and return. Recorded shots take priority over the guide’s landmark close-ups and launch zooms.

### Minor changes

- **Added** playback, camera and offline checks in `npm run test:broadcasts` and a [coverage list](docs/missions.md#mission-recordings).
- **Added** **Guide Includes Broadcast** to the mission and test-flight roadmaps, with sorting and filtering in the [flight catalogue](https://mrlewismharris.github.io/SolSim/catalogue.html).
- **Modified** Starlink 6-2’s launch time to 14:31:10 UTC and its Guided countdown to start at T−60 seconds.
- **Modified** Flight 16’s video offsets for countdown holds, a clock reset and the return feed. The guide now retains fractional seconds on seeks.

## 2027-01-01 · Artemis I and II, cinematic timelines and mission replay fixes · [`af1588e`](https://github.com/mrlewismharris/SolSim/commit/af1588e7deb431a10f2fd73e1cd208388ad52190)

### Major changes

- **Added** Split view, Gallery and Timeline to [Explore Missions](docs/missions.md), with type badges, multi-select filters and Recommended and Recently Added sorting. Split view opens first with up to 50 results per page. The browser remembers the last view, sort order and mission selected.
- **Added** [Artemis I](docs/missions.md#artemis-i) with SLS Block 1, Launch Complex 39B, Orion’s lunar flight and skip entry, 36 guided chapters, 37 cameras and three equipment close-ups.
- **Added** [NASA TV coverage](docs/artemis-tv.md) in the Artemis I guide, with automatic camera cuts timed to the launch and recovery broadcasts.
- **Added** [Artemis II](docs/missions.md#artemis-ii) from Kennedy to Pacific recovery with 59 guided chapters, 44 cameras, four equipment stops, Orion’s postflight trajectory and attitude, and [NASA footage](docs/artemis2-tv.md) synchronised with Auto-Switch Cameras.
- **Added** an Advanced timeline with static, object-mounted and orbit shots, first-person placement, surface anchors, numbered cameras, object tracking, pans and tracking moves.
- **Added** timeline scrubbing, reorder warnings, local camera and scene presets, and low-resolution previews of a selected shot or the entire timeline with a PREVIEW MODE watermark. Pause, resume or scrub either preview and use cut markers to find shot changes.
- **Added** a start clock with UTC and mission time entry, playback, rewind, fast-forward, timed steps and stage jumps. Time actions jump, change speed, pause or resume the simulation on the same frame as the next camera cut.
- **Added** controls to insert cameras and time actions between segments and duplicate either one with independent settings.
- **Added** per-shot text overlays with multiple lines, font and colour choices, corner placement, pixel margins and timed fades. Previews, exports and presets include the overlays.
- **Added** Auto-switch cameras to follow mission broadcast cuts and vehicle changes during cinematic previews and exports.
- **Added** movable, resizable telemetry, ground track, gimbal, UTC and mission time panels for videos. Scene presets keep the layout.
- **Added** depth of field that keeps a selected object in focus independently of camera aim.
- **Modified** Cinematic render mode to split the viewer and controls evenly on desktop, group each segment’s settings in a collapsible box and show tooltips. Simple stays the default. Shot lengths set the Advanced duration.

### Minor changes

- **Added** a searchable [mission roadmap](https://mrlewismharris.github.io/SolSim/catalogue.html#roadmap) to the catalogue with replay availability, test flights, failures, scrubs, cancellations and mission ideas.
- **Added** LC-39B imagery and elevations, [paired replay clips](docs/artemis.md) and [historical checks](docs/artemis-history.md) against SLS flight data, NASA tracking updates, JPL lunar positions and Orion entry loads.
- **Added** [Artemis II comparisons](docs/artemis2.md) and tests for the trajectory, vehicle, docking targets, archive timing, cameras, instruments and replay controls.
- **Added** camera and surface checks for all twelve playable missions in `npm run test:depth`, with [Artemis](docs/media/artemis-depth-retest.mp4) and [catalogue](docs/media/mission-depth-retest.mp4) comparison clips.
- **Added** the “Exploration for Everyone” tagline to the loading screen, 50 px above “Loading...”.
- **Added** tests for camera motion, mounting, focus, cuts, preset loading, insertion, duplication, text placement and fades in encoded frames, automatic vehicle changes, instrument timing and positioning, time actions, clock controls, preview timing, scrubbing, editor restoration, multi-shot export and multi-word searches.
- **Modified** the [mission creation rules](docs/mission-creation.md) to require available broadcasts in Guided, matching automatic cameras and surface checks for every new mission. Added checks for manual pans and closed fairings.
- **Modified** [mission camera depth](docs/mission-depth.md) to follow the subject range. Removed overlapping faces from both Artemis launchers, LC-39B, Orion and the Artemis II docking targets.
- **Modified** [the other ten replays](docs/mission-depth.md#checks-across-the-catalogue) to reduce shimmer on aircraft, launch sites, spacecraft and rovers. Kept the Falcon payload camera inside the fairing and the Apollo tower in view during manual pans.
- **Modified** the Cape terrain transition at dusk so the launch site fades smoothly in the downward camera. The [LC-39B inset](docs/media/artemis-pad-depth-retest.mp4) fades before the pad leaves view at T+75.
- **Modified** Orion’s release times using the onboard images and NASA commentary. Fixed [flicker on the folded solar wings](docs/media/artemis-wings-retest.mp4) and kept them clear of the engine readout.
- **Modified** Ground track to name the tracked object and use “Centre selected object” for replays.
- **Modified** mission search to distinguish short designators such as PS-1 from letters within ICPS.
- **Modified** timeline dragging to track the drop target as the editor scrolls.
- **Modified** cinematic duration, move time, orbit distance and field of view controls so the arrows count from 1 after clearing a field. Typed decimals retain their precision.
- **Modified** Space to control the start clock or active preview and allow spaces in search and text fields without changing playback.
- **Modified** [Spirit of St. Louis](docs/missions.md#spirit-of-st-louis) Guided Focus to zoom in on landmarks from behind the plane. Adjusted coastal markers and framing for the lower viewing angle.
- **Modified** the cinematic guide to cover the editor and the roadmap to include camera waypoints and an optional local MCP server for cinematic rendering.
- **Removed** the Milestones tab and column from the catalogue. Satellite launch links now open the matching mission. Simulator timelines are unchanged.

## 2026-12-31 · Global Space shortcut · [`7008b7b`](https://github.com/mrlewismharris/SolSim/commit/7008b7b9ff66769d72193908a2def59e7c62b455)

### Minor changes

- **Modified** Space to toggle simulation playback once per press across controls, text fields and dialogs. Custom playback shortcuts remain available alongside Space.
- **Modified** capture dialogs to respect playback changes made while open and preserve the displayed video start time.

## 2026-12-31 · Guided landmark views and ground camera zooms · [`6fe694b`](https://github.com/mrlewismharris/SolSim/commit/6fe694bb8decadd5f55c49411837304f6b24183f)

### Major changes

- **Added** automatic [landmark Focus](docs/missions.md) across guided missions, with map labels, a Plymouth chapter and a closer view of the Eiffel Tower.
- **Added** quick ground tracking zooms to launch and flight replays, plus selectable spectator cameras for the Wright Flyer, Spirit of St. Louis and SR-71.
- **Modified** Cinematic render mode to disable Low quality during preview and export and restore it on close.

### Minor changes

- **Added** seven [coastal imagery insets](docs/spirit-terrain.md) and regression checks for camera framing, exhaust motion, menu rendering and capture settings.
- **Modified** the SR-71 afterburners to vary plume length, brightness and turbulence independently.
- **Modified** the Explore Missions gradient to cover the image through the bottom border.

## 2026-12-31 · Spirit of St. Louis, the Blackbird speed record, photos, video and mission ideas · [`1fc029e`](https://github.com/mrlewismharris/SolSim/commit/1fc029e5e3d6374aadebf7152b9f60039640a265)

### Major changes

- **Added** the [Spirit of St. Louis](docs/missions.md#spirit-of-st-louis) crossing with 27 guided chapters, a wing icing inspection, an Atlantic route map and a night landing at Le Bourget.
- **Added** the [SR-71 Blackbird speed record](docs/missions.md#sr-71-blackbird) from Beale to Edwards and back, with two timed passes, 22 guided chapters and a pause at the inlet unstart.
- **Added** a record course display, twin J58 indicators, a refuelling sequence, retractable gear and a braking parachute.
- **Added** [Photo mode](README.md#photo-mode) to pause a view, pan and adjust exposure, field of view, bloom and depth of field. Tap the preview to focus.
- **Added** PNG downloads at display size or up to 3840 pixels on the longer side, with optional subject and UTC time labels.
- **Added** [Cinematic render mode](README.md#cinematic-render-mode) with fixed-rate MP4 and WebM export, a framing preview, custom resolution, frame rate, duration, speed, quality and lens controls.
- **Added** spatial supersampling and cinematic motion blur with separate sample counts, adjustable shutter angle and per-frame progress.
- **Added** the [flight catalogue](https://mrlewismharris.github.io/SolSim/catalogue.html) on GitHub Pages. Search, sort and filter missions, milestones and satellites. Open a flight’s timeline from its milestone count.
- **Added** [Mission ideas](https://mrlewismharris.github.io/SolSim/catalogue.html#ideas) with destination and status filters and links to sources.

### Minor changes

- **Added** [Spirit of St. Louis flight and camera checks](docs/spirit-audit.md), aircraft measurements and terrain credits.
- **Added** [Blackbird camera and flight checks](docs/sr71-audit.md), aircraft measurements and terrain credits.
- **Added** a remappable P shortcut, a preview grid and tests for camera framing, playback restoration and image export.
- **Added** video tests for slow renders, frame timing, camera cuts, cancellation, file handling, subpixel coverage, shutter timing and linear-light blending.
- **Added** seven [failed missions and shelved concepts](docs/roadmap/test-flights.md#failed-missions-and-shelved-concepts) and eleven [future missions and concepts](docs/roadmap/missions.md#future-missions-and-concepts) to the roadmap. The catalogue reads both tables when GitHub Pages builds.
- **Added** illustrated [User Guide](https://mrlewismharris.github.io/SolSim/) walkthroughs for the Wright Flyer, Spirit of St. Louis, Vostok 1, Soyuz 5, SR-71, Photo mode and Cinematic render mode.
- **Modified** the [roadmap](roadmap.md) into an index and seven topic pages. Added a program column to the test flight table and clarified flight, scrub and cancellation dates.
- **Modified** the Pages workflow to rebuild the catalogue when mission definitions, source tables, images or orbital data change. The catalogue and mission browser now share mission names, search terms and images.
- **Removed** the alternate Moon lesson script and its start button. The documentary keeps all 26 slides.

## 2026-12-30 · Soyuz 5 and two return scenarios · [`a978832`](https://github.com/mrlewismharris/SolSim/commit/a9788322123e82fdb4d3992be4adc2f7f017557d)

### Major changes

- **Added** [Soyuz 5](docs/missions.md#soyuz-5) with standard and guided replays, docking with Soyuz 4 and two crew transfers by spacewalk.
- **Added** the failed separation, nose-first re-entry, wire recorder, delayed release, twisted parachute lines and crash landing.
- **Added** seven guided pauses with an orange warning, a Continue button and close-ups of affected parts, including the suit cable and fan switch.
- **Added** a Planned scenario with a first-window burn and soft landing, plus in-flight switching between corresponding phases and a shared altitude plot.
- **Added** a pilot’s view through the scorched hatch, an airliner flyover and four rescuers who parachute in and reach Volynov beside the capsule.
- **Modified** both spacewalks to show the gloves bracing at the hatch, a sideways crossing, Khrunov’s swing on the entry rail and Yeliseyev’s glide into Soyuz 4.

### Minor changes

- **Added** winter terrain, archival tracking checks, [paired Apollo 11 clips and measurements](docs/soyuz-audit.md) and tests for both Soyuz scenarios, hatch clearances, handrail grips and the recovery sequence.
- **Modified** the [mission creation rules](docs/mission-creation.md#critical-equipment-issues-in-guided-mode) to require guided close-ups and checks for critical equipment issues.
- **Modified** scenario switching to restore the exact event, chapter and camera after switching back.
- **Modified** the Soyuz trajectory, launch site, docking mechanism, entry and recovery cameras after comparison with tracking records and flight accounts.
- **Modified** the Baikonur renderer and Earth flight calculations so Soyuz and Vostok share them.

## 2026-12-30 · Wright Flyer and Vostok 1 replays · [`8b39896`](https://github.com/mrlewismharris/SolSim/commit/8b398968c5fdd861fa2d2cd20d283d5e20a3cf6d)

### Major changes

- **Added** [Wright Flyer](docs/missions.md#wright-flyer) with four flights, 19 guided chapters, ten cameras, original photographs and a flight profile with trial shortcuts.
- **Added** the 1903 aircraft with working chain drive, valve gear and controls, a moving launch truck and seven articulated figures in period clothing.
- **Added** the Kill Devil Hills camp, wind-shaped sand, landing marks and reflected winter light on muslin, timber and metal.
- **Added** [Vostok 1](docs/missions.md#vostok-1) with 29 guided chapters and 18 camera angles from the Tyuratam hatch check to the two landings near Engels.
- **Added** the Vostok-K launcher, Block E, 3KA spacecraft, ejection seat and parachutes, with a daylight launch site and reconstructed recovery fields.
- **Added** a reconstructed orbit, braking burn, delayed module separation, ballistic entry and separate capsule and harness tracks.
- **Modified** the shared R-7 hardware, site, camera controls and engine indicators to support both Soviet flights.

### Minor changes

- **Added** [mission creation rules](docs/mission-creation.md) for historical research, visual comparisons with Apollo 11 and playback checks.
- **Added** [Wright Flyer records, before-and-after footage and an Apollo 11 comparison](docs/wright-audit.md) with tests for motion, clearances, materials, lighting, crew contact, camera framing and playback.
- **Added** a mission card, source notes, [paired views and video with Apollo 11](docs/vostok-audit.md) and tests for flight history, hardware, terrain, cameras and replay controls.
- **Added** browser checks for inspection cards at screen edges, changing text, resizing and gimbal placement on desktop and mobile.
- **Modified** the Wright Flyer camp roofs, siding and camera depth to [stabilise the buildings during playback](docs/wright-audit.md#camp-shimmer-during-playback). Corrected rail fasteners, truck clearance, spectator gloves and distant shadows.
- **Modified** mission search, the guide and the roadmap to include Wright Flyer and Vostok 1 and retain 20 recommendations in each mission list. Both mission comparisons with Apollo 11 remain open.
- **Modified** the gimbal to open at the lower right by default and object descriptions to appear beside the click or tap, keeping the card on screen.
- **Modified** the Apollo selection test to check Eagle at touchdown and both astronauts and the flag in the surface close-up.
- **Removed** repeated suggestion labels and replay instructions from the roadmap. The [mission guide](docs/missions.md) covers playback controls.

## 2026-12-30 · What's New and test flight tracking · [`e74cd70`](https://github.com/mrlewismharris/SolSim/commit/e74cd7062daad653f057026320c0109e5ac17997)

### Major changes

- **Added** What's New to the main menu with dated features, missions and fixes. A blue dot marks unread updates. Opening the window saves the latest update timestamp in a cookie.

### Minor changes

- **Added** browser tests for the menu indicator, mobile layout, reloads, same-day updates and blocked cookies.
- **Modified** the test flights roadmap table to show launch or event dates and track implementation, full mission coverage, HQ models and guided missions.
- **Modified** the commit checklist to require roadmap and changelog updates for every commit and What's New entries only for user-facing changes.

## 2026-12-30 · Roadmap mission order · [`f44b02f`](https://github.com/mrlewismharris/SolSim/commit/f44b02f38e3654f2a7d5aac71ab3b6b5b9d7ce81)

### Minor changes

- **Modified** the mission roadmap to list playable replays by launch date first. Sputnik 2 completes the 20 ranked recommendations, followed by the remaining suggestions in date order.
- **Modified** the satellite section to place catalogue notes under Sources and scope after the table.
- **Removed** introductory text above both mission tables.

## 2026-12-30 · Sputnik 1, illustrated lessons and flight controls · [`1706af5`](https://github.com/mrlewismharris/SolSim/commit/1706af5882273e610f33c7130e77bf079c921960)

### Major changes

- **Added** a [Sputnik 1 replay](docs/missions.md#sputnik-1) with 20 guided chapters, 13 camera angles and beacon audio across 92 days from launch to re-entry.
- **Added** a reconstruction of Tyuratam Site 1 in 1957, the Aral Sea shoreline, the R-7 and PS-1. The launch follows the recorded thrust delay, uneven booster separation and satellite release.
- **Added** a Sputnik ground track, altitude profile and selectable logs comparing the replay with 17 optical positions, 16 speed readings and 52 radio crossings of 40° N.
- **Added** nine illustrated lessons covering the eight planets and Pluto in 170 slides, with sky charts, highlighted orbits, landmark views and a two-night comparison of Jupiter’s four largest moons.
- **Added** a 26-slide Moon/Luna lesson with documentary and Hitchhiker’s Guide scripts, annotated landing sites, lunar surface tours, zodiac views and links to Apollo 11 and Griffin-1.
- **Added** a movable flight gimbal (`B`) with automatic Earth–Moon reference changes, plus throttle and estimated fuel bars with accessible readings in all five replays.
- **Added** direct mission time entry, keyboard seeking and event navigation. **Resume auto** restores camera cuts after a manual move.
- **Added** four interface density settings, shared tooltips and a compact mission layout with a collapsible guide on small screens.
- **Modified** Learn to group planets and moons, restore search and scroll position, enlarge images and link chapters to related lessons, spacecraft and replays.
- **Modified** Apollo 11’s return path, heat shield orientation, plasma trail and Pacific dawn lighting. Eagle now brakes through approach and again over West Crater.

### Minor changes

- **Added** customisable `[` and `]` slide shortcuts, mission search aliases and replay entry points for dates outside the mission.
- **Added** 122 planet lesson images, 19 Moon images and NASA model textures for Pluto, Charon, Triton, Ariel and Miranda.
- **Added** a [historical audit](docs/sputnik-history.md), site and vehicle references, and a [reproducible orbit fit](docs/sputnik-orbit.md#reproducing-the-fit) using geographic latitude and International Geophysical Year orbital elements.
- **Added** tests for flight timing, geometry, cameras, orbit reconstruction, instruments, navigation, mobile layouts, lessons and unit conversions.
- **Added** roadmap recommendations for aviation milestones, test flights, launch failures, cancellations and scrubbed attempts.
- **Modified** Sputnik’s orbit fit to reduce the largest southbound crossing error from 11.607 to 2.400 seconds and the northbound error from 0.995 to 0.848 seconds.
- **Modified** depth handling and terrain transitions to reduce flicker in the downward launch view. Filtered fine reflections on spacecraft and fixed overlapping foil on Eagle.
- **Modified** lunar views to share surface imagery and orientation calculations. Apollo and Griffin dust follows slopes and craters.
- **Modified** replay timing and camera controls to keep the clock, guide and selected subject in sync during seeking, rewind and accelerated playback.
- **Modified** distance and speed displays to pair imperial and metric units. Both Moon scripts now share the same key measurements.
- **Modified** the user guide, screenshots, lesson references, image credits and roadmap to cover the five playable missions and new controls.
- **Modified** Git ignore rules to exclude Finder metadata.
- **Removed** the blue arc around engine groups.
- **Removed** the **Resume automatic cameras** proposal from the roadmap now that **Resume auto** is available.

## 2026-12-27 · Interactive lessons, event calendar, lunar EVA and rendering improvements · [`31919b8`](https://github.com/mrlewismharris/solsim/commit/31919b80dfc3ffb025e547deb5e649d89b57aaa3)

### Major changes

- **Added** seven illustrated Learn lessons with guided demonstrations, adjustable orbits and interactive Jupiter flybys.
- **Added** a launch and sky calendar with countdowns, schedule updates, reminders, webcast and replay links, and suggested views for eclipses, conjunctions and meteor showers.
- **Added** axial precession and March equinox views with constellation boundaries and controls for jumping to the start of the current, previous or next age.
- **Added** planet rotation in Solar system view, playback speeds up to 100t× and a looping clock from 6001 BC to AD 8000.
- **Added** Rayleigh scattering for atmospheric colour near the horizon and copper-red lunar eclipses.
- **Added** an Apollo 11 EVA camera, independent crew routes, articulated suits, lunar hops, bootprints and dust that follow the replay clock in both directions.
- **Added** optional English subtitles for Apollo 11 radio and countdown commentary, including separate lines for overlapping calls.
- **Added** whole-frame GPU timing, peak CPU and GPU costs and downloadable frame logs with stage timings, draw counts, graphics settings and replay times.
- **Modified** Earth rendering to share cloud lighting and shadows across nearby pixels. Combined FXAA and bloom, culled offscreen exhaust and limited heat refraction to visible plumes using a shared framebuffer copy.
- **Modified** the Apollo landing site to match the reconstructed traverse. Animated sampling, photography, equipment deployment and retrieval.
- **Modified** camera depth precision, surface filtering, mesh assembly and contact shadows across mission replays.
- **Removed** duplicate landing gear and overlapping launch, staging and recovery surfaces. Moved flush markings into filtered textures.

### Minor changes

- **Added** a customisable window shortcut ribbon, EVA phase jumps and illustrated guides for the new controls.
- **Added** tests for lessons, calendar data, launch feeds, equinox navigation, planetary motion, rendering, profiler recordings, EVA playback and subtitle timing.
- **Modified** distant-date Pluto calculations to interpolate orbital samples for faster viewing.
- **Modified** Apollo 11 speaker and channel labels, subtitle timing, CAPCOM feeds and recovery audio alignment. Kept overlapping calls readable on narrow screens.
- **Modified** the Starlink 6-2 ground camera to clear the hangar and reduced map layout work during replay.
- **Removed** completed feature descriptions from the roadmap.

## 2026-12-26 · Illustrated SolSim user guide on GitHub Pages · [`65e95d9`](https://github.com/mrlewismharris/solsim/commit/65e95d9b7922c2b0dab849e371e31c0e7880ce64)

### Major changes

- **Added** 152 searchable guides for navigation, cameras, time, tracking, settings and all four mission replays. Linked short overviews to individual controls and walkthroughs.
- **Added** labelled screenshots, an enlarged image view and seven silent clips.

### Minor changes

- **Added** a static site build, GitHub Pages publishing and browser checks for links, media, search and responsive layouts.
- **Modified** the README to link to the user guide.

## 2026-12-26 · Inline launch video and shorter README · [`355b02b`](https://github.com/mrlewismharris/solsim/commit/355b02b929a02c9b0957ffeb72c01c0f5b9846a1)

### Minor changes

- **Added** an inline GitHub player for the four launches alongside the MP4 download.
- **Modified** the README to focus on setup, playable missions and core controls. Moved mission notes, data sources and asset credits to linked guides and updated the roadmap link.
- **Removed** the duplicate video preview and proposed mission list from the README.

## 2026-12-25 · README gallery and launch montage · [`dcdb899`](https://github.com/mrlewismharris/solsim/commit/dcdb899c20af3a49a5ebfe644d03e62f12bcd670)

### Minor changes

- **Added** a 16-second montage of all four mission launches with mission labels and a clickable preview.
- **Modified** the README gallery to show the ISS above an aurora, all 33 Super Heavy engines at T+25 seconds and a looping Starlink V3 animation above lightning.

## 2026-12-25 · Main menu and mission navigation · [`d370ba7`](https://github.com/mrlewismharris/solsim/commit/d370ba79812c10b6a13735dab8975941b767bf11)

### Major changes

- **Added** a left-side main menu beside Undo and Redo with shortcuts to Solar system, Sky and targets, Settings, Keybindings and About SolSim.
- **Modified** mission navigation by moving Explore Missions from Search to the main menu. Individual missions remain searchable.

### Minor changes

- **Added** browser checks for menu placement, keyboard focus and dismissal on desktop and mobile.
- **Modified** the toolbar layout for narrow screens and updated mission tests and README instructions to use the new menu.
- **Modified** the roadmap to prioritise GPU profiling and frame rate optimisation and list 20 medium-priority features.

## 2026-12-24 · Live engine indicators and Starlink replay cameras · [`2cf4e98`](https://github.com/mrlewismharris/solsim/commit/2cf4e988dad26c54208976f82c1308bea5927eea)

### Major changes

- **Added** live engine indicators synchronised with individual 3D exhausts across Apollo 11, Griffin-1 and both Starlink replays, including during rewind.
- **Added** 11 camera angles and automatic switching for Starlink 6-2, covering liftoff, stage separation, booster recovery and payload deployment.
- **Modified** Flight 16 burn timing, Raptor firing patterns, camera framing and webcast synchronisation using sampled launch and return footage.
- **Modified** Raptor and Merlin plumes with moving turbulence, distinct nozzle streams and altitude-dependent expansion. Added a glowing Merlin Vacuum nozzle extension.

### Minor changes

- **Added** tests for engine counts, nozzle alignment, camera coverage, rewind and mission switching.
- **Modified** the SLC-40 launch site with local aerial imagery, propellant lines, service platforms and strongback details.
- **Modified** guided mission notes, the README, roadmap and model credits to explain the replay controls and reconstruction estimates.

## 2026-12-24 · Starship Flight 16 replay and 3D graphics settings · [`0ba5d47`](https://github.com/mrlewismharris/solsim/commit/0ba5d4739a907d4b6a1f0436214f77e69113fa37)

### Major changes

- **Added** the Starlink Group 31-3 replay with Starbase Pad 2, both tower catches and 24 selectable V3 deployments that transition to individual catalogue orbits.
- **Added** automatic camera cuts, optional webcast replays, interior staging and payload bay views, a satellite look-back camera and estimated rocket links to nearby Starlinks.
- **Added** a 3D resolution slider with native rendering, shortcuts through 8K, supersampling and stretch filters. Interface resolution stays unchanged.
- **Added** a Low quality setting that defaults on for lower-end hardware, renders at 75% and temporarily disables demanding effects.
- **Modified** the shared V3 model with detailed antenna hardware and solar blankets that unfold during deployment.

### Minor changes

- **Added** Starbase terrain imagery, a mission preview and tests for flight timing, camera selection, estimated links and graphics settings.
- **Modified** search, the mission browser and replay controls for Flight 16. Adapted Apollo launch effects for Starship and updated engine tests.
- **Modified** the README, roadmap and model credits to document the replay, imagery sources and reconstruction estimates.

## 2026-12-24 · Starlink V3 tracking and catalogue updates · [`f2c4122`](https://github.com/mrlewismharris/solsim/commit/f2c412269b9b8c3dc60dc84627ae49f0baa68f1e)

### Major changes

- **Added** 76 Starlink V3 spacecraft across Groups 31-1, 31-2 and 31-3, with an illustrative model, offline orbital data and live updates from CelesTrak.
- **Modified** search, spacecraft details and optical link estimates to support V3 launch groups. Selection follows a spacecraft when its temporary ID changes to a NORAD number.

### Minor changes

- **Added** tests for V3 orbits, catalogue updates, optical links and model coverage.
- **Modified** the roadmap and model credits to document the three launches and bring the bundled Earth catalogue to 15,826 records.

## 2026-12-24 · Planetary auroras, mission controls and launch effects · [`3e2c9b8`](https://github.com/mrlewismharris/solsim/commit/3e2c9b8731cda0c6098502c2a533eb1d00ad486d)

### Major changes

- **Added** animated auroras across all eight planets, including southern lights on Earth and false-colour surface X-rays on Mercury.
- **Added** left, bottom and right docking for mission controls, with a full-height left panel by default.
- **Added** default-on FXAA, close-range hardware detail, exhaust heat distortion and launch vibration for ground cameras.
- **Modified** Saturn V, Falcon 9 and Falcon Heavy exhaust, smoke, bloom and flares. Improved spacecraft shadows and engine lighting inside separated stages.
- **Modified** Apollo 11 spacecraft orientation at lunar undocking and during Eagle's braking descent.

### Minor changes

- **Added** an eclipse loading screen, the high-priority Learn roadmap entry and regression tests for mission controls, lighting and auroras.
- **Modified** guided missions to enable Auto-Switch Cameras by default. Fixed mission tracker dragging and intermittent missing solar flares.
- **Removed** the Flown and Ahead labels from the mission map.

## 2026-12-24 · Earth satellite catalogue model coverage · [`b7ababf`](https://github.com/mrlewismharris/solsim/commit/b7ababff1c2ea8270232263d792b5c66526d8169)

### Major changes

- **Added** 622 spacecraft models across four batches and assigned viewer models to the remaining 2,891 bundled records, including shared platforms, ISS module views and stage illustrations.
- **Added** labelled examples for 186 unidentified objects from 38 launches. A specific live catalogue name disables the launch example.

### Minor changes

- **Added** model credits, identification sources and tests for NORAD assignments, launch membership and coverage of all 15,750 records.
- **Modified** the satellite roadmap to distinguish detailed designs, illustrative models and launch examples.
- **Modified** the model gallery test to fit 12 columns and keep the contact sheet below the WebGL height limit.

## 2026-12-23 · Starlink deployment, 120 satellite models and mission cameras · [`e235069`](https://github.com/mrlewismharris/solsim/commit/e2350695c1ff0881409a1a148c3029a543bf84b8)

### Major changes

- **Added** a payload selector and launch replay access for all 21 Starlink 6-2 satellites.
- **Added** estimated optical links to nearby Starlinks, with satellite names, distances and off-screen bearings.
- **Added** 30 Earth satellite models covering 11,998 bundled records, including GPS generations, Tiangong modules, communications fleets and weather satellites.
- **Added** 30 more models covering 226 satellites from FORMOSAT through GRUS-1. Marked 16 designs as illustrative in the viewer and recorded partial family coverage on the roadmap.
- **Added** 30 models for 349 more satellites through ICEYE, including original FOSSASat 3U, Geoscan 3U, GHGSat-C12/C13, GLONASS-K2 and HERMES Pathfinder designs.
- **Added** 30 models for 213 satellites from Inmarsat through O3b, including original Inmarsat-5, GX5, Intelsat Epic, Intelsat 40e, JCSAT-17 and JCSAT-18 designs. Matched another 28 satellites to existing platforms.
- **Added** optional smooth camera movement for dragging, rotating, panning and zooming, with a saved smoothness slider under Camera & zoom.
- **Added** six ground and five onboard Griffin-1 cameras with estimated broadcast cuts for launch, staging, fairing release and lander separation.
- **Added** a Falcon Heavy version of LC-39A with a raised launch mount, service tower, retracting transporter, water tower, tank yards, pipework, crane and integration hangar.
- **Added** cold vents, rolling flame-trench steam and moving exhaust light and shadows for Griffin-1.
- **Added** Focus buttons beside Eagle and Columbia in Apollo 11’s Mission track. The camera frames both spacecraft, marks distant companions and indicates when the Moon blocks the view.
- **Modified** deployment to unfold individual solar arrays, separate the train and blend 18 paths into catalogue orbits. Three replay-only paths end after one simulated day.

### Minor changes

- **Added** ground track markers, guided timeline stops and checks for orbital continuity, rewind and link visibility.
- **Added** spacecraft model credits, material maps and checks for generation-specific model selection.
- **Added** a Sky search check for HERMES-1 and references for the five original models.
- **Added** rebindable C to toggle camera smoothing and Ctrl + Up / Down to zoom. Existing shortcut assignments take priority over new defaults.
- **Added** a Guided mission button to Griffin-1’s timeline and a Highlights checkbox to the Griffin-1 and Starlink guides. Each guide remembers its own playback choice during the session.
- **Added** night launch floodlights, pulsing tower beacons, service lamps and vehicle connection lights. Falcon exhaust now lights up nearby smoke during night launches.
- **Added** checks for camera switching, lunar visibility, distant illumination, plume dispersal and rewind.
- **Added** repository instructions to review and update the changelog before every commit.
- **Modified** Apollo and Falcon launch effects to share smoke rendering and turbulence generation.
- **Modified** Griffin-1 to hold its position at LC-39A during countdown and keep the pad fixed during ascent. Opened the Falcon interstage and engine bell for close separation views.
- **Modified** the Earth zoom check to match the existing 0.4× globe limit.
- **Modified** Sky to list one example per satellite design and a separate group for Starlink 6-2 payloads.
- **Modified** the README and satellite roadmap to document the launch group and replay limitations.
- **Modified** solar flares to follow the visible portion of the Sun across mission and planet views. Fixed the inactive satellite model blocking glare during launch and added checks for fairing release and eclipses.
- **Modified** Griffin-1 to stay aligned with its upper-stage adapter from fairing release through trans-lunar injection. The lander now starts independent flight at Griffin separation.
- **Modified** Falcon fairing halves with a separate inner lining and rim to prevent speckled shadows during release.

## 2026-12-23 · Solar system view, satellite tracking and custom keybindings · [`aa839e9`](https://github.com/mrlewismharris/solsim/commit/aa839e976a181aadd688234a119fff32270abb05)

### Major changes

- **Added** a solar system overview with selectable worlds and optional orbit lines. Open it from the zoom controls or scroll quickly past the 0.4× stop.
- **Added** a searchable keybindings window beside Settings, with conflict warnings, saved shortcuts and a restore defaults option.
- **Added** satellite tracking from the parent planet, with orbit lines enabled by default.
- **Added** clickable ground stations, station details and animated two-way communication links in the 3D view.
- **Added** animated northern lights, simulated storm flashes and occasional cloud-to-ground lightning.
- **Added** dedicated spacecraft models for nine lunar and planetary orbiters and NASA surface maps for eleven moons of Jupiter and Saturn.
- **Modified** planetary orbiter views to support the same camera controls, telemetry and ground track features as Earth satellites.

### Minor changes

- **Added** settings for bloom strength, aurora visibility, lightning and satellite trajectories.
- **Added** tests for camera navigation, tracking, station links, atmospheric effects, bloom, keybindings, models and moon textures.
- **Added** a commit-by-commit changelog and links to the changelog and roadmap from the README.
- **Modified** the search action label from View from current location to Focus.
- **Modified** moon texture loading to retain small previews and fetch full-resolution maps on approach.
- **Modified** the satellite roadmap to mark retired spacecraft and dedicated models with ticks, preserving mixed fleet counts in the notes.
- **Removed** hard-coded shortcut handlers and the generated surface markings on moons with new maps.

## 2026-12-23 · Apollo 11 mission tracking and flight effects · [`dd09e27`](https://github.com/mrlewismharris/solsim/commit/dd09e270e27261d65bbefddceefe837f7ad8b328)

### Major changes

- **Added** an interactive mission track with Earth and Moon globes, flown and projected paths, and a wider view during transfers.
- **Added** independent Eagle and Columbia views, lunar telemetry, stage tracking and reconstructed communications routes.
- **Added** the Vehicle Assembly Building, Launch Control Center and launch tower details for rollout.
- **Modified** engine firing times and effects for the J-2 restart, service engine, lunar descent and course corrections.
- **Modified** lunar terrain around Tranquility Base and the dust kicked up by Eagle during descent.

### Minor changes

- **Added** regression tests for engine burns, launch hardware, the lunar surface and mission tracking.
- **Modified** vehicle finishes, press site scenery, broadcast camera framing and heat shield glow.
- **Modified** the Apollo guide to identify historical sources and explain visual estimates.

## 2026-12-22 · Guided missions, Griffin-1 and expanded search · [`b1130f7`](https://github.com/mrlewismharris/solsim/commit/b1130f70691e62c256a8cf7de26d462baed81079)

### Major changes

- **Added** a searchable mission browser with standard and guided launches, chapter navigation and highlights.
- **Added** a predicted Griffin-1 replay with a lunar lander, rovers and surface operations.
- **Added** Apollo 11 archive footage, ground broadcast cameras, automatic camera cuts and a splashdown sequence.
- **Added** search suggestions, category filters, constellation results and spacecraft orbiting other worlds.
- **Modified** Columbia’s trajectory to keep it in lunar orbit from Eagle’s departure through rendezvous.
- **Modified** Saturn V ignition, plume motion, ice shedding and launch pad scenery.

### Minor changes

- **Added** a mission roadmap, grouped satellite inventory and tests for replay, search and rendering.
- **Modified** model shadows, flame bloom and ISS solar arrays to reduce shimmering.
- **Modified** camera controls to preserve the viewing point when switching from panning to rotation.
- **Modified** the View menu into Settings and switched its shortcut to `S`.

## 2026-12-21 · Apollo 11 replay, Earth imagery and undo history · [`733e102`](https://github.com/mrlewismharris/solsim/commit/733e1028e91f9ef58f091409f9275dbb123f0fc3)

### Major changes

- **Added** Apollo 11 from crawler rollout to splashdown, with event timings, spacecraft models and a lunar descent based on NASA callouts.
- **Added** undo and redo for simulation controls, with a configurable history limit.
- **Added** USGS and Japanese GSI imagery, NASA fallback coverage and optional MapTiler support.
- **Modified** Earth zoom and terrain blending for smoother transitions, with imagery loaded ahead of mission events.
- **Removed** the procedural launch terrain shader in favour of satellite imagery.

### Minor changes

- **Added** double-click zoom, arrow-key navigation and `Shift` shortcuts for zooming.
- **Added** browser checks for Apollo 11, history, navigation and imagery loading.
- **Modified** geographic label placement and the options drawer animation.
- **Modified** the README to summarise replay coverage and five planned missions.

## 2026-12-21 · Revert automated push checks · [`808f930`](https://github.com/mrlewismharris/solsim/commit/808f930c1f6261d9992c5eb60fd5abdea33d601f)

### Major changes

- **Removed** the GitHub Actions workflow introduced in `c562350`, including push and manual runs.

### Minor changes

- **Modified** browser tests to restore their previous Edge launch settings.
- **Removed** the workflow instructions from the README.

## 2026-12-21 · Automated Go and browser checks · [`c562350`](https://github.com/mrlewismharris/solsim/commit/c562350f5e4c8d65c29b705ad518463f4e0a4d18)

### Major changes

- **Added** GitHub Actions runs on push and manual request, with Go tests, `go vet` and four parallel Linux browser jobs.

### Minor changes

- **Added** screenshot and log collection for failed runs.
- **Modified** browser tests to use Playwright Chromium outside Windows and Edge on Windows.

## 2026-12-21 · More reliable night lighting and constellation tests · [`7dbd71c`](https://github.com/mrlewismharris/solsim/commit/7dbd71cab83e985d06b85cb4c8ff57f370e8ba0d)

### Minor changes

- **Modified** the city light test to sample an ISS night pass over Cairo.
- **Modified** the Orion’s Belt check to clear clouds before measuring star positions.

## 2026-12-21 · Project reorganisation and close-up rendering · [`ad412b0`](https://github.com/mrlewismharris/solsim/commit/ad412b09a38f87db00f2df6ff58fd76c613a5908)

### Major changes

- **Added** high-resolution textures for the Sun, Moon, Mercury, Venus, Mars, Jupiter and Saturn.
- **Added** movable, resizable windows, an FPS counter and a frame profiler.
- **Modified** the project layout to group camera, rendering, Earth, spacecraft and interface code under `src/`, with separate data and test directories.
- **Modified** cloud rendering, camera flights and cursor-centred zoom around spacecraft.

### Minor changes

- **Added** `H` to hide the interface, `F` for the FPS counter and more playback speeds.
- **Added** browser checks for profiling and camera views.
- **Modified** imports, catalogue paths, launch dependencies and project layout documentation.

## 2026-12-20 · Global search and animated camera flights · [`d256ccc`](https://github.com/mrlewismharris/solsim/commit/d256ccc40665dd8ffc7c2fb4210dceada5958a53)

### Major changes

- **Added** global search with colour-coded result types, keyboard navigation and View, Lock on and Go to actions.
- **Added** a program explorer grouping missions and satellites.
- **Added** animated camera flights with a saved duration and an option to disable transitions.
- **Modified** targeting for distant moons and planetary landmarks.

### Minor changes

- **Added** search regression tests and a View button in object details.
- **Modified** the toolbar to use expandable search, enlarged information windows and set the default interface scale to 90%.

## 2026-12-20 · Inline booster landing video · [`c8b5525`](https://github.com/mrlewismharris/solsim/commit/c8b5525d3d3521916e5998fbe98fc847a3e7e893)

### Minor changes

- **Modified** the README to embed the eight-second Falcon 9 drone ship landing clip alongside its MP4 download.

## 2026-12-20 · Playback shortcuts and simulator showcase · [`e0f3d44`](https://github.com/mrlewismharris/solsim/commit/e0f3d4463a71075ab6589bde49d12f43747a8afa)

### Major changes

- **Added** `Space` to pause or resume and `,` / `.` to step through playback speeds, including while paused.

### Minor changes

- **Added** shortcut tests, ISS and Earth screenshots and a Falcon 9 landing video.
- **Modified** keyboard handling to ignore shortcut presses while typing or using dialogs.

## 2026-12-20 · SolSim project name · [`825b6ff`](https://github.com/mrlewismharris/solsim/commit/825b6ff489b9226e17870cc7a1cd2d2ee27a7dcb)

### Minor changes

- **Modified** the app title, README, repository links and installation commands to use SolSim.
- **Modified** Go and npm package metadata and ignored local SolSim executables.

## 2026-12-20 · Mission clock and ocean recovery · [`3f07e1b`](https://github.com/mrlewismharris/solsim/commit/3f07e1b841bd009557de3b1f247ca00d26ff1853)

### Major changes

- **Added** an animated ocean and moving drone ship for Falcon 9 recovery.
- **Modified** Starlink 6-2 to use the simulation clock, allowing continuous playback and rewind through deployment, ascent and the countdown.
- **Modified** Mission control so hiding the timeline preserves the current camera, time and playback speed.
- **Removed** the separate launch sky shader.

### Minor changes

- **Added** an AI authorship disclosure to the README.
- **Modified** launch tests and documented the transition from the estimated flight path to the catalogue orbit.

## 2026-12-20 · Solar system exploration, satellites and Starlink 6-2 · [`36d059e`](https://github.com/mrlewismharris/solsim/commit/36d059ede98aa4c3ce9ef97c823839d285d5da1c)

### Major changes

- **Added** planetary and lunar orbit views, surface observation sites and selectable satellite targets.
- **Added** a cached satellite catalogue, bundled orbital data and dedicated spacecraft models including Hubble, Chandra and Landsat 8.
- **Added** the Starlink 6-2 replay with a Falcon 9 model, interactive timeline, stage separation and booster recovery.
- **Modified** lighting to calculate sunlight separately for each celestial body.

### Minor changes

- **Added** catalogue tests and browser coverage for launches, models, orbital targets and surface views.
- **Added** spacecraft model credits and documentation for selecting viewing subjects.

## 2026-12-18 · Weather, cloud layers and night lighting · [`bdf2eeb`](https://github.com/mrlewismharris/solsim/commit/bdf2eeb94002b80279216e254fd1d7ae2f58770f)

### Major changes

- **Added** live cloud coverage, wind-driven movement and a bundled forecast snapshot.
- **Added** simulated neighbourhoods, roads and lamps guided by satellite night imagery.
- **Modified** clouds to form connected banks and rounded billows across three translucent layers.
- **Modified** cloud shadows to follow sunlight over land and water, with city light reflected into clouds at night.

### Minor changes

- **Added** checks for cloud coverage, shadows, night lighting, wind and tracking.
- **Modified** the ground track to show the geographic horizon and camera bearing.

## 2026-12-17 · Full simulator screenshot · [`93e61f3`](https://github.com/mrlewismharris/solsim/commit/93e61f386986909482a4fcb146cda43d61c2fa12)

### Minor changes

- **Modified** `1.jpg` from a 600 × 338 orbital view to a 1912 × 911 capture showing telemetry, ground track and camera controls.

## 2026-12-17 · First README screenshot · [`6fd365f`](https://github.com/mrlewismharris/solsim/commit/6fd365ffc718cfe36533631ab10fb2d9dcd45b0d)

### Minor changes

- **Added** `1.jpg`, a 600 × 338 view of the ISS against Earth’s illuminated horizon.

## 2026-12-17 · ISS simulator documentation · [`9885fa2`](https://github.com/mrlewismharris/solsim/commit/9885fa2c85ad62cf53ea406a9f02e8fbecf13574)

### Minor changes

- **Added** a feature overview, requirements, screenshot reference and controls table.
- **Modified** the README to separate installation, Windows startup and custom port instructions.

## 2026-12-17 · First working ISS simulator · [`cb05e6e`](https://github.com/mrlewismharris/solsim/commit/cb05e6e5e0560cd029e17b9f8896fa4481613692)

### Major changes

- **Added** the Three.js viewer and Go server, with CelesTrak orbital updates, a bundled fallback and SGP4 position estimates.
- **Added** a 3D ISS model, sunlight and self-shadowing, Earth day and night maps, clouds and streamed NASA imagery.
- **Added** a star catalogue, constellations, planets, the Moon and searchable sky targets.
- **Added** orbital and ground cameras, station tracking, object inspection and live, paused, forward and reverse playback.

### Minor changes

- **Added** Windows startup instructions, catalogue conversion scripts and browser tests for camera controls, panels, sky views and imagery.

## 2026-12-17 · Repository licence · [`ca06cfd`](https://github.com/mrlewismharris/solsim/commit/ca06cfd455c9fb862132d5f6d0ac272a20ddf820)

### Minor changes

- **Added** the MIT licence with the 2026 LMH copyright notice.
