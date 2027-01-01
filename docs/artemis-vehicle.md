# Artemis I hardware

[Mission guide](missions.md#artemis-i) · [Vehicle model](../src/spacecraft/artemis-vehicle.js) · [Paired flight views](media/artemis-motion.mp4) · [Two-sided release inspection](media/artemis-joints.mp4) · [Geometry and motion checks](../tests/test-artemis-vehicle.mjs)

## Dimensions and interfaces

The baseline is the uncrewed **Block 1** stack on 16 November 2022. See the [Artemis I Reference Guide](https://www.nasa.gov/wp-content/uploads/2023/05/artemis-i-reference-guide-inter.pdf#page=28), printed pp. 8–15, 22–23, 30–37, 55–56 and 58–59. The table compares nominal dimensions with the model. Differences are model minus reference, in metres, with 1 ft = 0.3048 m. Rounding in NASA’s summary tables is much larger than some of the differences. These are checks of the reconstruction against its inputs, without an independent survey of the flown vehicle.

| Feature | Published | Model (m) | Difference (m) |
| --- | ---: | ---: | ---: |
| Overall height | 322 ft | 98.150 | +0.0044 |
| Core, engine exits to forward skirt | 212 ft | 64.600 | −0.0176 |
| Core barrel diameter | 27.6 ft | 8.400 | −0.0125 |
| Solid booster height | 177 ft | 53.950 | +0.0004 |
| Solid motor case diameter | 12 ft | 3.660 | +0.0024 |
| Launch vehicle stage adapter height | 27.5 ft | 8.380 | −0.0020 |
| ICPS, nozzle extended to adapter joint | 45 ft | 13.700 | −0.0160 |
| Orion stage adapter height | 5 ft | 1.520 | −0.0040 |
| Launch abort system including ogive | 50 ft | 15.240 | 0 |
| Crew module base diameter | 16.5 ft | 5.030 | +0.0008 |
| Solar array span, deployed | 19 m | 18.944 | −0.056 |

The guide gives both 322 ft and 98.3 m for SLS. The table uses the foot value consistently for the launcher. The solar span uses ESA’s [19 m estimate](https://blogs.esa.int/orion/2022/05/05/european-service-modules-gemaakt-in-nederland/) alongside NASA’s rounded 62 ft. The core’s thermal contraction during tanking, cited on printed p. 22, is outside the replay.

For comparison, the [Apollo 11 press kit](https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_PressKit.pdf#page=90) gives a 12 ft 10 in command module base. The [explicit Apollo shield disc](../src/spacecraft/apollo-models.js) measures 3.880 m, or −31.6 mm relative to that nominal diameter. Orion’s curved shield measures 5.030 m, or +0.8 mm. This comparison isolates the two heat shield meshes. It excludes other parts of the imported Apollo capsule. It cannot establish overall superiority. Two more comparisons use the same criteria for both flights.

| Check | Apollo 11 replay | Artemis I replay |
| --- | --- | --- |
| Upper-stage position at spacecraft separation | The [Saturn S-IVB group](../src/spacecraft/apollo-models.js) steps from 0 to −90 m along the local axis at separation. | The ICPS starts with **0 m** displacement. A spring impulse builds relative speed continuously. The 1 ms sample is 1.11 µm aft. |
| Distinct parachute functions represented | [Apollo used nine canopies](https://www.nasa.gov/history/throwback-to-apollo-parachute-testing/). The model shows the two drogues and three mains, representing 5 of 9 deployments with three rescaled objects. The cover chute and three pilots are missing. | 11 of 11 deployments. Separate cover, drogue, pilot and main groups preserve the overlap as one set extracts the next. |

No camera cut is required to conceal a stage position jump on Artemis I. The [paired views](media/artemis-motion.mp4) show the differences in nozzle detail, release framing, entry lighting and the line attachments at impact. These counts and continuity checks concern the animated assemblies. They cannot verify forces or the attitude of a discarded stage from flight imagery.

The Y origin is the booster exit plane. The two booster axes are at Z = ±6.4 m. Each aft skirt seats at Y = 1.524 m on four supports. The four RS-25 bells share the exit plane at X and Z = ±1.63 m. The two external oxygen ducts, ribbed intertank, camera targets, nozzle supports, feed lines and markings are approximations based on the guide and NASA’s [imagery targets](https://www.nasa.gov/missions/artemis/markings-on-sls-provide-a-different-view-of-the-artemis-i-launch/) and [vehicle markings](https://www.nasa.gov/missions/artemis/orion/artemis-i-rocket-and-spacecraft-receive-worm-welcome/). The model uses procedural geometry, textures and lettering. Individual pipe bends, internal components, station offsets and decal placement remain estimates.

## What moves

- Each booster has five segments, one primary nozzle and eight separation outlets. The short separation impulse produces a lateral speed of about 6.7 m/s per case. The moving core accelerates away from them. The three [jettison fairings](https://www.nasa.gov/missions/orion-is-fairing-well-and-moving-ahead-toward-artemis-i/) move radially before tilting. Two spring seats per panel represent the [six-spring jettison system](https://www.nasa.gov/missions/artemis/orion/nasas-orion-program-first-fairing-separation-test-provides-data-to-validate-design/). Individual pyrotechnic firing times are unavailable. On the [abort tower](https://www.nasa.gov/reference/launch-abort-system/) only the jettison motor fires. It initially pulls the cover axially before tipping it away.
- The conical adapter leaves with the core at Y = 72.98 m. The [ICPS](https://www.nasa.gov/wp-content/uploads/2021/11/icps_fact_sheet_11172021.pdf) retains its single RL10B-2. The model extends three nested nozzle sections after separation. A [pyrotechnic release and springs](https://www.nasa.gov/image-article/nasa-begins-installing-orion-adapter-first-artemis-moon-flight/) separate Orion from the adapter after translunar injection. The [ten dispenser positions](https://www.nasa.gov/reference/sls-space-launch-system-orion-stage-adapter/) remain on the upper stage when Orion departs. Dispenser layout, nozzle travel and separation velocities are estimates. Short relative motions are integrated from the release time using impulse ramps and differential acceleration. After the visible separation intervals the discarded stages and covers leave the scene. Their later trajectories and independent CubeSat flights are outside the model.
- The [European Service Module](https://www.nasa.gov/reference/european-service-module/) carries a main engine, eight auxiliaries and 24 small thrusters in [six pods of four](https://blogs.esa.int/orion/2022/11/21/how-to-fly-orion-propulsion/). Pod clocking and nozzle directions are estimates. Four outlets represent axial translation for the recorded RCS burns. Individual attitude pulses are unknown. Each of the [four folding wings](https://www.esa.int/ESA_Multimedia/Images/2020/09/Folding_the_wings_of_Orion_for_the_last_time) has a pivoting arm, three hinged panels, a tip camera and two drive axes. The 12 panel faces carry 15,000 simulated cells. The [ESM technical paper, p. 4](https://ntrs.nasa.gov/api/citations/20180007196/downloads/20180007196.pdf#page=4) gives −35° to +25° on the inner axis and 360° on the outer. The replay uses +25° for main burns. Alternating hinge offsets let the bays fold face to face. After opening, the +X camera wing rolls to face the tail with its camera on the capsule side. The other three trim toward the Sun within the tail hemisphere. Wing phasing, the photography hold, Sun tracking limits and burn angles are reconstructed. The exterior power access panel identifies a subsystem whose internal limiter location is unknown.
- The [186 Avcoat blocks](https://www.nasa.gov/blogs/artemis/2022/12/07/artemis-i-flight-day-22-orion-continues-on-its-journey-back-to-earth/) are arranged in approximate rings. A volumetric shock follows the shield curvature on both passes. Display intensity uses the [Sutton–Graves relation, eq. 8](https://ntrs.nasa.gov/api/citations/20140010735/downloads/20140010735.pdf#page=56) for a fixed radius. It follows the square root of the [model air density](../src/spacecraft/earth-flight.js) times the cube of Earth-fixed speed. The curve peaks at 89.8 and 666.6 s after entry at 0.1 s sampling. The second peak reaches 34% of the first before display compression. The low-light threshold and gamma suppress glare during the skip. This is a relative brightness estimate. The recorded load peaks at 102.475 and 713.425 s are different quantities. The [NASA Inspector General’s report](https://oig.nasa.gov/wp-content/uploads/2024/05/ig-24-011.pdf#page=15), pp. 9–11, figures 3–4, shows missing char and erosion on three of four bolts. Scars appear between pulses following [NASA’s investigation](https://www.nasa.gov/missions/artemis/nasa-identifies-cause-of-artemis-i-orion-heat-shield-char-loss/). Their locations, the moment of damage and the depiction of bolt recession are illustrative.
- All 11 parachutes appear. Three pull off the forward bay cover, two drogues stabilise the capsule and three pilots extract three mains. [CPAS test geometry](https://ntrs.nasa.gov/api/citations/20170004357/downloads/20170004357.pdf#page=3), table 1, supplies gore counts, trailing distances and reefing ratios. The 116 ft main fabric diameter projects to an estimated 81.2 ft across the open canopy. Model inlet diameters pass through 9.87 and 19.52 ft before fully opening. The CPAS table gives a 9.85 ft pilot, rounded to 10 ft in the reference guide. The model uses the table’s projected 6.9 ft. The [crew module description](https://www.nasa.gov/reference/crew-module/) gives mortar exit speeds of 100 ft/s for drogues and 112 ft/s for pilots. Pilot bridles follow the main bags until line stretch. The [recovery team](https://www.nasa.gov/podcasts/houston-we-have-a-podcast/orion-parachutes/) describes a delay of several seconds before the main risers are cut. The replay uses 2.4 s after contact. Inflation delays, sway, released-line drift and the timing of the five helium bags are estimates. The upright landing and all five deployments follow [NASA’s flight account](https://ntrs.nasa.gov/api/citations/20230012789/downloads/IAC%202023Artemis%20I%20paper-FINALSTRIVES.pdf#page=7), p. 7.

## Hardware checks and limits

An isolated 1280 × 800 browser review covered the engine deck, stack, releases, array motion, thrust, close-ups, heating, descent and flotation. It exposed a gap above the upper stage and angular artefacts across the bolt view. The retest showed a connected spacecraft adapter and a continuous glow after clipping plasma rays at the curved shield. Subsequent dimensional checks corrected the nozzle positions, abort skirt joint and the stowed array arm. These checks supplement the integrated replay review.

### Inspection and retest

The [50.15-second inspection clip](media/artemis-joints.mp4) records the Three.js assemblies from opposing angles in an isolated scene. Each view is 640 × 400, sampled every 50 ms at 1×. The label gives time relative to the event. Nozzle extension runs at 6×, the 12-minute array sequence at 180× and main inflation at 5×. The inspection uses lights aimed from each viewing side, a nearly tail-on Sun for the wings and a plain background. The integrated [flight comparison](media/artemis-motion.mp4) shows the replay cameras and ocean.

In the [main riser retest](media/artemis-risers-retest.mp4), the first version shortened all three suspension systems toward the same point. By 6.7 s after splash the canopies passed through one another. The corrected model moves the cut ends apart. Both runs use the same camera and time since splash. The regression checks centre spacing against the sum of projected radii at 0.1 s intervals through splash +8 s.

| Release or deployment | What the retest checks |
| --- | --- |
| Boosters | Three aft joints and a forward fitting per side meet core stubs on Z = ±4.300 m. At 1 s the nearest inboard vertices are 2.623 and 2.667 m clear of those planes. |
| Fairings and tower | The rib and spring seat envelope clears the folded wings. Panel lips move outside the adapter before tipping. The ogive lifts above the cover before traversing sideways. |
| Core and RL10 | Removed a 10 mm overlap at the adapter. Mating faces now meet at Y = 72.98 m. The inner truss clears the throat and the nozzle extends after exit. |
| Wings | Moving the camera housing outside the stack and offsetting the hinges leaves at least 6 mm between the sampled folded faces. The outer radius is 2.459 m against a 2.493 m spring seat. Rays from the moving lens reach the capsule at coast and burn attitudes. |
| Orion and ICPS | Both rims meet at Y = 79.79 m. The service module engine passes through the aperture. Dispensers stay behind. |
| Crew module | The four recessed seats touch the matching shield bolt heads. Their separation exposes the silver adapter floor and the Avcoat face. |
| Forward bay and recovery | The cover leaves its Y = 86.45 m seat. Drogues drift before pilots extract the mains. The line roots stay on the crown through water contact and cut. Released canopies retain separate paths. |

The [booster separation analysis, pp. 4–7](https://ntrs.nasa.gov/api/citations/20230017676/downloads/2024scitech_boosterSep_pfac_v5.pdf#page=4) considers local fitting clearance separately from the overall envelope. The replay checks simplified contact planes and swept geometry. It does not reproduce NASA’s full interference analysis.

Run `node tests/test-artemis-vehicle.mjs` to repeat the checks. The table gives displacement from attachment and speed **one second after release** in metres and metres per second. These are regression values for reconstructed motion. Positive radial values point outwards on each side. Positive axial values point toward the nose.

| Part | Axis | Displacement (m) | Speed (m/s) |
| --- | --- | ---: | ---: |
| Two boosters | Radial | 4.255 and 4.299 | 6.70 and 6.77 |
| First fairing panel | Radial | 5.307 | 5.80 |
| Tower | Axial | 16.250 | 32.50 |
| Core | Axial | −1.793 | −2.20 |
| ICPS | Axial | −0.796 | −1.04 |
| European Service Module | Axial | −1.132 | −1.38 |
| Bay cover | Axial | 12.000 | 15.00 |

Immediately before and at each rigid release, the relative transforms agree. Halving the first time step from 1 ms to 0.5 ms reduces the largest matrix change by a factor of four, consistent with inheriting position, velocity, attitude and angular rate. Rewinding from the end reproduces the same transforms. Differences at ±1 ms around the one-second mark verify the speeds above. The release model applies short relative accelerations and rotations in the moving stack frame. It omits long-term free-flight dynamics. Continuous clearance of every small fitting and measured time histories of the release forces remain unverified.

### Folded solar arrays in “Uncovering Orion”

The [before and after clip](media/artemis-wings-retest.mp4) shows the **Orion · ascent** camera pulling back as the fairings leave. At T+189.8 s, moving grey streaks broke through the dark back of the folded +X wing. They persisted with the shadow map and surface grain disabled. A test changing only the near plane removed them. The visible side at that point is the backsheet. The textured solar cells face inwards.

The camera previously used the 4 cm onboard default. At the wing’s 36.53 m optical depth, one 24-bit depth step was about 1.99 mm. A metal plate lay just 2.97 mm behind the backsheet. The exterior view now supplies a 50 m stack radius to [the shared depth calculation](../src/camera/mission-depth.js). With controls hidden the near plane is 4.507 m and the depth step is 0.018 mm. The nearest sampled fairing or tower vertex within the vertical field remained 31.61 m from the lens along the viewing axis. The [wing geometry](../src/spacecraft/artemis-orion.js) now has one outward-facing cell sheet and recessed backsheet bays between raised stiffeners. The metal plate behind the sheets is gone. Tests cast rays at both sides of all 12 panels while stowed, unfolding and deployed.

The paired crops use Guided Auto in Chromium with Metal, high graphics, a 1600 × 1000 viewport and controls hidden. The first 10 s show T+188.95 to +198.90 at 20 frames/s, enlarged threefold without smoothing. From T+189.80 through +197.95, the root mean square change between adjacent frames fell from 11.53 to 0.17 on a 0–255 scale. The maximum fell from 44.25 to 1.50. The comparison tracked a 21 × 9 grid in each of four dark bays, sampled the nearest pixel and used (R + 2G + B) / 4. This tests the moving streaks on those surfaces. It excludes the intentionally bright ribs and the moving fairings.

The final still isolates a separate framing change at 1280 × 800. After the depth fix the engine readout still obscured the left folded wing. The revised side-docked Guided framing clears that readout. The comparison keeps the depth fix active in both halves of the still.
