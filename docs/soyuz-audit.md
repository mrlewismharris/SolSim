# Soyuz 5 replay audit

[Mission guide](missions.md#soyuz-5) · [Historical evidence](soyuz-history.md) · [Launch](soyuz-launch.md) · [Spacecraft](soyuz-spacecraft.md) · [Recovery terrain](soyuz-terrain.md)

**Visual comparison passed on the tested views. Historical accuracy remains open.** Soyuz 5 improves on the Apollo 11 replay in measured model geometry, surface detail, staging visibility, initial orbital fit, continuity and entry load. Apollo has the better documented pad coordinates, ascent and return fixes. See [what remains open](#remaining-evidence).

Historical has 88 events and 56 guided chapters. Planned has 67 events and 42 chapters. The two descents have separate clocks, paths, cameras, elevations and fields. Switching at a milestone keeps the guide, highlights setting, playback rate and applicable camera. Planned carries Predicted labels throughout. Historical uses Reconstructed labels throughout the 114 seconds after impact.

## Apollo 11 comparison

[Paired stills](media/soyuz-stills.jpg) · [Paired moving shots](media/soyuz-comparison.mp4) · [Historical and Planned returns](media/soyuz-returns.mp4)

The comparison places Apollo 11 on the left and Soyuz 5 on the right. Both production replays ran in Chromium with Metal at 1360 × 850, device pixel ratio 1, default graphics, 1× time and default zoom. The clips keep the original automatic framing so that a wide shot, occlusion or cut remains visible. Different vehicle sizes and optics preclude using these screen dimensions to measure parts. The geometry checks below use metres. The material comparison scales both capsules to 100 pixels in diameter.

| Task | Apollo 11 start (s) | Soyuz 5 start (s) | Observation at normal speed |
| --- | ---: | ---: | --- |
| Pad | −30 | −30 | The press camera establishes the shoreline at Kennedy. The closer railway shot resolves the support shoes, shadow across the trench and withdrawn towers. |
| Ignition | −6.4 | −6.4 | From the pit all 20 main chambers brighten in five groups. The Saturn camera shows one engine area and its surrounding steelwork. |
| Liftoff | +1 | +1 | Smoke obscures most of the Saturn V in the pad view. The open trench carries the Soyuz plume to the side while the arms tip away and the rocket stays visible. |
| First separation | +163 | +117 | The distant Apollo view follows the entire vehicle. The view down the Soyuz core shows four upper joints letting go as the side blocks pivot clear. |
| Orbit | +711 | +800 | Both show sunlit hardware against the limb. Soyuz resolves the insulation, panel strings, mounting frame and shaded nozzle interior. |
| Spacecraft release | +11725 | +534 | The Apollo view follows Columbia away from the S-IVB. The Soyuz close-up shows the adapter and initial opening gap. |
| Docking | +12245 | +90902.2 | The Apollo view keeps both vehicles in frame. The Soyuz lens moves close enough to see the projecting probe meet the cone and the rings begin to close. |
| Entry | +702275.7 | +261377.2 | Both wakes point downstream. The Soyuz heat front tracks the exposed hatch as the service module rolls. The recorder shows why the hazard matters. |
| Parachutes | +702900 | +261854.7 | The Apollo camera crops the canopies. The Soyuz wide view includes the full canopy, bridle and capsule, with close-ups of the twisting lines and shield release. |
| Contact | +703113 | +262453.2 | Apollo shows the Pacific splash. The closer Soyuz camera shows the rim meet its shadow and the capsule rebound through the spray of snow. |

The final frames hold on the capsule, the slack suspension and the opened hatch. The [two returns](media/soyuz-returns.mp4) show the historical emergency on the left with the alternative on the right. The same four rocket indicators that stay dark in Historical light up as the Planned capsule brakes over the snow. The two sequences are synchronised by event. Their UTC times differ.

### Measurements

| Compared feature | Apollo 11 | Soyuz 5 |
| --- | --- | --- |
| [Two stage diameters](soyuz-launch.md#apollo-11-comparison), mesh minus specification | S-II +5.14%, S-IVB +10.30% | Block A and Block I each within 0.001% |
| Maximum inscribed polygon deficit, percentage of radius | 1.23% on both stages | 0.120% and 0.077% |
| [Capsule diameter and height](soyuz-spacecraft.md#comparison-with-columbia) | +22.47% and −5.22% | Both match the nominal inputs to 0.1 mm |
| Capsule surfaces with colour and relief maps, six directions | 93.79% of foreground samples, 2 visible materials | 95.56%, up from 84.05% before the close-up review, 12 visible materials |
| [Launch deck and position](soyuz-launch.md#site-15-and-terrain) | +0.232 m and −0.148 m on the deck, 4.04 m from the NASA coordinates | 40 m square as specified, 14.95 m from the earlier Vostok reference point |
| [Initial inclination and apsides](soyuz-history.md#comparison-with-apollo-11) | +0.129°, −4.33 and −2.03 km | −0.025° against Mishin or −0.002° against TASS, +0.58 and −0.46 km on the constant-radius convention |
| Change in adjacent 10 ms velocity estimates at orbital handover | 763.78 m/s | 0.166 m/s |
| Peak acceleration from replay positions minus reported peak | 4.13 − 6.56 = −2.43 g | 8.32 − approximately 9 = approximately −0.68 g |

Model dimensions are construction checks. Image coverage counts map assignments. Neither alone rates the lighting, shading or appearance of a moving shot. Apollo reproduces its input parking period exactly. Soyuz’s first measured nodal interval is 6.09 s long, previously 9.60 s. The [orbital comparison](soyuz-history.md#manoeuvres-and-fit) retains all eight apsis residuals on the same height basis, including the worse post-solo fit.

### Flight record and independent checks

- [Launch](soyuz-history.md#ascent). Both candidate Soyuz 4 orbits put the launch site below Shatalov’s horizon at liftoff. The revised guide places his view of the exhaust later in the climb. The 535 s spacecraft release follows a mission account. The intermediate commands, pitch programme and exact cutoff remain estimates.
- [Three withheld element sets](soyuz-history.md#checks-outside-the-fit). Northbound crossing RMS fell from 24.04 to 5.10 s and southbound from 23.24 to 4.95 s. The revised signed biases are +1.15 and +0.66 s and the largest absolute errors are 7.11 and 6.23 s. Positive means late. On 12 northbound and 14 southbound map markers the respective RMS errors fell from 3.72 to 3.52 s and 5.73 to 4.97 s. The full table identifies which observations are independent.
- [Docking](soyuz-history.md#rendezvous-and-crew-transfer). Initial capture now leaves 220 mm between the rings. A reconstructed 71 s draw-in matches the archived 4 h 33 min 49 s of docked flight by construction. The instrument reports the gap in millimetres at close range and distinguishes capture from locking.
- [Return](soyuz-history.md#the-two-returns). The late release occurs at 85.02 km. The physical trajectory reaches 8.35 g against reports of roughly 9 g. Planned reaches 3.38 g. The lines reverse direction repeatedly after the first twist. The [historical field](soyuz-terrain.md) moved from 246 to 206 km from Kostanay, closer to the reported 200 km. The site is an estimate.

## Camera checks

The [launch checklist](soyuz-launch.md#ascent-camera-checks) covers the first nine views including the continuous view down to Site 1 from −8 through +95 s. The table below completes the manual and automatic list. Times are elapsed seconds. Shared intervals appear once. H and P denote Historical and Planned. In automatic playback a new shot starts at each left endpoint and ends at the next cut. The [camera definitions](../src/camera/soyuz-broadcast.mjs) also specify where automatic playback returns to third person.

| View | Manual availability | Automatic coverage | Findings and retest |
| --- | --- | --- | --- |
| Earth limb | 535 to H 260864.2 or P 255356.2 | From 550, interrupted by the burns and the encounter below, ending 7 s before separation | Changed angle to separate the two wings. Checked deployment, daylight, shadow, solo flight and the coast after braking. The night side is deliberately dim. |
| Rendezvous | 89763.2–107523.2 | 89763.2–90893.2, 90978.2–100198.2, 102428.2–107399.2, 107411.2–107488.2 | At 90674 one craft fell behind the instruments. Widening with measured gap and changing azimuth keeps both in frame, including the 100 m handoff. |
| Docking collar | 90863.2–107435.2 | 90893.2–90978.2, 107399.2–107411.2 | The view moves to the side and tightens as the gap closes. The probe remains visible through capture. Both docking faces become visible again after undocking. |
| Spacewalk | 100185.2–102433.2 | 100198.2–102428.2 | The earlier view rolled with the torso, hiding the leg swing. The revised view holds the hatch upright for the turn and widens for both occupied hatches. The power lead stays visible between transfers. The [historical TV excerpts](baikonur-tv.md#soyuz-4-and-5) add three fixed angles. Ray checks at 1.6 and 390/844 aspect ratios found clear helmet sightlines at nine samples per angle. |
| Service engine | 551 to H 260864.2 or P 255356.2 | 10798.2–10810.2, 26698.2–26711.2, 87118.2–87129.05, 189658.2–189668.2, H 260134.2–260328.2 or P 254626.2–254820.2 | Nozzle and solar arrays in view. Checked all five burns against the gauge. Historical first opportunity stays dark. |
| Module separation | H 260328.2–260909.2, P 254820.2–255401.2 | H 260857.2–260879.2, P 255349.2–255371.2 | The departing orbital module crossed the engine panel. Wider shot and a moving target show the split. The two returns retain different hardware. |
| Entry side | H 260864.2–261754.7, P 255356.2–256397.5 | H 260879.2–261744.7 around the hatch close-up, P 255371.2–256387.5 | A wingtip passed behind the ground track. The camera now widens during the delayed release and closes for the tumble. Checked both entry attitudes. |
| Hatch | H 261343.2–261429.2 | H 261347.2–261424.2 | Enlarged the recorder graphic and widened framing. The hatch stays in view as the wings sweep past. The panel tips extend outside this close-up. |
| Parachute system | H 261737.7–262569.2, P 256380.5–257163.2 | From H 261744.7 or P 256387.5 around the close-ups below | Fixed an inverted canopy by giving the canopy and lines their own local-horizontal frame. Checked both returns 60 s after main deployment, plus 184 orientation samples per scenario in the scene graph. |
| Landing | H 261749.7–262569.2, P 256392.5–257163.2 | H 261802.7–261820.7, 261965.6–261978.6, 262442.2–262469.2. P 256445.5–256463.5, 256614.5–256627.5, 257090.2–257163.2 | The shield left the old shot in less than a second. The new shot looks up under the capsule as it drops. Checked both motor states, contact, rebound and rest. |
| Recovery · exit and rescue | H 262469.2–262569.2 | Same as manual | Watch the lid swing inward, rise through the opening and descend to the snow. The same camera follows the airliner, rescuers and first contact. Internal cuts are listed [below](#spacewalk-and-recovery-retest). |
| Third person | Both, throughout | 68.81–110, 128–152, 171–278.8, 299–521 | Sampled ascent and orbital coasts at 7200, 90000, 130000 and 205000 s, entry and landing. At −1 s to landing the full parachute framing made contact hard to see. The revised view closes from 23 to 4 s before contact and holds on the capsule. |

[Before and after clips](media/soyuz-retests.mp4) show the earlier build on the left and the retest on the right. Watch the cross, tower departure, spacecraft release, rendezvous, spacewalk, module separation, canopy and free landing view in order. The canopy pair uses the same phase, 60 s after main deployment, across a revision to the event times. The [shared depth rules](../src/camera/mission-depth.js) use the shot range for the ground lenses, known clearance for the downward mount, a 4 cm near plane for close views and terrain clearance in free orbit. The renderer extends the far plane 16 km beyond centre distance. Automated checks bound each target between those planes in three aspect ratios.

[Further retests](media/soyuz-refinements.mp4) show the railway join and terrain blend, runway, docking, release, heat shield and maximum parachute zoom. At 48× the old camera aimed through the space between the risers. It now moves its target to the capsule as magnification increases. We repeated the 1360 × 850 playback at 0.38× (displayed as 0.4×) and 48× for the original 19 historical views plus third person and for the six distinct return samples on Planned. At wide zoom the vehicle stays visible. At high zoom the closest frames show parts of a fitting, surface or window. A [ray through each lens](../tests/test-soyuz-cameras.mjs) now has to reach physical vehicle hardware beyond the near plane at the high zoom stop. Tests include both ends of parachute flight.

### Guided equipment close-ups

The [seven guided stops](media/soyuz-issues.mp4) apply to Historical. The 28-second clip samples the production replay at 24 frames per second and cuts between pauses. All seven use reconstructed event times. The clock stops before the camera moves. The guide holds the starting view for 120 ms and moves to the hardware over 1.6 s of real time. Reduced motion goes straight to the part. The pose, engine activity, recorder and instruments stay at the event until playback resumes.

| Elapsed seconds | Starting camera | Close-up and evidence |
| ---: | --- | --- |
| −1500 | Site 1 | [Replacement instrument](soyuz-launch.md#instrument-replacement). Three fitted bolts and an empty socket. The stage, bay and arrangement are illustrative. The revised framing keeps the lower bolt clear of the engine panel. |
| 100293.2 | Spacewalk | The [suit cable](soyuz-spacecraft.md) now has a fabric sleeve and bends beside the rail. Its exact route and catch point are unknown. |
| 100312.2 | Spacewalk | The ventilation switch just below the helmet. The guide distinguishes the loss of airflow from the earlier snag. The shape, timing and cause of the switch movement are estimates. |
| 260864.2 | Module separation | The camera centres on a lock on the truss between the two modules. This shows where they remained attached. The evidence does not isolate a faulty lock. |
| 261392.2 | Hatch | The camera moves in on the glowing gasket beside the fasteners. The recorder stays in the guide with the reels stopped. |
| 261801.7 | Parachute system | Follow the suspension down to the braid above the capsule, at the first reversal of its spin. |
| 262454.5 | Landing | The lens swings below the capsule with 0.7 s left. All four modelled motor openings are visible. The reconstruction gives them no effective braking impulse. |

The [landing camera retest](media/soyuz-rocket-zoom.mp4) starts in the manual Parachute system view at +262454.5 s. In a 49-point sweep the earlier path on the left reached 10.09 m below the local landing plane. The revised path on the right maintains horizontal range as the camera swings under the capsule. Minimum sampled clearance was 0.50 m from the canopy view and 0.51 m from the automatic landing view.

The [camera tests](../tests/test-soyuz-cameras.mjs) sample 65 points on each move and cast the final sightline through the model. The [launch tests](../tests/test-soyuz-vehicle.mjs) check all four fastener positions against both the vehicle and the gantry. Production review covered 1360 × 850, 390 × 844 and 844 × 390. The first version placed the warning over the chapter controls. Returning it to the guide’s scroll area cleared the overlap. The [browser tests](../tests/test-soyuz.mjs) check the warning and Continue button by hit testing, including when the guide starts folded behind Timeline. At 1 billion times normal speed the guide stopped at each of the six events in order, even when a single frame could cover the entire flight.

## Final audit · 30 December 2026

The production build ran from an isolated checkout of the staged files. Both scenarios passed the camera schedule and chapter checks. The historical accuracy benchmark stays open for the [evidence gaps below](#remaining-evidence).

- **Ascent.** At core separation the old path implied thrust nearly sideways to the rocket. We subtracted gravity from the acceleration along the flight path and compared the result with the rocket’s axis. Across 478 samples, the [revised fit](soyuz-history.md#ascent) reduced the worst mismatch from 75.94° to 2.20°. The RMS acceleration error against an ideal Block I burn is 1.61 m/s². This checks physical consistency. The actual flight path between launch and insertion remains uncertain.
- **Equipment.** The first guide grouped the cable snag and loss of ventilation. The [transfer account](soyuz-spacecraft.md#going-outside-to-change-ships) puts the fan check after the cable came free. The replay now stops separately on the switch. All seven warnings paused at their event times and resumed at the selected rate in Highlights and continuous playback at 1× and 20×. The crash caption reports failed braking and acknowledges the conflicting accounts of how many motors fired.
- **Scenario changes.** Rounding could move the clock up to 3 ms before a selected event on the return trip, leaving the previous chapter or landing camera active. The selector now preserves event times at millisecond precision. The regression covers all 88 Historical and 67 Planned events, including a browser check at the first frame of recovery.
- **Desktop views.** At 1360 × 850 the sweep captured 642 Historical and 1,057 Planned frames. It covered all 46 and 43 automatic cuts, the start, midpoint and end of all 20 and 18 manual windows, and nine free views per scenario. That gives 221 sequences. Some captures had fewer than four frames or a gap longer than 0.45 s. We repeated those 55 sequences at seven fixed time samples each. Six extra sequences bracketed fairing release, Block I ignition, core release, skirt release, cutoff and spacecraft release. The revised climb kept the joints in view.
- **Mobile views.** The production retest captured all 56 Historical and 42 Planned chapters at 390 × 844 and 844 × 390. The 196 chapter samples kept the guide within its panel. Separate checks at the fan stop confirmed that the switch, warning and Continue button were visible in both layouts.

## Verification record

- `npm run test:soyuz` runs the orbit, launch geometry, exposed spacecraft, crew clearance, parachute, guidance, camera, terrain and fuel tests, builds the production application and exercises both scenarios in Chromium.
- `SOYUZ_AUDIT=1 node tests/test-soyuz.mjs` after building captures timestamped frames under `screenshots/soyuz-audit/`. The initial 1360 × 850 run before the new recovery camera at device pixel ratio 1 recorded 1,276 Historical frames and 1,115 Planned frames. It bracketed all 45 and 43 automatic shot starts at 1×, played the start, midpoint and end of every manual window, and exercised nine free views per scenario. The manual windows and cuts above cover both returns. The 217 sequences include the complete automatic switch list, 111 manual samples and 18 free views. The orbit and camera tests also seek every event in every applicable window in three aspect ratios.
- Both launch buttons, guide gaps and highlights, continuous playback, direct phase selection, event arrows, manual selection, drag, Resume auto, rewind, rate changes, scenario switching, restart and leaving for Vostok were exercised. Tests check matching elapsed time, selected vehicle, deployment, dock state, engine indicators and the recorder on a rewind.
- [Landscape retests](media/soyuz-landscape.jpg) show the gimbal obscuring the service module and the edge of the capsule on the left. Reframing the affected shots clears the instrument on the right. The initial captures cover the original 79 chapters at both 390 × 844 and 844 × 390. The guide sits below the spacecraft in portrait and beside it in landscape. The recorder stays accessible and the Timeline button exposes scenario selection. These are samples of each chapter, with control tests and sustained motion checks on desktop.
- Passed `npm run test:soyuz` and the `test:depth`, `test:engines`, `test:mission-ui`, `test:apollo`, `test:vostok`, `test:sputnik`, `test:guide`, `test:global-search` and `test:whats-new` suites. `node tests/test-navigation.mjs` and `go test ./...` also passed. The production build retains the existing large-bundle warning.

## Spacewalk and recovery retest

[Replay excerpts](media/soyuz-spacewalk-recovery.mp4) · [Hatch comparison](media/soyuz-hatches.mp4) · [Earlier handrail and Apollo comparisons](media/soyuz-transfer-retest.mp4)

The [replay excerpts](media/soyuz-spacewalk-recovery.mp4) show the production replay at 24 frames per simulated second, 1152 × 648 with controls hidden. At 0:44 the first suit reaches the entry rail. At 1:11 the camera begins following the pause in the receiving hatch. At 1:30 the second suit starts to emerge. At 1:57 the view follows the second entry. The film cuts to the crash site at 2:36, the first footprints at 2:56 and the passenger aircraft at 3:07. The parachutes appear at 3:27 and first contact follows at 4:04. These are silent [reconstructions](soyuz-history.md#after-the-crash).

The [hatch comparison](media/soyuz-hatches.mp4) pairs the original view on the left with the revision on the right at the same mission times and speed. The five clips start 9, 171 and 202 seconds into the first crossing and 3 and 194 seconds into the second. Their lengths are 8, 24, 9, 7 and 15 seconds. The first wearer braces, then rotates the handrail and swings his feet in. He looks back across the docking joint. The second wearer releases the rim and later coasts through without stopping. [Yeliseyev’s description](soyuz-history.md#the-two-hatch-entries) supports the difference in movement. It gives no exact joint positions or rates.

In the [earlier comparison](media/soyuz-transfer-retest.mp4) the first three pairs start 78 s into the first crossing, 104 s into the second crossing and 15 s after touchdown. The last pair compares Apollo 11’s EVA camera seven seconds after the first step with Soyuz 5 at the junction. Sunlight and the new angle make the fixed grips and the sleeve motion easier to see. The lens, environment and motion differ between flights.

- Tested both entries and exits at 1360 × 850, 390 × 844 and 844 × 390. The guide and instruments initially covered a boot and one of the two helmets. The revised camera centres the swing closer to the feet, then widens for the exchange of looks. The close view no longer follows the rotation of the suit through the hatch.
- The [new geometry test](../tests/test-soyuz-hatches.mjs) samples 6,968 crossing poses at 10 Hz across both paths and 1,234 observer poses at 4 Hz. Early trials clipped sleeves through the rotating bar and the second helmet through the raised bar. Rolling the wrists and stowing the rail after the first entry cleared both. The closest sampled helmet and forearm vertices pass 18.1 mm and 12.4 mm from the bar. A separate 100 Hz Historical sweep of 34,804 poses gave 18.10 mm and 12.35 mm respectively. The palm targets stay on the lip and the arm lengths remain fixed. These measurements check internal model consistency.
- Checked the revised playback at 1360 × 850. The new camera initially left the suits inverted at the hatch. Using the hatch normal as the initial vertical and blending towards the rails during the turn keeps the helmet above the feet. On the first landing retest a gap around the hatch leaked sky colour. A continuous inner liner closes the gap. Across 200 samples at 0.1 s intervals the minimum lens clearance to the capsule triangles was 0.113 m. The near plane is 0.04 m.
- Checked the [airliner](../tests/test-soyuz-airliner.mjs) against the reference span, length, wing area, propeller diameter and speed. The original view hid the tail behind telemetry. The revised pass and ground view keep the aircraft clear of telemetry at 1360 × 850.
- The [rescue tests](../tests/test-soyuz-search.mjs) exercise 2,001 camera samples, separate overflight and descent visibility, landing order, foot tracks and rewind. [Canopy tests](../tests/test-soyuz-rescue-chute.mjs) check the vent, 28 line lengths and junctions, independent releases and collapse. The [body motion checks](../tests/test-soyuz-rescuer.mjs) sample all four rigs at 100 Hz. The 113 full-stride contacts agree with the footprint centres within 13 mm. These measure consistency within the reconstruction. No recovered film or drop log establishes the actual landings.
- Inspected the guide at 390 × 844 and 844 × 390. The portrait view initially clipped the wings and an outer canopy. The revised lens keeps the airliner and four parachutes in frame. [Landscape retests](media/soyuz-rescue-framing.jpg) at 49 and 67 seconds after impact show the original views on the left. The right column shows how lifting the framing clears the gimbal. Checked the last approach from the pilot’s eye level and the closing shot of all four men beside Soyuz. The desktop test selects the recovery chapters, rewinds, changes cameras and switches to Planned. Historical has 46 automatic camera selections and 20 manual options. Planned retains 43 selections and 18 options.

| Seconds after impact in the replay | Recovery view |
| ---: | --- |
| 14–34 | Hatch and pilot’s exit |
| 34–45 | Footprints and capsule wall |
| 45–55 | Passenger aircraft from above the wing |
| 55–65 | Overhead pass and position report from ground level |
| 65–71 | After the time cut, four open canopies from below |
| 71–80 | Follow the first rescuer down |
| 80–90 | Landing, harness release and canopy collapse |
| 90–98 | Approach across the snow |
| 98–109 | First contact from the pilot’s position |
| 109–114 | Pull back to the team and the tracks behind them |

## Remaining evidence

The main historical gap is the lack of a measured ascent series for this launch. An as-flown pad survey, consistent height datum for the Soviet orbit tables and independent recovery coordinates would also resolve conflicting comparisons. The airliner type, rescue equipment, drop pattern and timing of first contact remain unconfirmed. Accounts differ on the number of early corrections, precise cause of late separation and motor failure. The replay distinguishes observations from estimates. Planned cannot be verified against a flight that never happened.

The visual comparison covers equivalent tasks from the pad to recovery, including close-ups, camera changes and contact. It samples long coasts and mobile layouts. The archived photographs cannot establish every building, surface finish, snow pattern or fitting in January 1969. The [launch](soyuz-launch.md), [spacecraft](soyuz-spacecraft.md) and [terrain](soyuz-terrain.md) notes identify the substitutions.
