# Soyuz 5 · recovery terrain

[Mission guide](missions.md#soyuz-5) · [Return estimates](soyuz-history.md#the-two-returns) · [Audit](soyuz-audit.md)

Each replay uses a 16 km square of the Kazakh steppe. The historical centre approximates the reported landing southwest of Kostanay. The planned centre illustrates the intended Karaganda region. [The recovery account](https://www.russianspaceweb.com/soyuz5-landing.html) establishes the broad locations. Neither point is a surveyed touchdown coordinate.

| Scenario | Centre | Sentinel-2 Level-2A scene and red band | Skadi centre elevation | Grid relief relative to centre |
| --- | --- | --- | --- | --- |
| Historical | 51.55° N, 62.30° E | [41UMT · 26 January 2024](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_41UMT_20240126_0_L2A) · [B04.tif](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/41/U/MT/2024/1/S2B_41UMT_20240126_0_L2A/B04.tif) | 276 m | −31.66 to +11.69 m |
| Planned | 49.97° N, 72.65° E | [42UYA · 29 January 2024](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_42UYA_20240129_0_L2A) · [B04.tif](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/42/U/YA/2024/1/S2A_42UYA_20240129_0_L2A/B04.tif) | 494 m | −38.58 to +114.93 m |

## Imagery

We compared January acquisitions over the historical footprint. On 26 January, [scene classification](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/41/U/MT/2024/1/S2B_41UMT_20240126_0_L2A/SCL.tif) marked 638,788 of the 800 × 800 nearest-neighbour samples as snow or ice and 1,212 as medium-probability cloud. On [11 January](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/41/U/MT/2024/1/S2A_41UMT_20240111_0_L2A/SCL.tif) thin cirrus covered 92.3%. We chose the clearer image.

Snow tends to saturate the true-colour product. The separate 10 m B04 band retains field boundaries and river courses. Rasterio reprojected it to WGS 84 (EPSG:4326) with cubic resampling. Bounds and pixel spacing are in degrees.

| Scenario | West, south, east, north | Longitude × latitude step |
| --- | --- | --- |
| Historical | 62.18467, 51.47810, 62.41533, 51.62190 | 0.0001441625 × 0.000089875 |
| Planned | 72.53814, 49.89805, 72.76186, 50.04195 | 0.000139825 × 0.0000899375 |

The intermediate grayscale value is `floor(0.016 × B04)`. The historical crop uses an exact 1600 × 1600 target grid. Warp rounding produced 1601 × 1601 samples on Planned. Both [WebP textures](../public/soyuz/) are 1600 × 1600. Allow roughly one pixel for resampling alone. Snow colour and contrast are illustrative. Modern field patterns and snow cover may differ from January 1969.

Contains modified Copernicus Sentinel data (2024). [Copernicus Sentinel terms](https://cds.climate.copernicus.eu/licences/ec-sentinel).

## Elevation and contact

The [terrain generator](../scripts/soyuz-terrain.mjs) reads one-arcsecond Skadi HGT tiles [N51E062](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N51/N51E062.hgt.gz), [N49E072](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N49/N49E072.hgt.gz) and [N50E072](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N50/N50E072.hgt.gz). Unpack them together and run `node scripts/soyuz-terrain.mjs <directory>` from the repository root. Bilinear interpolation over the same bounds gives 257 × 257 heights at nominal 62.5 m intervals. The generator subtracts the centre height (EGM96) and stores signed little-endian centimetres. This encoding precision exceeds the survey accuracy.

The [renderer](../src/spacecraft/soyuz-field.js) aligns the grid east and south, adds spherical curvature and fades the edge from 4.6 to 7.95 km. Measured relief blends in between 80 and 315 m from the centre. The centre stays fixed to the landing coordinates as the descent track curves. The surrounding winter tint, local snow ridges, crust, stems and contact shading are procedural. Contact uses a level patch at zero relative height.

[Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/), accessed 30 December 2026. [Attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) — United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.

## Tracks in the snow

The [recovery sequence](soyuz-history.md#after-the-crash) uses the historical landing field. Five prints stay within 2.2 m of the capsule centre. Four more trails begin at the rescuers’ touchdown points and lead back towards the capsule. Their bearings, spacing and length are illustrative.

The [trail mesh](../src/spacecraft/soyuz-footprints.js) samples the same terrain triangles as the snow surface. A dark sole, an uneven raised rim and a brief scattering of snow mark each contact. Each impression is about 29 cm long. The [replay clock and gait](../src/spacecraft/soyuz-search.mjs) control the visible portion of each of the five indexed meshes, including when the viewer rewinds. The capsule remains the origin of the scene throughout.
