# Vostok 1 flight reconstruction

[Mission guide](missions.md#vostok-1) · [Event times](../src/spacecraft/vostok-events.mjs) · [Trajectory](../src/spacecraft/vostok-orbit.js) · [Numerical checks](../tests/test-vostok-orbit.mjs)

On **12 April 1961**, Yuri Gagarin launched from Site 1 at Tyuratam, now Baikonur, to test whether a human could function in orbit and return safely. The replay follows Vostok 3KA No. 3, **1961-012A** (catalogue 103), then Gagarin after ejection. The empty capsule has its own descent. Block E, the upper stage of Vostok-K No. E10316, is a separate object after T+687.10 s. The range documents call the launcher 8K72. The [Gagarin Cosmonaut Training Centre](https://www.gctc.ru/main.php?id=296) gives the more specific designation 8K72K.

## How the clock was set

The source collection *Первый пилотируемый полёт* (2011) reproduces the flight assignment, radio log, crew debrief and engineering reports. Page numbers below are the printed numbers.

- [Volume 1](https://ru.djvu.online/file/npXvqXn7zV0PS), pp. 428–432, documents 108–109, gives the planned heading, command sequence and masses. Pages 442–453 record the radio calls. Gagarin describes entry, ejection and the two canopies on pp. 482–484.
- [Volume 2](https://epizodsspace.airbase.ru/bibl/pervyi-pilotiruemyi/pp_book2.pdf#page=45) ([searchable text](https://ru.djvu.online/file/c5OWKbCfqjM34)), document 154, pp. 42–46, is OKB-1’s preliminary spacecraft report of 3 May. Document 158, pp. 59–69, is the range report of 13 May, including launch contacts and tracking analysis.
- [Gammal and Tuchin, Keldysh Institute preprint 15 (2025)](https://www.keldysh.ru/papers/2025/prep2025_15.pdf), tables 1–3, 5–7, 10–11, figures 1–2 and 8, compares reconstructed orbits and reproduces the launch card. Their work provides an initial state vector and checks on the orbital and entry solutions.

Subtract three hours from Moscow time. The replay treats these civil times as UTC and sets zero at **06:06:59.700**, using the more precise range report. OKB-1 gives 06:06:59. A **Recorded** marker can represent a command, a contact or a report. Minute-only calls use the start of that minute and may be many seconds from the physical event. Intervening motion is reconstructed throughout. Highlights skips gaps between scenes. Continuous playback preserves their spacing.

## At Site 1 and on the way up

The table uses SolSim’s registered Site 1 location, 45.9203° N, 63.3423° E, within 16 m of Keldysh table 3 (45°55′12.6″ N, 63°20′32.19″ E). The sighting azimuth is 34°37′59.2″ east of north. The local launch datum represents the table at approximately 125 m above sea level. The altitude display starts at zero and the ascent blends into geodetic height without modelling this 125 m difference separately.

The hatch closure switch is checked at 04:58 UTC. Gagarin reports refastening under way by 05:13. The radio log distinguishes lowering the platforms at 05:15 from withdrawing the erector at 05:35–05:37 and the towers around 05:40. The start key, launch sequence and ignition follow the firing card. The crew mentions the mast in the 06:06 minute. The exact mast, thrust ramp, pitch and roll histories are uncertain.

| Elapsed seconds | Evidence and treatment |
| --- | --- |
| 0 to 0.4 | NIIP-5 gives 3.5°–4.1° of support travel by 0.4 s. The reported prelaunch oscillation reached 13 mm at 0.9 Hz. |
| 115 to 120.70 | Booster reduction at about 115, separation command 119.50, execution 119.53, lower-link command 119.84, main cutoff command 120.08. Upper contacts on B and V opened at 120.68 and 120.70. G and D lack contact records. The range describes symmetrical departure. |
| 154.64 to 155.63 | Shroud release command at 154.64. Contacts 2 and 1 register at 155.55 and 155.63. The [ESA timeline](https://www.esa.int/articles/about-us/who-we-are/history/the-flight-of-vostok-1) rounds shroud departure to 156 s. |
| 305.20 to 306.25 | Radio control failed. The backup integrator commanded pressurisation at 305.20 (305.23 elsewhere in the report), 0.46 s later than planned. Preliminary cutoff followed at 306.25. Pages 64 and 69 disagree on fault onset, giving 117 and 177 s. The replay marks 117 as an estimate. |
| 312.42 to 313.50 | A recording failure lost the main cutoff and core separation times. Volume 1 p. 431 schedules Block E ignition at 311.74 and core cutoff at 312.74. Volume 2 p. 60 prints ignition at 321.42, yet pp. 61 and 68 show third-stage acceleration by 315 s and integrator data from 315.23. We treat 312.42 as a possible digit reversal and reconstruct the hot-staging interval around it. Keldysh §4 uses a Soyuz proxy at 287.48 s, earlier than the recorded pressurisation command. |
| 677.08 to 687.10 | Block E cutoff is 2.40 s later than planned. The release command at 687.08 precedes the measured push at 687.10. This places separation 1.2 s earlier than the rounded OKB-1 time of 06:18:28. |

Cubic Hermite segments give downrange, crossrange and height from the table to Block E cutoff. The final slope matches the orbital solution propagated backwards from the first whole second after separation. The model reaches about 46 kPa peak dynamic pressure at T+61.4 s and 10.87 km. At the staging command it reaches 58.53 km, 2.153 km/s and a 33.68° climb relative to the ground. By preliminary cutoff these estimates are 166.17 km, 5.692 km/s and 1.65°. **Absolute ascent errors remain unverified.** NIIP-5 p. 68 publishes deviations from a planned path and integrated thrust increments. Those cannot be substituted for absolute positions and speeds.

## Orbit and ground track

The integration begins from the first row of Keldysh table 11 at **06:18:27 UTC**. Convert its J2000 position and velocity to kilometres and kilometres per second, rotate to the equator of date and integrate central gravity plus Earth’s J₂ term. Fourth-order Runge–Kutta steps are at most eight seconds in coast and half a second during braking and atmospheric entry. Hermite interpolation gives intermediate states. Earth rotates at one turn per 86,164.0905 s from the epoch’s apparent sidereal angle. The aircraft-style instruments use Earth-fixed motion. Inertial speed adds Earth’s rotation.

Ground tracks use WGS 84 geodetic coordinates and height before projection onto the renderer’s 6,371 km sphere. At high latitude this distinction is substantial. The comparison heights below subtract the historical equatorial radius of 6,378.245 km from geocentric distance. At apogee this gives 327.07 km while the altitude instrument reads 344.15 km above the ellipsoid.

| Check | Reference | Model and residual |
| --- | --- | --- |
| Insertion near perigee and first apogee | OKB-1 p. 42, 181 and 327 km | 181.23 at separation and 327.07 km, +0.23 and +0.07 km |
| Inclination | OKB-1, 64.95° | 64.933° in J2000, −0.017°. The equator of 1961 gives 64.812°, −0.138°. The source does not specify the reference equator. |
| Period | OKB-1, 89.44 min | The track window uses the reported 5,366.4 s. The osculating two-body period from the state vector is 5,364.35 s, −2.05 s. Braking precedes a complete free revolution. |
| Inertial speeds | [Training centre](https://www.gctc.ru/main.php?id=924), 7,843 and 7,671 m/s at the apsides | 7,833 m/s at release and 7,663 m/s near apogee, −10 and −8 m/s |
| Apogee time | Keldysh table 10, 07:02:45 | 07:02:40.7, −4.3 s. Gagarin reports apogee at 07:04. |
| Exit from shadow | Gagarin’s 07:09:15 call | Solar centre crosses the simulated spherical horizon at 07:09:03.3, −11.7 s. This call helped constrain the published orbit. |

OKB-1’s 181 × 327 km supersedes the initial 175 × 302 km announcement repeated in the range report. The orbital solution uses the published state derived in part from the apsides, reported apogee, shadow exit and landing area. The close agreement on those quantities measures the fit.

### Independent reconstruction check

Run `node tests/test-vostok-orbit.mjs`. The 16 timed parallels of the Energia reconstruction (Keldysh table 7) are held out of this model. They are another reconstruction of the same flight. **No raw 1961 timed crossing series was found in the cited records.** The comparison baseline is the earlier Joel Runes TLE (listing 1) propagated with SGP4. There was no previous SolSim Vostok trajectory. Each residual is model crossing time minus Energia time on the same leg, in seconds. Positive means late. Longitude errors are evaluated at the reference UTC with wrap at 180°.

| Leg | Samples | Baseline bias / RMS / worst absolute (s) | Replay bias / RMS / worst absolute (s) | Worst absolute longitude, baseline → replay |
| --- | ---: | ---: | ---: | ---: |
| Northbound | 6 | +55.46 / 55.55 / 61.56 | −37.12 / 37.38 / 46.04 | 9.50° → 2.42° |
| Southbound | 10 | +58.81 / 59.80 / 66.49 | −34.87 / 36.42 / 63.22 | 9.38° → 2.83° |

Both legs run early against Energia. Table 11 places the Energia and Keldysh solutions over 190 km apart at the same epoch. Their different orbital phases and the shallow latitude slope near the southern turning point make second-level agreement unlikely. Shifting the clock to erase this bias would move the reconstructed dawn away from the cabin report. The tests retain the differences and check both directions separately.

## Braking, descent and two landings

OKB-1 pp. 44–45 distinguishes TDU pressurisation at 07:25:04.2, the start command 2.2 s later, operating thrust after another 1.5 s, falling pressure at 42.2 s and timer cutoff at 44 s. The power curve integrates to 132 m/s, the onboard estimate in Keldysh table 1, against a planned 136 m/s. The simulation fits a 9° inward cant and 1° out-of-plane component to the landing region. These angles are estimates. The timer inhibited normal separation and residual gas accelerated the pitch motion to about 6°/s. ESA describes a wire bundle. We follow the engineers’ diagnosis and keep the modules together until the probable thermal release around 07:36, roughly a minute after Gagarin’s estimate.

The entry model uses a 500 kg/m² ballistic coefficient and log-interpolated [US Standard Atmosphere 1976 density, table 1](https://www.pdas.com/bigtables.html). Against Keldysh §5’s instantaneous-impulse solution, the finite burn and simplified drag model give a 100 km crossing 15.2 s later, at −2.041° against −2.013° inertial flight-path angle, and the 7 km ejection about 40 s earlier. Peak drag is about 8.9 g. Gagarin estimated over 10 g and reported a few seconds of grey vision. Neither the precise acceleration history nor the time of the thermal release is verified.

The [training centre’s recovery description](https://www.gctc.ru/main.php?id=296) and volume 1 pp. 198 and 482–484 constrain the two-second hatch delay, 20 m/s seat impulse and the nominal chute heights. The capsule deploys a drogue at 4 km and main at 2.5 km. The pilot leaves the seat at 3.5 km. The reserve releases at 2 km, hangs loose and then fills. OKB-1 confirms loss of the survival kit and descent under both canopies. Exact opening times, wind, chute inflation and intermediate descent speeds are interpolated. Terminal speeds are about 11 m/s for the capsule and 5 m/s for Gagarin.

OKB-1 p. 42 gives **07:48 UTC for the sphere and 07:53 for the pilot**, about 106 minutes from launch. The [public account](https://www.gctc.ru/main.php?id=924) gives 07:55 and 108 minutes. The replay uses the separate engineering times and the reported pilot position, 51°16′ N, 45°59′ E. The capsule lies 1.5 km away as estimated in that report. Its bearing is illustrative. Gagarin estimated roughly 4 km from the air. The last 20 seconds hold on the field. ESA describes his encounter with a woman and a girl but does not fix its time.
