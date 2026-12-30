# Vostok 1 at Tyuratam and Smelovka

[Mission guide](missions.md#vostok-1) · [Flight history](vostok-history.md) · [Vehicle](vostok-vehicle.md)

## Launch table

**Site 1 · aerial** shows the railway entering from the west and the exhaust channel opening east. The replay uses the [GCAT coordinates](https://planet4589.org/space/gcat/data/tables/lp.html) for GIK-5 LC1, 45.9203° N, 63.3423° E. [Gammal and Tuchin, table 3](https://m.mathnet.ru/php/getFT.phtml?jrnid=ipmp&option_lang=rus&paperid=3312&what=fullt) give 125 m for the launch site. The local ground mesh uses the rail approach at roughly 114 m on the elevation grid as a reference for **relative** relief. It levels out to meet the apron. The replay sets pad altitude to zero. The engine exits hang 6.3 m below the deck over a 41 m deep trench. The [site reconstruction](sputnik-site.md#historical-layout) documents these R-7 installation dimensions.

The [flight assignment, document 108, section IV, p. 429](https://ru.djvu.online/file/npXvqXn7zV0PS) gives an aiming azimuth of 34°37′59.2″ clockwise from north. The model rotates the turntable 10.37° from its rail alignment to place the B–G plane on this bearing. The four support shoes stand 18 m above the engine exits. The orientation of the hatch between two boosters is inferred from the direction of the trench.

The [Gagarin Cosmonaut Training Centre](https://www.gctc.ru/main.php?id=296) describes a net over the channel, intended to catch a seat ejected near the ground. [The 2011 Gagarin bulletin, p. 40](https://epizodyspace.ru/bibl/press-byulleten-gagarin/press_bull_3-2011.pdf#page=40) describes metal mesh with a water supply. A [recollection of the installation](https://zn.ua/personalities/gagarin-mog-ne-vernutsya-iz-kosmosa-_.html) puts its mesh spacing near 40 cm. Look for the brackets on the east lip of the foundation. The net's 12.8 × 24 m extent, sag, water pipe and exact placement are illustrative. The replay keeps it in place through liftoff. It does not simulate an abort.

## The structures clear the stack

The [photographs of the stairs, lift, upper gantry and hatch](https://www.russianspaceweb.com/vostok1_launch.html) and [account of the March dress rehearsal](https://www.russianspaceweb.com/vostok-3ka-2.html) establish a lift on the mobile gantry. The often reproduced launch film may show the July 1960 prototype. The model uses the April crew access photos for the equipment. The boarding deck is 32.96 m above the engine exits. The lift runs along the inclined truss. At withdrawal, two halves of the walkaround deck slide apart to clear the cylindrical shroud. The boom then tilts and the carriage rolls west. The deck split, boom travel, carriage position, speed and shape of the smaller fittings are estimates.

The [Kedr–Zarya 1 voice record, pp. 442–446](https://ru.djvu.online/file/npXvqXn7zV0PS) uses Moscow time, three hours ahead of UTC. The calls are recorded to the minute. Each fixes a reported condition or command. The intervening motion is reconstructed.

| UTC | Report | Replay |
| --- | --- | --- |
| 04:58 | Technicians will check hatch contacts again | The hatch moves out and back. This short illustration omits individual bolt work. |
| 05:15 | Service platforms lowering | The lift descends over 54 s. Which platform caused the vibration in the cabin is uncertain. |
| 05:35–05:37 | Erector withdrawal announced, then boom confirmed clear | The deck opens and the boom tilts. The carriage continues down the track. |
| 05:40 | Service trusses moving away | The two access towers fold down over 66 s. The four load-bearing arms remain in place. |
| 06:06 | Cable mast already clear during pressurisation | Its 4 s motion starts at T−32 s. |

The [NIIP-5 launch report, p. 59](https://epizodsspace.airbase.ru/bibl/pervyi-pilotiruemyi/pp_book2.pdf#page=59) records the guides and support arms moving together. At T+0.4 s the trusses had turned 3.5°–4.1°. The replay reaches **3.779°**, 0.021° below the midpoint of the reported spread. This is a fitted point. The stop at T+2.01 s, the individual trajectories and the air connector withdrawal before release are estimates. The 1957 replay uses a different guide sequence.

## Terrain and imagery

The launch region reuses the [registered aerial photography, Sentinel tiles and GLO-30 elevation grid](sputnik-site.md#ground-and-imagery), with daylight exposure and floodlights off. The public-domain U-2 frame dates from August 1957. It predates the Vostok equipment. The 10 m Sentinel-2 local image and the roughly 43.5 m downrange mosaic use modified Copernicus Sentinel data from 4 October 2024. Later roads and structures can remain visible. The launch table and trench fade into the photograph between 1.5 and 2.3 km altitude. The local relief merges into the regional imagery between 3 and 7.5 km. The [late-1950s Aral Sea outline](sputnik-history.md#the-1957-landscape) approximates the 1961 shoreline. Full elevation and imagery credits, coverage and licence terms appear in the linked site reconstruction.

## Two separate landings

[OKB-1 report 154, p. 42](https://epizodsspace.airbase.ru/bibl/pervyi-pilotiruemyi/pp_book2.pdf#page=42) places the capsule on the ground at 07:48 UTC and the pilot at 07:53 UTC. It gives the pilot's position as 51°16′ N, 45°59′ E, about 1.5 km from the capsule. [Gagarin’s account, pp. 482–484](https://ru.djvu.online/file/npXvqXn7zV0PS) estimated the separation at roughly 4 km from the air. The model adopts the engineering report's distance. It puts the capsule northwest of the pilot, toward the Volga. The bearing is uncertain.

A local field mesh in metres shares the flight's 40° landing reference axis and zero-height datum. [The regional heritage record](https://gauk-npc.ru/gagarin/) and Gagarin's description inform the damp ploughed soil, neighbouring fields, road, gully, house and river. No high-resolution local photograph or surveyed height grid is bundled for Smelovka. The furrows, river course, buildings and height variations are illustrative. Terrain detail fades in over 13 s after ejection and blends into the global map between 5.4 and 9.4 km from the pilot's landing point. Both touchdown patches use the same datum when switching cameras.

Run `node tests/test-vostok-site.mjs` for the support bearings, net alignment, clearance around the shroud, truss rotation, terrain handoff, rewind and recovery. The test samples 61 instants during the erector's two-minute withdrawal and checks the aerial camera's sightlines at 14 heights on the stack at ignition. It then casts rays to the fields from the capsule and the harness under both camera selections. Its 2 mm ground-contact tolerance measures registration of the meshes. The historical coordinates are only given to the nearest arcminute. Run `node tests/test-sputnik-site.mjs` for the common civil works and the 1957 equipment.
