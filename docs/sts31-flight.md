# STS-31 flight reconstruction

Discovery (OV-103) carried Loren Shriver, Charles Bolden, Bruce McCandless II, Steven Hawley and Kathryn Sullivan from Kennedy’s Pad 39B on 24 April 1990. They deployed the Hubble Space Telescope and returned to Runway 22 at Edwards on 29 April. This was Discovery’s tenth flight and the Shuttle programme’s 35th. The stack used MLP-2, tank ET-34, booster set BI-037 and main engines 2011, 2031 and 2107. See the [NASA mission overview](https://www.nasa.gov/mission/sts-31/) and [Space Shuttle Missions Summary, p. 2-39](https://historycollection.jsc.nasa.gov/JSCHistoryPortal/history/reference/TM-2011-216142.pdf#page=57).

## The clock and the hardware

The [event list](../src/spacecraft/sts31-events.mjs) takes zero from booster ignition at 12:33:50.990 UTC on day 114 of 1990. GMT in [NASA’s mission report NSTS-08207](https://ntrs.nasa.gov/citations/19920008146) is treated as UTC. [Table I, printed pp. 18–19](https://www.ibiblio.org/apollo/Shuttle/Reports/Mission%20Reports/STS-31%20National%20Space%20Transportation%20System%20Mission%20Report.pdf) takes precedence over rounded times. Florida, Houston and California were respectively four, five and seven hours behind UTC. Elapsed seconds include the hold. **Recorded** applies to the event time at the precision available. All motion is **Reconstructed**.

* On 10 April, problems with auxiliary power unit 1 stopped the countdown at T−4 minutes. The replacement passed a hot firing on 18 April. The replay covers the 24 April attempt. At T−31 seconds a missing closed indication on the outboard liquid oxygen fill and drain valve caused a hold. The team cycled the valve manually. We use the report’s 172 seconds (pp. 1–2) over the summary’s 171. The count freezes from 203 to 31 seconds before ignition.
* The [engine model](../src/spacecraft/sts31-power.mjs) staggers starts in order 3, 2, 1 and follows the individual throttle commands from 100 to 104, 97, 67 and 104 percent of rated power. The display normalises to 104. The 3 g limit begins at +448.601 s. Throttle ramps, solid thrust curves and the taper towards cutoff are estimates. The right and left motors pass 50 psi at +119.64 and +120.56 s and burn out at +122.595 and +122.715 s. Separation follows the +125.01 s command at +125.75 s. The mission report’s narrative places main engine cutoff at +511.01 s. This falls between the command at +510.01 and confirmation at +512.01. The tank cue is the +528.01 s command.
* Direct insertion into a nominal 330 × 48 nautical mile transfer omitted OMS-1. The two OMS-2 valves open 0.1 s apart from +2555.91 s for 304.8 s each. The valve records agree with the report’s p. 2 narrative and take precedence over the 306.7 s on p. 8. The orbit adjustment at 19:43:05 UTC lasts 137 s. Table II, STS-31-03, places jet L3A’s failure during settling at 12:44 UTC and the leak indication at 19:38, both to minute precision. The replay takes the start of each minute. Pressure cycling followed about 45 minutes after the temperature drop. Isolation of manifold 3 confirmed the leak. Its timing near 20:23 is estimated. Table I identifies jets L1A and F2F for the two departures from Hubble. The seven displayed jets are a subset. Firing combinations, short pulse lengths and propellant indicators derived from integrated power omit housekeeping firings and reserves.
* The bay opening and closing times are estimates. The report attributes a configuration message that stopped automatic closure to a procedural error. A slow starboard aft ready-to-latch indication was suspected. The crew completed closure manually (pp. 13–14). Table II also covers secondary equipment anomalies outside the replay.

The [recording audit](sts31-tv.md#independent-optical-timings) compares the selected times with separate camera observations. Booster separation differs by 36–83 ms. Landing differences reach 1.68 s.

## Hubble

The NASA [edited flight recording](https://svs.gsfc.nasa.gov/13081/) establishes the sequence. An [unofficial chronology](https://teamnathanftw2.blogspot.com/2009_09_13_archive.html) suggests the approximate 25 April UTC times for grapple (11:06), unberthing (12:45), antenna motion (15:30) and array starts (16:30 and 17:50). For the masts we use the TV call of 1 day 1 hour 54 minutes elapsed. The second wing stalls about 43 seconds into its excerpt. The report describes an unsuccessful attempt, a partial extension and a successful third attempt. The retry times and extension rates are illustrative.

McCandless and Sullivan prepared for a spacewalk. Controllers bypassed tension monitoring and both wings extended without an EVA. The [27 April Space News Roundup, p. 1](https://historycollection.jsc.nasa.gov/JSCHistoryPortal/history/roundups/issues/90-04-27.pdf#page=1) places success at 2:03 pm Houston time. We use 19:03 UTC for completion, with the precise start and end uncertain. See [NASA’s deployment account](https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/deployment/) and the [aperture door evidence](sts31-tv.md#source-and-timeline).

Release on revolution 20 at 19:37:51 UTC was one orbit late. The first and second separation burns follow 29 and 1,237 seconds later. [Local relative motion](../src/spacecraft/sts31-hubble.js) uses estimated impulses of −0.31 and +0.55 m/s for an hour following release. Discovery remains the tracked spacecraft. The replay does not extrapolate Hubble through its later lifetime.

## Ascent and the Apollo 11 comparison

The [trajectory](../src/spacecraft/sts31-orbit.js) uses cubic Hermite interpolation of altitude and two ground coordinates about the pad. Eastward pitch and the heads-down roll at +7 to +15 s are estimates. The last knot matches position and velocity propagated backwards from orbit. The [press kit, p. 9](https://www.nasa.gov/wp-content/uploads/2023/05/sts-031r-press-kit.pdf#page=9) supplies planning values from before the scrub. The range calls come from edited TV with uncertain voice delays. These are fitting references, with no independent flight-path angle series recovered.

| Cue in elapsed seconds | Reference speed (ft/s) | Replay (ft/s) | Reference position | Replay |
| --- | ---: | ---: | --- | --- |
| TV about 55.4 | 1,200 | 1,194 | 3 nmi downrange | 2.58 nmi |
| TV about 82.8 | 2,300 | 2,271 | 8 nmi downrange | 7.53 nmi |
| Separation 125.75, plan 126 | 4,145 | 4,146 | 159,670 ft high | 159,678 ft |
| TV about 137.9 | 4,300 | 4,202 | 35 nmi downrange | 31.62 nmi |
| Plan 246 | 7,153 | 7,031 | 341,470 ft high | 341,470 ft |
| Cutoff 512.01, plan 513 | 24,768 | 24,808 | 361,988 ft high | 350,370 ft |

Earth-relative flight-path angles are +37.2° at separation and +1.51° at cutoff. The altitude discrepancy at cutoff remains. A first interpolation produced a 64 m/s² speed increase late in ascent and peak pressure of 742.5 lb/ft² at +62.58 s. Revising the slopes and the cutoff transient reduced the speed derivative to under 30 m/s² and brought peak pressure to the reported time.

For each replay we sampled the first 140 seconds at 0.01 s intervals using half the [standard atmosphere density](../src/spacecraft/earth-flight.js) times the square of the replay’s surface speed. References are the Shuttle summary and [Apollo 11 AS-506 flight evaluation, table 4-1](https://ibiblio.org/apollo/Documents/lvfea-AS506-Apollo11.pdf#page=57).

| Replay | Reference peak (lb/ft²) | Calculated peak | Error | Reference time (s) | Calculated time | Error |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Apollo 11 | 735.2 | 656.86 | −78.34 | 83 | 76.47 | −6.53 |
| STS-31 | 656.3 | 656.28 | −0.02 | 52.01 | 52.01 | 0 |

Both event clocks mark the reported times. STS-31 more closely reproduces the pressure peak from its flight data, a fitted quantity. This comparison excludes winds and actual atmospheric profiles. Estimated Mach at peak is about 1.13 against 1.08 reported. Other parts of the Apollo benchmark require separate evidence.

## Orbit and manoeuvres

The four element sets are Discovery, NORAD 20579. The nearby 20580 record is Hubble. Their UTC epochs in year and fractional day are [90114.57620854 in the archived satellite list](https://decnotes.datacellar.net/showtopic.php?conf=1559&topic=1073750900&userno=75028), [90115.92010824 in the NASA Prediction Bulletin, reply 457.113](https://decnotes.datacellar.net/showtopic.php?conf=1559&topic=1073745614&userno=75028) and [90117.10416666 and 90119.28139091 in CelesTrak’s Shuttle archive](https://celestrak.org/norad/archives/sts/sts-31.txt).

Satellite.js SGP4 supplies TEME positions in km. Rotation uses Greenwich mean sidereal time at launch and 86,164.0905 s per turn. We approximate UTC as UT1 and omit polar motion. Earth-fixed velocities come from differentiated WGS84 positions. Adding Earth rotation gives inertial velocity. Geographic latitude and ellipsoid height map to the 6,371 km display sphere with north along +Y and east at Greenwich along −Z.

Finite burns use 10 s or shorter fourth-order Runge–Kutta steps with J2 gravity. We integrate the 496.7 ft/s OMS-2 burn backwards from its cutoff, then the 33.5 ft/s circularisation and 571.2 ft/s deorbit burns forwards from their respective starts. Successive position estimates blend smoothly over elapsed seconds 52,000–64,000, 188,000–200,000 and 272,000–284,000. These transitions absorb drift and small manoeuvres. The model does not resolve individual station-keeping corrections or secular decay.

* After OMS-2 the sampled altitude range is 579.13–616.63 km against the summary’s 310.80 × 330.63 nmi (575.60–612.33 km). The nodal period is 5,786 s. Quoted apsides and instantaneous ellipsoid heights may use different Earth radii.
* Around deployment the range is 614.09–620.07 km and period 5,812 s. At release the height is 616.92 km against 333.06 nmi (616.83 km) and inertial inclination 28.485° against 28.453° nominal.
* Before deorbit the range is 606.85–619.35 km against 327 × 333 nmi (605.60–616.72 km). A fitted thrust direction 26.84956° outward from retrograde over 291 s reaches 400,000 ft at 13:19:29.280 UTC to within 0.1 m. The resulting inertial speed is 26,120.6 ft/s against 26,120 reported. Entry flight-path angle is −1.64°. Integrated ground distance is roughly 4,110 nmi against 4,121 in the summary, whose range convention is uncertain.

### Reserved observations

Run `node tests/test-sts31-orbit.mjs`. The [test data](../tests/test-sts31-orbit.mjs) give roll and frame identifiers, UTC and spacecraft nadirs from [NASA’s Gateway to Astronaut Photography](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=STS031&roll=72&frame=91). Substitute the corresponding roll and frame in the link. Photo centres are excluded. Of 119 candidate records we retained usable spacecraft positions below 28° absolute latitude, away from turnarounds, taking one per sampled UTC minute. The 66 retained positions span 24 April 20:53 to 29 April 07:28 UTC. None served as trajectory knots.

For each observation we bisect the geographic latitude crossing in the same direction within 150 s either side of the timestamp. Positive error means late. The baseline propagates only the day 117 elements over the entire sample.

| Direction | Count | Baseline bias / RMS / worst absolute (s) | Replay bias / RMS / worst absolute (s) |
| --- | ---: | ---: | ---: |
| Northbound | 5 | +5.028 / 9.706 / 18.521 | −4.314 / 5.945 / 12.007 |
| Southbound | 61 | +9.827 / 20.735 / 90.937 | −3.206 / 5.255 / 10.864 |

At the exposure timestamps longitude RMS falls from 1.137° to 0.299° and height RMS from 1.889 to 1.363 km. Final signed biases are +0.228° and +0.863 km, with worst absolute differences of 0.633° and 3.294 km. Using elements near the relevant manoeuvres reduces drift in both directions. The residual early bias accompanies an eastward longitude bias. No clock shift was applied. Whole seconds, tenths of a degree, repeated exposures per pass, sparse northbound data and possible common tracking inputs limit independence. The tests guard these results to 6 and 5.3 s RMS respectively. They cannot establish comparable accuracy for ascent, before the trim or after deorbit.

## Approach and rollout

The right-hand alignment turn, entry banks, heating time and approach attitudes are reconstructed. The approach fits edited TV calls near 14,000 and 6,800 ft above the field. Gear deployment begins 19 s before contact and locks 6 s later. [Period runway data, NTSB AAR-82-02 §1.10](https://www.ntsb.gov/investigations/AccidentReports/Reports/AAR8202.pdf#page=8) give 2,288 ft elevation and a 15,000 × 300 ft concrete runway. We use the [modern 23L threshold at Edwards](https://www.airnav.com/airport/KEDW) and about 238° true for historical Runway 22, with no geoid correction.

Main contact uses weight on wheels at 13:49:56.250 UTC, 1,176 ft beyond the threshold. The replay fits the report’s 3 ft/s descent and 180 knots (180.18 modelled). Nose contact follows 12 s later at 144.16 knots, allowing 20.29 m wheelbase to place the nose at 4,564 ft. Pitch rate reaches 2.9°/s at contact. Carbon braking starts at about 119 knots (119.12 modelled). The summary’s 8,874 ft rollout gives 2,704.80 m over 62 s. Both the report’s introductory narrative and the later summary give 10 s to nose contact. We prefer the weight-on-wheels signals in table I, also closer to the optical interval. The summary gives 4 ft/s, braking at 120 knots and a stop at 10,065 ft after 61 s. The replay uses the reported rollout length and ends 15 ft short of that stop station. The [TV audit](sts31-tv.md) retains the independent optical offsets.
