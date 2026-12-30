# Soyuz 5 · spacecraft, transfer and return

The scene uses metres, with the middle of the 2.16 m descent module as the origin. The longitudinal axis points from the heat shield towards the crew hatch and docking socket. Times in the [event list](../src/spacecraft/soyuz-events.mjs) are elapsed SI seconds from launch. See the [flight reconstruction](soyuz-history.md) for epochs, orbit fitting and the two return windows.

## Which spacecraft is which

[The Gagarin Cosmonaut Training Centre’s 7K-OK description and numbered drawing](https://www.gctc.ru/main.php?id=299) distinguish the even-numbered active ships from the odd-numbered passive targets. [RussianSpaceWeb’s 7K-OK specification and flight tables](https://www.russianspaceweb.com/soyuz-7k-ok.html) identify No. 12 as Soyuz 4 and No. 13 as Soyuz 5. The camera follows No. 13. Shatalov approaches in No. 12 with a projecting probe. No. 13 has a conical catcher with a closed end.

| Feature | Published value | Replay geometry and limits |
| --- | --- | --- |
| Overall length | Training centre 6.98 m hull. RussianSpaceWeb 7.54–7.60 m | 7.54 m from aft mounting ring to docking face, about 7.65 m with the protruding nozzle. The sources do not resolve all endpoint conventions. |
| Maximum diameter | 2.72 m | 2.72 m across the flared skirt. External fittings extend farther. |
| Descent module (SA) | 2.16 m long, 2.20 m diameter | 2.16 m between the broad shield and hatch crown. The bell-shaped shell reaches 2.20 m across, excluding fittings. |
| Orbital module (BO) | Two 2.20 m hemispheres with a 0.30 m cylinder, 0.64 m side opening | Both shells are cut back at their mounting faces. The cylindrical band and adjacent curved walls have a circular opening of radius 0.32 m. |
| Instrument and propulsion module (PAO) | Two solar wings, 8.37 m span. Training centre gives a family range of 8–11 m | 8.370 m tip to tip including the aerial mounts. Panels fold in four sections on each side. The outer section includes a long whip. |
| Propulsion | KTDU-35, 14 DPO and 8 DO jets, six SA control jets, four DMP landing motors | One main SKD bell and a pair of smaller backup DKD bells. The six SA jets and the two PAO jet groups are external details. SKD and DMP firings use the same power curves as the indicators. |

The [NASA history *Challenge to Apollo*, part 1, printed pp. 465–473](https://www.nasa.gov/wp-content/uploads/static/history/SP-4408pt1.pdf#page=483) describes the folds, power system and parachute development. [The assembly photograph, Soviet docking diagram, approach and departure frames collected by Andrew LePage](https://www.drewexmachina.com/2019/01/17/soyuz-4-5-the-first-crew-exchange-in-space/) inform the green glass-cloth insulation, radiator, rail and antenna positions. Individual brackets, seams, folds, hinge axes, port depths, cabin furnishings and deployment rates are estimates. The artwork and textures are procedural.

## Comparison with Columbia

The [spacecraft test](../tests/test-soyuz-spacecraft.mjs) compares one ship in independent flight, then each **closed entry capsule with its heat shield**. It uses the Columbia parts of `ApolloSoyuz.glb` with the same 0.935 scale, rotation, translation, heat-shield disk and material selection as [Apollo 11’s renderer](../src/spacecraft/apollo-models.js). Soyuz 5 is sampled six seconds after array deployment starts. Both measurements use transformed vertices in the ship’s own frame. The launcher, docking partner, crew outside the ship, plumes and parachutes are excluded.

| Measurement | Apollo 11 · Columbia | Soyuz 5 · No. 13 |
| --- | ---: | ---: |
| Capsule shell diameter, nominal → replay | 3.9116 → 4.7906 m (+22.47%) | 2.20 → 2.2000 m |
| Capsule axial height, nominal → replay | 3.4798 → 3.2983 m (−5.22%) | 2.16 → 2.1600 m |
| Independent spacecraft, triangles / material instances | 14,130 / 6 | 132,648 / 16 |
| Entry capsule, triangles / material instances | 1,168 / 2 | 46,884 / 13 |
| Capsule material instances visible from six directions | 2 | 12 |
| Foreground samples with a colour map | 28,832 of 30,740 (93.79%) | 48,764 of 51,032 (95.56%) |
| Foreground samples with a bump or normal map | 93.79% | 95.56% |

The [Apollo 11 press kit, command module structure](https://science.nasa.gov/wp-content/uploads/2023/09/Apollo_11.pdf#page=90) gives a 154 in base diameter and 137 in height. The test measures the main shell ring at local heights −2.7965 m for Columbia and −0.752 m for Soyuz. Using the added 3.88 m Apollo disk by itself would miss the wider cone. Height spans both axial extremes. Soyuz matches the design dimensions used to construct it more closely on both measures. The precision shown describes the digital models. Neither comparison supplies an independent survey of the flown vehicle.

The test projects the isolated capsule onto six 128 × 128 grids along the three local axes, with each shell diameter covering 100 pixels. It takes the nearest surface at each pixel centre and pools the foreground samples. This separates visible finishes from the count of all triangles, including hidden fittings. Columbia includes window detail in its skin texture. Soyuz models the window bevels, bridle eyes, pyrotechnic attachments and hatch as distinct geometry.

At high zoom, the probe had a smooth highlight, several brackets glowed like the hatch seal and parts of the raised seam tubes disappeared into the shell. The revised model uses directional machining marks, separates the dark fasteners from the hot gasket and lays woven tape along the shell profile. This removed 2,112 triangles and increased mapped coverage from 84.05% to 95.56% on the same grids. The remaining samples cover graphite and seals (1,476), enamel (540), glass (216) and copper trim (36).

Material instances may share settings. The test checks map assignments without scoring texture resolution, shading or contrast. In particular it omits procedural shader detail that uses no material map. Geometry counts also reflect differences between the spacecraft. See the [replay audit](soyuz-audit.md) for views under mission lighting.

## Capture, pull-in and release

[*Docking devices for Soyuz-type spacecraft*, pp. 143–145, fig. 1](https://ntrs.nasa.gov/api/citations/19720018727/downloads/19720018727.pdf#page=139) describes two latches on the probe head. A retracting screw draws the rings together, rollers guide alignment and a clutch holds the joint. [*Mir Hardware Heritage*, fig. 1-8](https://sma.nasa.gov/SignificantIncidents/assets/mir-hardware-heritage.pdf#page=24) shows the socket in the passive cone. The model uses this first-generation mechanism. Later Soyuz units had a pressure tunnel with peripheral latches.

The extended tip projects 675 mm beyond the active ring and seats 455 mm inside the passive face. The two catches open behind the socket lip. During the 71 s between first contact and the estimated start of joint flight, the probe slides through its guide by 220 mm. The rings compress the spring pushers and bring the connector faces into contact. At undocking the catches withdraw before the rings separate. The approach assumes coaxial attitude throughout. These dimensions, the split between capture and hard mating, and the travel of the pushers are reconstruction choices.

## Going outside to change ships

The 1969 docking unit had no crew passage. [RussianSpaceWeb’s transfer account, sections “Suiting up” and “Spacewalk”](https://www.russianspaceweb.com/soyuz4-soyuz5-eva.html), describes how Khrunov and then Yeliseyev used the orbital compartments as airlocks. In the historical sequence a line catches around the first suit’s knee-mounted life-support pack. The suit backs up slightly to release the loop. After the cable comes free, Khrunov notices that the suit fan has stopped. In a separate guided pause the camera follows the switch below the helmet. The replay places the interruption 49 seconds after he starts to emerge and the restart about five seconds later. The position follows the account. The toggle design, timing and possible contact with the cable are reconstructed. The film camera drifts away during the second crossing. The planned scenario omits these problems.

The [two Yastreb rigs](../src/spacecraft/soyuz-transfer.js) brace open palms on the rim, push off with a short stagger and let the arms drift forward before gripping the external rail. [The motion calculation](../src/spacecraft/soyuz-eva.mjs) uses acceleration and braking intervals around a constant-speed glide. Inverse kinematics keeps the upper and lower arms at fixed lengths while the shoulders rotate. One safety clip crosses the docking joint at a time. The second suit briefly floats hands free while tethered.

For the [first entry](soyuz-history.md#the-two-hatch-entries), the lead glove follows a pivoting crossbar on Soyuz 4. The wrists rotate around the bar, the knees flex and the boots swing across the opening. The other suit rises partway out of Soyuz 5 to watch. Both pause in the two openings. The observer then retreats, begins the second crossing and glides through Soyuz 4’s hatch without a stop. The 344 mm folding arms, 614 mm span between pivots, 1.18 rad rotation and return to the stowed position are illustrative.

The electrical lead runs from Soyuz 5 to the first suit, then spans both open airlocks. Soyuz 4 feeds the second suit from the opposite end. The lead pays out and gathers at the hatches. The model omits the work inside the locks, including unplugging the cable and freeing the snag by hand. It also omits installation of the film camera and removal of the optical samples. Television covered only part of the operation. Each 240 s traverse, the grip and clip positions, the exact snag location, suit fittings and cable routes are estimates. The motions are prescribed. The model does not calculate joint forces or cable tension.

## Why the hatch gets hot

In [Volynov’s account as reported by Anatoly Zak, “Reentry and landing”](https://www.russianspaceweb.com/soyuz5-landing.html), the orbital section is gone but a solar panel remains visible. The renderer leaves the service section physically attached while the paired modules turn into the flow. The wake follows the air-relative velocity, independent of the craft's orientation. A compressed heating proxy uses the square root of density and the cube of airspeed. The incandescent hatch seal and scorched coating are qualitative. Their appearance is not a temperature measurement.

The capsule tumbles after the late release at about 85 km. Competing accounts mention a backup command and a thermal failure. The visual reconstruction depicts the separation without assigning an explosion as its cause. The truss has ten attachment points alternating between five locks and five spring pushers. This follows [RussianSpaceWeb’s account of the Soyuz instrument module](https://www.russianspaceweb.com/soyuz_pao.html). The exact 1969 truss geometry, tank layout, 58 mm spring travel and individual fittings are inferred from the family design.

Each detached assembly retains the release attitude and rotates about its estimated centre. For the late PAO release, the renderer integrates the difference in drag acceleration along the release axis in half-second steps. It samples density and relative speed from the flight model, with ballistic coefficients of 565 kg/m² for the SA and an estimated 150 kg/m² for the PAO with its arrays. The shield’s drop uses quadratic drag from 8 m/s towards an estimated 25 m/s terminal speed, plus the short release impulse. Initial impulse, spin and aerodynamic properties are approximations. The scene retires the orbital section after 55 s, the PAO after 35 s and the discarded shield after 10 s. It does not predict debris impacts.

## Descent onto snow

The [training centre’s parachute and landing sections](https://www.gctc.ru/main.php?id=299) give a 1,000 m² main, a 570 m² reserve, four landing motors under the shield and 6–8 m/s before final braking. Only the main deploys after extraction. The two small pilot chutes and drogue follow the [Soyuz 4 sequence described by Spacefacts](https://spacefacts.de/mission/english/soyuz-4.htm). The replay approximates their areas, rigging lengths and opening intervals. The main is a vented, scalloped dome with a reference radius of 12.62 m, from the area of a hemisphere. Its fabric colours and seam count are illustrative.

[Volynov’s account, printed p. 43](https://rnbfond.ru/uploads/books/volynov.pdf#page=41) describes the lines repeatedly twisting and unwinding until near the ground. In the replay, the canopy holds its azimuth. The straps and capsule share one angle, initially winding through 1¾ turns as the spin slows from half a turn per second to rest in seven seconds. Subsequent reversals follow a damped oscillation. The estimated 230 s period and 400 s decay time reproduce that sequence qualitatively. The planned return has no twist.

[NASA SP-2010-578, Soyuz table, flight 5](https://ntrs.nasa.gov/api/citations/20110002949/downloads/20110002949.pdf#page=35) and [NASA OCHMO-TB-039, p. 6](https://www.nasa.gov/wp-content/uploads/2023/12/ochmo-tb-039-entry-landing-mishaps.pdf#page=6) describe failed final braking. [Ben Evans’ account](https://www.americaspace.com/2014/01/05/is-my-hair-gray-the-story-of-soyuz-4-and-5-part-2/) specifies one failed motor. SolSim follows NASA and shows no effective braking impulse in the historical scenario. The exact number that ignited is uncertain. Only the planned scenario fires the four motors. Snow spray, rebound, riser release, canopy drift and the post-landing opening of the SA hatch are reconstructions.

## Checks

Run `node tests/test-soyuz-spacecraft.mjs`. The checks measure the rendered 8.37 m span and 2.16 m SA length, intersect the actual hatch with a ray before and after opening, compare both docking faces and verify clearance at the probe tip. Sweeping suit vertices through the 64 cm openings originally caught the elbows and boot heels clipping the airlock. Bringing the arms closer to the body and allowing more room to turn removed those intersections at 49 samples of each axial passage. A separate sweep below checks the entire movement through the rim. For each branch they sample the release frames and initial drift of all three discarded assemblies, compare the heat front against the motion direction, test the canopy at 184 points including 60 s after main deployment and verify contact at the 1 m post-shield ground datum.

The test also samples both crossings on both flight paths at quarter-second intervals, 3,844 poses in all. It checks the helmet tracking point, arm lengths, joint rotation between samples, closed glove positions on the rails, safety clips during free float, cable attachment to the suit and clearance of the electrical lead through the hatch sleeves. The cable initially crossed the shins as the legs swung behind the body. The new route passes to the side, with checks against simplified bounds for the knee pack, shins and boots. Separate checks cover the cable between transfers, the brief inward movement to free the snag and the reach for the switch.

The [hatch sweep](../tests/test-soyuz-hatches.mjs) checks the rounded rim and sleeve, the rendered bar against each helmet and forearm, the grip during the rail rotation, the width of the foot swing and the two different entry profiles. It then checks the second suit at the opposite hatch, including a seek back from its own crossing. See the [before and after video and measured clearances](soyuz-audit.md#spacewalk-and-recovery-retest).

An earlier implementation could tip the canopy below the capsule by editing a local Euler angle after counteracting spin. The corrected version carries the fabric and suspension cords in one local-horizontal frame. Orientation checks in the scene graph pass in both directions of playback. These geometric checks do not validate the estimated times, all possible camera angles or the physical shape of the 1969 canopy.

The earlier probe shortened visibly and the original instrument-module struts crossed the shield. The revised tests verify a constant 730 mm probe length and 33 mm tip clearance to the blind end while the rings close, and check truss vertices against the shield profile at nine release offsets in each scenario. They also check five successive winding directions and repeat the collapsed canopy measurement after a rewind. Each of the 48 line ends falls within 1 mm of a skirt vertex at full inflation, partial collapse and rest. These checks sample selected times. Intersections between samples remain possible.
