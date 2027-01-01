# Artemis I historical checks

[Replay audit](artemis.md) · [Ascent, orbit and entry](artemis-orbit.md) · [Source readings and tests](../tests/test-artemis-history.mjs) · [Paired flight clips](media/artemis-transfer.mp4)

## What was compared

Each replay is checked against records of its own flight. Apollo 11 went into a low lunar orbit and landed astronauts. Orion made two low passes and a much higher retrograde arc. The comparable tasks are reaching orbit, leaving Earth, passing the Moon, returning and surviving entry. The checks cover the vehicles that fly those legs. Apollo’s surface expedition and Orion’s uncrewed experiments have no direct counterpart.

At Kennedy, [NASA SP-4029, launch site table](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4029.pdf#page=276) gives 28.608422° N, 80.604133° W for Apollo 11. SolSim uses 28.6084° N, 80.6041° W, a 4.04 m horizontal difference on WGS84. Artemis retains all six places in the [LC-39B reference](artemis-pad.md#location-and-height), within 1 cm numerically. This measures coordinate rounding. Neither reference locates every support on launch day. In particular the historical 39B position in SP-4029 was for the Saturn era. The SLS installation uses the later reference.

For liftoff to injection, see the [launch comparison](artemis-orbit.md#ascent-comparison-with-apollo-11). Both sets of Max Q and first separation markers agree with the selected flight reports at published precision. The difference shows up in the actual pressure curves and the motion through the events. The [hardware audit](artemis-vehicle.md) checks physical release separately. The [entry comparison](artemis-orbit.md#apollo-11-entry-comparison) repeats this distinction for guidance, heating and recovery.

## Tracking updates outside the fit

These readings did not set the trajectory knots. They test agreement with separately published tracking summaries. Public affairs updates can share an underlying navigation solution with the flight reports. They are not an independent radar survey. A delay of minutes in a callout can shift the quoted position by hundreds of kilometres.

- **Apollo 11** uses 49 paired distance and speed readings in the [public affairs transcript](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11transcript_pao.html). The test lists the selected GET hours and minutes, from 17 h 33 min through 194 h 22 min. It treats the named time as the start of the minute and measures height above the named body. One nautical mile is 1.852 km and one foot is 0.3048 m. The 75 h 26 min callout gives 9,066 miles between much closer fixes, so it is excluded. Apollo’s position during the lunar approach depends on the Earth–Moon distance. The test uses the same Astronomy Engine lunar range as the renderer.
- **Artemis I** uses NASA’s [November](https://www.nasa.gov/blogs/artemis/2022/11/) and [December](https://www.nasa.gov/blogs/artemis/2022/12/) flight-day updates. The test lists all 20 epochs and readings, from day 4 through day 25. Day 7 gives lower bounds only and day 10 has no comparable timed triplet. Two further Earth ranges reported as lower bounds are omitted from the height calculation. A statute mile is 1.609344 km. Earth height uses the WGS84 ellipsoid. Lunar height is distance from the lunar centre less 1,737.4 km. The daily speeds use the geocentric inertial vector even inside the lunar sphere. For example, [day 19](https://www.nasa.gov/blogs/missions/2022/12/04/artemis-i-flight-day-19-orion-prepares-for-close-lunar-flyby-teams-examining-power-conditioning-issue/) reports 3,076 mph when the two computed speeds are about 3,077 mph relative to Earth and 897 mph relative to the Moon.
- **Time** uses the printed minute, even for “just after” and “shortly before”. Use UTC−6 for Houston, including unzoned daily updates, and UTC−5 where EST is explicit. [Day 13](https://www.nasa.gov/blogs/missions/2022/11/28/artemis-i-flight-day-13-orion-goes-the-max-distance/) at 8 p.m. EST therefore falls on 29 November in UTC. No per-reading time shifts were fitted.

Errors are replay minus report. RMS is the square root of the mean squared error. Worst is the largest absolute difference. Speed rows use Earth-relative speeds on both sides. The lunar row compares the same quantity, height above the Moon, on both sides. The two overall Earth rows pool all applicable observations, so the samples overlap the directional rows.

| Check | Apollo n | Bias | RMS | Worst | Orion n | Bias | RMS | Worst |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Outbound Earth height (km) | 9 | −4,752.06 | 5,497.40 | 9,064.46 | 2 | +498.43 | 709.06 | 1,002.75 |
| Outbound speed (m/s) | 9 | +70.81 | 92.94 | 236.12 | 2 | −4.37 | 6.11 | 8.64 |
| Lunar height (km) | 13 | +667.69 | 3,572.53 | 10,477.69 | 13 | +355.90 | 1,223.87 | 4,394.16 |
| Returning Earth height (km) | 27 | −637.37 | 3,086.22 | 6,057.03 | 5 | +512.43 | 1,237.07 | 2,620.74 |
| Returning speed (m/s) | 27 | +310.88 | 482.50 | 1,155.23 | 5 | −2.09 | 7.01 | 15.26 |
| Overall Earth height (km) | 36 | −1,666.04 | 3,833.92 | 9,064.46 | 18 | +276.03 | 731.66 | 2,620.74 |
| Overall Earth speed (m/s) | 36 | +250.86 | 420.43 | 1,155.23 | 20 | −1.09 | 6.86 | 19.14 |

The lunar interval spans Apollo readings at GET 71–145 h and Orion readings from 21 November through 5 December. The largest Orion lunar residual is the [day 20](https://www.nasa.gov/blogs/missions/2022/12/05/artemis-i-flight-day-20-orion-conducts-return-powered-flyby/) update. The largest Earth residual is [day 24](https://www.nasa.gov/blogs/missions/2022/12/09/artemis-i-flight-day-24-orion-heads-home/). Both remain in the test. The transcript samples are unevenly spaced, and the last hours of Apollo’s accelerating return have more observations. The comparison supports closer agreement in each sampled interval. The sample sizes and timing precision preclude assigning these errors to every instant.

At maximum distance the model gives **268,563.08 mi above Earth**, agreeing with the nearest mile on day 13. The corresponding distance from the centre is 438,585.55 km. At the two lunar passes the [height errors](artemis-orbit.md#orion-in-space) are +0.40 and +1.55 km. The [held-out vector and northbound and southbound crossing tests](artemis-orbit.md#interpolation-checks) measure a different uncertainty, the reproduction of a filtered record.

## Four reference changes

NASA’s day 8 and 18 accounts put the boundary at about **39,993 statute miles above the Moon**. Solving for this altitude on the interpolated trajectory gives four crossings. Use the first integer second at or after each crossing. All four markers are reconstructed. The previous model used a 70,000 km centre distance on the outer legs and stayed lunar throughout the distant arc.

| Date and flight log | Direction | Log UTC | Previous UTC | Revised UTC | Revised minus log |
| --- | --- | --- | --- | --- | ---: |
| [20 Nov, day 5](https://www.nasa.gov/blogs/missions/2022/11/20/artemis-i-flight-day-five-orion-enters-lunar-sphere-of-influence-ahead-of-lunar-flyby/) | In | 19:09 | 17:56:17 | 19:09:06 | +6 s |
| [23 Nov UTC, day 8](https://www.nasa.gov/blogs/missions/2022/11/23/artemis-i-flight-day-eight-orion-exits-the-lunar-sphere-of-influence/) | Out | 03:49 | Missing | 03:49:08 | +8 s |
| [3 Dec, day 18](https://www.nasa.gov/blogs/missions/2022/12/03/artemis-i-flight-day-18-orion-re-enters-lunar-sphere-of-influence/) | In | 22:45 | Missing | 22:50:31 | +331 s |
| [6 Dec, day 21](https://www.nasa.gov/blogs/missions/2022/12/06/artemis-i-flight-day-21-orion-leaves-lunar-sphere-of-influence-heads-for-home/) | Out | 07:29 | 08:27:36 | 07:29:46 | +46 s |

On 3 December the spacecraft was still about 48.5 miles outside the adopted boundary at the reported time. The replay preserves the fixed geometric definition across both passes. For the two inward crossings the signed bias is +168.5 s, RMS 234.09 s and worst 331 s. For the two outward crossings the bias is +27 s, RMS 33.02 s and worst 46 s. These radial crossings differ from equator crossings. Neither is a sudden change in physical acceleration. The readouts and gimbal change reference together while the camera blends over four hours.

## Viewing geometry

The [day 14 thermal test](https://www.nasa.gov/blogs/missions/2022/11/29/artemis-i-i-flight-day-14-deep-space-testing-continues/) and [Orion navigation team](https://www.nasa.gov/podcasts/houston-we-have-a-podcast/navigating-deep-space/) describe the normal tail-to-Sun attitude. A previous broadside coast was 90° away from that nominal orientation. The revised model aligns the tail with the spacecraft-to-Sun vector and slews the whole frame for five main and five deep-space auxiliary manoeuvres. It omits discrete optical navigation attitudes and the temporary thermal test offset of up to 20°. The comparison tests nominal pointing. It cannot establish actual roll from a position record.

On 28 November, compare the angle between the two centre directions with the sum and difference of the apparent radii. Using spherical radii of 6,371 and 1,737.4 km gives first contact at 16:05:24 UTC, full coverage from 17:23:58 to 18:17:18 and final contact at 19:35:45. The old 17:04:19 bookmark fell inside the partial phase. These are geometric predictions from reconstructed positions. Terrain profiles, atmospheric refraction, light time and the offset between Orion’s centre and the camera are neglected. The [camera tests](../tests/test-artemis-cameras.mjs) check all four contacts and the view on desktop, portrait and landscape screens.
