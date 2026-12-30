# Four flights at Kill Devil Hills

[Mission guide](missions.md#wright-flyer) · [Airframe](wright-airframe.md) · [People](wright-people.md) · [Field](wright-site.md) · [Replay audit](wright-audit.md)

## Date and scope

On 17 December 1903 the Wrights tested whether their single-seat powered biplane could lift itself from level ground and sustain controlled flight. The December 14 attempt on the slope belongs to the introduction. The [1903 machine](https://www.si.edu/object/nasm_A19610048000) carried its prone pilot, engine, fuel and recording instruments. There was no passenger, booster, catapult or onboard landing carriage. The [launching truck](wright-site.md) ran underneath the skids.

Read [Orville’s diary, 17 December, scan from page 2](https://www.loc.gov/static/classroom-materials/inventive-wright-brothers/documents/journal.pdf#page=2) alongside the [full transcription, paragraphs beginning with the engine run through the telegram](https://www.wright-brothers.org/History_Wing/Wright_Story/Inventing_the_Airplane/December_17_1903/Orville_Wrights_Diary.htm). It distinguishes eyewitness estimates from timings, gives the order of repairs and identifies the gusts and damage. The [brothers’ public statement of 6 January 1904, clipping on page 1](https://tile.loc.gov/storage-services/service/mss/mss46706/mss46706-06007/mss46706-06007.pdf#page=1) gives the wind measurements, rail run and height estimates. The [National Park Service wayside, audio description of the four path diagrams](https://www.nps.gov/places/3-four-powered-flights.htm) provides the consistent set of display distances and times used here.

## Clock and observations

Interpret the local clock as Eastern standard time, five hours behind Greenwich. For the simulator, UTC is a retrospective label for that time scale. Zero is 15:35 UTC. The diary associates 10:35 with getting aboard, and the third trial time is explicitly approximate. The [timeline](../src/spacecraft/wright-events.mjs) places each lift at the reported trial minute. All absolute event instants therefore carry the **Reconstructed** label. The diary gives the fourth flight’s duration as 59 s.

| Trial | Pilot in the record | Local time | Elapsed lift to first contact (s) | Airborne time | Ground range | Mean along-track speed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Orville Wright | 10:35 | 0–12 | about 12 s | 120 ft · 36.576 m | 3.048 m/s |
| 2 | Wilbur Wright | 11:20 | 2700–2712 | about 12 s | about 175 ft · 53.340 m | 4.445 m/s |
| 3 | Orville Wright | 11:40 | 3900–3915 | 15 s | about 200 ft · 60.960 m | 4.064 m/s |
| 4 | Wilbur Wright | 12:00 | 5100–5159 | 59 s | 852 ft · 259.6896 m | 4.402 m/s |

Conversions use 0.3048 m per foot and 0.44704 m/s per mph. Extra decimals preserve the conversion. The diary and marker estimates have much lower precision.

- **Flight 1** · The stopwatch ran on. Orville reports a sensitive forward elevator and repeated climbs to about 10 ft. The first landing damaged a skid and the cutoff lever. The machine was repaired before the next flight. The small break and repair are described in the guide.
- **Flights 2 and 3** · The diary gives no measured second range and says the time was similar to the first. The [NPS teaching exercise](https://www.nps.gov/teachers/classrooms/distance-speed-and-time-of-the-first-flight.htm) uses 13 s for trial two. A [NASA historical account, PDF page 6](https://ntrs.nasa.gov/api/citations/19740023386/downloads/19740023386_Update.pdf#page=6) gives different figures again. Choosing the wayside means a difference of −1 s against the exercise. On the third flight a gust lifted the left wing and pushed the machine right. The corrective roll brought that same wing to the ground first. The [third photograph](https://www.loc.gov/pictures/item/2001696558/) precedes the gust according to the diary.
- **Flight 4** · The pitching eased after roughly 300–400 ft, resumed at a small rise around 800 ft and ended with a dive. The front frame broke. The [telegram to Milton Wright](https://www.loc.gov/item/today-in-history/december-17/) gives 57 s. The diary and NPS agree on 59 s. The model uses the original 852 ft, which converts to 4.0896 m more than the 255.6 m printed alongside that range in the Smithsonian catalogue. The later wind accident near camp broke mountings and ribs. It is described after the landing, separately from the visible impact damage.

The timeline keeps the entire interval from 15:34:36 to 17:01:10. Each return to the rail takes place off screen. The clock and Sun continue while the last landing pose holds. The guide skips only [19, 2687), [2719, 3887) and [3922, 5087) seconds in **Highlights** at 1×. This leaves 193 s of action. The crew models illustrate the jobs across the four runs. Historical identities appear in the text and archival stills.

## How the model moves

The [flight model](../src/spacecraft/wright-flight.js) tracks a point on the skid plane above the middle of the launch truck. The local frame uses metres north, up and east. Its origin is under the truck at rest. Use the [first-flight boulder](https://www.nps.gov/places/000/first-flight-boulder.htm) as an approximate reference, with the [marker location](https://www.hmdb.org/m.asp?m=257170) providing a scale check. Witnesses helped re-establish the site years later. The model puts takeoff 12.192 m north of the origin, at 36.01985° N, 75.66875° W. Ground distance means northward displacement since lift, ending at first contact. Sideways motion, the launch run and a short skid after impact are excluded.

The WGS84 meridional and transverse radii convert the local displacements to geodetic coordinates. A level 3 m elevation is assumed for the simulator interface. Displayed height is the skid point’s rise above its settled position on level sand. It does not subtract local relief at the hummock. The rotating-Earth velocity includes lateral drift. **Ground speed** uses the two horizontal components, **Travel** includes vertical motion, and **Top** follows the airframe’s up axis. No orbital elements, crossing statistics or inertial speed estimates apply.

The roll accelerates uniformly from rest over seven estimated seconds. The diary places release near the beginning of the fourth 15 ft rail section. That suggests roughly 45 ft, compared with the 40 ft stated explicitly in January. We use 40 ft. The two-hub truck inherits the forward velocity and coasts separately. During flight an exponential speed change with a 2 s time constant fits the total northward range. Shape-preserving cubic segments interpolate estimated height, pitch and roll. Attitude and the lowest support on the tilted airframe determine contact. A short braking interval, rocking, elevator inputs and control lag illustrate the sequence. This is a kinematic reconstruction. No continuously measured attitude or aerodynamic force history survives in the cited sources.

The wind is taken as northerly at 22, 21, 21 and 20½ mph. The endpoints come from the brothers’ anemometer at 4 ft. The two intervening winds are interpolated estimates. The weather station at 30 ft reported 27 and 24 mph at the endpoints. Adding the headwind to the northward velocity before taking the three-dimensional magnitude gives estimated airspeed. The gust affects attitude and sideways motion without a measured gust-speed input.

The diary specifies 1,071 engine turns on the last run, including seconds on the rail and about half a second after the landing. The recording watch slipped on impact. We use a one-second linear coast to rest, equivalent to half a second at steady speed. The counter therefore constrains 66.5 equivalent seconds to about 966 rpm. The [chain drive](wright-airframe.md) turns the two propellers oppositely at 8/23 of this rate. Earlier runs reuse that estimate. The engine is already warm at the opening frame. No fuel-remaining record supports a gauge.

## Fit and separate checks

[Regression tests](../tests/test-wright-flight.mjs) sample at 0.01 s. Use model minus reference for signed differences. All four along-track ranges and durations are inputs, with less than 0.001 m and 0.001 s numerical residual respectively. They establish the endpoints only. The model also uses the reported height bands, steadier portion and rise to place its keyframes.

| Flight | Peak indicated height | Integrated air path | Interpretation |
| --- | ---: | ---: | --- |
| 1 | 2.909 m · 9.54 ft | 154.97 m | Within the 8–10 ft band |
| 2 | 2.909 m · 9.54 ft | 166.30 m | Estimated from the account of similar pitching |
| 3 | 4.029 m · 13.22 ft | 202.86 m | Within the 12–14 ft gust estimate |
| 4 | 2.849 m · 9.35 ft | 800.84 m | Steadier by 357.4 ft, rise at 799.6 ft |

- The first landing position was checked against the diary’s separate estimate of about 100 ft beyond the rail. The model gives 101.80 ft, or +1.80 ft. This comparison depends on the inferred truck starting position and what part of the machine was measured.
- The seven-second roll implies 7.79 mph at release from the truck, inside the diary’s 7–8 mph estimate. The assumed roll duration and the estimated exposure time both reflect these observations. The [first plate](https://www.loc.gov/pictures/item/00652085/) comparison gives 2.03 ft indicated height at T+0.95 s. The [Library’s background account](https://www.loc.gov/pictures/collection/wri/background.html) places the machine about two feet in the air.
- The January account puts the last flight slightly beyond half a mile through the air. Independently integrating the reconstructed relative speed yields **3.83 m below** the half-mile threshold of 804.672 m. Raising the mean headwind by 0.15 mph would add about 4 m over 59 s. The replay retains the reported near-ground wind. There is no measured vertical wind profile along the flight path.
- The [camera fit and retest](wright-audit.md) check registration against the same first-flight negative. That image informed the geometry, so those residuals cannot certify the full path. No interpolation is used to infer extra flights outside the recorded day.
