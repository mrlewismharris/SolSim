# Television at the early Baikonur flights

The [guide schedule](../src/spacecraft/baikonur-archive.mjs) uses excerpts of ground recordings. The surviving edits lack a mission clock. Their placement within each flight is approximate. The guide advances one source second per simulated second within each row. The start is inclusive and the end is exclusive. Gaps return to the ordinary flight cameras without video. The guide links to the original uploads and uses the YouTube player on request.

| Flight and UTC date | UTC in replay | Seconds from launch | Video seconds | Auto view |
| --- | --- | --- | --- | --- |
| Vostok 1 · 12 April 1961 | 06:24:56–06:25:22 | 1076.3–1102.3 | [7–33](https://www.youtube.com/watch?v=C_q307ltuY4&t=7s) | Crew hatch, exterior substitute |
| Soyuz 5 · 16 January 1969 | 11:27:06.5–11:27:13.5 | 102129.7–102136.7 | [6.5–13.5](https://www.youtube.com/watch?v=I5_niJ2Irj8&t=6s) | Tight on the exit hatch |
| Soyuz 5 | 11:27:13.5–11:27:30 | 102136.7–102153.2 | [13.5–30](https://www.youtube.com/watch?v=I5_niJ2Irj8&t=13s) | Looking along the docked vehicles |
| Soyuz 5 | 11:28:41–11:29:08 | 102224.2–102251.2 | [30.5–57.5](https://www.youtube.com/watch?v=I5_niJ2Irj8&t=30s) | Close on the suit above the joint |

## Sputnik 1

[NASA’s account](https://www.nasa.gov/history/sputnik/sputorig.html) describes the TASS announcement after launch on 4 October 1957. No verifiable live launch television was located. The guide keeps [NASA’s beacon recording](https://www.nasa.gov/historical-sounds/) and the waveform. The [three audio cues](../src/spacecraft/sputnik-guide.mjs) illustrate reception at satellite release, first return and tracking. They reuse the same 4.392 seconds.

## Vostok 1

The [Seliger system](https://www.computer-museum.ru/connect/tv_izo.htm) sent 100-line pictures at 10 frames a second to specialists at ground stations. [Boris Molchanov’s account, page 5](https://www.newkorolev.ru/file/sputnik_2012_09.pdf#page=5) describes the two cabin cameras, recording at IP-1 and subsequent reception at Yeniseisk and Yelizovo. [ESA’s chronology](https://www.esa.int/articles/about-us/who-we-are/history/the-flight-of-vostok-1) places the Kamchatka pass around 06:24–06:25 UTC and the public Radio Moscow announcement later in the flight.

The guide pairs the recording with **Out over the Pacific**, near Yelizovo. Which station received these particular images is unknown. [Retro Space HD’s restoration](https://www.youtube.com/watch?v=C_q307ltuY4) combines three image sources, corrects speed and stabilises the picture. The 38.681-second upload includes a title at 6 seconds and credits at 35 seconds. The 26-second selection holds the frontal cabin shot seen at 7, 14, 25 and 33 seconds. The [Vostok view](../src/camera/vostok-broadcast.mjs) holds the outside of the spherical cabin centred on the crew hatch. The model has no corresponding cabin interior.

## Soyuz 4 and 5

[NASA’s mission chronology](https://www.lpi.usra.edu/lunar/documents/NTRS/collection3/NASA_SP_4009-4.pdf#page=401) records live coverage of docking. No authenticated copy of that programme with usable timing was found. The [later docking film](https://www.youtube.com/watch?v=ukskAteBUEg) has an unknown original frame rate and substitutes Kosmos 186 and 188 for undocking. The guide leaves it out.

[Anatoly Zak’s reconstruction](https://www.russianspaceweb.com/soyuz4-soyuz5-eva.html) places live reception at mission control during Yeliseyev’s crossing around 11:20–11:35 UTC. The camera containing film of Khrunov’s earlier crossing drifted away. The [historical replay](soyuz-history.md#rendezvous-and-crew-transfer) uses 11:27 for Yeliseyev’s exit. Only that crossing carries TV. The Planned scenario has no recordings.

In [Retro Space HD’s transfer edit](https://www.youtube.com/watch?v=I5_niJ2Irj8), **the right panel is television** recovered from two Soviet documentaries. The left panel is animation. The right panel looks across the hatch at 6.5 and 13.37 seconds, widens by 13.56 and still shows the longer view at 30.08. At 30.35 it cuts close to a suit, umbilical and handrails. The guide leaves half a second around this edit and resumes in **Between spacecraft**. The excerpt ends before the unverified tail. The edit cannot establish the time of an individual movement.

The [transfer camera](../src/camera/soyuz-broadcast.mjs) uses fixed positions on the Soyuz 4 side looking towards Soyuz 5. The camera mounts, field of view and roll are estimates from the right panel. The first interval starts when the model’s helmet clears the hatch. The third places the moving suit over the joint. [Regression checks](../tests/test-baikonur-tv.mjs) cover guide availability, jumps, rewind, cuts, hatch alignment and helmet sightlines through the actual spacecraft meshes in landscape and portrait.
