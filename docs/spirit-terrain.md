# Spirit of St. Louis · airfields and Atlantic coast

[Mission guide](missions.md#spirit-of-st-louis) · [Site coordinates](../src/spacecraft/spirit-site.mjs) · [Terrain tests](../tests/test-spirit-terrain.mjs)

## The two fields

The [pilot’s account in *We*, pp. 215–225](https://www.gutenberg.org/files/73142/73142-h/73142-h.htm#Page_216) describes the wet departure, the tractor and telephone wires, a turn to avoid trees, the boat, the circuit over Paris and the landing. The elapsed clock begins at takeoff. All obstacle positions and passing times are estimates. The geometry uses metres, geodetic latitude, true bearings and a local east, up, south frame centred on the aircraft.

- **Roosevelt Field** starts at 40.74327° N, 73.60366° W, bearing 090°. The wheels leave the surface 812 m east of this origin. That location fits the [Westbury liftoff monument](https://www.waymarking.com/waymarks/wm18W2F_Liftoff_for_Lindberghs_Spirit_of_St_Louis_East_Garden_City_NY). [Local history](https://patch.com/new-york/gardencity/lindbergh-flight-liftoff-recognition-starts-soar) places the takeoff near the monument and explains the relocation of the old roadside marker. The [departure photograph, runway aerials and notes on Merrick Avenue](https://www.vanderbiltcupraces.com/blog/article/mystery_friday_foto_27_a_take_off_on_long_island) inform the dirt strip, the crossing wires, the open ground and the group of trees ahead. The [airfield history](https://www.airwaysmag.com/new-post/long-gone-new-york-airports) describes seven hangars and about 5,000 ft of packed clay. The first pass modelled 1,370 m of dirt. Extending the western end 154 m behind the local origin gives 1,524 m of clay and keeps the eastern end 40 m short of the line. The aircraft starts its estimated 762 m run 204 m from the western end. The wet surface, ruts, spectators, cars, pole spacing and building layout are illustrative.
- **Le Bourget** uses an estimated centre of 48.95° N, 2.43° E. The [22 May 1927 Daily Iowan, front page](https://dailyiowan.lib.uiowa.edu/DI/1927/di1927-05-22.pdf#page=1) reports a westbound landing. [Waverley Root’s account, p. 321](https://loa-shared.s3.us-west-2.amazonaws.com/static/pdf/Root_Flying_Fool.pdf#page=4) describes a grass field. Cameras see a 270° arrival, a right turn after stopping, hangars, cars and people approaching the aircraft as the propeller slows. The lights represent the evening scene. Accounts differ about the equipment in operation. The approach path, hangars, lights and a small representative crowd are reconstructed. There is no surveyed touchdown position.
- **Local heights** approximate mean sea level. The nearest Mapzen zoom 12 cells at liftoff and the landing field centre read 30.86 m and 42.03 m. The model uses 31 m and 42 m. The departure origin sample is only 25.87 m. Both airfields are levelled within 1.9 km of the field centre for tyre contact, with a smooth return to regional relief by 3.3 km. The procedural surfaces cover the shopping centre and modern operating strip. Surrounding roads, cultivation, roofs and shorelines reflect modern data. Historical shorelines and vertical datum differences remain unverified.

## Checks and limits

The [terrain test](../tests/test-spirit-terrain.mjs) measures the actual model instances over the centreline. At +7 s the tractor and driver reach 2 m. At +16 s the four lines between adjacent poles reach 8 m. The unbanked wheel clearances agree with the pilot’s estimated 15 ft and 20 ft to within 1 mm by construction. The flight test includes bank. Estimates of actual heights, clearance, positions and clock times carry much larger uncertainty.

Projecting the longitude difference from the origin to liftoff on Apollo’s 6,371 km sphere gives 809.934 m, or −2.066 m relative to the 812 m baseline. Using the WGS84 radius of the parallel recovers 812 m within 0.01 mm. This isolates geographic scale. The position was fitted to a commemorative marker, so neither calculation establishes a historical error bound.

The initial browser review at 1,280 × 800 showed open sea during the intended coast views. The revised map includes detailed land and water masks for Cape Breton and southwest Ireland. The highlights moved to +28,800 and +97,750 s along the existing route. The elevation model now reads 62.80 m under the first view and 27.58 m under the second, with sea level ten seconds before the Irish view. The test also checks that each of 808 sampled coastal grid boundary points matches the wider layer. The first tractor and boat views cropped their subjects. Wider framing brought both into view. Shadowing at the wheels and under the spectators, stronger wave detail, and illuminated hangar windows improved the field and water views.

The fishing vessel, its motion and the companion boats are representative. The pass leaves 23 m laterally between boat and aircraft centre. The Paris landmark uses [Eiffel Tower figures, p. 1](https://www.toureiffel.paris/themes/custom/tour_eiffel/assets/Fiches/EN/en_10_la_tour_en_chiffres.pdf#page=1) for the 125 m base, 57, 115 and 276 m platforms and the 318 m antenna height listed for 1924. The lattice and perimeter lamps simplify the [period illumination](https://www.toureiffel.paris/themes/custom/tour_eiffel/assets/Fiches/EN/en_11_la_tour_et_lumiere.pdf#page=1). Advertising lettering and the exact Paris lighting pattern are omitted.

## Imagery and elevation credits

The [bundled maps](../public/spirit/) use longitude and latitude in degrees on WGS84. Bounds are west, south, east, north. Images are north up. Modern colour and relief data give geographic context for a reconstructed 1927 flight.

| WebP | Bounds | Image pixels | Elevation pixels |
| --- | --- | --- | --- |
| west | −76.5, 38.25, −49.5, 51.75 | 6144 × 3072 | 4320 × 2160 |
| east | −13.5, 47.25, 4.5, 54 | 4096 × 1536 | 2880 × 1080 |
| long-island | −73.8, 40.6, −73.2, 40.95 | 2048 × 1536 | Regional |
| cape | −70.47, 41.79, −70, 42.21 | 1024 × 1024 | Regional |
| nova | −66.42, 44.005, −66, 44.385 | 1024 × 1024 | Regional |
| johns | −52.98, 47.4, −52.44, 47.76 | 1024 × 1024 | Regional |
| dingle | −10.65, 51.75, −10, 52.28 | 1024 × 1024 | Regional and Kerry |
| cornwall | −5.89, 50, −5.33, 50.4 | 1024 × 1024 | Regional |
| plymouth | −4.36, 50.21, −4, 50.51 | 1536 × 1536 | Regional |
| cherbourg | −1.92, 49.48, −1.38, 49.84 | 1024 × 1024 | Regional |
| paris | 2.23, 48.816, 2.47, 48.99 | 2880 × 2088 | Regional |
| breton | −60.25, 45.85, −59.75, 46.15 | 2048 × 1536 | 512 × 384 |
| kerry | −10.65, 51.62, −10, 52 | 2048 × 1536 | 512 × 384 |

The two wide maps use [NASA Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/) via NASA GIBS, 500 m product at level 7, 0.0043945° per pixel. The service returned a static composite for the May 2004 request. The image cannot establish weather on either flight day.

The eleven insets use [2021 ESA WorldCover annual Sentinel-2 composites](https://registry.opendata.aws/esa-worldcover-vito-composites/) distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. The 10 m RGBNIR data were cropped, resampled, colour scaled and compressed. The coastal near-infrared channel helps exclude water from the height grids. Tiles are N40W074, N41W071, N42W071, N44W067, N45W061, N45W060, N46W061, N46W060, N47W053, N48E002, N49W002, N50W006, N50W005, N51W011 and N52W011. The seven coastal insets added for Guided Focus use the existing relief grids. They show modern shorelines and settlement patterns.

[Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) in Terrarium format at zooms 8 and 11 were reprojected and resampled into the PNG grids. The decoded elevation in metres is the square of the greyscale value divided by 40. Negative elevations are clamped to sea level. The ocean uses moving procedural wave slopes and reflections without bathymetry. [Terrain provider credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) apply. US 3DEP, GMTED2010 and SRTM courtesy of the US Geological Survey. Global ETOPO1 courtesy of NOAA, National Centers for Environmental Information. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). European relief produced using Copernicus data and information funded by the European Union, EU-DEM layers. UK terrain © Environment Agency copyright and/or database right 2015. All rights reserved.
