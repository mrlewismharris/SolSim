# Soyuz 5 flight reconstruction

[Mission guide](missions.md#soyuz-5) · [Launch vehicle](soyuz-launch.md) · [Spacecraft](soyuz-spacecraft.md) · [Recovery terrain](soyuz-terrain.md) · [Events](../src/spacecraft/soyuz-events.mjs) · [Trajectory](../src/spacecraft/soyuz-orbit.js) · [Numerical checks](../tests/test-soyuz-orbit.mjs)

On **15 January 1969** Boris Volynov, Yevgeny Khrunov and Aleksei Yeliseyev left Site 1 at Baikonur in 7K-OK(P) No. 13. The replay follows **1969-005A, catalogue 3656**, the passive target. Vladimir Shatalov in Soyuz 4, catalogue 3654, flew the approach. Their docking and the transfer of two crew by spacewalk left Volynov alone for a dangerous return on 18 January.

**Historical** follows the recorded outcome. **Planned** asks what would have happened if the launch preparation and transfer had gone smoothly, Volynov had finished manual alignment in time and all the return systems had worked. It omits the instrument fault, tether snag and camera loss. Both versions fly the same path until the first braking opportunity. The entire Planned sequence is graded **Predicted**, including the shared events. It uses a documented return window and a simulated trajectory. Switching versions aligns corresponding milestones, so comparing the two landings changes UTC.

## Reading the clock

Subtract three hours from Moscow time. The replay treats UT reports as UTC, ignoring subsecond Earth rotation and civil time differences. [Spacefacts, launch and landing data](https://spacefacts.de/mission/english/soyuz-5.htm) places liftoff at **07:04:56.8 UTC** and touchdown at **07:59:12 UTC** three days later. The [flight summary in *Мировая пилотируемая космонавтика*, p. 89](https://lk.astronautilus.pl/temp/pfa/MPK-small.pdf#page=89) agrees to the second. The [15 January TASS bulletin](https://www.astronaut.ru/bookcase/books/eks/text/10.htm) puts orbital insertion at 07:14 UTC. That time rounds the end of ascent.

A **Recorded** marker may be a scheduled opportunity, a reported event or a minute-resolution announcement. The replay uses the start of a reported minute. All other historical times and all historical motion are **Reconstructed**. Fractions of a second allow reproducible seeks, including into engine ramps. They do not imply comparable precision in the records. Highlights skips the gaps between chapters. Continuous playback preserves the flight intervals. The recovery sequence compresses the wait between the airliner’s report and the arrival of the rescue team.

### Ascent

The [launch reconstruction](soyuz-launch.md#watch-the-stages-separate) distinguishes commands, thrust decay and physical separation. The flight starts at the table, 45.9203° N, 63.3423° E, heading about 62° east of north. The altitude display zeroes the table and later the landing field, omitting their separate elevations. Cubic Hermite segments interpolate height, distance along the initial heading and lateral displacement on a spherical chart. The final point and velocity come from the orbital solution integrated backwards to Block I cutoff.

| Milestone | Elapsed seconds | Height (km) | Earth-fixed speed (km/s) | Climb above local horizontal |
| --- | ---: | ---: | ---: | ---: |
| Peak dynamic pressure, 48.4 kPa | 60.81 | 10.00 | 0.484 | 58.29° |
| Booster separation | 118 | 50.10 | 1.963 | 29.61° |
| Fairing separation | 161 | 88.49 | 2.289 | 20.78° |
| Core separation | 286 | 166.98 | 4.146 | 7.30° |
| Spacecraft release | 535 | 214.18 | 7.492 | 0.03° |

At release the subpoint is 51.342° N, 87.086° E and inertial speed is 7.789 km/s. [Yeliseyev’s memoir, *Жизнь — капля в море*](https://litresp.ru/chitat/ru/%D0%95/eliseev-aleksej-stanislavovich/zhiznj---kaplya-v-more) recalls an expected 120 s first stage and the shroud coming off about half a minute later. The replay gives 118 s and a further 43 s, differences of −2 and about +13 s. Yeliseyev associates the 535th second with the final engine shutdown command and the onset of weightlessness. [Zak’s account](https://www.russianspaceweb.com/soyuz5-launch.html) associates it with separation. The replay follows Zak, placing cutoff 10 s earlier and release at 07:13:51.8, 8.2 s before the rounded TASS minute. The records do not resolve the coast duration.

The original 239 s curve for Block I matched the insertion state but implied acceleration almost perpendicular to the rocket at core separation. The revised fit holds the booster release and insertion states fixed. It varies the intermediate positions and velocities, with a penalty for abrupt acceleration changes within each stage. Block I now pitches from 74° to 90° from vertical in six intervals of 39–40 s. The fit favours acceleration along the rocket axis and gives the [ideal vacuum thrust and mass estimate](soyuz-launch.md#hot-staging-and-skirt-release) the most weight during separation.

The [orbit test](../tests/test-soyuz-orbit.mjs) differentiates inertial velocity over ±0.04 s, subtracts J₂ gravity and compares the result with the rendered axis and full-thrust acceleration. It samples 478 times from T+286.1 to +524.6 s every 0.5 s, before the shutdown ramp. The worst angle falls from 75.94° to 2.20° and the RMS angle from 27.80° to 1.29°. At T+286.1 s the model gives 9.35 m/s² against an ideal 9.32 m/s². Over the whole burn, the RMS acceleration error falls from 2.17 to 1.61 m/s². The revised path averages 1.46 m/s² below the ideal, with a worst absolute error of 2.51 m/s². This checks consistency with the engine model. The fitted curve still approximates the flight dynamics.

[Shatalov’s flight report, p. 4](https://ntrs.nasa.gov/api/citations/19690007583/downloads/19690007583.pdf#page=5) provides a separate check. He saw the wake from orbit during the climb. Propagating both [Soyuz 4 revolution 14 element sets](https://planet4589.org/space/archive/sven/trackind/Antique/soyuz45.htm) with SGP4 puts Soyuz 4 **below the launch pad’s horizon** by 11.9–12.3° at liftoff. The straight line between Soyuz 4 and the climbing rocket first clears the WGS 84 ellipsoid at T+132.8 or T+139.0 s, between booster and fairing release. The pad itself clears the horizon at T+245 or T+255 s. These geometric limits omit refraction and extinction. The report gives no sighting time.

At T+535 s the two solutions give ranges of 1,394 and 1,467 km. Both satisfy Shatalov’s description of an initial gap exceeding 1,000 km. They exceed [Grahn’s approximate 1,200 km](https://planet4589.org/space/archive/sven/trackind/soyuz45/soyuz45.html) by 194 and 267 km and disagree with Zak’s 10,000 km. A direct radio path was possible in both solutions. These checks use a separate reconstruction of the observer. **Absolute errors in ascent position, speed, pitch and flight-path angle remain unverified** because the cited records lack a measured ascent series.

## The orbital solution

[Grahn’s archive of 1969 element sets](https://planet4589.org/space/archive/sven/trackind/Antique/soyuz45.htm) contains six observations of **03656, 1969-005A**. Use the last six pairs on the page. The first four describe Shatalov’s spacecraft. [The spent stage](https://mail.n2yo.com/satellite/?s=3657) had its own catalogue number, 3657. The earlier reconstruction relied on [a diagram for the approach](https://planet4589.org/space/archive/sven/trackind/soyuz45/Soy45relmocase.gif). It rounded the mean motion and supplied only one epoch for Soyuz 5.

| Revolution | Epoch (UTC, January 1969) | Use |
| --- | --- | --- |
| 4 | 15, 12:48:26.53 | Check before the reported 14:30 correction |
| 7 | 15, 17:15:07.67 | Initial orbital plane, phase, mean motion and eccentricity |
| 24 | 16, 18:25:51.22 | Second eccentricity estimate bracketing the docking |
| 35 | 17, 10:42:29.49 | Check before the last correction |
| 37 | 17, 13:39:56.18 | Check after that correction |
| 38 | 17, 15:08:44.47 | Constrain accumulated drag and phase |

Revolution 7 gives inclination 51.6856°, ascending node 228.6785°, argument of perigee 66.1302°, mean anomaly 294.1547° and 16.19091383 revolutions per day. The eccentricities at revolutions 7 and 24 are 0.0017410 and 0.0027263. The replay uses their mean magnitude, 0.00223365, and preserves the true anomaly at the ascending node to first order by compensating the mean anomaly by −2 Δe sin M. This is a fitted initial state. The archival eccentricities scatter substantially even on consecutive revolutions. They do not support inferring a separate manoeuvre at each change.

SGP4 at the epoch gives position and velocity in TEME. The short-arc integration treats this equator as fixed, with Z north, kilometres and seconds. It includes the first three zonal harmonics of [EGM96](https://earth-info.nga.mil/?action=wgs84&dir=wgs84), J₂, J₃ and J₄. Greenwich mean sidereal time at zero advances by one turn per 86,164.0905 s. The instruments differentiate WGS 84 Earth-fixed positions. Adding the rotation velocity recovers the inertial vector. The display maps geodetic latitude and ellipsoid height to the 6,371 km globe.

Fourth-order Runge–Kutta steps cover up to 20 s in orbit, 1 s during thrust, 4 s after braking and 0.5 s during entry. Shorter steps resolve the thrust ramps. Hermite interpolation preserves position and velocity when seeking. Above 120 km an effective 22 km scale height extends the [US Standard Atmosphere 1976, table 1](https://www.pdas.com/bigtables.html). One effective ballistic coefficient of 222 kg/m² until service module release replaces the earlier 210 and 191.2 kg/m² values. It fits the revolution 38 ascending node to 0.32 s. This simplification leaves thermospheric weather, changes in attitude and the combined stack’s exact drag unresolved.

### Manoeuvres and fit

- **15 January 10:05.** [Zak’s launch account](https://www.russianspaceweb.com/soyuz5-launch.html) places an adjustment about three hours after liftoff. The replay models a three-second, 1.7 m/s impulse here. This is a hypothesis. The early and late accounts may refer to the same firing. Without this impulse, propagating the revised solution backwards gives a first high point near 235 km and a period near 5,329 s. Including it moves both closer to the launch figures.
- **15 January 14:30.** [Grahn’s chronology](https://planet4589.org/space/archive/sven/trackind/soyuz45/soyuz45.html) supplies the approximate time. [Volynov’s report, pp. 6–7](https://ntrs.nasa.gov/api/citations/19690007583/downloads/19690007583.pdf#page=7) mentions the fifth orbit. [Mishin’s figures as reported by Zak](https://www.russianspaceweb.com/soyuz4-soyuz5-rendezvous.html) give 2.4 m/s. The model spreads this prograde impulse over four seconds. The number and timing of the first day’s actual firings are uncertain.
- **16 January 07:17.** Yeliseyev recalled several corrections, the last around twenty minutes before automatic approach. One estimated 1.85 s pulse of 1 m/s represents their combined effect.
- **17 January 11:46.** The [17 January TASS report](https://www.astronaut.ru/bookcase/books/eks/text/10.htm) places Volynov’s manual correction on revolution 36. [*Conquest of Outer Space in the USSR*, p. 91](https://www.scribd.com/document/62866217/Conquest-of-Outer-Space-in-the-USSR-1967-to-1970) agrees. A [Russian transcription of the 18 January *Pravda* report](https://epizodsspace.airbase.ru/bibl/osvoen-kosm-pr-sssr/1968-1970/02.html) has revolution 30 but the same final orbit. The model places a one-second 0.5 m/s burn near apogee on revolution 36. The time, direction and impulse are fitted.

[Mishin’s launch table](https://www.russianspaceweb.com/soyuz5-launch.html) appears to reverse the apsis labels. TASS gives the smaller number as perigee. The reports lack an explicit common height datum. A [Keldysh reconstruction of Vostok 1](https://www.keldysh.ru/papers/2025/prep2025_15.pdf) uses the 6,378.245 km Krasovsky equatorial radius, only 108 m above the WGS 84 equatorial radius. Changing that constant cannot explain a 15 km discrepancy. At Soyuz’s latitude extremes, Earth’s flattening can change the reference surface by about 13 km.

The table keeps the original comparison, geocentric radius minus 6,378.137 km, alongside the minimum and maximum instrument heights above the ellipsoid. The extrema occur at different times. The track window uses the published period. The last column compares that period with successive northbound equator crossings.

| Orbit | Reported low / high (km) | Constant radius, earlier replay → revised (km) | Ellipsoid heights, revised (km) | Reported / simulated period (s) |
| --- | ---: | ---: | ---: | ---: |
| Initial, Mishin | 200.4 / 230 | 204.39 / 231.96 → 200.98 / 229.54 | 210.97 / 242.53 | 5319.6 / 5325.69 |
| First day after adjustments, Mishin | 211.2 / 253.1 | 204.13 / 238.29 → 200.92 / 241.52 | 210.50 / 253.99 | 5335.2 / 5332.68 |
| Docked, TASS 16 January | 209 / 250 | 203.04 / 235.25 → 200.81 / 239.19 | 211.72 / 252.13 | 5331.0 / 5331.34 |
| After solo correction, TASS 17 January | 201 / 229 | 200.83 / 228.46 → 199.31 / 233.15 | 210.59 / 246.23 | 5316.0 / 5326.89 |
| Last full orbit before braking | — | 197.78 / 222.88 → 196.96 / 228.39 | 208.38 / 241.52 | — / 5323.17 |

On the original constant-radius basis, the RMS of the eight height residuals falls from 8.23 to 7.45 km. Post-adjustment and docked apogee errors improve from −14.81 and −14.75 km to −11.58 and −10.81 km. Both intermediate perigee fits and the final pair worsen. Ellipsoid heights fit the first day’s corrected orbit within 1 km and the docked orbit within 3 km, but fit the initial and final orbits poorly. **A common reporting convention remains unverified.** Switching datums selectively would overstate the agreement.

The 51.40° post-burn inclination in Mishin’s table conflicts with the TASS 51°40′ and the 51.6856° tracking elements. A 2.4 m/s impulse at 7.8 km/s can turn the plane by at most about 0.018°. The solution keeps the tracking inclination.

### Checks outside the fit

Run `node tests/test-soyuz-orbit.mjs`. Times below are replay minus reference, positive for a late crossing. Each comparison uses the same direction, parallel and revolution. “Earlier” means the original SolSim reconstruction from one element set, with J₂ gravity and two orbital drag coefficients. The tests preserve its equator crossing times and map statistics.

The primary check uses the reserved revolution 4, 35 and 37 element sets. Find the northbound equator crossing near each epoch, then propagate that set with SGP4 to its next southbound crossing, about 44 minutes later. These are independent epochs from the same catalogue. The southbound references include propagation error. The secondary comparison samples the same 26 timed markers on [Grahn’s 16 January docking map](https://planet4589.org/space/archive/sven/trackind/soyuz45/Soy45dockrev.gif) as before. This map shares tracking inputs with the simulation. The cited records yielded no raw timed latitude series.

| Check | Count | Earlier bias / RMS / worst absolute (s) | Revised bias / RMS / worst absolute (s) |
| --- | ---: | ---: | ---: |
| Equator, northbound | 3 | −16.96 / 24.04 / 30.29 | +1.15 / 5.10 / 7.11 |
| Equator, southbound | 3 | −16.54 / 23.24 / 30.84 | +0.66 / 4.95 / 6.23 |
| Docking map, northbound | 12 | −3.14 / 3.72 / 6.67 | −3.03 / 3.52 / 6.15 |
| Docking map, southbound | 14 | +4.66 / 5.73 / 10.76 | +3.63 / 4.97 / 10.55 |

The largest remaining equator residual is on the initial arc. The revised path crosses 7.11 s late on revolution 4, against 7.08 s late before. The improvement principally comes on 17 January. The 591 × 382 raster graticule spans about 589 × 379 pixels. One pixel represents 0.61° longitude and 0.47° latitude, roughly 9–18 s of travel through the sampled parallels. Map longitude at the specified UTC worsens slightly, from 0.25° to 0.26° northbound and 0.27° to 0.34° southbound at worst. Both remain within a pixel. The opposite timing biases on the map are consistent with small latitude or image registration differences. No timing offset was applied.

Independent cross-checks use [the Kettering Group report, “Voice on shortwaves” and “The mission ends”](https://planet4589.org/space/archive/sven/trackind/soyuz45/soyuz45.html). From [Kettering](https://www.timeanddate.com/worldclock/uk/kettering) on 17 January, computed elevations at the 12:31 voice reception and during the 15:32–37 reception reach +13.4° and +9.7° respectively. A further report at 15:05:50 gives −60.3°, inconsistent with direct line of sight. Shortwave reception alone cannot establish the subpoint. On 18 January the Sun’s centre clears the simulated spherical horizon at about 05:37:54 and 07:06:52. Compared with Grahn’s approximate 05:39 and 07:08, residuals improve from −105 and −110 s to −66 and −68 s. The replay preserves the reported manual orientation window.

### Comparison with Apollo 11

The [Apollo 11 parking orbit](../src/spacecraft/apollo-orbit.js) and [NASA SP-4029, ascent phase](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11a_Summary.htm) allow three checks on ascent and Earth orbit. The [comparison test](../tests/test-soyuz-orbit.mjs) also measures the return.

- Sampled every 0.5 s from insertion to translunar ignition, Apollo’s spherical orbit reaches 32.650° against NASA’s 32.521° inclination, +0.129°. Soyuz’s angular momentum at release gives 51.665°, −0.025° against Mishin’s 51.69° and −0.002° against TASS.
- Apollo’s radii of 6,557.00 and 6,562.08 km differ by −4.33 and −2.03 km from NASA’s 98.9 and 100.4 nautical miles above a radius of 3,443.934 nautical miles. Soyuz’s initial residuals are +0.58 and −0.46 km with the stated datum. The initial heights helped constrain the fit. Apollo reproduces its input period exactly. Soyuz’s first measured nodal interval runs 6.09 s long.
- Take two adjacent 10 ms position differences on the Earth-fixed visual globe, one before and one after the switch from the ascent curve to orbital motion. The magnitude of the change in velocity is 763.78 m/s at Apollo T+709.33 s and 0.166 m/s at Soyuz T+525 s. Matching the final ascent slope to the orbit improves continuity. This test measures the behaviour of the two models.

For entry, [NASA SP-4029, Entry, Splashdown and Recovery](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_18-40_Entry_Splashdown_and_Recovery.htm) gives a measured **6.56 g** for Apollo 11. The [Soyuz 5 flight summary](https://spacefacts.de/mission/english/soyuz-5.htm) gives about **9 g**. The latter is a much coarser reference. We compared the accelerations implied by the *rendered positions* on the same 6,371 km sphere. Sampling every 0.25 s from one second after entry to one second before drogue avoids mixing the parachute phase into the comparison. For each sample we rotate positions ±0.1 s away to the central instant’s inertial frame, take the centred second difference, subtract J₂ gravity and divide the magnitude by 9.80665 m/s².

| Entry | Visible peak | Relative to entry | Replay minus report |
| --- | ---: | ---: | ---: |
| Apollo 11 | 4.13 g | +99.75 s | −2.43 g |
| Soyuz 5 | 8.32 g | +315.50 s | about −0.68 g |

Using ±1 s instead gives 4.13 g and 8.32 g to two decimals. The Soyuz force calculation with WGS 84 positions gives 8.35 g, the value quoted in the guide. Apollo’s model interpolates a small set of waypoints. It reproduces both the [published entry coordinates and splashdown fix](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_18-40_Entry_Splashdown_and_Recovery.htm) exactly at the table’s precision, plus the 929.3 s interval. The Soyuz reconstruction improves agreement with the reported peak but has no equally precise endpoint observations. The comparison cannot establish an advantage in absolute position throughout either ascent or return.

## Rendezvous and crew transfer

The [crew reports translated by NASA, pp. 4–7](https://ntrs.nasa.gov/api/citations/19690007583/downloads/19690007583.pdf#page=5) and [TASS docking bulletin](https://www.astronaut.ru/bookcase/books/eks/text/10.htm) distinguish automatic approach from manual flight inside 100 m. A local range curve takes the ships from about 10 km at 07:37 UTC on 16 January to 1 km at 07:47:55, then to a hold off West Africa at 08:05. The replay follows Shatalov and Grahn at 40 m. Volynov remembered 30 m. The last 40 m take three minutes at an estimated final 0.18 m/s.

The [Russian State Archive of Scientific and Technical Documentation](https://rgantd.ru/news/pamyatnye-daty/pervaya-v-mire-stykovka-kosmicheskikh-korabley-k-55-letiyu-vazhneyshego-sobytiya-v-mirovoy-kosmonavt/) and the [Gagarin Cosmonaut Training Centre journal, p. 124](https://www.gctc.ru/media/files/Periodicheskie_izdaniya/Magazine.10.pdf#page=124) give **4 h 33 min 49 s** of joint flight. Capture at 08:20 to undocking at 12:55 spans 4 h 35 min. We assign the difference to the [interval between capture and a rigid joint](https://www.russianspaceweb.com/soyuz4-soyuz5-rendezvous.html). The last 22 cm of ring travel now take 71 s and locking at 08:21:11 gives the reported duration exactly. That agreement is by construction. Both endpoints are minute reports, so the draw-in time remains an estimate. The second spacecraft has local relative motion during the encounter. Its independent global orbit is outside this reconstruction.

[NASA SP-4507, p. 11](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4507.pdf#page=25) gives a 37-minute spacewalk. The replay uses 10:55–11:32. [Spacefacts](https://spacefacts.de/mission/english/soyuz-5.htm) lists a longer 53-minute interval. The first exit at 10:56 falls over South America, 17.1° S, 69.0° W. The second at 11:27 falls over the USSR, 49.7° N, 49.3° E, within [the 11:20–11:35 television window](https://www.russianspaceweb.com/soyuz4-soyuz5-eva.html). Grahn places both crossings about one orbit earlier. The event times, snag, fan restart and drifting camera are reconstructed around the television coverage. For Soyuz 4’s return on 17 January the replay takes 06:50:47 from the flight summary and Grahn, 133 s earlier than the TASS 06:53.

### The two hatch entries

[Kamanin and Rebrov’s 1969 account](https://www.astronaut.ru/bookcase/books/eks/text/04.htm) describes Khrunov steadying himself against the sides of the opening and looking out when halfway through. [Yeliseyev’s memoir](https://www.kpopov.ru/books/eliseev.htm) describes a headfirst exit, the cable catching on the leg pack, a brief retreat to clear it, a two-handed hold and a sideways traverse with the right side leading. Yeliseyev watched from the first hatch and tended the cable.

At the other end, Yeliseyev describes Khrunov turning a rail, taking hold and swinging his legs into Soyuz 4 in a wide arc. They looked across at each other from the two openings. [Khrunov’s recollection](https://www.astronaut.ru/bookcase/books/vok/text/03.htm) also places him halfway inside while he observed the horizon and spoke to the others. [Zak’s account](https://www.russianspaceweb.com/soyuz4-soyuz5-eva.html) follows the same sequence. The accounts differ on handling the film camera. The Historical replay follows Yeliseyev’s account of the unsecured camera escaping after he left Soyuz 5.

Yeliseyev describes floating through once Khrunov had moved clear. The second suit coasts through with no waist-level stop. Its feet-first orientation, the placement and path of the folding bar, the individual grips and the timing of each motion are estimates. The [model and checks](soyuz-spacecraft.md) describe the limits of this reconstruction.

## The two returns

[Kamanin’s diary, 17–19 January](https://www.astronaut.ru/bookcase/books/kamanin4/text/1969-01.htm) and [Zak’s landing account](https://www.russianspaceweb.com/soyuz5-landing.html) describe the first opportunity at **05:48:49 UTC**. The nine minutes of daylight before ignition gave Volynov too little time for manual alignment. He reported the missed burn about seven minutes later. The replay estimates a partial turn of nine elevenths of a half-turn, based on the available daylight and his estimate of two more minutes. The second attempt ran automatically. Grahn and Christopher Wood heard the signal end at **07:32:41**. The model uses this for the separation attempt, following Grahn’s interpretation. The observation establishes a radio cutoff. Volynov remembered separation starting six seconds after braking ended. The exact mechanical timing remains uncertain.

The replay estimates the second ignition at 07:20:37 by working back 724 s from radio cutoff, using [Soyuz 4’s braking-to-separation interval](https://www.russianspaceweb.com/soyuz4-landing.html). Both versions use an estimated 188 s burn from the generic sequence in Spacefacts. Integrated impulses of 87.09 m/s historical and 91.035 m/s planned are fitted to the return regions. The model uses a 565 kg/m² ballistic coefficient for the free descent module and log-interpolated atmospheric density. Planned entry adds lift below 95 km with vertical and lateral lift-to-drag ratios of 0.19 and 0.011. These estimates represent an illustrative guided descent.

| Milestone, 18 January UTC | Historical | Planned |
| --- | --- | --- |
| Separation | 07:32:41, only the orbital module clears | 06:00:53, both outer modules clear |
| Entry marker | 07:40:36, 100.00 km | 06:08:18, 99.99 km |
| Service section releases | 07:42:05, 85.02 km | At separation |
| Peak load above gravity | 07:45:51.5, 8.35 g at 34.31 km | 06:15:44, 3.38 g at 37.86 km |
| Drogue | 07:47:26.5, 9.99 km | 06:18:09.3, 9.99 km |
| Touchdown | 07:59:12, about 7.4 m/s | 06:30:00, about 1.5 m/s |

Volynov’s account in Zak’s “Reentry and landing” section gives the sequence. Solar panels stabilised the attached service module behind the capsule. The exposed hatch led into the flow. Volynov switched on a magnetic wire recorder over his left shoulder and described the emergency. Then he smelled burning resin around the hatch. The exact times of these actions are unknown. A thermal backup command and a propellant explosion are competing explanations for the separation at an estimated 80–90 km. The capsule tumbled, then spun as it made a ballistic descent. The simulated peak falls about 0.65 g short of the reported 9 g.

The parachute sequence starts near 10 km. Kamanin’s entry for 18 January describes half a turn per second and about twelve minutes under parachute. The reconstruction takes 11 min 45.5 s from drogue to impact, including 11 min 0.5 s under the main. [Volynov’s account in *Чёрное и белое*, p. 43](https://rnbfond.ru/uploads/books/volynov.pdf#page=41) describes repeated winding and unwinding almost to the ground. The replay reproduces the reversals. Their frequency and damping are illustrative. [NASA SP-2010-578, Appendix B, p. 27, flight 5](https://ntrs.nasa.gov/api/citations/20110002949/downloads/20110002949.pdf#page=35) reports failure of final braking and dental injuries. The replay gives the historical capsule no effective landing impulse. Opening intervals, lateral drift, terminal speed and rebound are estimates. The path under parachute uses a second Hermite curve matched to position and velocity at the drogue. Speed is evaluated on each side of impact separately.

The [TASS landing report](https://epizodsspace.airbase.ru/bibl/osvoen-kosm-pr-sssr/1968-1970/02.html) places touchdown about 200 km southwest of Kostanay. The historical centre **51.55° N, 62.30° E** is 206.4 km from the [Kostanay weather station](https://kazhydromet.kz/en/klimat/kostanay) on a WGS 84 bearing of 206.3°, south-southwest. The previous centre was 246 km away. This is a fit to the reported region and ballistic approach, with estimated mean drift of 3.94 m/s from drogue to landing. [Grahn’s map](https://planet4589.org/space/archive/sven/trackind/soyuz45/soyuz45.html) places recovery farther west and treats the reported location as the target. No surveyed point resolves this disagreement.

The planned centre **49.97° N, 72.65° E** uses the previous day’s recovery near Karaganda as a proxy for the first window. The fields are 750 km apart. Volynov’s account of a 600 km miss refers to the original target. It does not locate a simulated touchdown one orbit earlier.

## After the crash

**Historical** follows [Volynov’s own account, published by the Moscow Museum of Cosmonautics](https://kosmo-museum.ru/kosmo_news/borisu-volynovu-85-let). At −38 °C he kept warm beside the hot descent module. A passing passenger crew reported the landing site. Three soldiers and a senior lieutenant reached him. He asked whether his hair had turned grey. [Zak’s account of the landing](https://www.russianspaceweb.com/soyuz5-landing.html) also places first contact at the capsule. A [NASA conference presentation, p. 35](https://ntrs.nasa.gov/api/citations/20100014847/downloads/20100014847.pdf#page=35) gives a conflicting version in which he walked several kilometres to a house. The replay gives greater weight to the pilot’s first-person account.

[Roscosmos, p. 189](https://kns.roscosmos.ru/media/files/books/nasi.pobedi.v.kosmose.pdf#page=189) describes the flight suit and light leather footwear. Zak describes ash from the seal and beads of hardened metal on the hatch. The latch, debris pattern, exit movements and first footprints are reconstructions. The camera follows the pilot’s view through the hatch and returns to his eye level for first contact.

A [biographical account, pp. 200–201](https://mossoyuzlit.ru/wp-content/uploads/2024/12/23.pdf#page=101) describes a circling aircraft and parachutes opening before the rescuers approached. The replay shows the civilian flight leaving the area, then cuts ahead to the rescue descent. The search aircraft is off screen. The four parachutists represent the four men Volynov recalled meeting. Their precise roles, appearance, equipment, gestures and landing sites are illustrative.

The 114 seconds after impact are replay time. [Kamanin’s diary for 18 January](https://www.astronaut.ru/bookcase/books/kamanin4/text/1969-01.htm) places the first news of Volynov’s condition more than 15 minutes after landing. The exact overflight and contact times remain uncertain. The historical clock continues through the shortened wait and the events after impact carry **Reconstructed** labels.

### Recovery models

- The aircraft type, airline, height and route are unknown. The [airliner](../src/spacecraft/soyuz-airliner.js) uses the [Il-18’s dimensions](https://aeropedia.com.au/content/ilyushin-il-18/) and [period Aeroflot markings photographed in 1971](https://commons.wikimedia.org/wiki/File:Aeroflot_Ilyushin_Il-18D_at_Arlanda,_1971.jpg). The model has a 37.4 m span, a 35.9 m length and four turboprops. Its illustrative eastward pass is at 1,650 m above the field at 162 m/s.
- Each [rescue canopy](../src/spacecraft/soyuz-rescue-chute.js) uses the [D-1-5U specification](https://aviatus.ru/parachuting/parachutes/d-1-5u/specification/) as a reference for 28 suspension lines, 8.87 m cord length and a 430 mm apex vent. The last part of the descent uses 5.15 m/s down and a 1.25 m/s eastward drift. The [landing pattern and tracks](soyuz-terrain.md#tracks-in-the-snow) are estimates.
