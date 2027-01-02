# STS-31 replay audit

[Mission guide](missions.md#sts-31) · [Flight reconstruction](sts31-flight.md) · [Discovery and Hubble](sts31-hardware.md) · [NASA TV](sts31-tv.md) · [Comparison clip](media/sts31-comparison.mp4)

**Playable, with the overall Apollo 11 comparison open.** The replay covers the 24 April 1990 launch attempt through wheels stop and a 20-second final hold on 29 April. The 10 April scrub appears in the introduction. The tracked object is Discovery, including when the camera follows Hubble. The short relative trajectory ends after release and separation. The replay does not follow Hubble’s later commissioning or the boosters to recovery.

## Side-by-side evidence

The [22-second comparison](media/sts31-comparison.mp4) uses the production app in Chromium at 1360 × 850 CSS pixels, 0.75 device scale and default graphics. Apollo 11 was run first. Both sides include the same controls, at the same scale. Each pair uses 32 frames of a 25 fps capture played at 16 fps, including brief pauses on the selected event. The views compare the same task with each mission’s lens. Their absolute ranges and vehicle dimensions differ.

| Clip time | Left and right | Finding |
| --- | --- | --- |
| 0–2 s | Press sites at T−30 | Both keep the stack and ground works in view. Discovery’s fixed tower, parked service structure and water tower remain distinct. The final framing was further tuned against [NASA TV](sts31-tv.md#launch-framing). |
| 2–4 s | Engine start | Apollo’s close camera resolves the side of an F-1 and a mast. The Shuttle deck angle keeps all three main bells, both smaller orbital engines, the igniters and surrounding masts in one frame. The start order is easier to see. |
| 4–6 s | Liftoff | Slower steam expansion at the south outlet keeps the orbiter and both booster cases visible at ignition. In the Apollo view, exhaust hides much of the bottom stage. |
| 6–8 s | First stage / booster separation | The Shuttle camera looks along the dorsal side, framing both spent cases symmetrically as the gaps open. The more distant Apollo tracker shows a smaller interface. The solids continue on independent local offsets. |
| 8–12 s | Earth orbit, then undocking / deployment | The open bay exposes the door liners, telescope insulation and grapple. At departure both objects stay in the frame, with a dark background behind the reflective telescope. The Apollo shots cover a different orbital environment and lighting. |
| 12–16 s | Entry and landing | The Apollo sample is near entry interface in darkness. The Shuttle sample is later in heating and shows the luminous wing edges. The landing views show splashdown versus main-wheel contact. This does not establish equivalent exposure or thermal accuracy. |
| 16–22 s | STS-31 before and after | The same launch, wrist and heating views show the obscuring cloud, blocked grapple and isolated rings of light corrected by changing steam growth, cutting below the wrist and using a continuous translucent layer along the leading edges. |

The [hardware comparison](sts31-hardware.md#dimensions-and-markings) measures the orbiter length within 0.001 m of the drawing and Hubble within 0.002 m of its rounded nominal length. Comparable differences are about 0.136 m for the Apollo stack and 0.033 m for Eagle. These are agreements with design references. [Ascent checks](sts31-flight.md) find a smaller fitted peak pressure error with the same atmospheric approximation, −0.02 versus −78.34 lb/ft². At cutoff the Shuttle reconstruction is still 11,618 ft below the planned altitude. The flight report and [optical clocks](sts31-tv.md#independent-optical-timings) differ by 36–83 ms at booster separation and up to 1.68 s at landing.

For [66 reserved photo observations](sts31-flight.md#reserved-observations), latitude crossing RMS fell from 9.71 to 5.95 s northbound and 20.74 to 5.26 s southbound. Only five samples are northbound. These are checks against rounded photographic metadata. No comparable set of independent Apollo passes was established. Ascent angles, every phase of orbital attitude, the arm path and the approach remain partly inferred. These limits, the modern terrain and the unequal entry exposures keep both whole-flight comparisons open.

## Stack and sites

The [launcher](../src/spacecraft/sts31-stack.js) places a 46.94 m lightweight tank above the booster nozzle datum. Its tip at 56.14 m follows the [NASA Shuttle configuration drawing](https://ntrs.nasa.gov/api/citations/20040075650/downloads/20040075650.pdf#page=13), 0.057 m above the rounded [184 ft vehicle height](https://www.nasa.gov/reference/the-space-shuttle/). The two cases use 1.83 m barrel radii and 45.46 m from nozzle exit to nose. Aft thrust frames and the forward bipod stay with the tank.

* [Rockwell SSV80-1, pp. 40–41](https://www.ibiblio.org/apollo/Shuttle/Rockwell%20SSV80-1%20-%20Space%20Shuttle%20System%20Summary%201980.pdf#page=46) gives the coordinate relationships. Each booster axis is 250.5 in (6.3627 m) from centre. The 336.5 in reference-line separation plus the 14 in sill offset gives 8.9027 m. See the [cargo interface drawing](https://www.ibiblio.org/apollo/Shuttle/Reference/Shuttle%20Orbiter%20Cargo%20Standard%20Interfaces.pdf#page=101) and [station conversion](../src/spacecraft/sts31-pose.mjs).
* At the 28.627161° N, 80.620850° W [39B reference axis](artemis-pad.md#location-and-height), Discovery is south of the tank, with the fixed tower on the west. Launch is vertical, followed by an eastward pitch and heads-down roll. The 53 ft hardstand, 22 ft mounts and 25 ft platform put the deck at 30.48 m and nozzle exits at 30.16 m above the display sphere. The track reads zero at rest and follows the ascent reference, then the orbiter. The runway readout uses altitude above sea level.
* [Kennedy Countdown, pp. 18–21](https://www3.nasa.gov/centers/kennedy/pdf/146694main_Countdown2003a.pdf#page=18) and the [Shuttle site survey](https://tdglobal.ksc.nasa.gov/servlet/sm.web.Fetch/SpaceShuttleSurvey.pdf?did=941647&rhid=1000&type=released#page=386) inform the 160 × 135 ft platform, two 42 × 20 ft solid openings, 34 × 31 ft main opening, tail masts and fixed tower. The crane supports a single mast rising to 347 ft above the hardstand. Six pedestals move with the 9 m change of launcher centre relative to the SLS layout. The [1990 site model](../src/spacecraft/sts31-pad.js) substitutes two opposed deflecting faces for the later SLS ramp. See [Spaceport Magazine, May 2017, pp. 12–13](https://www.nasa.gov/wp-content/uploads/2015/05/spm-may-2017.pdf#page=7) for the service structures, 450 × 58 × 42 ft trench and 290 ft water tower.
* The launch camera shows the crew access bridge, oxygen hood, tank vent line and two retracting couplings. The bridge and hood are clear before ignition. The masts rotate the connections away over 0.51 s, with the hydrogen line swinging clear over 0.83 s. Fittings, room layouts, arm travel, timing, steam, sparks and gas brightness are reconstructions. The [oxygen valve](https://llis.nasa.gov/lesson/2816) was internal. Its close-up identifies the external connection with an illustrative orange indicator.
* The [Kennedy terrain](artemis-pad.md#terrain-and-attribution) uses the 9 January 2023 NAIP tile at 0.48 × 0.54 m per pixel and the 2007–08 USGS 3DEP survey on a 3.82 × 4.33 m grid. It blends into the regional 4.4 m Cape texture. Apollo’s 39A inset reaches 0.27 m at the centre and 1.1 m farther out. Only the broader 39B inset has the finer sample spacing. The reconstructed hardstand replaces modern central features. Roads and shorelines farther away retain modern detail.
* [Edwards](../src/spacecraft/sts31-edwards.js) uses the [26 July 2024 Sentinel-2A tile and regional Terrain Tiles elevations](sr71-terrain.md#imagery-and-elevation-credits). The image resolves roughly 30 m per pixel. Interpolating the 769² regional grid does not create survey detail. The centre strip is levelled under a single 4,572 × 91.44 m concrete runway. Markings, lighting, tower and hangar locations are approximate. The [landing data](sts31-flight.md#approach-and-rollout) explain the historical runway number and the modern coordinate substitution.

## Camera checks

Elapsed seconds from the flight report zero. Ranges include the first instant and exclude the upper boundary, except the final frame at +436647.26. The built [browser test](../tests/test-sts31.mjs) exercises the beginning and end of each selectable window. The recorded run covers 52 automatic camera changes detected at quarter-second intervals and 20 additional event and coast samples. Each of the 72 clips starts 0.55 s before the sample and plays at 1× through at least 0.45 s after it. Set `STS31_AUDIT=1` to record a local video and stills in `screenshots/sts31`. The [TV log](sts31-tv.md#cut-references) identifies the actual recording cuts. The other views bridge gaps. Tests use the desktop size above and 390 × 844 and 844 × 390 layouts for the guide. Frame review is sampled, with no certification for every interval, zoom and display.

| Camera | Available (s) | Result and limits |
| --- | --- | --- |
| Pad 39B | −720 to +6 | Fixed the cropped mast and reduced foreground steam. The launcher stays visible during release. |
| Press site | −720 to +14 | Altitude-following tilt keeps the nose below the edge through the +8.66 cut. |
| Oxygen vent hood | −720 to −306 | Camera 160 revealed an open underside. Added a lined rim and vent ducts and moved the eye below the tank tip. |
| Engine deck | −720 to +0.55 | Five aft bells remain distinct before ignition. Very bright cores at full thrust. |
| Cape tracker | +4 to +131.75 | Longer baselines restore the side view after roll. See the four projection measurements in the TV log. |
| Tank · looking down | −720 to +528.01 | Recorded continuously at 1× from −7 to +83. The wing and booster partly obscure the launcher. The steam clears to show the access roads during roll. A gradual offshore colour change is visible near +72 where the Cape image blends into the global map. Also sampled coast and cutoff. |
| Booster separation | +101.75 to +140.75 | Widens with separation. The departing cases eventually drop out of the frame. |
| Discovery · chase | +8 to end | Stack, orbit, approach and rollout. Coast samples at +40000, +150000, +240000, +330000 and +417000 include sunlight and eclipse. |
| External tank separation | +492.01 to +569.01 | Holds both bodies across the release and initial drift. |
| Engine cluster | +140.75 to +434738.29 | Main, OMS and aft thruster views. The nose jet faces away. |
| Payload bay | +3450 to +423013.01 | Both door leaves, telescope lift, stow and closure. Aft fin visible in foreground. |
| Canadarm | +80829.01 to +114070.01 | Lowered the sightline during the swing, then moved below the wrist to expose withdrawal. |
| Hubble | +87299.01 to +113640.01 | Tracks the telescope through appendage deployment and independent flight. Discovery remains the telemetry source. |
| Solar arrays | +93240 to +111870.01 | Looks at first and second cassettes, including the stop, partial retry and restart. |
| Discovery and Hubble | +87069.01 to +112020.01 | Pulls back to retain both subjects at release and the start of separation. |
| Heat shield | +434738.29 to +436185.26 | Follows banking with a continuous glow at the nose and leading edges. Brightness and duration estimated. |
| Edwards approach | +436446.26 to +436547.26 | Long sightline at first acquisition, aircraft initially small as in the source. |
| Runway 22 · long lens | +436517.26 to end | Gear extension, frontal approach, nose lowering and braking. |
| Touchdown · side view | +436546.26 to end | Main gear contact, nose clearance and wheel rotation visible. |
| Guided inspections | −203, +609.01, +105412.01, +422889.01 | Oxygen connection, L3A, second roller and starboard aft switch. Each freezes the flight clock. Continue, reverse crossing, replay and direct jumps tested. |

## Regression checks

`npm run test:sts31-model` covers the clock, propulsion, orbit, meshes, cameras and archive. The [stack and site tests](../tests/test-sts31-depth.mjs) passed 3,173 camera samples and 855 visible surface rays using the production near plane, including 0.38× and 8× zoom. Separate checks cover field relief, six platform contacts, eight hold-downs, 85 rays through the five nozzle openings and 30 rays across booster stripes and tank flanges. They check local staging poses before and after release and on reverse seeks. Coincident outward faces on trusses and masts were removed. Structural checks allow opposite interior caps at beam joints. [Orbiter checks](sts31-hardware.md#checks-and-corrections) include 4,645 arm poses, switch and jet sightlines, wheel contact and both sides of the bay doors.

`npm run test:sts31` adds Standard and Guided launch, Highlights, continuous playback, all four stops at 1× and 20×, manual override, Resume auto, restart and switching to Apollo 11. `npm run test:broadcasts` covers recordings and offline recovery. The [shared depth suite](mission-depth.md) includes both STS-31 surface tests.
