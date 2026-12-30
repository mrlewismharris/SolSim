# Vostok-K and 3KA No. 3

[Mission guide](missions.md#vostok-1) · [Flight history](vostok-history.md) · [Launch and landing sites](vostok-site.md) · [Hardware checks](../tests/test-vostok-vehicle.mjs)

## Launcher dimensions

The [Gagarin Cosmonaut Training Centre](https://www.gctc.ru/main.php?id=921) identifies the three stages, thrust chambers and steering jets. [Baturin et al., *Мировая пилотируемая космонавтика*, 8K72K table, PDF p. 13](https://lk.astronautilus.pl/temp/pfa/MPK-small.pdf#page=13) gives dimensions to the millimetre. Heights below are measured from the common plane of the twenty main exits. The serial on the central stage follows the [NIIP-5 report, document 158, p. 54](https://epizodsspace.airbase.ru/bibl/pervyi-pilotiruemyi/pp_book2.pdf#page=54).

| Part | Model dimensions | Visible interfaces |
| --- | --- | --- |
| 8K72K No. E10316 | 38.360 m tall, 10.303 m across fins | Four side blocks surround the sustained core |
| B, V, G, D | 19.825 m each, 2.68 m nominal diameter | Two lower links and a ball joint at 19.741 m on each side block |
| A | 28.75 m including the lattice | Upper ring at 28.72 m with seats extending to 28.75 m |
| E | 2.980 m stage, 2.576 m maximum tank diameter | Recessed payload mount at 31.73 m, nozzle lip at 28.32 m |
| Two-piece fairing | 6.63 m including a 3.075 m nose | 1.23 × 1.85 m access opening centred at 34.36 m |

[Minakov’s reconstruction](https://modelist-konstruktor.com/aviacziya/raketa-podnyavshaya-v-kosmos-yu-gagarina), especially the [upper elevation](https://modelist-konstruktor.com/img/8568/3.jpg) and [engine plan](https://modelist-konstruktor.com/img/8568/4.jpg), informs the aperture, 1.286 m lattice and skin profiles. The [training centre’s spacecraft article](https://www.gctc.ru/main.php?id=296) gives a 2.58 m shroud diameter. The reconstruction uses Minakov’s 2.70 m outer envelope to clear the stowed aerials and reinforcing hoops. The opening faces the net between two support arms. Its precise bearing, the side assigned to each contact and the smaller fittings are inferred.

The [R-7 lower stages](sputnik-vehicle.md) have four main chambers per engine, two verniers per RD-107 and four on the RD-108. The replay changes the booster length, support geometry, steering and release sequence for this flight. NIIP-5 pp. 63–64 constrain the steering periods and peak excursions. The sinusoidal phases and ramps are illustrative. Block E adds one RD-0109 and four nozzles fed by turbine exhaust. Its ignition lights the lattice while Block A still carries the load.

## What separates

Elapsed seconds use the [flight clock and contact records](vostok-history.md#at-site-1-and-on-the-way-up). The lower locks retract over an estimated 0.1 s from T+119.84. Each booster swings about its nose until contact opens. B and V use their respective 120.68 and 120.70 s contacts. G and D mirror them. All four vent jets push the freed noses outward. The two fairing halves start 80 ms apart. The reconstructed opening speed reaches 3.9 m/s per half. Block A drops away under an assumed relative acceleration of 4.3 m/s². Block E separates ten seconds after cutoff and drifts aft at about 1.65 m/s.

These are short relative motions in the vehicle frame. The replay stops drawing the side stages 48 s after the split command, the shroud halves 20 s after release, the core after 45 s and Block E after about 90 s. Their velocities, rotations and subsequent trajectories lack independent measurements. The [range report, pp. 59–61](https://ru.djvu.online/file/c5OWKbCfqjM34) fixes several event times much more precisely than the motion.

## Spacecraft

The [museum description](https://ar.culture.ru/en/subject/vostok-1) gives a 2.30 m sphere with three 1 m hatches, three windows, the Vzor sight and sixteen nitrogen nozzles. The sphere sits at 33.86 m. Hatch No. 1 lifts briefly during the switch check. This 26.35 s illustration compresses the work. The shell has actual openings and recessed seats so the interior remains visible after the hatch and parachute cover leave.

The two opposed cones carry a radiator with individual shutters, a solar sensor, [sixteen spherical bottles](https://aero.und.edu/space/_files/docs/colloquium-series/2007-02-26.pdf#page=18) and the 1,600 kgf TDU-1. The training centre lists fifteen antennas. Their lengths, deployment angles and stagger are estimates. The [display hardware](https://three.jsc.nasa.gov/vision/SpaceflightHistory.pdf#page=21) informs the finishes. Flight colours, cabin fittings and the surfaces hidden between modules are uncertain. The capsule’s Earth reflection uses the moving horizon, lighting and shoreline textures.

[Four metal bands](https://sheba.spb.ru/za/samolet-orbita-1992.htm) hold the sphere against an annular bearing. They meet at a [pyrotechnic lock on the crown](https://imwerden.de/pdf/istorichesky_archiv_2001_2__ocr.pdf#page=69). The replay approximates the released bands as hinged arcs. It places the antenna pivots at the bottle ring. The exact attachment points and the movement of the loose strips are uncertain.

The [OKB-1 account of braking](vostok-history.md#braking-descent-and-two-landings) informs the residual jet and delayed separation. The equipment module stays attached during the spin. Its final departure at about 1.1 m/s is reconstructed for 36 s. The entry glow follows the air-relative velocity. Intensity scales with speed cubed times the square root of density divided by nose radius, following the [Sutton–Graves relation, equation 8](https://ntrs.nasa.gov/api/citations/20140010735/downloads/20140010735.pdf#page=56). The char transition is illustrative.

## Two recoveries

[ESA’s chronology](https://www.esa.int/articles/about-us/who-we-are/history/the-flight-of-vostok-1) gives two seconds between the hatch and seat. The model resolves the training centre’s 20 m/s ejection into 19 m/s sideways and 6.245 m/s upwards. This inclination is inferred. The pilot track is represented by the seat and harness. The seat separates at main opening. The reserve streams before filling and the NAZ survival kit falls away. The two orange canopies and white capsule main follow [Gagarin’s account, volume 1, pp. 482–484](https://ru.djvu.online/file/npXvqXn7zV0PS).

The training centre gives capsule parachute areas of 1.5, 18 and 574 m² and pilot areas of 2, 83.5 and 56 m². Each canopy starts from a hemisphere with that fabric area. Gores, vents, line lengths, inflation and collapse are approximations. Detached covers, seat and pack leave the local display after 8–10 s. The sphere and harness remain separately selectable through landing.

## Measured checks and limits

Run `node tests/test-vostok-vehicle.mjs` and `node tests/test-sputnik-vehicle.mjs`. The Vostok test checks the rendered geometry against the table, casts rays through the fairing, counts active jets and compares joint velocities 1 ms either side of release. It checks band clearance every 10 ms and seat vertices against the 490 mm clear radius every 5 ms during exit, verifies both ground contacts within 1 mm of the model datum and seeks back from landing to orbit and pad.

The first browser inspection found the sphere invisible. Two shader patches declared different gradients under the same GLSL variable names. The reflection now computes UV gradients in its own function. The regression checks the combined shader and the transition from reflective to charred skin.

The Vostok mesh spans 38.360001 × 10.303000 m. Apollo’s Saturn V mesh at its replay scale of 8.53 spans 110.7775 m vertically, 0.1351 m above [NASA’s 363 ft](https://science.nasa.gov/resource/apollo-11-launch/) converted to metres. That difference lies within half a foot. The Vostok fit measures agreement with design inputs. **Greater physical accuracy than Apollo remains unverified** at the available precision.

The [mission card](../public/missions/vostok.jpg) is a separate 900 × 480 ray-traced rendering of the model at T+1,060 s. The camera, roll, sunlight and backdrop are illustrative. The globe and reflections use modified [Solar System Scope](https://www.solarsystemscope.com/textures/) Earth and cloud textures under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with additional cloud variation and atmospheric light.
