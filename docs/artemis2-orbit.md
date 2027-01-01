# Artemis II flight reconstruction

[Mission audit](artemis2.md) · [Broadcast times](artemis2-tv.md) · [Event clock](../src/spacecraft/artemis2-events.mjs) · [Flight solver](../src/spacecraft/artemis2-orbit.js)

The replay follows **Orion Integrity**, first as part of the launch stack and then in independent flight. The longest part of the replay comes from Johnson Space Center’s postflight Best Estimated Trajectory (BET). Launch, the two ICPS burns and atmospheric flight require other data. The overall motion is **reconstructed**. Recorded event times apply to those events individually.

## Clocks, axes and instruments

- Elapsed seconds start at **2026-04-01 22:35:12 UTC** as in the [lunar science data guide, §2.2](https://assets.science.nasa.gov/content/dam/science/missions/artemis/artemis-ii-prelimsci-report-/artemis2_data_user_guide.pdf#page=11). The spacecraft attitude kernel gives an additional 0.0842 s. Keep the UTC origin at the published whole second when comparing the archive and guide. SPICE computes ephemeris seconds from that instant. The small change in TDB minus UTC during this flight is below the replay’s millisecond resolution.
- The source vectors are geometric positions and velocities relative to Earth’s centre, in J2000 axes, km and km/s. The [shared frame conversion](../src/spacecraft/artemis-state.js) rotates into the equator and equinox of date, then uses apparent sidereal time for the geographic track. The geographic readout uses WGS84 geodetic latitude and ellipsoid height. Near the surface the renderer preserves those coordinates on its spherical Earth. It blends to the physical Earth-centred vector between 3,000 and 30,000 km height.
- Speed is relative to the rotating Earth at launch and in low orbit. The display changes to Earth-centred inertial speed at the **second RL10 ignition**, then to lunar-relative velocity inside the lunar sphere of influence. It returns to Earth-centred inertial on exit and Earth-fixed one second after entry interface. The switches can change the reading instantly. The trajectory and camera basis stay continuous.
- The lunar surface is a 1,737.4 km sphere. Use [NASA’s 39,993 statute miles above the surface](https://www.nasa.gov/blogs/artemis/2022/12/03/artemis-i-flight-day-18-orion-re-enters-lunar-sphere-of-influence/) as the instrument boundary. No gravity model changes there. Orion flies one lunar pass and returns directly to Earth.

## Launch and two Earth orbits

[Askins, JANNAF 2026, pp. 1–2](https://ntrs.nasa.gov/api/citations/20260004347/downloads/Final%20-%20JANNAF%202026%20Paper.pdf?attachment=true#page=2) gives the postflight booster separation at T+127 s and core cutoff at T+481 s. These supersede the T+128 and T+486 planning values in the [Artemis II Reference Guide, p. 39](https://www.nasa.gov/wp-content/uploads/2026/01/a2-reference-guide-012825.pdf#page=39). Use the [launch-day sequence](https://www.nasa.gov/blogs/missions/2026/04/01/live-artemis-ii-launch-day-updates/) and [broadcast](artemis2-tv.md#launch-camera-matches) for the intervening events. The heading of 90° at LC-39B, pitch programme and T+493 s core release remain estimates.

A cubic Hermite curve in downrange distance, height and crossrange joins the cutoff state with matching velocity. An initial fit produced an artificial 8.6 g peak near T+442. Smoothing the velocity changes brought the maximum to 3.33 g at T+460. With the [standard atmosphere](../src/spacecraft/earth-flight.js), no wind and 0.01 s samples, peak pressure is about 585 lb/ft² at T+72.05. The guide predicted T+71. At booster release the model gives 44.98 km and 1,362 m/s Earth-fixed against the guide’s 148,384 ft and 3,006 mph (45.23 km and 1,344 m/s). These are comparisons to a plan. A measured pressure history and ascent track are still missing.

The cutoff vector was fitted to JANNAF’s insertion numbers at the estimated split and two [archived NASA AROW snapshots](https://github.com/JCodesMore/artemis-2-arow-data) at T+561.007 and +621.003. The archive’s GCS parameters 2003–2005 and 2009–2011 were interpreted as J2000 feet and feet/s. The two positions agree to within 0.61 km. Orbital heights below use a 6,378.137 km reference radius, which differs from geographic height at the same point.

| Insertion quantity | Source or calculation | Replay |
| --- | ---: | ---: |
| Perigee | 15.07 nmi | 27.910 km |
| Apogee | 1,200.21 nmi | 2,222.789 km |
| Inertial speed | 27,227.75 ft/s | 8,299.018 m/s |
| Inclination, derived | — | 28.475° |
| Period, derived | — | 107.81 min |
| Inertial flight-path angle, derived | — | +3.97° |

From cutoff the solver integrates J₂ gravity with fourth-order Runge–Kutta. Maximum steps are 10 s during coasts, 1 s during the perigee raise and 4 s during the apogee raise. The estimated first burn at T+2,992–3,014 lifts the osculating low point to about 186 km by the second ignition. The second burn’s fitted ignition and cutoff are T+6,369.984 and +7,445.660. The planned T+6,528 ignition is too late to explain the first archived in-burn vector at T+6,541.539. By then the speed already exceeds the unpowered solution by about 320 m/s.

The fit uses seven AROW states through T+7,267.480, a variable thrust direction, constant propellant flow and an effective exhaust speed of 4.55 km/s. The coast after cutoff absorbs the position and velocity mismatch to the first BET state at T+12,189.397, about 44 s after the estimated release of Orion. This correction includes unmodelled separation and venting. Against **69 withheld AROW snapshots** on that coast, T+7,570.457 to +12,132.097, the position error is 2.54 km RMS and 3.61 km worst. Velocity-vector error is 2.03 m/s RMS and 3.69 m/s worst. These records leave the exact thrust history and the period between the two ICPS burns weakly constrained.

Orion reaches about 70,145 km over the equatorial radius on the second orbit. Comparing the BET states 100 s before and after Orion’s own perigee raise gives osculating low points of about 109 and 191 km. The orbit evolves further before translunar injection. At ignition the replay gives a geographic height of 190.05 km and an inertial speed of 10.578 km/s.

## Postflight trajectory and pointing

The [PDS SPICE archive](https://naif.jpl.nasa.gov/pub/naif/pds/pds4/artemis2/artemis2_spice/document/spiceds_v001.html) identifies Orion as object −24. The [ephemeris generator](../scripts/artemis2-ephemeris.py) samples the six main JSC revF arcs from **2 April 01:58:21.397 through 10 April 23:53:24.643 UTC** at 10 s intervals and both ends of each arc. Cubic Hermite interpolation uses positions and velocities across five gaps of 9–60 s. Two adjoining solutions disagree by about 36 and 190 m. Interpolating the entire offset across each gap would add a spurious velocity spike. A cubic ramp distributes those differences over ±300 and ±1,200 s on adjacent coasts.

Reserve every fifth interior sample, excluding those within 15 s of endpoints, and both samples bracketing each crossing of the J2000 equator. Recursively split intervals at the largest scaled error on the remaining samples. The coarse fit permits 1.2 km and 12 m/s. The released fit permits 12 m and 0.12 m/s. Compare both with the **same original, unsmoothed BET holdout**. The following results precede file rounding.

| Error | Samples | Coarse RMS (141 knots) | Coarse worst | Released RMS (630 knots) | Released worst |
| --- | ---: | ---: | ---: | ---: | ---: |
| Position vector, m | 15,401 | 285.766 | 1,183.416 | 4.176 | 89.548 |
| Velocity vector, m/s | 15,401 | 0.35401 | 10.01252 | 0.02157 | 0.86423 |

Crossing error is replay minus BET in milliseconds. Positive means late. The reference uses a local Hermite root of geocentric J2000 Z at each crossing, in elapsed ephemeris seconds. The two northbound roots are T+89,713.751 and +781,939.957. The southbound root is T+92,977.251.

| Direction | Count | Coarse bias | Coarse RMS | Coarse worst absolute | Released bias | Released RMS | Released worst absolute |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Northbound | 2 | −4.384 | 4.566 | 5.660 | −0.053 | 0.091 | 0.127 |
| Southbound | 1 | +11.407 | 11.407 | 11.407 | +0.707 | 0.707 | 0.707 |

These are interpolation errors within one navigation solution. They do not establish absolute tracking accuracy, geographic crossing times at other latitudes or the motion inside gaps. The 78 midpoints withheld between three-hour DE430 lunar knots have 0.73 m RMS position error and 4.82 m worst.

The BET v0 attitude kernel supplies the spacecraft’s orientation. Model +Y points along GNC +X toward the docking end and model +Z follows GNC +Z. Spherical interpolation of 4,963 quaternions reproduces 151,295 sampled attitudes to 0.177° RMS and 0.450° worst. These are fitting residuals. There are 25 gaps, the longest about 45 minutes, bridged by estimated shortest rotations. The [vehicle pose](../src/spacecraft/artemis-pose.mjs) reconstructs the proximity demonstration separately, blends to the BET after the CubeSat sequence, and transitions to an estimated entry bank programme during the final 70 s before interface.

## Lunar geometry

| Event on 6 April UTC | Replay | Check |
| --- | --- | --- |
| Closest approach | 23:00:48.506 | 6,544.97 km above the lunar sphere, within 0.23 km of JANNAF’s 4,067 statute miles and about 2 km above the science guide’s approximate height |
| Farthest from Earth | 23:04:47.187 | 413,145.45 km geocentric, or 406,767.31 km above the equatorial radius, about 4 km below JANNAF’s 252,756 statute miles |

The apparent Earth and Sun contacts use the angles between the sightlines from Orion and the sum or difference of the apparent radii. The calculation uses DE430 centres and spherical radii of 6,371 km for Earth and 695,700 km for the Sun. It omits limb topography, light-time and refraction. Total solar obscuration lasts about 54 min 26 s. Radio loss and reacquisition refer to ground stations and are timed separately from the visible Earth’s disappearance and return.

## Entry and splashdown

The [NASA tracking archive](https://www.nasa.gov/wp-content/uploads/2026/03/all-artemis-ii-oem-files.zip) includes a nested file named `2026.04.10 - Post-RTC3 to EI`. Its 819 PROP_MAN rows actually span the predicted atmospheric flight from 23:53:30.866 UTC on 10 April to 00:07:08.841 on 11 April. The [entry generator](../scripts/artemis2-entry.py) converts feet and feet/s to km and km/s, takes times relative to the first row and approximates M50 with the SPICE B1950 rotation. These rows are **predictions**.

The replay extends the last BET cubic by 6.751 s to the 400,000 ft crossing at 23:53:31.394 UTC. It enters at 18.823° N, 145.514° W and 11.001 km/s inertial. A position and velocity correction tapers to zero over the first 300 s. The trajectory levels off around 60–64 km, much lower than the Artemis I skip apex. A centred one-second difference of inertial velocity, less J₂ gravity, gives peaks near 3.97 and 3.58 g.

The time mapping aligns cover release, main deployment and contact with [the recorded sequence](artemis2-tv.md#source-clocks) and [NASA’s live updates](https://www.nasa.gov/blogs/missions/2026/04/10/artemis-ii-flight-day-10-re-entry-live-updates/). The replay retains the forecast ground track and stretches the final descent. Cover release at 00:03:27, drogues at 00:03:30 and mains at 00:04:41 occur at modelled heights of 7.27, 6.87 and 1.69 km. Contact at 00:07:27 occurs near 32.341° N, 117.763° W at 9.13 m/s Earth-fixed, consistent with [NASA’s roughly 20 mph](https://www.nasa.gov/blogs/missions/2026/04/10/artemis-ii-flight-day-10-crew-sets-for-final-burn-splashdown/). The location is an estimate. A correction to the forecast height datum removes a small residual height at splashdown. The model holds the geographic point for the 45 s afloat.

## Comparison with Apollo 11

The [Apollo ascent audit](artemis-orbit.md#ascent-comparison-with-apollo-11) found an inertial insertion speed residual of −3.1 m/s. For Artemis II the inertial vector matches the fitted JANNAF insertion speed within 0.001 m/s. The reconstructed pressure maximum is within 0.05 s of the Artemis II guide marker, versus 6.53 s early on Apollo. Only the Apollo comparison has measured pressure data.

For outbound flight, compare [Apollo’s four public affairs readings](artemis-orbit.md#comparison-with-apollo-11) with four held-out BET speeds along the Artemis II outbound leg. Residuals are inertial speed in the replay minus the respective record.

| Apollo GET | Apollo error (m/s) | Artemis II elapsed (s) | BET speed (km/s) | Artemis II error (m/s) |
| --- | ---: | ---: | ---: | ---: |
| 17 h 33 min | +236.12 | 103,186.802 | 3.502149 | −0.00642 |
| 28 h 40 min | +14.35 | 130,036.802 | 2.155294 | +0.00126 |
| 49 h 52 min | +45.90 | 179,536.802 | 1.446485 | −0.00020 |
| 50 h 16 min | +47.19 | 254,986.802 | 0.983962 | +0.00181 |

At those points RMS error falls from 122.77 m/s to 0.00340 m/s. This shows closer reproduction of each flight’s available records. The Apollo readings are rounded and may be delayed. Orion’s holdout comes from the same filter as the surrounding knots. A comparison of independent absolute errors throughout both flights remains open, particularly during ascent and atmospheric entry.

## Reproducing the checks

Playback uses the checked-in data offline. To regenerate them, install NumPy, SciPy and SpiceyPy. Put these kernels in one directory, using their original filenames.

- [SPKs](https://naif.jpl.nasa.gov/pub/naif/pds/pds4/artemis2/artemis2_spice/spice_kernels/spk/) — `de430.bsp`, `art002_rec_260402_260410_jsc_bet_revf.bsp` and `art002_rec_260402_260410_jsc_bet_revf_gapfill.bsp`
- [Spacecraft attitude](https://naif.jpl.nasa.gov/pub/naif/pds/pds4/artemis2/artemis2_spice/spice_kernels/ck/art002_sc_rec_260402_260410_betv0_v1.bc), [frames](https://naif.jpl.nasa.gov/pub/naif/pds/pds4/artemis2/artemis2_spice/spice_kernels/fk/art002_v0.tf), [clock](https://naif.jpl.nasa.gov/pub/naif/pds/pds4/artemis2/artemis2_spice/spice_kernels/sclk/art002_nom_v0.tsc) and [leap seconds](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/lsk/naif0012.tls)

Run from the repository root. The [regression test](../tests/test-artemis2-orbit.mjs) checks the rounded data, frame changes, orientation, specific force, Earth and lunar encounters, parachutes, event continuity and rewind.

```sh
python3 scripts/artemis2-ephemeris.py /path/to/kernels
python3 scripts/artemis2-entry.py /path/to/all-artemis-ii-oem-files.zip
node tests/test-artemis2-orbit.mjs
```
