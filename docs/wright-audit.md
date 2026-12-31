# Wright Flyer replay audit

[Watch the 18-second crew preview](media/wright-crew.mp4) · [Mission guide](missions.md#wright-flyer) · [Records and fitted motion](wright-history.md) · [Airframe](wright-airframe.md) · [Crew](wright-people.md) · [Launch field](wright-site.md)

**Playable · historical comparison open.** All four trials run from the rail to the sand. In the production views below the Flyer shows more working mechanical detail, more varied surface finishes and more interaction between the terrain, people and vehicle than Apollo 11. The strongest historical checks concern dimensions, mechanical contacts and the first glass plate. There is insufficient independent evidence to rank the entire historical trajectory or human movement above Apollo 11.

## Visual quality review

[Apollo 11, original Flyer and revised Flyer](media/wright-quality.jpg) · [Original and revised Flyer in motion, 30 seconds](media/wright-quality.mp4)

Read the stills from left to right. The six rows show the launch site, propulsion, a person on the surface, work at the vehicle, flight and landing. Apollo times are −10, −6.4, 398100, 394100, 810 and 703105 s. Both Flyer columns use −24, −14, −4, 3904, 5125 and 5159.2 s. The two lunar views include the surface suit, foil, shadows and textured regolith. They give a more useful comparison for people and ground detail than the launch pad alone.

| Area | What the comparison shows | Remaining limits |
| --- | --- | --- |
| Models | In the engine shot, individual moving chain links, fasteners, controls and the operator’s two grips are readable at once. Clothing overlaps at the collar and cuffs. The runner releases the strut, the operator shifts in the cradle and the camera attendant squeezes the bulb. These give more visible joint and contact detail than the suited figure beside Eagle. | Faces are stylised. The valve order follows the engine records, while exact lift curves, cloth folds and gestures are estimates. |
| Textures and light | Apollo’s gold insulation is a strong example of a reflective finish. In the same viewport the Flyer separates woven fabric, wood grain, polished bearings, wool and leather by surface relief and roughness. Light reflected from sand and sky brings out the crankcase under the upper wing. Soft local shading anchors the posts and engine to the fabric. | The reflected sky is a low-resolution approximation. Subpixel wires can still flicker. |
| Terrain | Apollo resolves rocks, shadow boundaries and regolith around Eagle. The Flyer carries wind ripples, damp hollows, disturbed sand and contact marks from the low truck shot to the trailing view. Windblown sand piles against the camp without covering its floor. The downrange shot keeps the horizon and landing ground together longer. | Surface colour, small dune profiles and the 1903 shoreline are uncertain. Orbital detail has no counterpart on this flight. |

The 30-second film uses ten paired three-second windows at 12 samples per second. The earlier version is on the left. The first five starts match the Flyer column in the table below. The others begin at −19, −4, 3911, 5121 and 5152 s. They show the plate apparatus, the runner, the third-flight bank, the view back towards camp and the final descent. Both sides use identical times and camera selections. The position of the camp camera and the framing of the low tracker changed.

- The [rib test](wright-airframe.md#material-and-motion-review) reduced mean frame-to-frame luma change from 2.24 to 0.24 levels in a moving upper-wing sample. The shadow filter was also narrowed to limit speckling on the lit fabric.
- The [sand shader](wright-site.md#coast-and-surface) broke up repeating bands downrange. In the unchanged attendant view at −4 s, a 400 × 96 foreground patch starting at (100, 580) gained local contrast. RMS differences between 8-bit grey samples four pixels apart horizontally and vertically rose from 4.44 to 13.82 levels. This describes the visible relief in one JPEG pair. The moving views are the check for repetition and sliding.
- A projection check on the wing ends, elevator and rudders caught a framing problem at 2708.7 s. The outer sample reached 104.0% of the available half-frame in the wide layout. After allowing extra height in the tracking and final camp shots, the largest extent across all three whole-aircraft views is 93.7% or less. This test covers fixed landmarks at 1× and cannot detect occlusion.

## Apollo 11 comparison

[Five paired frames](media/wright-comparison.jpg) · [Paired motion, 15 seconds](media/wright-motion.mp4) · [Image and model credits](sources.md)

Before work on the Flyer, the production Apollo replay was inspected at elapsed seconds −10, −6.4, 1, 166, 810, 11793, 702275.7 and 703105. Those views cover the pad, engines, launch, staging, Earth orbit, independent spacecraft, entry and recovery. The Flyer has no orbital, transfer or atmospheric entry phase. Compare the preparation, propulsion, release, departing support and landing tasks instead.

Both columns use production Chromium with Metal, 1280 × 720, device scale 1, the same graphics settings, the automatic cameras at 1× zoom and the interface hidden. Three seconds per pair were sampled by seeking to the nearest millisecond every 1/12 s. Apollo is on the left. The starting times below are seconds from each mission’s own zero. The clip preserves simulated speed. Seeking does not measure interactive frame rate. Camera distance varies with vehicle size and lens. Framing and occlusion are directly visible, but the two vehicles do not have equal pixel scales.

| Task | Apollo 11 | Flyer | Finding |
| --- | ---: | ---: | --- |
| Launch site | −10.8 | −23 | Apollo shows a small area of the tower and pad in considerable detail. The Flyer fits the vehicle, rail, helpers, camp, dune horizon and their shadows together. The layered sand marks and timber are visible at human scale. |
| Propulsion | −6.7 | −17 | Apollo shows part of the skirt and nozzle assembly at ignition. Both chain paths, the driving engine, sprockets and the neighbouring pilot are visible together on the Flyer. The darker chain links are easiest to distinguish when paused. |
| Departure | −0.6 | −1.5 | The Saturn stack is largely obscured by exhaust. The first plate view keeps both tips, the departing skids and runner visible. The aircraft can be compared to a surviving photograph in the guide. |
| Separating hardware | 161.3 | 2698.5 | The Saturn stages are small against the sky. The low truck camera shows the opening gap under the skid in close-up, with the coasting truck and aircraft moving independently. |
| Return | 703104 | 5157 | Apollo’s canopy tops extend outside the sampled frame. The complete Flyer stays in view as the nose drops, the roller makes contact and the forward frame collapses. The chase and elevator cameras give different views of the damage. |

The [crew clip](media/wright-crew.mp4) uses 24 samples per second at 1280 × 720. Its shots start at −1.25, −3.5, +0.1, 3911.5 and 5156.5 s. The first three revisit the same departure from different angles. Watch the pneumatic release, the runner’s grip and change of stride, the prone operator’s bracing on flight three and the fourth landing. The figures have independent eyelids and fingers, sliding hip contact and planted steps. These are additional visible interactions compared with the [Apollo suit](../src/spacecraft/apollo-suit.js). The historical gestures, clothing and timing of individual steps are unknown.

### Comparable accuracy

Use [NASA’s launch description](https://science.nasa.gov/resource/apollo-11-launch/), [SP-4029, Apollo 11 summary](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11a_Summary.htm), [SolSim’s Apollo event log](../src/spacecraft/apollo-events.mjs) and the [existing numerical comparison](vostok-audit.md#comparable-measurements) for the Apollo column. The Flyer column links to the relevant measurement procedures. Differences use model minus reference.

| Check | Apollo 11 | Wright Flyer | What the comparison supports |
| --- | --- | --- | --- |
| Main dimensions | Saturn V mesh 110.7775 m, +135.1 mm from 363 ft | [12.2936 m span, 6.4262 m length](wright-airframe.md#geometry-audit), each within 0.1 mm of the inch dimensions | Smaller dimensional residual on the Flyer. Both are within nominal rounding precision. Flyer upper-wing height is −8.2 mm and the elevator outline gives 7.41% more projected area than the tabulated value. |
| Site | LC-39A at 28.6084° N, 80.6041° W | [Approximate restored location](wright-site.md), 60.96 m start-to-camp offset and 18.288 m rail. Four fitted field features give 6.86 px RMS on a 1024 × 738 plate. | The original 1903 arrangement has a direct photographic registration check. The position of the boulder and the 1915 NOAA shoreline are substitutes. Absolute historical site accuracy remains unresolved. |
| Event sequence | Release +0.30 s, liftoff +0.63 s, cutoff +161.63 s, staging +162.30 s | Estimated seven-second run precedes each lift. Last contact at +59 s from fourth lift, 0 s residual to the diary. | Precise Apollo timing has much stronger evidence. Agreement with the chosen recorded intervals tests the clocks. |
| Motion | Parking orbit speed about 7790 m/s, −3.1 m/s against the reported insertion speed | [First lift](wright-history.md#fit-and-separate-checks) at 3.48 m/s in the stated 3.13–3.58 m/s range. First landing +0.55 m against the approximate distance beyond the rail. Last air path 3.83 m below half a mile. | These checks use very different speeds, instruments and uncertainties. No reliable relative ranking follows from them. |

## Camera checklist

Elapsed seconds, including the real clock gaps. Each entry below runs until the next timestamp on its row or the first timestamp on the following row. Times on the left are trial preparation, lift, contact and end of the active scene. The final view of each of the first three runs stays available until the next preparation. The guide can skip that interval.

| Trial and anchors (s) | Automatic shot starts (s) |
| --- | --- |
| 1 · −24 / 0 / 12 / 19 | −24 camp, −20 station, −17 engine, −10 attendant, −1.8 photograph, 4.2 tracker, 14 elevator |
| 2 · 2687 / 2700 / 2712 / 2719 | 2687 controls, 2693 truck, 2703.2 trailing, 2708 tracker |
| 3 · 3887 / 3900 / 3915 / 3922 | 3887 attendant, 3893 camp, 3901 controls, 3908 trailing, 3917 tracker |
| 4 · 5087 / 5100 / 5159 / 5170 | 5087 engine, 5093 attendant, 5099.3 tracker, 5106 trailing, 5114 controls, 5122 spectator, 5130 elevator, 5137 engine, 5144 trailing, 5152.4 tracker, 5160.6 elevator, 5164 camp |

**All phases** below means preparation, roll, lift, flight, contact and settling on each of the four rows, the three held intervals and the final frame. Restricted windows are inclusive, relative to the specified lift. The model tests check the full matrix every 50 ms in the active scenes. The browser checks use 1280 × 720 with additional guide and control checks at 390 × 844 and 844 × 390.

| Manual camera | Availability | Inspection and retest |
| --- | --- | --- |
| Camp and launch rail | All phases | Camp aligned east of the launch line. Sand, shadows, isolated hills and witnesses stay registered through the roll. Long shots show the damaged aircraft. Distant relief remains approximate. |
| Engine and chains | All phases | Both chains and the engine are visible. Corrected gaps in engine feet. Thin wire detail can shimmer against the sand or sky. |
| Prone controls | All phases | Corrected scalp and coat intersections. At high zoom the lens now follows the moving left grip through the third correction and last landing. |
| Wingtip attendant | Preparation to lift +2.5 s, all trials | Previously followed the aircraft past the runner. Tracks the runner’s deceleration. At 8× the upper body and grip on approach and the face after release stay framed. |
| Rail and truck | Preparation to lift +3.5 s, all trials | Re-centred on the coasting truck. Extended the second automatic shot to include run-off. Both sides of the latch and hub drop were examined in a separate close-up. |
| Plate camera and bulb | −24 to +3 s, flight 1 | Moved desktop telemetry above the face. At high zoom the fingers and the bulb are centred. The lowermost tripod and legs can extend behind the instrument panel. |
| First photograph | −3 to +5 s, flight 1 | Fixed the low wing and revised the rest, battery and tool positions. The fixed optical centre at 1× preserves the comparison. Higher zoom moves towards the aircraft. |
| Trailing view | All phases | Wings, rudders and off-axis shadow visible through takeoff and the reversal of bank at 3915. Checked the distant witnesses after adding projected shadows. |
| Ground spectator | Fourth flight, 5100 to 5159 s | A fixed observer follows the Flyer during the steady stretch. The lens zooms in after the cut at 5122 s. |
| Sand-level tracker | All phases | Retested pitch reversals, wing contact, the fourth dive and the transition onto the roller. Ground clearance is tied to actual mesh vertices. |
| Forward elevator | All phases | Corrected ribs extending through cloth. Retested the folded structure at 5162. Uprights naturally cross the pilot at this angle. |
| Third person | All phases | Tested orbit drag, manual framing, resume, direct seeks and return to the start. Low orbit is constrained above the sand. |
| Bird’s eye | All phases | Look-down checks show the rail, moving shadow, skid marks and track. The upper wing occludes the operator. |
| Horizon | All phases | Forward virtual view across the elevator, including the final change of pitch. The rigging and foreplane occupy part of the sightline. |
| Free look | All phases | Initial downward angle shows struts and foreplane. Turning inside the rigging can place fittings close to the lens. Arbitrary look directions remain unverified. |

Ground opens the shared observer view. It is outside the set of local aircraft cameras. The aircraft stays within a few metres of the sand throughout. There is no local-to-orbital scenery handover.

### Camp shimmer during playback

The [14.5-second comparison](media/wright-camp.mp4) shows matched crops from the production replay before and after the repair. Chromium used Metal at 1280 × 720, 1× zoom and device scale 1. Each pair uses the same crop and mission time, sampled at 24 frames per second by seeking to the nearest millisecond. The camera moves at the original simulated speed.

| Start (s) | View and duration | Finding and retest |
| --- | --- | --- |
| −24 | Camp, 4 s | Roof battens narrower than one pixel sparkled as the lens moved. Filtered battens and board joints now resolve into the roof and walls. |
| 3897 | Camp, 4 s | The stepped gable ends broke through the roof. The two slopes now meet over triangular gables. |
| 3902 | Prone controls, 1.5 s | Checked the workshop, raised end wall and roof behind the moving stays. |
| 5123 | Camp, 4 s | Dark framing flashed through the long wall. The siding stays opaque as the viewpoint moves downrange. |
| 5164 | Camp, 1 s | Rechecked the rear corners, workshop and roof as the buildings move out of view. |

For the 5123 s shot, a 120 × 17 grid followed the long wall at 10 cm spacing. The samples span 0.46–2.06 m above the ground. At each of the 96 frames, the camera projected the grid onto the original PNG and the measurement used bilinear interpolation in 8-bit greyscale. Across 193,800 successive comparisons the mean absolute brightness change fell from 9.16 to 0.89 levels. Changes larger than 16 levels fell from 37,989 to zero. This measures stability on that wall, including any movement of the braces across it. It does not measure frame rate or guarantee identical filtering on other GPUs.

The guided replay also ran through all 28 automatic shots, saving 843 samples through 5170 s. A separate rear view from about 260 m with a 2.4° field of view and a 0.04 m near plane exposed a thin line at one corner. Removing the hidden faces of the posts cleared it in the same view. The [camera test](../tests/test-wright-flight.mjs) checks ground clearance at both zoom limits and bounds the 24-bit depth step at the camp to less than 5 mm in the camp view. The [site test](../tests/test-wright-site.mjs) checks the roof surfaces, rear wall, texture filtering and launch hardware.

### Earlier corrections and evidence

- [Before and after, 9 seconds](media/wright-retest.mp4). The left column is an earlier build. The paired windows begin at −5, −1.5 and 2688 s and run for three seconds each at 16 samples per second. They cover the running pose and equipment, roll sign and photographic framing, then the cap and controls. With the same four approximate end-of-wing points on a 1024 × 738 plate, changing bank from +2.5° to −3.3° at +0.95 s lowered RMS discrepancy from 30.17 to 8.98 px. The [eight-point comparison](wright-people.md) uses the same negative at 1200 × 865 and gives 13.29 px RMS. These are fitting checks.
- [Truck close-ups, both sides](media/wright-truck.mp4). The fixture uses the site meshes, a fixed camera and 30 samples per second, beginning at −7.16 and +2.014 s. The old 0.36 m wheelbase on the left put the chassis about 4.7 mm into the rail end. The right uses the revised 0.3048 m estimate, with 6.87 mm minimum sampled clearance. The wing clears the rest by 15.96 mm.
- The left wing initially penetrated the sand by 10.4 mm at third contact. Additional contact vertices also removed 1.59 mm of penetration during settling. In 51 mesh checks per trial over the next half second, worst absolute contact residual was 0.064 mm. The propeller clearance check gives 34.4 mm. [Crew checks](wright-people.md#checking-movement-and-contact) cover 11,584 poses and 795 consecutive flat-foot comparisons with zero measured sliding. Those figures describe internal consistency.
- All local views call [missionNear](../src/camera/mission-depth.js). The cockpit, attendant, truck and photographic views keep a 0.04 m near plane. The exterior cameras use available height and field of view, with a 0.4 m clearance allowance for the engine and controls mounts. The far plane is 3400 m, enclosing the sky dome. Geometry is in local metres. The sky noise uses mipmaps, moving shadows use a 2048² map near the aircraft, and the distant figures have contact shadows. No shared depth formula was changed.

## Verification and limits

Run `npm run test:wright` to test the four model suites, build the site and launch the production browser test. `WRIGHT_AUDIT=1 node tests/test-wright.mjs` after a build additionally records highlights, automatic cuts and manual windows in `screenshots/wright-audit`. The numerical tests check 19,304 time samples and 508,200 camera evaluations across four viewport shapes, 0.38×, 1× and 8×. They also check direct seeks, reversals and 1 ms brackets around events and cuts.

Two production runs at normal speed covered all four flights and the three interval jumps. With the guide on, each run saved 840 canvas samples over 193 seconds. The review used frame sequences across the whole replay, both sides of each cut and closer sampling at the four takeoffs and landings. The updated run captured 188, 140, 153 and 359 samples respectively. All 28 shots played in order through the final frame at 5170 s. The longest gap between captured samples within a trial was 0.408 s. The recorder sampled periodically and at cuts, so these counts do not establish the rendering frame rate.

The separate manual sweep captured 1,366 frames across ten mission cameras and four general views plus 68 at the zoom limits. Checks included the start and end of the restricted windows, quarter-second samples during truck run-off and direct seeks into all three held intervals. Zoom endpoints were sampled at the first photograph and later contacts where available. Standard and guided starts, every event jump, manual selection, drag, **Resume auto**, continuous travel into an interval, the four trial buttons, UTC clock, gimbal, forward and reverse speed, restart, live time, switching to Apollo and back and both phone orientations were exercised. The trial shortcuts initially resumed paused playback. They now preserve the rate.

The production build and `test:wright`, `test:depth`, `test:engines`, `test:mission-ui`, `test:apollo`, `test:global-search` and `test:calendar` passed. The later inspection-card review resolved a failure in [the Apollo selection test](../tests/test-views.mjs#L475). Both old flag-scene coordinates hit lunar soil. The test now selects Eagle at touchdown and both astronauts and the flag in the close surface shot. The updated `test:views` and `test:inspect` suites passed.

Full uninterrupted real-time viewing of every manual angle at both zoom limits, every possible free-look direction and every graphics backend remains open. The instantaneous wind, control inputs, exact poses and damage progression cannot be verified from a few stills. These limitations prevent a whole-mission superiority claim.
