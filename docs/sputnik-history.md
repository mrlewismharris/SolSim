# Sputnik 1 historical audit

The replay follows the R-7 **8K71PS M1-1** from Tyuratam on 4 October 1957 and then **PS-1**, the 83.6 kg satellite. The larger, brighter core was a separate object. The [17 October 1957 flight report](https://rvsn.info/library/docs/doc_1_1028.html) is the main source for the launch and both separations. The transcription identifies the original in the Central Archive of the Russian Ministry of Defence, collection 19, inventory 110сс, file 14, sheets 9–22.

In Mission control, **Recorded** refers to the event time. The angles, lighting and motion between measured points are reconstructions. Open **Jump to phase** to inspect the flight at a specific time.

| Site 1 · T−1.5 s | Booster departure · T+118.7 s |
| --- | --- |
| ![R-7 engines firing through the open bridge deck](media/sputnik-launch.jpg) | ![Three oxygen jets around the core, with the lagging Block V on the right](media/sputnik-staging.jpg) |

## What the evidence supports

| Part of the flight | Evidence and interpretation |
| --- | --- |
| [Site 1](sputnik-site.md) | An August 1957 U-2 image and early R-7 photographs establish the rail approach, service platforms, support arms and open flame channel. The platform turns to align the B–G plane with the 34°37′59.2″ launch azimuth. The exact turntable reading, tank car positions and tower travel remain estimates. |
| [Rocket and satellite](sputnik-vehicle.md) | The 29.167 m stack has 20 main chambers and 12 smaller steering chambers. The 48° nose cap covers a 58 cm sphere with 36 flange studs and two pairs of 2.4 and 2.9 m antennas. The model uses engine-family dimensions and interprets drawings for smaller fittings. |
| [Start sequence](../src/spacecraft/sputnik-events.mjs) | The range team timed preliminary thrust at 6.7 s. The ignition start at T−12.5 s is estimated. From T−4 s the guides on B and G moved about 25 mm each side of centre. Block G accelerated late and the steering system corrected an early pitch error. |
| [Ascent](sputnik-orbit.md#optical-tracking-and-insertion) | The range report gives two short optical tracking intervals and extrapolates a final position to cutoff. The replay fits a smooth trajectory in launch coordinates. **Range log** compares 17 positions converted to altitude and 16 speeds. Select any observation to pause at its timestamp. |
| Booster separation | T+116.38 s shut down the side steering chambers. The lower links released between the command at 116.71 s and the last contact at 116.88 s. The main cutoff command came at 117.005 s. The upper joints released about half a second later. Tracking film showed V and G leaving late. The model follows the report’s likely explanation of a closed oxygen vent on V and a delayed opening on G. |
| Satellite separation | The range report gives T+295.59 s for core shutdown and T+314.5 s for PS-1 release, 18.91 s apart. Pressure readings suggest the core braking nozzle stayed closed. At T+325.44 s the core received a command to open two radar reflectors. The report favours one opening but allows both. The replay opens one. |
| [Orbital flight](sputnik-orbit.md#the-first-three-weeks) | A 50.71° initial argument of perigee gives the reported 0°24′ climb at insertion. The satellite is 228.465 km high at cutoff. Its first subsequent perigee is about 225.3 km, below the often quoted 228 km. The first apogee is about 947 km. |
| [Radio tracking](sputnik-orbit.md#checks-and-limits) | **Radio log** compares 52 distinct crossings of 40° N in October. The replay uses geographic latitude and the IGY orbital elements. The 27 northbound crossings used for the phase fit agree within 0.85 s. The 25 southbound checks agree within 2.4 s. Their timing constrains the flight at one latitude. |
| [Final weeks](sputnik-orbit.md#decay-and-re-entry) | Later observations constrain the shrinking orbit at a few dates. The final three minutes illustrate atmospheric entry. The exact time, ground track and breakup on 4 January 1958 are uncertain. |

## Where the accounts differ

[Afanasyev](https://www.astronaut.ru/bookcase/books/afanasiev3/text/05.htm) gives a main cutoff command at T+294.6 s and insertion at 295.4 s. [Asif Siddiqi](https://www.thespacereview.com/archive/3344-1.html) and [Anatoly Zak](https://www.russianspaceweb.com/sputnik_mission.html) also give 295.4 s. The replay takes the two absolute times for emergency shutdown and satellite departure from sections II and I of the range report. The reported engine shutdown, the end of residual thrust and orbit insertion are closely spaced. The replay joins the orbital path at shutdown.

The [IGY radio tables](https://www.academia.edu/32383860/IGY_Satellite_Report) include a northbound observation at 23:15:37 UT on 25 October. [Short Wave Magazine, November 1957, p. 456](https://www.worldradiohistory.com/UK/Short-Wave-UK/50s/SWM-1957-11.pdf#page=10) describes a weakening, continuous tone near the end. The replay estimates silence at midnight UT on 26 October. The guide plays an archival excerpt on three earlier occasions.

## The 1957 landscape

The orbital view restores the Aral Sea before its large-scale retreat. The [shoreline](../data/aral-1950s.json) uses the late-1950s record from [Natural Earth’s public-domain 1:10m historic lakes](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_lakes_historic.geojson), rounded to four decimal places. The outer ring encloses about 67,500 km² before islands. The [texture](../src/rendering/sputnik-atlas.js) sketches Kokaral, Barsa-Kelmes and Vozrozhdeniya using a [1960 overview](https://commons.wikimedia.org/wiki/File:Aral_sea_map_1960_Rus.png) and the [Aral Sea Encyclopedia](https://www.cawater-info.net/bk/water_land_resources_use/english/english_ver/pdf/aral-sea-encyclopedia.pdf#page=37).

The launch area combines period photography with modern Copernicus terrain and satellite imagery. Later roads and buildings can remain visible. The wider landscape, reduced city lights and clouds are illustrative. The main Earth view and the satellite’s reflection share the restored shoreline and island mask. The two small ground-track maps show the outer shoreline only.

Run `npm run test:sputnik` for the mission checks and `node scripts/sputnik-fit.mjs` to reproduce the orbital fit and the crossing errors.
