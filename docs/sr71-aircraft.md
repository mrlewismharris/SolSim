# SR-71A · record aircraft

[Mission guide](missions.md) · [Flight reconstruction](sr71-flight.md) · [Airframe](../src/spacecraft/sr71-model.js) · [Geometry checks](../tests/test-sr71-model.mjs)

The [FAI interview with Joersz](https://www.fai.org/news/eldon-joersz-meet-fastest-man-air) identifies **17958**, Lockheed SR-71A serial 61-7958. The two cockpits hold the pilot and reconnaissance systems officer. The model has the A's low rear hood, twin J58s, a dorsal refuelling receptacle, two inboard-canted rudders, three landing gear assemblies and a braking parachute. No external stores are shown. The specific sensors aboard on 28 July remain unknown.

## Dimensions and finish

[NASA Dryden FS-2008-6-030-DFRC](https://www.nasa.gov/wp-content/uploads/2021/09/495839main_FS-030_SR-71.pdf#page=3), pp. 3–4, gives dimensions and a three-view drawing. The loft follows the plan and side views, with a spline between fuselage sections and a separate cambered wing. Coordinates in metres run forward, up and starboard from mid-length. The standing datum lies 2.020 m above the runway. The table compares the mesh vertices with the published imperial values, converting with exactly 0.3048 m/ft. Positive means larger in SolSim.

| Quantity | Reference | Measured | Difference |
| --- | ---: | ---: | ---: |
| Length including probe | 107.4 ft | 32.7403 m | +4.8 mm |
| Span | 55.6 ft | 16.9400 m | −6.9 mm |
| Parked height | 18.5 ft | 5.6400 m | +1.2 mm |
| Wheelbase | 37.9 ft | 11.5519 m | <0.1 mm |

These are fit residuals within the half-step of the printed dimensions (15.24 mm). The published numbers do not establish millimetre accuracy. The [US Army Corps of Engineers aircraft characteristics, TSC 13-2](https://transportation.erdc.dren.mil/tsmcx/downloads/Military%20Aircraft%20Characteristics%20TSC%2013-2%20Dec%2013%20Rev%202.pdf#page=363), PDF pp. 361–363, confirms the overall values and gives wheelbase D. Track G (13.5 ft) and the absolute main wheel station E (69.6 ft from the nose) carry an unverified flag. The model uses G and places the main axle 4.70 m aft of centre, about 0.14 m forward of E.

[Beale photographs](https://www.thisdayinaviation.com/tag/beale-air-force-base/) and the [Edwards sequence](https://www.air-and-space.com/Lockheed%20A-12%20YF-12%20SR-71%20Blackbirds.htm) inform the finish. The latter describes the later removal of white lettering. The serial, high-contrast national markings, walk boundaries and access panels are drawn procedurally. The NASA cover photograph is a later reference for the shape and panel pattern only. Individual stencils, wear, colours, seats and crew suits are approximations. Control surfaces and nozzle petals retain a fixed shape. Internal structure, ducting, gear wells and door linkages are simplified.

## Motion and inspection

- [SR-71 inlet development](https://www.enginehistory.org/Convention/2014/SR-71Inlts/SR-71Inlts.shtml) gives full forward below Mach 1.6 and a 26 in (660.4 mm) stroke by Mach 3.2. The replay interpolates linearly. At the reconstructed unstart the starboard jet dims immediately, then its cone extends over half a second before recovery. Side, speed loss, bypass response and transient timing are uncertain. The exhaust uses an illustrative light field with shock cells.
- The [SR-71A flight manual](https://www.scribd.com/document/727525692/SR-71A-Flight-Manual-Expanded), section I, pp. 1-89–1-90, gives the wheel arrangement, fold directions and normal 12–16 s operation. [Aircraft Landing Gear Data](https://ecommerce.aviationeu.supplies/en/index.php?controller=attachment&id_attachment=179#page=36), PDF p. 36, lists 27.5 in main and 25 in nose tyres. A first model folded the main gear towards the nacelles. The corrected assemblies fold inboard, with the forward pair swinging towards the nose. A 65-position sweep checks for crossing or outward travel. Over 82 samples spanning rotation and touchdown, the greatest gap between a main tyre mesh and runway was 1.26 mm or less, and the lowest airframe clearance was 0.387 m.
- The manual's expanded introduction describes a 40 ft chute. A [landing photograph](https://roadrunnersinternationale.com/carpenter/uhc_sr-71mstrbrfjun10.pdf#page=71) shows its colour and attachment area. The illustration approximates the laid-out fabric as a hemisphere with a 7.76 m inflated diameter. The model extends the bridle, spreads individual ribbons and sheds the canopy at 41 m/s. The [museum exhibit description](https://www.flickr.com/photos/rocbolt/51053435673) suggests about 80 knots, while the expanded manual advises release before reaching 55 knots. The deployed dimensions, delays, post-release drag and collapse are estimates. The test checks the ground clearance, initial velocity match, final separation and reset on rewind.
