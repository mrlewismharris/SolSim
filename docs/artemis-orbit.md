# Artemis I flight reconstruction

[Mission guide](missions.md#artemis-i) · [Flight solver](../src/spacecraft/artemis-orbit.js) · [Checks](../tests/test-artemis-orbit.mjs)

The replay follows the SLS stack, Orion on the interim cryogenic propulsion stage (ICPS), free-flying Orion and finally the returning crew module. The centre follows the selected hardware through staging. The trajectory data exclude the spent core, ICPS after separation and its CubeSats. All times use elapsed SI seconds from **16 November 2022, 06:47:44 UTC**. There was no leap second during the flight.

## Frames and clocks

- Distances use kilometres, velocities km/s. Instruments use geographic WGS84 latitude, east longitude and ellipsoid height near Earth. On the pad the height reads zero. Rendering places that origin 49 m above the 30.16 m booster exit plane and the splashdown origin 1 m above the water. For SolSim’s 6,371 km Earth sphere the scene preserves geographic coordinates close to Earth and fades into geocentric geometry between 3,000 and 30,000 km altitude.
- The trajectory uses equatorial axes of date and Greenwich apparent sidereal time from Astronomy Engine. UTC approximates UT1. Polar motion is omitted. The Earth-fixed scene maps north to +Y and east at Greenwich to −Z. The transfer map rotates with the Earth–Moon line and scales each sample by the separation on that date.
- Speed is Earth-fixed through the parking orbit, Earth-centred inertial starting with translunar injection (TLI), Moon-centred inertial inside [each of the two lunar passes](artemis-history.md#four-reference-changes) and Earth-centred inertial on the distant arc and the return to Earth. One second after entry interface the readout switches to Earth-fixed speed. A change in reference can change the displayed speed without a burn. The camera blends across these boundaries. During distant lunar flight it follows a westward tangent so projection of near-radial motion cannot flip the view.
- The Moon uses a radius of 1,737.4 km, IAU rotation and geocentric positions from [JPL DE440s](https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de440s.bsp). The generator subtracts the Earth and Moon states relative to their barycentre. It approximates TDB with TT, 69.184 seconds ahead of UTC. Six-hour Hermite samples reproduce 105 intervening three-hour positions to 13.62 m RMS and 62.96 m worst.

## Launch and Earth orbit

### Ascent timing and measurements

The SLS team’s [JANNAF 2024 paper, pp. 4–5, “Artemis I flight data”](https://ntrs.nasa.gov/api/citations/20240003963/downloads/Final%20-%20JANNAF%202024%20Paper.pdf#page=5) gives the flown timeline. It reports first motion and booster ignition at 01:47:44 EST and four RS-25 ignitions at 0.12 s intervals about six seconds earlier. The exact T−6.36 start comes from the [countdown plan](https://blogs.esa.int/orion/2022/08/28/artemis-i-countdown-to-liftoff/). The replay uses 109%, 100% and 85% rated power at liftoff, Max Q and booster release. The ramps between those points and the 0.7 s shutdown tail are illustrative.

| Event | Earlier replay (s) | Updated replay (s) | Historical basis |
| --- | ---: | ---: | --- |
| Peak dynamic pressure | 70 | 71 | JANNAF, Mach 1.7 and 661 lb/ft² |
| Booster separation | 132 | 130.818 | [Lee et al., §III.B, p. 7](https://ntrs.nasa.gov/api/citations/20230017676/downloads/2024scitech_boosterSep_pfac_v5.pdf#page=7), best postflight estimate. [NESC, slide 11](https://ntrs.nasa.gov/api/citations/20250001096/downloads/chrome%20extension_2.pdf?attachment=true#page=11) places a frame at 131.506 s roughly 0.72 s after separation |
| Service module panel release | 191 | 189 | Approximate onset in the NESC postflight simulation, slide 14 |
| Abort tower jettison | 196 | 194 | Retains the estimated five-second interval in [NASA’s public timeline](https://www.nasa.gov/reference/artemis-i-mission-timeline/) |
| Core cutoff | 483 | 481 | JANNAF, 8 min 1 s |
| Core separation | 495 | 493 | JANNAF, 8 min 13 s. The public timeline repeats the cutoff time here |

The four times taken directly from postflight reports have zero residual at their quoted precision. The previous errors were −1, +1.182, +2 and +2 s respectively, 1.61 s RMS. Extra decimal places on the booster time identify the published solution. They do not establish millisecond accuracy.

The 77.5° initial heading is estimated. A cubic Hermite curve in the launch-site tangent chart fits the pressure peak and the insertion position and velocity. Intermediate knots were adjusted to limit changes in acceleration, approach the [SLS flight review’s 3.25 g peak](https://ntrs.nasa.gov/api/citations/20230017105/downloads/Final%20-%20SciTech%202024%20-%20SLS%20Update.pdf#page=5) and approximate the [reference profile, p. 28](https://www.nasa.gov/wp-content/uploads/2022/03/sls_reference_guide_2022_print.pdf#page=28). The replay peaks near 3.23 g. The 48 km and 3,170 mph booster targets are planning values. The replay has 48.07 km and 1,419 m/s at release. At panel and tower release the replay has 84.70 and 87.36 km. [McDowell’s log, pp. 59–60](https://planet4589.org/space/papers/space22.pdf#page=59) lists 88 and roughly 90 km at the later times.

The climb angle and the vehicle’s pitch differ after staging. The estimated pitch follows the elevation of inertial acceleration after subtracting J₂ gravity. For 350 whole seconds from T+131 through 480, using the velocity direction alone gave 11.38° RMS pitch error against this inferred direction. The smoothed pitch programme gives 0.28° RMS and 0.71° worst. During TLI the same test gives 0.03° RMS over 1,072 interior seconds. These are internal checks. No measured attitude history or early tracking vectors were available.

### Insertion and departure

The [2026 SLS reference guide, p. 4](https://www.nasa.gov/wp-content/uploads/2026/01/sls-5558-artemis-ii-sls-reference-guide-final-review-508-012026.pdf#page=4) confirms JANNAF’s 15.9 × 972.6 **nautical miles**. This resolves the earlier SLS paper’s conflicting unit conversion. Against a 6,378.137 km reference radius the replay gives 29.45 × 1,801.25 km, inclination 30.478° and period 103.3 min. The angle of the inertial velocity above the geocentric horizontal is +3.61° at cutoff. The simulated inertial speed of 8.207 km/s includes planetary rotation. The reported 25,579.86 ft/s fits Earth-fixed speed.

A J₂ gravity model integrates the coast at 12 s intervals and spreads an estimated 42.8 m/s prograde impulse over the 22 s perigee raise, starting at T+3,176 s with 1 s steps. The 1,795.25 km replay height differs by +4.25 km from McDowell’s log. The osculating perigee just before TLI is 185.47 km, close to the 100 nautical miles in [NASA’s ICPS disposal study, §2.1](https://ntrs.nasa.gov/api/citations/20240015515/downloads/AAS_Paper_disposal_25.pdf?attachment=true#page=2).

The [independent reconstruction by Bautze-Scherff, §§II–IV and tables 10–13](https://www.researchgate.net/publication/379640560_Artemis_I_Launch_Trajectory_Reconstruction_with_the_MyRocketSimulator_Python_Package) estimates TLI ignition at T+5,220.5 s and takes cutoff at T+6,293 s from launch video. [Launch-day coverage](https://www.collectspace.com/news/news-111622a-artemis-i-orion-trans-lunar-injection-tli.html) places cutoff in the 08:32 UTC minute. The replay uses T+5,220 to T+6,293 s (08:14:44–08:32:37 UTC). The earlier schedule ended at 08:35:11. Both new event times remain **Reconstructed**.

The initial orbital orientation, total impulse and linear in-plane steering angles were fitted to the first JSC state. The single [RL10B-2](https://www.nasa.gov/reference/space-launch-system-rl10-engine/) burns with approximate constant thrust, mass flow and 4.55 km/s effective exhaust velocity. A 5 s integration step resolves the increasing acceleration. The 2.832 km/s integrated thrust impulse turns from 1.72° above to 0.79° below prograde. A 10 s backward integration from the first JSC vector supplies the cutoff state and the coast through separation to the first postflight vector. The earlier cubic interpolation lost speed toward cutoff. The updated inertial speed rises from 7.721 to 10.131 km/s, within 15 m/s of Bautze-Scherff’s simulated cutoff. This comparison shares timing assumptions. At estimated release the replay gives 8.752 km/s. The first published vector, 134.15 s later, gives 8.469 km/s. The [broadcast comparison](artemis-tv.md#orion-release) explains why the two epochs differ.

### Testing the two disputed heights

Run `node scripts/artemis-ascent.mjs` for a [separate two-body calculation](../scripts/artemis-ascent.mjs) using the published insertion elements. It varies the rounded input heights by half their last quoted unit, allows a 0–6 km latitude correction and varies elapsed coast time by one second. For TLI it also allows a minute either side of ignition and an instantaneous raise at apogee to either 181 or 185.2 km perigee. These are sensitivity checks, not confidence intervals.

| Epoch | McDowell | Two-body range | Earlier replay at same time | Updated replay |
| --- | ---: | ---: | ---: | ---: |
| Solar deployment starts, T+1,089 s | 484 km | 599.6–618.0 km | 603.38 km | 604.90 km |
| TLI ignition, T+5,220 s | 388 km | 594.2–705.0 km | 633.72 km | 635.54 km |

Both log heights conflict with the postflight insertion constraints at those times. The replay passes 484 km at T+946.7 s, about 142 s before the scheduled deployment. The lowest point during TLI is 400.38 km at T+5,686.8 s. Moving the ignition marker to that low point would also contradict the burn duration and cutoff time. The replay retains the orbit supported by the SLS flight data. The cause of the log differences and the exact wing deployment time remain unknown.

### Ascent comparison with Apollo 11

[Saturn V AS-506 flight evaluation, tables 4-1, 4-3 and 4-5](https://ibiblio.org/apollo/Documents/lvfea-AS506-Apollo11.pdf#page=57) supplies the Apollo observations. The script above samples both pressure curves at 0.01 s intervals using the same standard atmosphere and Earth-fixed instrument speeds, without local wind. For a separate motion check it differentiates each displayed geographic track on WGS84. Residuals are replay minus source.

| Quantity | Apollo 11 | Artemis I |
| --- | --- | --- |
| Max Q and first separation markers | 83 and 162.3 s, both match | 71 and 130.818 s, both match |
| Pressure peak from instruments | 76.47 s, −6.53 s | 71.00 s, 0.00 s |
| Peak pressure | 656.86 vs 735.2 lb/ft², −78.34 | 660.85 vs 661 lb/ft², −0.15 |
| First separation ground-relative track speed minus displayed speed | −555.55 m/s | +0.001 m/s |
| Insertion instrument speed | 7,790 vs 7,793.1 m/s inertial, −3.1 | 7,796.85 vs 7,796.74 m/s Earth-fixed, +0.11 |
| Insertion height | 191.08 vs 191.1 km, −0.02 | 161.680 vs 161.680 km, within rounding |
| Insertion inertial flight-path angle from track, 0.02 s after the join | −0.007° vs +0.012° | +3.610° within the element-derived +3.600° to +3.683° range |

The pressure peak and insertion instruments reproduce the available records more closely. Marker timing ties at source precision. The speed consistency check tests the coupling of movement and instruments. Apollo’s tracked separation speed was 2,402.7 m/s, while an equivalent measured Artemis speed was unavailable. Neither a fit to pressure nor derived orbital angles establish better tracking at every second.

## Orion in space

NASA’s [Artemis I tracking archive](https://www.nasa.gov/missions/artemis/orion/track-nasas-artemis-i-mission-in-real-time/) supplies a [postflight orbit ephemeris message](https://www.nasa.gov/wp-content/uploads/2022/08/post-tli-orion-asflown-20221213-eph-oem.zip). JSC’s 13 December 2022 file identifies EM1, object 23, Earth-centred EME2000 position and velocity. It contains 9,211 UTC state vectors from 16 November 08:44:51.150 through 11 December 17:19:52.617. The file describes filtered data. Typical intervals are four minutes, with finer sampling near several burns. Exact valve motion between records is unknown.

Some adjacent solutions change position much more than their velocities predict. Between 01:02:43.643 and 01:07:43 UTC on 24 November, the discrepancy from trapezoidal velocity integration is **260.11 km**. Forcing the camera through each such step gave false accelerations and abrupt course reversals. The generator smooths 67 low-acceleration updates. It checks adjacent samples less than 310 s apart for discrepancies above 100 m and mean velocity changes below 0.06 m/s². A cubic ramp spreads each offset across a half-width of 20 min or 60 s per km, whichever is larger, and applies the derivative to velocity. The largest update dominates the resulting error against the raw file. Its physical cause is unknown.

The flight passes closest to the Moon on 21 November at 12:57:37 UTC and 5 December at 16:43:58 UTC. Heights over the reference sphere are 130.40 km and 129.55 km, respectively. [NASA’s Artemis radiation presentation, slide 13](https://ntrs.nasa.gov/api/citations/20230008985/downloads/Artemis%20I%20presentation.pdf#page=13) gives 130 and 128 km to the minute. Differences are +0.40 and +1.55 km. On 28 November the simulated lunar disc [covers Earth completely](artemis-history.md#viewing-geometry) from 17:23:58 to 18:17:18 UTC. Maximum geocentric distance is 438,585.55 km at about 21:06 UTC that day.

### Interpolation checks

The [offline generator](../scripts/artemis-ephemeris.py) reserves every fifth eligible four-minute sample and both adjoining vectors at each EME2000 equator crossing. Eligibility excludes the first 25,000 and last roughly 28,000 elapsed seconds, changed cadence and ±20,000 s around either low lunar pass. These held-out points test interpolation within one source. Independent tracking errors are unknown.

| Same 1,665 held-out epochs | Coarse fit, 213 knots | Replay, 784 knots |
| --- | ---: | ---: |
| Median position error | 352.54 m | 1.83 m |
| RMS position error | 7.281 km | 7.225 km |
| Largest position error | 117.62 km | 116.21 km |
| Median velocity error | 0.0721 m/s | 0.00091 m/s |
| RMS velocity error | 1.315 m/s | 1.323 m/s |
| Largest velocity error | 12.73 m/s | 12.44 m/s |

Both fits use the same smoothed training points. The coarse version splits segments when a residual exceeds 3 km or 10 m/s. The replay tightens those limits to 30 m or 0.1 m/s. Position, median velocity and both directions of crossing improve. RMS velocity rises by 0.008 m/s near the smoothed positions.

Each crossing is a zero of Earth-centred EME2000 Z. A Hermite fit to the two reserved vectors defines the reference time. Positive bias means late. This checks the inertial equator only. The sample is too small to infer general crossing accuracy.

| Direction | Count | Fit | Bias (s) | RMS (s) | Worst absolute (s) |
| --- | ---: | --- | ---: | ---: | ---: |
| Northbound | 1 | Coarse | −2.54655 | 2.54655 | 2.54655 |
| Northbound | 1 | Replay | +0.000125 | 0.000125 | 0.000125 |
| Southbound | 2 | Coarse | +0.12313 | 0.19019 | 0.26808 |
| Southbound | 2 | Replay | −0.000276 | 0.000711 | 0.000931 |

### Comparison with Apollo 11

[Apollo 11](../src/spacecraft/apollo-orbit.js) interpolates scalar speeds and heights separately from its transfer direction. Artemis I derives both from the same vector curve. The following checks compare equivalent outbound Earth-relative inertial speeds. Apollo estimates use [NASA’s public affairs transcript](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11transcript_pao.html) at stated ground elapsed minutes, converted from ft/s. Each Orion reference is the nearest held-out epoch. Residuals are replay minus source.

| Apollo GET | Apollo source (ft/s) | Apollo error (m/s) | Orion elapsed (s) | Orion source (km/s) | Orion error (m/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 17 h 33 min | 6,320 | +236.12 | 62,750 | 1.751741 | +0.00159 |
| 28 h 40 min | 4,819 | +14.35 | 102,350 | 1.300244 | +0.00004 |
| 49 h 52 min | 3,441 | +45.90 | 180,067 | 0.830813 | −0.00098 |
| 50 h 16 min | 3,423 | +47.19 | 181,267 | 0.825418 | −0.00093 |

Speed RMS at these four checkpoints is 122.77 m/s for Apollo and 0.00105 m/s for Orion. The PAO readings are rounded and may lag telemetry. Orion has much denser records from the same filter as the fit. This supports an improvement in reproducing outbound records at those times. For a comparison using public reports on both sides, see the [49 Apollo and 20 Orion updates](artemis-history.md#tracking-updates-outside-the-fit). See also the [launch](#ascent-comparison-with-apollo-11) and [entry](#apollo-11-entry-comparison) comparisons.

## Entry and recovery

[Belair et al., AAS 23-363, figure 7](https://ntrs.nasa.gov/api/citations/20230010480/downloads/AAS_23-363_artemis1-operations_rev2.pdf#page=16) supplies 17:20:11 UTC for entry and 17:40:13 for splashdown. A [navigation paper](https://ntrs.nasa.gov/api/citations/20230000548/downloads/Orion_EKF_AAS_2023.pdf#page=1) gives splashdown 17 seconds later. The replay keeps the former pair together. The OEM header’s stop time of 17:20:44.316 extends beyond its usable interval. A short gravity-only propagation from the last vector reaches 400,000 ft near 17:20:13 UTC. The flight solver extends the final cubic 18.383 seconds and distributes the resulting position and velocity correction over the last 20 minutes before entry.

[Rea, McNamara and Kane, AAS 24-174](https://ntrs.nasa.gov/api/citations/20240000024/downloads/AAS_24_174_Orion_Artemis_I_Entry_Performance.pdf#page=2) give the state at the entry interface (EI), guidance transitions, bank reversals and chute coordinates in tables 1–4. Time below is seconds after EI. Latitude and longitude are WGS84 geodetic coordinates. At EI the replay matches −25.82847°, −120.08071° and 400,000 ft (121.920 km). The reported 287.4 kft skip apex is 87.59952 km. Its timing at +421 s is estimated. PredGuid switched to Final at +551.425 s. Pilot parachutes for the forward cover deployed at +950.125 s.

### Fitting the two passes

The [offline fit](../scripts/artemis-entry.py) replaces the original hand-interpolated entry with a clamped cubic spline. It solves for latitude, height and longitude at 57 epochs through forward cover release. The solver differentiates in a rotating WGS84 frame and removes gravity including J₂. It penalises negative drag, rapid changes of force and departures from an approximate aerodynamic model. The atmospheric prior uses the US Standard Atmosphere 1976 table in [earth-flight.js](../src/spacecraft/earth-flight.js). Effective ballistic coefficients of 305–441 kg/m² and the lift and lateral force profiles are estimates. The relative weights are modelling choices. They do not represent measured sensor uncertainty.

The fit uses the guidance thresholds described in AAS 24-174, the load maxima labelled in figure 10 and the broad second-entry bands in figure 15. Both peak times are estimates. The solver places them near the phase change at +102.475 s and the bank reversal at +713.425 s. The rendered attitudes use a separate approximation of the bank history. No frame-by-frame acceleration record was available for the full blackout.

| Check | Source | Initial curve | Revised curve |
| --- | ---: | ---: | ---: |
| Altitude rate at +83.475 s | Crosses −213.36 m/s | −309.8 | −211.6 |
| Drag at +256.450 s | 1.829 m/s² | −1.199 | +1.834 |
| First load peak | 4.05 g | 4.120 | 4.045 |
| Second load peak | 3.89 g | 4.447 | 3.883 |
| Earth-relative speed at +882.400 s | Crosses 304.8 m/s | 258.6 | 304.1 |

The initial curve briefly accelerated along the air-relative velocity during the skip. The revised curve has positive drag at all 949 whole-second samples before cover deployment. The [entry regression](../tests/test-artemis-entry.mjs) uses a centred one-second inertial velocity difference after rotating both vectors into common axes. It subtracts J₂ gravity and divides the specific force magnitude by 9.80665 m/s². Filtering and sampling account for some difference from instantaneous peak values.

An external check comes from [Holt, D’Souza and Wasinger, AAS 23-057, pp. 12–13, figures 17–18](https://ntrs.nasa.gov/api/citations/20230000714/downloads/AAS-23-057_Artemis_1_Navigation_HoltDsouzaWasinger_FINALfinal.pdf#page=12). The authors report 3–4 g near 160,000 ft on emergence from blackout. At +720 s, about the first post-blackout readings on the plotted time scale, the initial replay gave 2.51 g at 165.6 kft. The revised replay gives **3.81 g at 159.8 kft**. This is a check against a separate paper on the same flight, with an approximate time and an altitude band. The fit uses the nearby peak magnitude from Rea. The navigation paper’s blackout-exit reading was excluded from the objective.

### Parachutes and water contact

[ESA’s postflight account](https://blogs.esa.int/orion/2023/04/12/artemis-i-flight-day-26-splashdown/) gives 17:00 GMT for the service module separation to minute precision. NASA’s [recovery commentary](artemis-tv.md#entry-and-splashdown) gives 17:00:11 UTC. ESA’s drogue and main deployments at **17:36:06** and **17:37:26 UTC** match the original estimates to the second and are now labelled recorded. ESA transposes GMT and CET on the cover event. Reading 17:36:02 as UTC places it 0.875 s after the Rea pilot command, consistent with the distinction between firing and cover motion. ESA also lists 17:39:41 for splashdown, 32 s earlier than Belair. Other ESA altitude figures are rounded or inconsistent with the detailed parachute table. The model retains Rea’s measured 22,273.99 ft and 6,352.48 ft deployment heights and splash point at 27.34852° N, 118.10181° W.

[NASA’s postflight IAC paper, p. 7](https://ntrs.nasa.gov/api/citations/20230012789/downloads/IAC%202023Artemis%20I%20paper-FINALSTRIVES.pdf#page=7) reports 17 mph at splashdown. A [NASA public summary](https://www.nasa.gov/humans-in-space/worldwide-team-makes-orions-first-artemis-mission-possible/) says about 16 mph. The model treats 17 mph as the vertical rate under the mains, reducing the previous 9.0 m/s to 7.60 m/s. The paper does not specify the velocity frame. Wind drift raises the resulting three-dimensional Earth-fixed speed to about 8.5 m/s. The inflation profile and drift between surveyed points remain reconstructed. The track ends at water contact.

### Apollo 11 entry comparison

[MSC-00171, table 7-VII, p. 7-12](https://www.ibiblio.org/apollo/Documents/A11_MissionReport.pdf#page=120) gives Apollo 11 entry at GET 195:03:05.7. It reports a maximum of 6.51 g. [NASA SP-4029](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_18-40_Entry_Splashdown_and_Recovery.htm) lists 6.56 g. The comparison uses the mission report so all four Apollo quantities come from one table. The test rotates the Apollo Earth-fixed velocity into the inertial frame, adding the surface rotation term. Each replay retains its native Earth geometry. Residuals are replay minus record.

| Quantity | Apollo 11 record | Apollo error | Artemis I record | Orion error |
| --- | ---: | ---: | ---: | ---: |
| EI inertial speed (ft/s, errors in m/s) | 36,194.4 | −5.158 | 36,062.6568 | −0.00066 |
| EI flight-path angle (°) | −6.48 | −0.00285 | −5.66367 | +0.000004 |
| EI heading east of north (°) | 50.18 | −0.25633 | 4.65389 | +0.000030 |
| Maximum specific force (g) | 6.51 | −2.382 | 4.05 | −0.005 |

Orion reproduces the four source quantities more closely. All four were available to the fit. The residual digits measure numerical agreement, while real-world precision is limited by the observations. Both replays match their selected published splash coordinates at the quoted precision. Apollo uses the onboard position at 13.30° N, 169.15° W. Table 7-VII also gives a recovery ship latitude of 13.25°, about 5.6 km farther south. The [Apollo Flight Journal](https://apollojournals.org/afj/ap11fj/27day9-entry.html) confirms the northern hemisphere despite the table’s southern label. Apollo holds that ground point from drogue deployment onward. Orion follows three separate measured positions through the parachute sequence. A common independent survey of both splash points is unavailable.

### Reproducing the checks

The ephemeris generator needs NumPy, SciPy, jplephem, the OEM archive and DE440s. The entry generator needs only NumPy and SciPy. It prints the 57 entry rows for comparison with the block in the orbit module. The last few digits can vary with the solver. Playback runs offline without Python.

```sh
python3 scripts/artemis-ephemeris.py post-tli-orion-asflown-20221213-eph-oem.zip de440s.bsp
python3 scripts/artemis-entry.py
node tests/test-artemis-orbit.mjs
node tests/test-artemis-entry.mjs
```
