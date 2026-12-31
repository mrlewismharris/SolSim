# Beale Air Force Base and the Edwards speed course

The [speed record flight](sr71-flight.md) uses three nested elevation grids, four georeferenced summer images and a separate runway. The meshes and aircraft share a local east, up, south frame in metres. All maps are bundled for offline playback.

## The airfield in July 1976

- [NASA's runway study, Appendix C, printed p. 157](https://ntrs.nasa.gov/api/citations/19710002760/downloads/19710002760.pdf#page=162) describes Beale's 12,000 × 300 ft concrete strip. The heading calls it runway 16, but the survey lists 14/32, approach 32 and rubber removal at the 14 end. A [1975–81 Beale controller's account](https://www.sr71.us/srre2020.htm) also describes Blackbirds taking off on 14. The replay uses **14/32** on this evidence. The direction used on record day remains uncertain.
- [FAA records via AirNav, runway 15/33](https://www.airnav.com/airport/KBAB) supply the modern alignment. We place the northwest threshold at 39°09.102622′ N, 121°26.601072′ W at 34.35 m above mean sea level. True bearing is about 161.35°. The [USAF field diagram](https://aeronav.faa.gov/d-tpp/2613/00771AD.PDF) and the USDA photograph locate the east apron, service buildings, tower and approaches. Today's magnetic designation differs from the 1970s marking.
- The pavement is 3,657.6 × 91.44 m. The study gives a 1% transverse crown and 1967 grooves ¼ inch wide at 1 inch intervals over the middle 140 × 10,800 ft. The shader resolves the grooves at close range and averages them at greater distances. The first 3.81 m either side of centre are level for wheel contact. The remaining width falls 1%. For the two ground rolls the centreline is level, simplifying the survey's changing longitudinal grades. The southeast threshold is 2.32 m lower in today's records.
- Painted numerals, rubber deposits, lights, individual hangar bays and the control cab are reconstructions. The tower position is estimated at 1,745 m along and 803 m left of the departure line. Its highest aerial is 46.5 m above the model field. At the reconstructed overflight the aircraft origin clears that tip by 64.15 m. Neither the 1976 tower's precise shape nor the clearance on the actual flight has been established. The [Army Corps district history, p. 201](https://www.spk.usace.army.mil/Portals/12/documents/history/Sacramento-District-History-Book-1929-2004.pdf#page=201) describes later construction at Beale.
- The runway geometry covers today's painted strip. Off the strip, modern development, aircraft on the apron, taxiway details, roads, cultivation, lake levels and some photographed roofs remain in the images. The imagery does not establish weather or surface conditions in 1976. The colour and surface grain are interpreted, especially beyond the detailed insets.

## Registration and comparison with Apollo 11

The [Apollo flight model](../src/spacecraft/apollo-orbit.js) uses a 6,371 km sphere for positions near the Cape. On the same Beale baseline, advancing 3,657.6 m on that sphere ends 6.34 m from the modern FAA southeast threshold at 39°07.229470′ N, 121°25.789365′ W. The [Beale model](../src/spacecraft/sr71-terrain.js) projects the same segment onto the local WGS84 tangent plane and misses by **0.41 m horizontally**. This isolates the coordinate conversion. Both endpoints informed the alignment, so this measures geometric consistency. It cannot estimate Apollo's actual pad error or the aircraft's historical track error.

The runway deck resolves markings at 0.12 × 0.22 m per texel. The surrounding Beale photograph has approximately 2.25 × 2.17 m spacing across 6.9 × 6.7 km. The [Cape atlas](../src/earth/aerial.js) has about 4.4 m pixels across its 9 km field and finer 1.1 and 0.27 m insets around LC-39A. These are texture spacings. Finer drawings do not establish more precise historical evidence.

[Terrain tests](../tests/test-sr71-terrain.mjs) check the two thresholds, width, crown, terrain clearance, ground roll, tower pass and all 1,462 grid boundary vertices. The initial northern apron blend displaced 17 vertices by up to 3.86 m. Blending to the enclosing grid after levelling the apron brought every boundary discrepancy below 2 mm. At 1,280 × 800 the development render showed soft ground on climb and over the course. Extending the valley coverage and adding the Edwards image resolved the field boundaries at 120 s and Rogers Dry Lake at 2,130 s. Repeat views included engine and runway cameras at −20 and −10 s, the overhead at 15 s, the tower at 4,957 and 4,960 s and rollout at 5,212 and 5,260 s.

## Imagery and elevation credits

The maps in `public/sr71/` use WGS84 geographic bounds, north at the top. Images were resampled to a shared longitude and latitude grid per region and compressed as WebP. The two Sentinel insets derive from 10 m true-colour rasters.

| Asset | Longitude and latitude bounds | Source |
| --- | --- | --- |
| `apron.webp` · 3,072² | 121.473–121.393° W, 39.106–39.166° N | [USDA National Agriculture Imagery Program](https://planetarycomputer.microsoft.com/dataset/naip), California, 11 July 2024, 60 cm. US Department of Agriculture Farm Service Agency imagery via Microsoft Planetary Computer. Quarter-quadrangles 3912153 SW and SE, 3912161 NW and NE. |
| `local.webp` · 3,072² | 121.8–121.0° W, 38.78–39.40° N | [Sentinel-2B L2A 10SFJ](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_10SFJ_20240717_0_L2A), 17 July 2024. About 22 m per pixel. |
| `edwards.webp` · 2,048² | 118.07–117.39° W, 34.65–35.21° N | [Sentinel-2A L2A 11SMU](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_11SMU_20240726_0_L2A), 26 July 2024. About 30 m per pixel. |
| `california.webp` · 5,120 × 4,096 | 130.5–108° W, 27–45° N | [NASA Worldview](https://worldview.earthdata.nasa.gov/?v=-130.5,27,-108,45&t=2019-07-20) via NASA GIBS, Terra MODIS corrected reflectance true colour, 20 July 2019. The 250 m tile set at level 7 gives 0.0043945° pixels, about 400 × 489 m near Edwards. |

Contains modified Copernicus Sentinel data (2024). See the [Sentinel data licence](https://cds.climate.copernicus.eu/licences/ec-sentinel) and [AWS Sentinel archive](https://registry.opendata.aws/sentinel-2-l2a-cogs/).

NAIP imagery courtesy of USDA Farm Production and Conservation – Business Center, Geospatial Enterprise Operations. See [NAIP terms of use](https://developers.google.com/earth-engine/datasets/catalog/USDA_NAIP_DOQQ#terms-of-use).

The elevation source is [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) in Terrarium format at zooms 8, 12 and 13. United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data from NOAA. Mexico terrain data from INEGI, Continental relief, 2016. See [provider credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

`relief.bin` stores three north-first grids of signed little-endian metres, rounded after averaging in geographic coordinates. The regional grid is 769² over the MODIS bounds, the valley grid 257² over 121.64–121.24° W and 38.98–39.29° N, and the field grid 257² over the apron bounds. Heights use the source orthometric elevations as approximate MSL. Vertical datum differences among source grids are unresolved. The field is levelled separately to the runway datum. Heights below −100 m are clipped and this surface does not model bathymetry.
