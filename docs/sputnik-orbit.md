# Sputnik 1 flight reconstruction

The replay follows **1957 α2**, the 83.6 kg satellite also catalogued as 1957-001B. The much brighter object that many observers saw was **1957 α1**, the spent R-7 core. Its orbit decayed faster. The [catalogue entry for both objects](https://celestrak.org/satcat/1957/1957-001.php) distinguishes their flight histories.

## Launch and staging

[Asif Siddiqi’s launch account](https://www.thespacereview.com/archive/3344-1.html) gives 19:28:34 UTC on 4 October 1957 and an azimuth of 34° 37′ 59.2″ east of north. The [event list](../src/spacecraft/sputnik-events.mjs) follows the [17 October 1957 range report to Korolev](https://rvsn.info/library/docs/doc_1_1028.html). The **Recorded** badge applies to the event time. Camera angles, the ignition ramp, tower travel and the estimated peak in dynamic pressure are reconstructions.

| Elapsed time | Event |
| --- | --- |
| T+5 s | The pitch error reaches half a degree. The steering system corrects it by 8 s. |
| T+6.07 s | Booster main thrust command. Block G reaches full thrust about 1.2 s later than the others. |
| T+16 s | A propellant control fault increases kerosene consumption. |
| T+109.94 s | The four side engines receive the throttle reduction command. |
| T+116.38 s | The staging command shuts off the side steering chambers. |
| T+116.71 s | The lower links receive the release command. The last link breaks 0.17 s later. |
| T+117.005 s | The booster main engines receive the cutoff command. The upper joints release about half a second later. |
| T+293.9 s | Core chamber pressure starts to fall. |
| T+295.59 s | The emergency turbine contact shuts down the core. PS-1 is still attached. |
| T+314.5 s | The nose cap and satellite separate. The transmitters switch on. |
| T+325.44 s | The core receives the reflector deployment command. |

## Optical tracking and insertion

The [trajectory](../src/spacecraft/sputnik-orbit.js) starts at 45.9203° N, 63.3423° E on SolSim’s 6,371 km sphere. The [optical log](../src/spacecraft/sputnik-optical.mjs) reproduces 17 observations from section II.1, tables 1 and 2 of the range report. Two times printed as 287,12 and 288,12 are interpreted as 287.112 and 288.112 s to preserve the one-second cadence. The optical record ends at 295.112 s. Table 3 extrapolates the position to the shutdown command at 295.59 s. [Afanasyev’s later account](https://www.astronaut.ru/bookcase/books/afanasiev3/text/05.htm) puts the main cutoff command at 294.6 s and orbital insertion at 295.4 s. The [historical audit](sputnik-history.md) explains which times the replay uses.

Open **Ground track → Range log** during ascent to compare the 17 derived altitudes or 16 reported speeds with the model. Select a time to pause at the corresponding point in flight.

The model interprets X as distance along the firing azimuth, Y as height above the launch tangent and Z as distance to the right, all in the rotating launch frame. Altitude follows from `hypot(X, 6371 + Y, Z) − 6371` in kilometres. At staging this gives 58.0 km and 2.189 km/s. The shutdown coordinates of 733.685, 187.552 and 5.868 km give an altitude of 228.465 km. The launch tangent lies about 41 km above the curved surface this far downrange.

Cubic Hermite segments use reported positions, speeds and flight path angles at 110, 116.38 and 285.112 s. Other points, lateral rates and the pitch program are estimates. Combining the reconstructed Earth-relative speed and a standard atmosphere puts peak dynamic pressure near T+61 s at about 11 km altitude. The last segment reduces acceleration as fuel runs out and joins the rotating orbit at matching position and velocity. The tabulated speeds and position differences disagree, so a smoothed track cannot match both exactly. The largest three-dimensional differences from the two optical series are about 53 and 318 m. The largest speed differences are 48 and 82 m/s. These figures describe the fit in the two short observing windows. The unobserved portion of the climb is less certain.

The range report estimates 7,713 m/s plus 25 m/s from the residual impulse. The resulting 7,738 m/s agrees with the discrepancy column in table 3, which prints 7,733 m/s in the speed column. The model instead derives its final velocity from the observed orbit. It gives about **7,775 m/s relative to Earth** and **7,974 m/s in inertial space**. The local climb angle at cutoff is 0.40°. Afanasyev reports 7,780 m/s in the launch frame after residual thrust and a climb of 0°24′. The [Space Research Institute history](https://iki.cosmos.ru/sites/default/files/publications/2007pervaya_r.pdf#page=37) also gives 7,780 m/s. In the simulation `flight.speed` is always Earth-relative, while `flight.inertialSpeed` and `pos.velocity` include Earth’s rotation.

## The first three weeks

The [published initial orbit](https://ntrs.nasa.gov/api/citations/19850026836/downloads/19850026836.pdf#page=3) was about 228 × 947 km at 65.1°. The replay starts with a nodal period of 96 minutes 10.2 seconds. The range report fixes the shutdown position at 228.465 km. At that point the rocket was still climbing. Combining that position with the initial orientation and apogee gives a perigee of **225.30 km**. The first low point reached after launch is about 225.27 km at T+5,950 s.

### Why the two directions disagreed

The previous fit treated 40° N as the angle from the equatorial plane to the satellite. A geographic parallel on the flattened Earth has a different angle. Assuming a radial projection onto [WGS 84](https://earth-info.nga.mil/?action=wgs84&dir=wgs84), **40° geographic north corresponds to 39.81061° geocentric north**. The [latitude conversion](https://proj.org/en/stable/operations/conversions/geoc.html) uses `tan(geocentric) = (1 − f)² tan(geographic)`, where `f` is flattening.

The satellite reaches the lower angle earlier on the way north and later on the way south. Fitting only the northbound times masked the mistake on that leg and nearly doubled its effect on the return. Correcting latitude and refitting the old phase curve brought the southbound root mean square error from 7.05 s to about 2.45 s. The remaining error varied with date.

The [IGY reports](https://www.academia.edu/32383860/IGY_Satellite_Report) give a geographic, radial definition for the Sputnik 2 ephemeris in Adams, Briggs and Upton, p. 40. The accessible Sputnik 1 text in report 8 gives 40° N without an explicit definition. Applying the same convention to Sputnik 1 and using a modern reference ellipsoid are reconstruction choices. SolSim converts the launch latitude too. It computes speeds in the physical frame before projecting the local axes onto the spherical globe.

### Reproducing the fit

Run `node scripts/sputnik-fit.mjs` to reproduce the coefficients, cross-validation and residuals from the IGY elements and [radio observations](../src/spacecraft/sputnik-tracking.mjs).

1. **Orientation.** The four intervals in IGY report 8, part I, table 1, all give a perigee motion of −0.27° per day. Projecting the four arguments back to cutoff gives 50.70–50.72°. The replay uses their mean of 50.71046°. This also recovers the published 0°24′ climb. The node continues to regress westward by just over 3° per day under J₂, the leading effect of Earth’s equatorial bulge.
2. **Travel time around the ellipse.** Estimate the mean eccentricity at each epoch from its nodal period, inclination, argument of perigee and perigee height in statute miles. Use the ellipsoid radius in the perigee direction and invert the first-order J₂ rate for mean argument of latitude. A linear fit in days since cutoff gives approximately `0.0490200 − 0.0000925453 × days`. The replay blends into that fit by the first northbound fix and out over the week following radio silence.
3. **Phase.** For each northbound time in table 3, calculate the argument of latitude from the geocentric parallel and 65.1° inclination. Subtract the perigee argument, convert true anomaly to mean anomaly and add the perigee argument back. Unwrap the result in revolutions. Fit a polynomial by least squares. Leaving each observation out in turn gives RMS prediction errors of 0.586 s for degree three, 0.335 s for degree four and 0.436 s for degree five. The replay uses degree four.
4. **Continuity.** A cubic segment joins the shutdown phase and period to the first northbound fix. The fitted phase runs through the final observation. After radio silence the integrated rates take over and the perigee drift returns gradually to the secular J₂ estimate. All sampling uses absolute elapsed time and supports reverse playback.

The mean IGY elements and the published extreme heights imply somewhat different ellipses. In particular, the first IGY perigee estimate of 151.5 statute miles is about 244 km, above the range report’s cutoff height. The replay uses the IGY elements to calculate angular motion and separately constrains radius at each true anomaly using the launch and decay heights. This is an empirical reconstruction. It does not enforce exact two-body dynamics or provide a precise ephemeris everywhere.

## Checks and limits

Open **Ground track → Radio log** to compare observations and model times. Select any observation to pause at its timestamp. The 25 distinct southbound observations in table 2 were held out of the phase fit. One 23 October row is duplicated in the transcription. The original IGY elements drew on both directions, so the southbound comparison is only independent of the phase fit.

| Crossings | Previous RMS | Current RMS | Previous largest error | Current largest error |
| --- | ---: | ---: | ---: | ---: |
| Northbound · 27 | 0.345 s | 0.291 s | 0.995 s | 0.848 s |
| Southbound · 25 | 7.054 s | 0.768 s | 11.607 s | 2.400 s |

Southbound errors now range from 0.445 s early to 2.400 s late. The largest is the 12 October 11:58:50 UT observation. The next southbound crossing is 5,758 s later in the table and 5,755.44 s later in the replay. That 2.56 s difference over one circuit rules out a simple clock offset as a complete explanation. These errors describe crossings of a single parallel. They do not establish global position accuracy.

- Longitude comes from the launch geometry, precession and Earth rotation. [Uyeda et al., figure 3](https://www.nict.go.jp/publication/journal/05/020/Journal_Vol05_No020_pp135-141.pdf#page=4) plot three successive ascending equator crossings on 5 October near 129°, 105° and 80° E at 12:57, 14:33 and 16:09 UT. The model crosses near 130.6°, 106.3° and 82.0° E, within a minute of each plotted time. The chart has a 10° grid and gives only an approximate longitude check.
- At 00:00 UT on 15 October the model gives a 95 min 50 s period, shortening by 2.27 s per day, and a perigee near 221 km at 42.5° N. [King-Hele’s retrospective estimates, table 1](https://academic.oup.com/gji/article-pdf/74/1/7/2584782/74-1-7.pdf#page=5), give 95 min 49.6 s, 2.3 s per day, 224 ± 5 km and about 47° N. The difference in latitude reflects the choice of the earlier IGY orientation. The model uses a smooth precession rate, while the IGY team fitted separate elements to four intervals.

## Decay and re-entry

The [radio beacons](https://www.itu.int/en/ITU-R/space/Documents/RegulatoryProceduresSmallSats.pdf#page=21) alternated between 20.005 and 40.002 MHz. The last northbound observation in the radio log is at 23:15:37 UT on 25 October. The replay estimates radio silence at 00:00 UT on 26 October. The exact time is uncertain.

The [December 9 estimate](https://djvu.online/file/jFZl4J8mutqzO) gives an apogee near 600 km and a 92.7-minute period. [King-Hele, table 2](https://djvu.online/file/raBEGf36i2gfZ), gives a 216 × 865 km orbit in late October and 196 × 462 km at 65.0° and 91 minutes on 25 December. The model interpolates between these estimates. Precession and decay continue through a three-minute illustrative descent from roughly 120 to 69 km. The final orbit heights, deceleration and point of burn-up are estimates. [NASA’s history office](https://www.nasa.gov/wp-content/uploads/2023/11/nltr24-4.pdf#page=13) discusses the uncertainty surrounding the return on 4 January 1958. The replay ends 92 days after launch. The replay counts modelled turns since insertion and reaches orbit 1,417 during the illustrative descent. The count and geographic track grow more uncertain after radio contact ends.

Run `node tests/test-sputnik-orbit.mjs` to check the flight log, optical measurements, trajectory, radio passes, longitude, daylight transitions and orbital decay.
