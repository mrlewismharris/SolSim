# Spacecraft assets

## Planetary and lunar orbiters

These models use Meshopt compression, WebP textures and adjusted material finishes. Mars Express and Venus Express use the European Space Agency’s OBJ geometry and texture packs from [ESA Science Satellite Fleet](https://scifleet.esa.int/#/model-downloads).

- [Mars Express · ESA](https://scifleet.esa.int/downloads/mars_express/mars_express.obj) as `mex.glb`
- [Venus Express · ESA](https://scifleet.esa.int/downloads/venus_express/venus_express.obj) as `vex.glb`
- [ExoMars Trace Gas Orbiter · NASA Science](https://science.nasa.gov/resource/trace-gas-orbiter-3d-model/) as `tgo.glb`
- [Cassini-Huygens (A) · NASA](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Cassini-Huygens%20%28A%29) as `cassini.glb`, orbiter after probe separation
- [Juno (A) · NASA](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Juno%20%28A%29) as `juno.glb`
- [Lunar Reconnaissance Orbiter (B) · NASA](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Lunar%20Reconnaissance%20Orbiter%20%28B%29) as `lro.glb`
- [Mars Odyssey · NASA](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Mars%20Odyssey) as `odyssey.glb`
- [MAVEN (B) · NASA](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Mars%20Atmosphere%20and%20Volatile%20EvolutioN%20%28MAVEN%29%20%28B%29) as `maven.glb`

- [Mars Reconnaissance Orbiter (MRO) (A) · NASA](https://science.nasa.gov/3d-resources/mars-reconnaissance-orbiter-mro-a/) as `mro.glb`. Repacked with glTF Transform for Meshopt, retaining the original geometry and WebP texture with adjusted material finishes.

## Earth satellite families

3D models by Space Radar ([spaceradar.ai](https://models.spaceradar.ai/)). Copyright © 2026 Space Radar contributors. Used under the [MIT licence](space-radar-LICENSE.txt). See the [source files](https://github.com/Sara-Managed-Projects/space-radar/tree/66aee0d375c3c6e7a49bbf76074aee888b48cc21/site/models), [model references](https://github.com/Sara-Managed-Projects/space-radar/blob/66aee0d375c3c6e7a49bbf76074aee888b48cc21/registry/models.yaml) and [licensing notes](https://github.com/Sara-Managed-Projects/space-radar/blob/66aee0d375c3c6e7a49bbf76074aee888b48cc21/LICENSE-MODELS.md).

SolSim adds material finishes, photovoltaic cell textures and thermal blanket normal maps where applicable, then repacks the geometry with Meshopt. The models represent deployed designs. Variations in payloads and antenna layouts within a series are approximate.

- Communications — `kuiper`, `iridium-next`, `oneweb`, `starlink-v1`, `starlink-v2mini`, `aehf`, `kepler-aether`, `kepler-aether-2`, `aprizesat`. Direct to Cell uses the V2 Mini bus with an illustrative antenna panel. Falcon 9 deployment uses SolSim’s articulated stack.
- Navigation — `gps-iir`, `gps-iif`, `gps-iii`, `beidou-3-meo`, `beidou-3-igso`, `centispace-1` and `centispace-2`. Both CentiSpace designs are illustrative.
- Stations — `tiangong` for the assembled station when selecting Tianhe, and `wentian` and `mengtian` for separate module views.
- Earth observation — `capella-acadia`, `cartosat-2`, `cartosat-3`, `fengyun-2`, `fengyun-3`, `fengyun-3e`, `fengyun-3fh`, `fengyun-3g` and `fengyun-4`.
- CubeSats — `dove` and `lemur` adapt Space Radar’s `cubesat-3u-wings` with a telescope assembly and sensor antennas respectively. Both are illustrative.
- FORMOSAT — `formosat5` and `formosat8a` use visual references. `formosat-7` and `formosat7r` (Triton) illustrate the published dimensions.
- Galileo and GLONASS — `galileo-iov`, `galileo-foc`, `glonass-m` and `glonass-k`. The K design covers K and K1 only.
- Gaofen — `gaofen-6` and `gaofen-7` use photographs of display models. The other designs are illustrative. These include `gaofen-1`, `gaofen-1b` (02–04), `gaofen-2`, `gaofen-3`, `gaofen-4`, `gaofen-5`, `gaofen-5-01a`, `gaofen-8`, `gaofen-9`, `gaofen-11`, `gaofen-12-form` (10R and 12), `gaofen-13`, `gaofen-14` and `gaofen-dm` (Duomo).
- Communications and positioning — `geesat` for groups 1–6, `globalstar-1` and `globalstar-2` for the two Globalstar generations, and `gonets-m`.
- Imaging — `ghgsat-c` for GHGSat-C1 through C8 on the NEMO platform and `grus-1` for GRUS-1A through 1E.
- Communications — `head-1`, the illustrative `head-3-form` and `gsat-6` with its large reflector. Galaxy and GSAT use illustrative [platform assignments](https://github.com/Sara-Managed-Projects/space-radar/blob/66aee0d375c3c6e7a49bbf76074aee888b48cc21/registry/geo-buses.yaml) for `bus-boeing-601`, `bus-boeing-702`, `bus-spacebus-4000b`, `bus-geostar-2`, `bus-i-2k`, `bus-i-3k`, `bus-i-4k` and `bus-i-6k`. Individual payloads vary.
- Galaxy’s `bus-ssl1300` is NASA’s public-domain Space Systems Loral SSL-1300 model, simplified and retextured by Space Radar. SolSim adjusted materials and repacked the [Space Radar version](https://github.com/Sara-Managed-Projects/space-radar/blob/66aee0d375c3c6e7a49bbf76074aee888b48cc21/site/models/bus-ssl1300.glb).
- Earth observation — `grus-3`, `haiyang-1b`, `haiyang-1c`, `haiyang-2a`, `haiyang-2c`, `haiyang-3a`, `haiyang-4`, `hawkeye360-block1`, `hawkeye360-defiant` and `iceye`. ICEYE uses one representative radar configuration across the X series.
- Guowang — `guowang-cast`, `guowang-secm` and `guowang-galaxy` illustrate possible layouts by manufacturer. The [launch groups](https://github.com/Sara-Managed-Projects/space-radar/blob/66aee0d375c3c6e7a49bbf76074aee888b48cc21/site/js/scene/realmodels.js) cover 177 DIGUI spacecraft. Experimental Jishu Shiyan entries retain the generic model.

- Communications and navigation — `inmarsat-3`, `inmarsat-4`, `inmarsat-6`, `irnss`, `kineis`, `o3b` and `o3b-mpower`. The two O3b generations have different antenna layouts.
- Shared geostationary platforms — `bus-eurostar-e3000`, `bus-a2100ax` and `bus-spacebus-4000c` join the existing Boeing 702, SSL 1300, GEOStar-2 and Spacebus 4000B models. These are illustrative matches for Intelsat, JCSAT and Koreasat spacecraft without a more specific model.
- Deployment and observation — `ion-scv`, `iride-eaglet`, `iride-hawk`, `worldview-legion`, `ningxia-1` and `satellogic-newsat`.
- Jilin-1 — `jilin1-shipin` represents video satellites 03–08. The other designs are `jilin1-guangpu`, `jilin1-gf02`, `jilin1-gf03` and `jilin1-kuanfu02`. The `jilin1-gxa`, `jilin1-gf07` and `jilin1-kuanfu01` shapes are illustrative.
- [Space Radar satellite models](https://models.spaceradar.ai/) with SolSim material finishes — `orbcomm-og1` and `orbcomm-og2` distinguish the first and second generations. `planet-pelican` and `qianfan` represent their respective fleets. `sda-t1tl-york` covers the September 2025 York launch only.
- PIESAT — `piesat-1a` and `piesat-1b` illustrate the primary and auxiliary radar spacecraft in each group of four. The [source registry](https://github.com/Sara-Managed-Projects/space-radar/blob/HEAD/registry/models.yaml) identifies the roles and notes the lack of confirmed exterior imagery.

### QPS-SAR through AFR-1

The [platform table](../../src/spacecraft/satellite-platforms.js) lists the 100 additional Space Radar models by filename stem, followed by seven previously included designs with new matches. These MIT-licensed meshes retain their original geometry and Meshopt encoding with adjusted metal and surface finishes. See the [model registry](https://github.com/Sara-Managed-Projects/space-radar/blob/HEAD/registry/models.yaml) for individual references.

NORAD assignments use Space Radar’s [family routes](https://github.com/Sara-Managed-Projects/space-radar/blob/HEAD/site/js/data/familyroutes.js), [spacecraft routes](https://github.com/Sara-Managed-Projects/space-radar/blob/HEAD/site/js/scene/realmodels.js) and [geostationary bus references](https://github.com/Sara-Managed-Projects/space-radar/blob/HEAD/registry/geo-buses.yaml). Illustrative entries include generic platform shapes, inferred layouts and the Gonets-M approximation for Rodnik-S. A shared platform does not establish the payload of an individual satellite.

### Additional catalogue models

The [catalogue model table](../../src/spacecraft/catalogue-models.js) lists 500 distinct GLB files and their NORAD assignments. Of these, 489 are Space Radar designs under the [MIT licence](space-radar-LICENSE.txt). Six are public-domain NASA models processed by Space Radar. The remaining five are original SolSim illustrations. SolSim adjusts material finishes on the imported models.

Assignments follow the [Space Radar registry](https://github.com/Sara-Managed-Projects/space-radar/blob/HEAD/registry/models.yaml), the routes listed above and [CubeSat form factors](https://github.com/Sara-Managed-Projects/space-radar/blob/HEAD/registry/cubesats.yaml). Standard CubeSat, PocketQube and small satellite shapes illustrate size and configuration. Antennas, instruments and deployed panels may differ from the flight hardware. EMISAT uses the HySIS mesh to illustrate their common IMS-2 platform.

- [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources) supplied `sorce`, `tselina2` and `swas` (NASA / Christopher R. Meaney).
- NASA/JPL-Caltech supplied [SMAP](https://smap.jpl.nasa.gov/resources/99/smap-3d-model/) (NASA Visualization Technology Applications and Development), [Jason-3](https://sealevel.jpl.nasa.gov/resources/94/jason-3-3d-model/) and [SWOT](https://swot.jpl.nasa.gov/resources/86/swot-3d-model/).

### Station, platform and launch examples

The [remaining assignments](../../src/spacecraft/catalogue-matches.js) use the Space Radar bus tables above and Jonathan McDowell’s [General Catalog of Artificial Space Objects](https://planet4589.org/space/gcat/tsv/cat/satcat.tsv), 23 December 2026 edition. The ISS module entries show the assembly. Payloads attached to stages can show the stage or the payload alone.

- NASA’s public-domain ISS (D) model, processed by Space Radar, appears as `iss.glb`.
- Space Radar’s [MIT-licensed](space-radar-LICENSE.txt) assets include `progress-ms`, `tianzhou`, `breezem-core`, `fregat`, `debris-box-chunk`, `cubesat-0.5u` and `cubesat-1.5u`.
- Original SolSim illustrations use catalogue body shapes for `orion-38`, `simorgh-stage`, `risat-2b`, `microsat-1wing`, `microsat-3wing` and `cubesat-quarter`. The `catch-1` illustration follows the [CATCH mission description](https://ihep.cas.cn/astro/en/research/sf/io/202510/t20251011_7986713.html). Instrument and panel layouts are approximate.

For 186 objects across 38 launches, [GCAT’s NNA field](https://planet4589.org/space/gcat/web/cat/cols.html) leaves the individual association unresolved. Each launch uses a representative configuration drawn from its payloads. A GCAT serial number alone cannot identify a NORAD object. SolSim labels these examples in the viewer and stops applying them when a live record acquires a specific name.

## Original SolSim models

[Starship Flight 16](https://www.spacex.com/launches/starship-flight-16/) uses original [procedural models](../../src/spacecraft/starship-hardware.js) of Ship 43, Super Heavy Booster 23 and the Pad 2 catch tower. The [mission preview](../missions/starship.jpg) is a SolSim render. Stage profiles, surface finishes, mechanisms, launch site and recovery motion are visual reconstructions.

- Map services and data available from U.S. Geological Survey, National Geospatial Program. [The National Map imagery](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer) supplies the [4.096 km local terrain](../starbase.jpg) and [49.152 km coastal patch](../boca-chica.jpg) centred on [Pad 2](https://www.wikidata.org/wiki/Q136503437). The aerial photography predates the launch. Relief and structures are illustrative.
- The [Flight 16 camera sequence](../../src/camera/starship-broadcast.mjs) estimates views from Space Affairs’ replays of the SpaceX [launch webcast](https://www.youtube.com/watch?v=sZ1Q-9AcoAs) and [return webcast](https://www.youtube.com/watch?v=gF_CCoCEYy8). The in-picture clock and sampled frames set approximate cut times, zoom, roll and framing. The simulator chooses one view during split screens and substitutes an illuminated dispenser view for the dark deployment footage. The guide loads YouTube only on request.
- The [Raptor firing sequence](../../src/spacecraft/raptors.js) reconstructs the engine diagrams and visible ignitions in those replays. Timing and relative brightness are estimates. The dots identify nozzle positions. Engine serials, actual throttle settings and fault states are unknown.
- Around [T+24 seconds](https://www.youtube.com/watch?v=sZ1Q-9AcoAs&t=3133s), changes in plume brightness showed a weak correlation about 22 pixels downstream over 40 ms, with the stack roughly 80 pixels long. This suggests about seven projected stack lengths per second for the moving texture in the [exhaust shader](../../src/shaders/engine-exhaust.js). Camera motion, turbulence and video compression limit the estimate. The footage cannot establish the gas velocity.

The deployed `starlink-v3.glb` illustrates the [Starlink V3 phased arrays](https://starlink.com/updates/starlink-version-3-satellites) and paired solar blankets. The four strips per wing follow [published descriptions of blanket assembly](https://techaptitude.substack.com/p/starlinkthe-artist-known-as-space). [Replay and catalogue hardware](../../src/spacecraft/v3-model.js) adds blanket drive housings, clamps, feed cables and optical apertures. The replay extends the blankets from the stowed position. The bus proportions, panel spacing, terminal locations and thruster placement are estimates.

Five catalogue illustrations use the following references. The deployed shapes and panel layouts are approximate.

- `acs3` uses four sail quadrants and composite booms around the central bus shown in [NASA’s ACS3 overview](https://ntrs.nasa.gov/citations/20205011395).
- `aerocube-6` follows the half-unit body and two wings in the [Aerospace Corporation mission description](https://fcc.report/ELS/Aerospace-Corporation-THE/0311-EX-PL-2014/147843.pdf).
- `bluewalker-3` represents the deployed phased array described in [Nature](https://www.nature.com/articles/s41586-023-06672-7).
- `greencube` illustrates the [3U spacecraft](https://www.nanosats.eu/sat/greencube) with body-mounted cells.
- `novasar-1` uses the panel and support structure shown in [SSTL’s NovaSAR presentation](https://www.imperial.ac.uk/media/imperial-college/research-centres-and-groups/space-lab/public/launch-event/i.-SSTL-British-Innovation-in-Space.pdf).

These models use original geometry. The linked photographs, renderings and diagrams guided the designs. Antenna lengths, surface finishes, panel subdivisions and individual payload details are approximate.

- `fossasat-2e` — white frame, hinged solar wings and body-mounted cells from the [FOSSASat 3U photographs and deployed view](https://www.nanosats.eu/sat/fossasat-3u). Represents the 3U family, including the catalogue spelling FOSSASA-2E23.
- `geoscan-3u` — [Geoscan 3U platform diagrams](https://download.geoscan.ru/site-files/%D0%93%D0%B5%D0%BE%D1%81%D0%BA%D0%B0%D0%BD_3U.pdf) with the [Geoscan-1 camera pair](https://www.geoscan.ru/en/blog/geoscans-space-mission-is-bringing-space-closer-and-making-it-more-accessible). The six spacecraft share this representative payload layout.
- `ghgsat-c12` — [SFL’s C12 and C13 mission description](https://sflmissions.com/sfl-missions-inc-announces-launch-and-successful-deployment-of-two-ghgsat-greenhouse-gas-monitoring-microsatellites/) confirms the NEMO platform. The [earlier NEMO photographs and assembly diagram](https://iaaspace.org/wp-content/uploads/iaa/Scientific%20Activity/conf/sseo2021/berlin2019proceedings.pdf#page=55) informed the two trays, exterior solar cells and telescope.
- `glonass-k2` — panel area, body proportions and paired antenna assemblies from [DLR’s GLONASS-K2 presentation, slides 2–3](https://presentations.copernicus.org/EGU24/EGU24-5714_presentation-h425897.pdf#page=2).
- `hermes-3u` — detector, deployed wings, radio antennas and 3U frame based on the [HERMES Pathfinder component diagram](https://indico.cern.ch/event/1208314/contributions/5269854/attachments/2670317/4629164/20230621_HERMES_ASAPP2023.pdf#page=8).

- `inmarsat-5` — five panels per wing and ion thrusters from [Boeing’s spacecraft description](https://www.boeing.com/content/dam/boeing/boeingdotcom/space/boeing_satellites/pdf/Bkgd_SatFam_Inmarsat-5.pdf). The [ILS mission overview](https://www.ilslaunch.com/wp-content/uploads/2018/09/Inmarsat-5-F1-Mission-Overview-final.pdf) guided the clustered white reflectors and solar array colours.
- `inmarsat-gx5` — foil-covered body, dark oval reflectors and reddish solar wings based on the [Arianespace VA250 illustration](https://sky-brokers.com/wp-content/uploads/2021/01/Arianespace-Launchkit-Inmarsat-GX5.pdf#page=5).
- `intelsat-epic` — shared 35e and 37e design using [Boeing’s 35e reference](https://secure.boeingimages.com/archive/Boeing-Intelsat-35e-EpicNG-702MP-Satellite-2JRSXLJ816_R.html), the [35e engineering statement](https://fcc.report/IBFS/SAT-LOA-20160408-00034/1133117.pdf) and the [related Epic 33e illustration](https://sky-brokers.com/wp-content/uploads/2021/01/Arianespace-Launchkit-Intelsat-IS-36.pdf#page=4). The dish and feed layouts are representative.
- `intelsat-40e` — the Earth-facing TEMPO enclosure and aperture use [NASA’s integration photograph](https://www.nasa.gov/missions/tempo/nasa-air-pollution-sensor-integrated-and-tested-with-commercial-satellite-host/) and the [Maxar host diagram](https://www.epa.gov/system/files/documents/2024-10/thurs820_criteriagas_szykman.pdf#page=22).
- `jcsat-17` — [Arianespace’s deployed view](https://sky-brokers.com/wp-content/uploads/2020/12/Arianespace-Launchkit-SKY-Perfect-Jsat-JCSAT-17.pdf#page=4) and [launch coverage](https://spaceflightnow.com/2020/02/18/ariane-5-deploys-communications-and-environmental-monitoring-satellites/) guided the offset boom and 18 m mesh reflector. Its ribs and wire pattern are simplified.
- `jcsat-18` — dual payload on a [Boeing 702MP](https://sky-brokers.com/wp-content/uploads/2020/12/Boeing-Backgrounder-JCSAT-18Kacific-1.pdf) with the white reflector arrangement from [SKY Perfect JSAT’s illustration](https://storage.googleapis.com/studio-design-asset-files/projects/7kadAYozW3/s-1x1_aab5e79a-3aa8-4f33-9c37-96775980584a.pdf#page=2).

## NASA Earth satellites

Adapted from [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources). Geometry repacked with glTF Transform and gltfpack for Meshopt decoding. Terra uses material colours in place of unavailable external textures.

- [Aqua (B)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Aqua%20%28B%29/Aqua%20%28B%29.glb) as `aqua.glb`
- [Aura (B)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Aura%20%28B%29/Aura%20%28B%29.glb) as `aura.glb`
- [Chandra X-ray Observatory](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Chandra%20X-ray%20Observatory/Chandra%20X-ray%20Observatory.glb) as `chandra.glb`
- [Cyclone Global Navigation Satellite System (CYGNSS)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Cyclone%20Global%20Navigation%20Satellite%20System%20%28CYGNSS%29/Cyclone%20Global%20Navigation%20Satellite%20System%20%28CYGNSS%29.glb) as `cygnss.glb`
- [Fermi Gamma-ray Large Area Space Telescope](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Fermi%20Gamma-ray%20Large%20Area%20Space%20Telescope/Fermi%20Gamma-ray%20Large%20Area%20Space%20Telescope.glb) as `fermi.glb`
- [Global Precipitation Measurement](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Global%20Precipitation%20Measurement/Global%20Precipitation%20Measurement.glb) as `gpm.glb`
- [Hinode (Solar-B)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Hinode%20%28Solar-B%29/Hinode%20%28Solar-B%29.glb) as `hinode.glb`
- [Hubble Space Telescope (A)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Hubble%20Space%20Telescope%20%28A%29/Hubble%20Space%20Telescope%20%28A%29.glb) as `hubble.glb`
- [Ice, Clouds, and Land Elevation Satellite-2 (ICESat-2) (B)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Ice%2C%20Clouds%2C%20and%20Land%20Elevation%20Satellite-2%20%28ICESat-2%29%20%28B%29/Ice%2C%20Clouds%2C%20and%20Land%20Elevation%20Satellite-2%20%28ICESat-2%29%20%28B%29.glb) as `icesat2.glb`
- [Interstellar Boundary Explorer (IBEX)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Interstellar%20Boundary%20Explorer%20%28IBEX%29/Interstellar%20Boundary%20Explorer%20%28IBEX%29.glb) as `ibex.glb`
- [Jason Continuity of Service (Sentinel-6)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Jason%20Continuity%20of%20Service%20%28Sentinel-6%29/Jason%20Continuity%20of%20Service%20%28Sentinel-6%29.glb) as `sentinel6.glb`
- [Landsat 8](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Landsat%208/Landsat%208.glb) as `landsat8.glb`
- [Magnetospheric Multiscale (MMS) (B)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Magnetospheric%20Multiscale%20%28MMS%29%20%28B%29/Magnetospheric%20Multiscale%20%28MMS%29%20%28B%29.glb) as `mms.glb`
- [Orbiting Carbon Observatory (OCO) 2](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Orbiting%20Carbon%20Observatory%20%28OCO%29%202/Orbiting%20Carbon%20Observatory%20%28OCO%29%202.glb) as `oco2.glb`
- [Solar Dynamics Observatory](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Solar%20Dynamics%20Observatory/Solar%20Dynamics%20Observatory.glb) as `sdo.glb`
- [Suomi National Polar-orbiting Partnership (Suomi NPP)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Suomi%20National%20Polar-orbiting%20Partnership%20%28Suomi%20NPP%29/Suomi%20National%20Polar-orbiting%20Partnership%20%28Suomi%20NPP%29.glb) as `suomi.glb`
- [Swift](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Swift/Swift.glb) as `swift.glb`
- [Terra](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Terra/Terra.glb) as `terra.glb`
- [Time History of Events and Macroscale Interactions During Substorms (THEMIS)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Time%20History%20of%20Events%20and%20Macroscale%20Interactions%20During%20Substorms%20%28THEMIS%29/Time%20History%20of%20Events%20and%20Macroscale%20Interactions%20During%20Substorms%20%28THEMIS%29.glb) as `themis.glb`
- [Tracking and Data Relay Satellites (TDRS) (C)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Tracking%20and%20Data%20Relay%20Satellites%20%28TDRS%29%20%28C%29/Tracking%20and%20Data%20Relay%20Satellites%20%28TDRS%29%20%28C%29.glb) as `tdrs.glb`
- [Transiting Exoplanet Survey Satellite (TESS) (B)](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Transiting%20Exoplanet%20Survey%20Satellite%20%28TESS%29%20%28B%29/Transiting%20Exoplanet%20Survey%20Satellite%20%28TESS%29%20%28B%29.glb) as `tess.glb`
- [GRACE B](https://github.com/nasa/NASA-3D-Resources/blob/master/3D%20Models/Gravity%20Recovery%20and%20Climate%20Experiment%20%28GRACE%29%20%28B%29/Gravity%20Recovery%20and%20Climate%20Experiment%20%28GRACE%29%20%28B%29.glb) as `grace.glb`
- [NASA GOES spacecraft](https://science.nasa.gov/mission/goes-spacecraft-3d-model/) as `goes.glb`
