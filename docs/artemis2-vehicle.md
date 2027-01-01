# Artemis II hardware and recovery

[Mission guide](missions.md#artemis-ii) · [Replay audit](artemis2.md) · [Trajectory](artemis2-orbit.md) · [Broadcast](artemis2-tv.md) · [Geometry tests](../tests/test-artemis2-vehicle.mjs)

## Block 1 and Launch Complex 39B

The crewed flight uses [the shared SLS geometry](artemis-vehicle.md#dimensions-and-interfaces). NASA’s [Artemis II SLS reference guide, p. 21](https://www.nasa.gov/wp-content/uploads/2026/01/sls-5558-artemis-ii-sls-reference-guide-final-review-508-012026.pdf#page=21) describes the changes since the first flight. The [Artemis II Reference Guide](https://www.nasa.gov/wp-content/uploads/2026/01/a2-reference-guide-012825.pdf) gives the Block 1 dimensions under “SLS and Related Updates for Artemis II”, “Core Stage”, “Solid Rocket Boosters”, “Interim Cryogenic Propulsion Stage” and the Orion specifications. Differences below are model minus nominal using 0.3048 m per foot. The numerical precision of this comparison exceeds that of NASA’s rounded specifications.

| Item | Reference | Model (m) | Difference (m) |
| --- | ---: | ---: | ---: |
| Stack height | 322 ft | 98.150 | +0.0044 |
| Core height through engine exits | 212 ft | 64.600 | −0.0176 |
| Core barrel diameter | 27.6 ft | 8.400 | −0.0125 |
| Booster height | 177 ft | 53.950 | +0.0004 |
| Solid motor diameter | 12 ft | 3.660 | +0.0024 |
| ICPS with nozzle extended | 45 ft | 13.700 | −0.0160 |
| Launch abort system | 50 ft | 15.240 | 0 |
| Orion heat shield diameter | 16.5 ft | 5.030 | +0.0008 |
| Solar wings across opposing tips | 62 ft | 18.944 | +0.0464 |

The [site survey, civil works and data credits](artemis-pad.md) apply to the fixed launcher. Its axis is at 28.627161° N, 80.620850° W, 30.16 m above the rendering sphere at the nozzle plane. The same six mounts, eight booster supports, north-facing deflector and nine moving umbilical or restraint assemblies serve both flights. The 2023 USDA aerial and 2007–08 USGS elevations predate this flight. No April 2026 survey was available for comparison. The [crewed configuration](../src/spacecraft/artemis-pad.js) uses evening sunlight, disables the night floodlights and adds four emergency baskets at the 274 ft level. The crew access arm is already parked when the replay begins at T−60 s.

[NASA’s four-basket test](https://www.nasa.gov/missions/artemis/artemis-2/artemis-emergency-egress-system-emphasizes-crew-safety/) shows a blue landing area and overhead cables. Its 2024 diagram gives 1,335 ft. The 2026 reference guide, p. 25, says about 1,700 ft of wire. The model uses the shorter dimension for the run to the west perimeter, consistent with the paved area on the aerial. Integrating the outer cable’s approximate parabolic profile over 388 horizontal metres gives about 407.1 m (1,336 ft). The departure platform, cable sag, landing location and basket details are estimates.

The [crewed abort system](https://www.nasa.gov/reference/launch-abort-system/) can pull the crew clear. Only the jettison motor fires in this replay. Each booster carries a reconstruction of [the December 2025 anniversary markings](https://www.nasa.gov/image-article/nasas-moon-rocket-celebrates-250-years-of-american-innovation/). Staging retains the [joint geometry and estimated release forces](artemis-vehicle.md#inspection-and-retest) of the shared model. The [flight clock](../src/spacecraft/artemis2-events.mjs) supplies the earlier booster release, nozzle extension, wing opening and both ICPS insertion burns. Four articulated wings each carry three panels and a tip camera. The −X wing holds an aft-facing camera clear of the panels for the upper-stage burns and release, then rolls towards the Sun. The +X wing looks towards the capsule. These roll profiles are reconstructed.

## Manual approaches and secondary payloads

NASA’s [test design](https://www.nasa.gov/humans-in-space/key-test-drive-of-orion-on-nasas-artemis-ii-to-aid-future-missions/) describes automatic spring separation and a backflip before two approaches. The [flight-day report](https://www.nasa.gov/blogs/missions/2026/04/01/artemis-ii-flight-update-proximity-operations-complete-perigee-raise-burn-up-next/) confirms the manoeuvres and shows the pilot’s view. [Independent reporting](https://www.astronomy.com/space-exploration/artemis-orion-spacecraft-passes-docking-demo-with-flying-colors/) describes both targets. The [ICPS model](../src/spacecraft/artemis2-adapter.js) has a two-foot cross on the diaphragm and a second one on the side. Their positions and the white field around each cross are approximate.

The [relative motion](../src/spacecraft/artemis2-proximity.mjs) is separate from Orion’s Earth-centred trajectory. It integrates a 0.47 s spring impulse to 1.04 m/s and an equal braking impulse. Orion’s half-turn is cancelled on the detached stage, keeping it steady in the pre-turn frame. The stage then turns through 90° between approaches. The docking lens stays fixed to Orion, exposing small simulated manual alignment errors. The forward-facing jets represent braking and automatic retreat. Exact valve histories, camera calibration, pilot inputs and independent upper-stage tracking are unavailable.

| Test point | Intended clearance | Reconstructed lens to target centre | Interpretation |
| --- | ---: | ---: | --- |
| Manual handover | 300 ft (91.440 m) | 93.030 m | Axial target recessed 1.59 m below adapter lip |
| First hold | 30 ft (9.144 m) | 10.734 m | Same recess |
| Second hold | 30 ft (9.144 m) | 9.144 m | Target on stage side |

These are checks against the design distances. The agreement does not measure how closely the actual crew held station. The replay integrates the two subsequent Orion impulses of about 1.8 and 15.36 m/s in a simplified relative frame. [Jonathan’s Space Report 855, Artemis II](https://planet4589.org/space/jsr/jj) places the disposal burn near 03:35 UTC on 2 April and four satellite releases near 04:04. [NASA’s CubeSat account](https://ntrs.nasa.gov/citations/20260007142) gives about 5½ hours after launch. The model assumes a 2 s disposal burn with a 4 m/s relative velocity change. The ICPS camera follows the stage while telemetry continues to describe Orion. The estimated 35 km separation at deployment is appropriate only for the local view.

Four 12U spacecraft leave separate rails in the adapter. ATENEA, Space Weather CubeSat-1, TACHELES and K-RadCube use simplified stowed bodies. The sequence, 2.3 s cadence, 0.83–0.98 m/s exit speeds and tip-off rates are illustrative. The early motion stays axial through the 1.84 m aperture. Later independent satellite orbits and the spent stage’s Pacific re-entry are outside the camera sequence.

## Integrity and the Pacific return

- [NASA’s avionics description](https://www.nasa.gov/reference/avionics-and-software/) specifies four phased arrays on the capsule and two on the service module. The antenna close-ups show the radio path. Ground communication trouble does not imply damage to these panels.
- A [reconstructed cutaway](../src/spacecraft/artemis2-cabin.js) appears only for the Guided waste-system checkout stop. The cylinder and hose follow the [Artemis II installation photograph, slide 4](https://ntrs.nasa.gov/api/citations/20230009011/downloads/FINAL%20Advancements%20in%20Logistics%20Reduction%20for%20Exploraiton%20Missions%20presentation.pdf#page=4). The amber light illustrates the [crew report](https://www.nasa.gov/blogs/missions/2026/04/01/artemis-ii-flight-update-apogee-raise-burn-complete-crew-looks-ahead-to-proximity-operations/). The later restriction stop shows the exterior vent. Outlet position, internal layout and the cutaway’s location are estimates. The capsule stays sealed in flight.
- The service module carries one main engine, eight auxiliaries and 24 smaller jets. Four of the capsule’s 12 outlets represent the [18 s crew module manoeuvre](https://www.nasa.gov/blogs/missions/2026/04/10/artemis-ii-flight-day-10-crew-sets-for-final-burn-splashdown/). The [shorter entry](https://www.nasa.gov/missions/artemis/artemis-2/rigorous-analysis-confirms-nasas-artemis-ii-heat-shield-performance/) uses nine illustrative spots of char loss, matching the count found on the 186-block shield. The replay reveals them at restored contact. Their timing and location remain unknown.
- [Plasma brightness](../src/spacecraft/artemis-shield.js) follows the square root of model air density in kg/m³ times Earth-relative speed in km/s cubed. Sampling at 0.1 s yielded one luminous interval from 30.0 to 407.5 s after entry, peaking at 85.2 s. Raising the display maximum from 14.8 to 15.05 removed 10.6 s of saturation. These values describe the reconstructed image, not measured heat flux.
- [NASA’s press kit](https://www.nasa.gov/artemis-ii-press-kit/) and the [flight-day footage](artemis2-tv.md#source-clocks) inform deployment. The capsule uses the [shared CPAS geometry](artemis-vehicle.md) for cover, drogue, pilot and main parachutes. Droplets start after first contact, followed by release of the main risers and inflation of the five orange uprighting bags. Riser timing, canopy drift and bag inflation are estimates. The replay ends 45 s afloat before diver-assisted recovery.

## Checks and limitations

The Apollo 11 comparison uses the [same measurements](artemis-vehicle.md#dimensions-and-interfaces) for shared parts. The explicit Apollo heat shield mesh differs from the nominal base diameter by −31.6 mm, compared with +0.8 mm for Orion. The S-IVB group shifts 90 m at release in the Apollo replay. The ICPS inherits Orion’s pose, with zero relative displacement at release and 1.11 µm after 1 ms. Apollo shows five of nine parachute deployments. Orion shows eleven of eleven. These checks concern particular assemblies. They do not establish an independent flight-wide accuracy result.

An isolated Chromium and Metal inspection at 800 × 500 covered 18 views including the wing, both targets, three equipment views used at four Guided stops, satellite release, crew module manoeuvre, mains and flotation. The first inspection prompted a darker lining around the axial target and a correction to the texture seam around the waste port.

The first production capture left both crosses and the satellites hard to see. The fill light followed Orion even when the camera looked away from it towards the ICPS. Those views now light the stage from the camera direction and use brighter satellite rails. The [paired production clips](media/artemis2-hardware.mp4) compare 96 matched frames at 12 fps in Chromium with Metal. Each 1280 × 800 view is scaled to 640 × 400 below its time label. Frame times cover 2.5 s for each hold and 3 s of satellite deployment.

| Region in each source frame | Mean luma before | Mean luma after |
| --- | ---: | ---: |
| Axial cross, central 50 × 50 px across 30 frames | 30.4 | 175.7 |
| Side cross, central 50 × 50 px across 30 frames | 28.5 | 169.2 |
| Leading satellite, 12 × 16 px at (316, 214) at T+05:28:54.00 | 27.6 | 68.3 |

These are display values from 0 to 255. FFmpeg decoded the labelled JPEGs to grayscale before cropping. The satellite coordinates include the 44 px label. A fourth satellite becomes visible at the adapter rim near the end of the clip.

The [vehicle tests](../tests/test-artemis2-vehicle.mjs) check the moving lens position, unblocked central rays, antenna count, cutaway reset, actuator timing, each separation from either side of its timestamp, rewind, target ranges and the four satellite envelopes at 50 ms intervals. They also check the crewed entry light curve and parachute counts. Run `node tests/test-artemis2-vehicle.mjs` alongside `node tests/test-artemis-vehicle.mjs` and `node tests/test-artemis-pad.mjs` for shared geometry. Small fittings and continuous contact between sampled instants remain unverified.
