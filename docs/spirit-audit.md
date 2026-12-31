# Spirit of St. Louis · replay audit

[Mission guide](missions.md#spirit-of-st-louis) · [46-second preview](media/spirit.mp4) · [Aircraft](spirit-aircraft.md) · [Airfields and imagery](spirit-terrain.md) · [Flight evidence](spirit-flight.md)

The New York to Paris flight is playable in Standard and Guided modes. **The overall Apollo 11 benchmark remains open.** The comparison shows improvements in close-up detail, ground contact, framing and local distance calculations. Three event times have sufficient support for the Recorded label at minute precision. The observations are too sparse to establish superior historical accuracy across 33½ hours. The visual comparison also has limits, particularly for the two airfields and the long ocean passage.

## Apollo 11 comparison

The baseline used the production Apollo 11 replay. The [paired views](media/spirit-comparison.mp4) show Apollo on the left and the Spirit on the right. Each pair spans two seconds of mission time sampled at 18 frames per second in Chromium, Metal, 1,280 × 800, device scale 1, default graphics, 1× zoom and hidden controls. Compare the visibility of similar tasks at each vehicle's scale. The lens distances differ. Apollo uses third person except for the engine deck. The Spirit uses the automatic schedule. Times are elapsed seconds relative to each departure.

| Clip | Apollo 11 start | Spirit start | What to look for |
| --- | ---: | ---: | --- |
| 0–2 s | −33 | −735 | Pad and airfield. The Spirit's wheels cast shadows on wet clay with ruts and pools. Apollo's tower and service structures are more intricate than the repeated hangars. |
| 2–4 s | −6.2 | −720.4 | Engine start. The F-1 deck frames a bell and ignition haze. The Whirlwind shot resolves the fins, pushrods, turned aluminium and the transition from two distinct blades to a blurred disc. |
| 4–6 s | 0.8 | −0.8 | Liftoff. Dust obscures part of the Saturn V. Both wheels, their shadows and the widening gap to the ground remain visible from beside the strip. |
| 6–8 s | 161.95 | −24.7 | Moving hardware. The skid rising off the ground takes up more of the frame than first-stage separation. The fixed gear stays on the aircraft. |
| 8–10 s | 749.33 | 43,208 | Parking orbit and flight above fog. The low chase shows the wing ribs against moving cloud under fading light. Apollo shows Earth's curvature and atmosphere at much greater range. |
| 10–12 s | 361,020 | 93,599 | Eagle and Columbia separate in projection. The Spirit passes a fishing boat. The revised lens holds the hull, mast and aircraft together against moving reflections. |
| 12–14 s | 702,870 | 120,564 | Descent. Apollo's mains extend beyond the top of the frame. The Spirit's chase view keeps both wingtips in sight as the pilot slips towards the field. The approach is dark before the lamps reach the aircraft. |
| 14–16 s | 703,114.5 | 120,599 | Splashdown and touchdown. The side view at Le Bourget puts the wheels and grass in close profile under warm light. Apollo shows the water impact from farther away. |

The [preview](media/spirit.mp4) also covers the Atlantic storm, dawn, Irish coast, Paris circuit, rollout and shutdown. It contains 23 two-second excerpts at 24 frames per second. The model has no animated pilot, working cockpit instruments or synchronised recording. Buildings and spectators are simplified. Modern surface imagery, the weather, boat positions and Paris lighting are illustrative. No staging, deployment, orbital passes or transfer between reference bodies applies to this flight.

## Measurements and corrections

Signed errors are replay minus reference. Fits to published numbers and consistency checks have different meanings from independent observations.

- **Scale.** The vertical position bounds in [SaturnV.glb](../public/apollo/SaturnV.glb), −0.140890 to 12.845923, span 110.778 m at the [8.53 scale](../src/spacecraft/apollo-models.js). That is +0.135 m against [NASA's rounded 363 ft](https://www.nasa.gov/learning-resources/for-kids-and-students/what-was-the-saturn-v/). This measures the source mesh before clipping into stages. The [Ryan mesh](spirit-aircraft.md#geometry-audit) fits 14.0208 m span and 8.4328 m length within 0.01 mm. Projected wing area differs by −0.00164 m². Neither source establishes submillimetre historical precision.
- **Contact and release.** In 194 ground poses the largest tyre gap was 0.287 mm, the parked skid gap 0.044 mm and minimum propeller clearance 0.493 m. The lower tyre clears the tractor by 15.00 ft and the wires by 19.85 ft, differences of less than 0.01 ft and −0.15 ft against the pilot's estimates. Including bank accounts for the second difference. The actual obstacles and their clock times are estimates.
- **Site.** Replacing the 6,371 km sphere used in Apollo's ground calculations with the WGS84 parallel at Roosevelt Field reduces the error on an 812 m baseline from −2.066 m to under 0.01 mm. The levelled fields differ from terrain samples at liftoff and the French field centre by +0.14 m and −0.03 m. Extending the clay strip west by 154 m brings it to the reported 5,000 ft without moving the 762 m roll or the wires. Neither end is surveyed. See the [site evidence](spirit-terrain.md#the-two-fields).
- **Clock.** The [NASA mission summary](https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo11info.html) gives Apollo's launch to splashdown interval of 703,115 s. The Spirit uses 120,600 s from 11:52 on 20 May 1927 to 21:22 on 21 May, in Greenwich time. Both fitted durations differ by 0 s. Apollo has many more timed observations. Of the Spirit's 30 events, only departure, St. John's at +40,980 s and touchdown are graded Recorded. The [accounts disagree](spirit-flight.md#clock-and-evidence) even about the last minute.
- **Distance.** Sampling Apollo's Earth return at 0.5 s from +702,185.7 to +703,115, including the last fractional interval, gives 2,776,416.96 m on the sphere and 2,771,677.75 m by WGS84 surface chords, or +1.71 m/km. The comparison held the Moon at (384400, 0, 0) km. [Apollo tests](../tests/test-apollo.mjs) separately check the entry and splash coordinates from [mission report table 7-VII](https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf#page=120). For the Spirit, 241,201 airborne samples give 5,950,214.90 m by WGS84 chords. Integrated speed gives 5,950,216.02 m, a +1.13 m residual before rounding, about +0.00019 m/km. This measures internal geographic consistency. The [FAI's 5,809 km](https://www.fai.org/athlete/charles-lindbergh) is a direct distance. The endpoint calculation differs by −56 m. The flown estimate includes detours.
- **Trajectory.** The [flight checks](spirit-flight.md#measurement-checks) sampled 242,775 half-second poses. Correcting the tangent between the icing turns reduced peak speed from 171.38 to 60.71 m/s and peak bank from 57.68° to 26.60°. Moving a New England fix towards the coast removed a 16.47 m terrain intersection. Minimum tyre clearance outside the first and last 30 airborne seconds is now 2.67 m over water. Held-out comparisons give +0.07 mph for the coastal average, −1.86 mph at two hours in still air and −5.76 mi at four hours. These rounded reports share some route assumptions. A calibrated barograph series, independent continuous positions, winds and path angles remain unavailable.

## Camera checklist

The [schedule](../src/camera/spirit-broadcast.mjs) contains 56 automatic shots. Each start below runs to the next chronological cut, or +120652 at the end. **All** means −735 to +120652, including preparation, both ground runs, the climb, coastal legs, ocean, icing reversal, dawn, boat circuits, European landfalls, Paris, final descent, taxi and shutdown.

The 1,280 × 800 browser review used normal-speed playback across every cut. Manual testing captured three frames per short burst at each available [event](../src/spacecraft/spirit-events.mjs) and at −6, 5.5, 40, 3600, 20600, 36000, 46790, 46836, 57000, 86000, 93591, 93608.5, 119335, 119464.5, 120593, 120606.5 and 120651.45 s. The first pass used +29280 and +97200 for the two coastal views. A second pass included +2, +19.6 and the corrected +28800 and +97750. The two passes captured 600 and 177 bursts respectively. Inspections sampled the long intervals. They do not cover every frame, manual angle, panel position or graphics device.

| View | Manual availability (s) | Automatic starts (s) | Findings and retest |
| --- | --- | --- | --- |
| Forward quarter | All | −735, −50, 28, 7208, 16387, 40985, 46788, 75608, 97757, 106891, 111590, 120244, 120617 | Rechecked the cowling lettering, near wing and map clearance. The guide transitions from this view to the ice. |
| Whirlwind engine | All | −724, −40, 120641 | Close view of cylinder heads and propeller. Blades accelerate and stop on a repeatable angle after seeking. |
| Port side | All | −711, 484, 10805, 40970, 64804, 93606, 104406, 106906, 119423, 120581, 120648 | Checked the long wing, dawn lighting, wheel contact and the final approach of the crowd. |
| Wheels and tail skid | All | −30, 120605 | Skid rises on departure and settles after touchdown. Zoom centres on the wheel. |
| Chase | All | −19, 9, 10792, 28805, 43207, 46814, 97740, 111607, 120552 | Wingtip framing holds in the icing turn. Revised Irish coast imagery shows the water-to-land transition. |
| Airfield tracker | −6 to 6 and 120593 to 120607 | −4, 120595 | Retested across liftoff and touchdown. Moving the landing lens to 13 m along and 48 m across from contact made the wheel gap readable. |
| Ground spectator | −24 to 0 | −15 | A fixed observer tracks the takeoff roll and zooms in between −14.15 and −13.73 s. |
| Tractor and telephone line | 2 to 20 | 3, 13 | Replaced the cropped side views with a wider elevated angle. Rechecked the tractor, road and wires beneath the wheels. |
| Above the tail | All | 18, 16370, 43188, 64788, 120228 | Inspected the aft skylight, wing lettering, bank over the field and cloud layer below. |
| Overhead | All | 470, 28790, 104390 | The first Cape Breton view showed water. The replacement looks down on the island. Regional imagery softens outside the insets. |
| Wing strut | All | 7192, 75590 | Checked the engine, struts and wheels against the sea and the loss of the horizon in fog. |
| Wing leading edge | All | 46804 | The ice now follows both surfaces at the nose of the airfoil. Checked the bank and later disappearance of ice. |
| Fishing boat | 93591 to 93609 | 93593 | Wider framing recovers the hull and mast at closest approach. The modelled lateral offset is 23 m. |
| Eiffel Tower | 119335 to 119465 | 119386 | Offset lens keeps the tower beside the wing in the circuit. The illuminated lattice is easier to resolve near the centre of the pass. |
| Third person | All | Manual | Dragging releases automatic tracking. Checked the underside and returned with Resume auto. |
| Bird's eye | All | Manual | Checked both airfields, coastline alignment, shadow and overhead rotation. |
| Free look and Horizon | All | Manual | Sampled forward and horizon views from above the wing. Ground leaves the flight replay. |
| Guided icing inspection | 46800 | Guided only | Clock and instruments freeze before the approach to the starboard leading edge. Reduced motion goes directly to the same target. |

The [before-and-after clip](media/spirit-framing.mp4) pairs the first framing on the left with the retest on the right, centred on +7, +16, +93600 and +120600. Each pair spans two seconds at 24 fps. The last pair also shows the revised field lighting. The [three layouts](media/spirit-ice.jpg) show the same frozen frame at 1,280 × 800, 390 × 844 and 844 × 390.

The [shared depth calculation](../src/camera/mission-depth.js) uses a 4 cm near plane for detail shots. Outside views scale with range, allowing half the available clearance with an 8 cm floor. The far plane is 180 km and the sky shader pins sky depth to the far plane. The initial review checked the original 13 named views at both zoom limits. High magnification intentionally crops the aeroplane to the targeted part. The [camera tests](../tests/test-spirit-cameras.mjs) cover 187,461 combinations of time, view, layout and zoom, plus landmark projection, gimbal alignment and 101 steps along each available inspection move. The ice target is (0.33, 2.24, 3.10) m from the axle in aircraft axes. The [terrain tests](../tests/test-spirit-terrain.mjs) include 808 coastal boundary samples and the two revised landfalls.

## Repeating the checks

Run `SPIRIT_AUDIT=1 npm run test:spirit` to repeat the flight, mesh, terrain and camera tests, production build and [browser replay](../tests/test-spirit.mjs). The audit option plays across all 28 chapter boundaries at 1× in Highlights, checks the final completion message, then plays across the 56 camera cuts in continuous mode and saves frames in `screenshots/spirit-audit`. Omit the variable for a quicker replay check.

The browser checks exercised both launch modes, all event jumps, time stepping, restart, camera overrides, Resume auto, the map and instruments, and switching to the Wright Flyer. Highlights and continuous Guided playback stopped at +46800 at 1× and 20×. The orange warning, explanation and Continue remained accessible in all three layouts. Continue restored the selected speed. Rewind rearmed the stop. Chapter changes cleared it. Standard playback continued without interruption. A separate Photo mode check saved a PNG.

Shared checks included `test:depth`, `test:engines`, `test:apollo`, `test:mission-ui`, `test:global-search` and `test:whats-new`, plus the wiki build and tests. The Apollo guide, Wright Flyer and SR-71 browser tests also passed. The [roadmap](roadmap/test-flights.md) records implementation and Guided availability separately from full benchmark approval.
