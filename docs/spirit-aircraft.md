# Ryan NYP · Spirit of St. Louis

[Mission guide](missions.md#spirit-of-st-louis) · [Flight reconstruction](spirit-flight.md) · [Model](../src/spacecraft/spirit-model.js) · [Geometry tests](../tests/test-spirit-model.mjs)

## The aircraft that left New York

Ryan built N-X-211 around a single Wright J-5C Whirlwind and a long, strut-braced Clark Y wing. Three wing tanks and two forward fuselage tanks carried the petrol. From the cockpit behind them the pilot could look out through either side or use a small periscope on the left. The silver fabric and patterned aluminium carry black lettering. The reconstruction omits the flags added for later tours.

- Donald Hall, Ryan chief engineer, [NACA Technical Note 257, July 1927](https://ntrs.nasa.gov/api/citations/19930080998/downloads/19930080998.pdf#page=8), printed pp. 7–9 and 11, gives the fuel arrangement, dimensions, stock engine and rated 223 bhp at 1,800 rpm. The first specification uses 425 US gal and 5,135 lb. The departure sheet on p. 11 gives **450 US gal and 5,250 lb** at New York. The latter describes the replayed flight.
- [Hall, figures 10–14](https://ntrs.nasa.gov/api/citations/19930080998/downloads/19930080998.pdf#page=23), show the engine, split undercarriage, name panel, upper wing and rudder. [The American Boy, June 1928, p. 29](https://www.gruppofalchi.com/files/16---MODEL-AIRPLANES---THE-AMERICAN-BOY-.pdf#page=30) reproduces three views scaled from Ryan drawings. Their proportions inform the wheel track, lift struts, cabin, rear deck compass generator, skylight, tail bracing and skid. Fittings and camera targets use approximate stations read from these views.
- The [Smithsonian aircraft catalogue](https://www.si.edu/object/nasm_A19280021000) and [AOPA specifications](https://www.aopa.org/news-and-media/all-news/2002/may/pilot/75th-anniversary) agree on the 27 ft 8 in length. A [1929 Smithsonian account, PDF p. 80](https://repository.si.edu/bitstream/handle/10088/18951/SSS_01_True_1929.pdf?isAllowed=y&sequence=1#page=80) gives 27 ft 3 in, a 127 mm difference with no clear datum. The model uses the catalogue value from spinner tip to rudder. The [spinner history](https://www.si.edu/object/spinner-spirit-st-louis-charles-lindbergh-ny-paris-flight-may-21-1927%3Anasm_A19711222000) places the cracked spinner and replacement **before** the Atlantic flight.
- [AOPA's 2002 retrospective](https://www.aopa.org/news-and-media/all-news/2002/may/pilot/75th-anniversary) distinguishes the original from the replica. The model uses nine cylinders, a fixed skid, unbraked wheels, open side windows, a wicker seat back and a wind-driven earth-inductor compass. The [Smithsonian tyre record](https://collections.si.edu/search/detail/edanmdm%3Anasm_A19280021003) and [J-5C description](https://www.thisdayinaviation.com/ryan-nyp-nx211-spirit-st-louis/) supply the tyre and engine diameters.

## Geometry audit

The origin lies midway between the main wheels. Metres increase forward, up and to starboard. The [Clark Y coordinates](https://m-selig.ae.illinois.edu/ads/coord/clarky.dat) from the University of Illinois supply 24 sampled stations per face. The mesh closes the trailing edge, adds shallow fabric sag and rounds the corners to fit Hall's area. The end ribs and the corner radius are estimates.

The test measures the vertices in the level, neutral pose with horizontal propeller blades. Differences are model minus published value, using 0.3048 m per foot. These are fit errors. The rounded historical dimensions cannot establish machining tolerances.

| Measurement | Published | Mesh | Difference |
| --- | ---: | ---: | ---: |
| Span | 46 ft | 14.0208 m | <0.01 mm |
| Chord | 7 ft | 2.1336 m | <0.01 mm |
| Projected wing area | 319 ft² | 29.63443 m² | −0.00164 m² |
| Overall length | 27 ft 8 in | 8.4328 m | <0.01 mm |
| Ground to rudder top, level | 9 ft 10 in | 2.9972 m | <0.01 mm |
| Propeller diameter | 8 ft 9 in | 2.6670 m | <0.01 mm |
| Main tyre diameter | 30 in | 0.7620 m | <0.01 mm |
| Engine diameter across swept rocker covers | 45 in | 1.14312 m | +0.12 mm |

The catalogue does not specify the height datum. The comparison assumes a level fuselage with the propeller horizontal. With the tail down at an estimated 12°, the static aircraft stands about 2.726 m high and the rotating propeller sweeps up to 3.375 m. Neither figure independently verifies the actual parking angle.

## Motion and inspection

The replay integrates engine rpm to turn the two blades and spinner. At speed, translucent annuli approximate shutter blur. The wheels follow the ground run with an estimated 12 s coast after liftoff and 0.1 s spin-up on landing. The rudder angle follows the estimated sideslip on final approach. The compass cups turn with distance. The angular rates of the cups, slip, ice distribution and rate of ice growth are illustrative. The ailerons and elevators are fixed. Instruments, flight gear, material finishes and lettering are simplified. The cockpit has no animated pilot or operational gauges.

Run `node tests/test-spirit-model.mjs` to repeat the checks. Across 194 half-second poses on the two ground runs, the largest main tyre gap above the local plane was 0.287 mm, parked skid gap 0.044 mm and least swept propeller clearance 0.493 m. These measure the local reference plane. Outside the spinner, engine vertices stay at least 142 mm behind the blade envelope across all shaft angles. The tests also check the blade pair, nine cylinder positions, sideslip, ice visibility, sightline to the ice ahead of the underlying wing, engine shutdown and replay after a seek.

In isolated 1,280 × 800 Chromium views, the first name panel cut into the cowling, the skylight floated above the aft wing, and the ice mesh missed the nose of the airfoil. Painting the name directly onto the rolled panel, fitting the skylight to the Clark Y section and wrapping both halves of the ice around the same leading edge fixed those defects. The retest included the underside, head-on and rear views, wheel, cockpit, rudder, propeller and ice close-ups. See the [mission audit](spirit-audit.md) for the built replay and open comparisons.
