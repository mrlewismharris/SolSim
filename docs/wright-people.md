# The crew at the rail

[Mission guide](missions.md) · [Airframe and controls](wright-airframe.md) · [People](../src/spacecraft/wright-people.js) · [Clothing and articulation](../src/spacecraft/wright-tailoring.js) · [Plate camera](../src/spacecraft/wright-photograph.js) · [Tests](../tests/test-wright-people.mjs)

## What the records establish

The [Library of Congress chronology for 17 December 1903](https://www.loc.gov/collections/wilbur-and-orville-wright-papers/articles-and-essays/the-wilbur-and-orville-wright-timeline-1846-to-1948/1901-to-1910/) counts five witnesses in addition to the two experimenters. Three came from the life-saving station. The scene has seven original, fictional figures demonstrating those roles. The historical names in the guide identify the people in the written record and archival photographs. The models have invented faces and builds. The same figures demonstrate each job across the four trials, even when the people doing them changed.

| Role | Evidence | Interpretation in the replay |
| --- | --- | --- |
| Prone operator | The [Smithsonian control description](https://www.smithsonianmag.com/air-space-magazine/the-1903-wright-flyer-3867542/) places the elevator lever on the left, the engine control on the right and the hips in the warping cradle. | The left glove follows the rotating handle. The right grips a transverse bar. The hips shift with the cradle while the toes bear on the aft footrest. The breathing, glance, bracing and impact response are estimated. |
| Wing attendant | The [first dry plate, LC-DIG-ppprs-00626](https://www.loc.gov/pictures/item/00652085/) shows the right wing after release. The catalogue specifies the forward upright. The [National Park Service account](https://www.nps.gov/articles/wright-brothers.htm) explains how the headwind kept the ground speed low enough to run alongside. | The left hand steadies the upright until the modeled liftoff. The fingers uncurl, the arm retracts and the runner slows and steps away. Release time, individual steps and the repetition on later runs are estimates. |
| Camera operator | The [Library of Congress exhibition](https://www.loc.gov/exhibits/dreamofflight/dream-achieve.html) describes a tripod camera focused in advance and a witness operating the shutter. [Wright State, MS-1 Series 20](https://wright.libraryhost.com/repositories/2/archival_objects/219249) identifies a Korona camera using 5 × 7 inch dry plates. | The fixed wooden tripod carries a bellows camera with a 127 × 177.8 mm plate, brass fittings and a pneumatic release. The squeeze is timed only for the first exposure. Camera fittings, operator stance and hand choice are illustrative. |
| Four more witnesses | [David McCullough, *The Wright Brothers*, pp. 103–105](https://news.wttw.com/sites/default/files/article/file-attachments/Wright%20Brothers%20EXCERPT.pdf#page=2) describes the five witnesses, winter clothing and rubber shutter bulb. | The other four figures stand off the left side of the rail, clear of the first photograph. Their positions, shifts of weight and sight lines are reconstructed. |

The [Library of Congress account of the 1889 uniform](https://blogs.loc.gov/inside_adams/2026/08/coastguard/) distinguishes surfmen’s single-breasted coats from keepers’ double-breasted coats. The three station roles use single rows of plain buttons. A [1902 photograph of the Kill Devil Hills station](https://www.loc.gov/resource/ppprs.00600/) shows lighter clothing on another occasion. The dark winter palette, gloves, fabrics and personal accessories are estimates. All meshes and cloth textures are procedural. The archival photographs serve as references.

## Checking the first photograph

A pinhole fit to the full [glass negative](https://hdl.loc.gov/loc.pnp/ppprs.00626) uses the rail, forward outer posts and attendant as landmarks. The estimated lens is 9.8 m behind the stationary truck, 10.16 m to its right and 1.30 m above the sand. The horizontal view points 0.447 radians left of the rail. The replay moves the virtual eye 0.15 m forward along this sight line so the brass lens stays clear. The camera position and estimated exposure at 0.95 s after lift are coupled to the assumed flight path. A single image cannot determine them uniquely.

McCullough gives about 30 ft from the rail end on p. 105. The fitted ground distances to the two ends are about 45 ft and 96 ft. The replay prioritizes the visible rail and airplane geometry. The camera location remains uncertain.

The following checks use the replay’s **First photograph** camera at 1×, with the full 1200 × 865 plate aspect and no interface offset. Each error is a two-dimensional distance from a manually selected pixel, measured from the upper left. The head point is 0.15 m above the head joint. The stance point is the runner’s position projected on the sand between the feet.

| Landmark | Reference pixel (x, y) | Error, px |
| --- | --- | ---: |
| South and north ends of the rail | (50, 522), (732, 447) | 10.17, 7.91 |
| Starboard forward upright, bottom and top | (957, 381), (952, 289) | 9.82, 8.19 |
| Port forward upright, bottom and top | (405, 413), (400, 332) | 18.29, 17.48 |
| Crown and stance of the attendant | (1050, 360), (1057, 453) | 15.00, 14.76 |

The eight landmarks have a radial RMS error of **13.29 px** and a maximum of **18.29 px**. These points helped fit the shot, so the residuals measure agreement with that fit. They provide no independent estimate of historical trajectory accuracy. The [flight test](../tests/test-wright-flight.mjs) checks the actual wingtips separately at a different image size.

## Checking movement and contact

Run `node tests/test-wright-people.mjs`. Each figure has a weighted mesh with joint positions evaluated from the current clock. The sleeves blend across elbows, the coat hem follows both thighs and the hands can release a grip separately from the wrist. Each step has a fixed contact point in the sand. The same footfall schedule places the impressions, including on reverse playback.

- Across 11,584 poses at 60 Hz, the maximum model-space grip and cradle discrepancy and the change in the tested limb lengths were each below 0.001 mm. The attendant’s peak hand speed was 3.96 m/s. These checks concern joint targets. They do not measure historical gestures or guarantee every cloth triangle clears every fitting.
- A 90 Hz outsole check from 8 s before the first lift through 2.67 s after it found 795 consecutive flat-foot comparisons with no drift. The highest sole clearance was 0.145 m. Both soles were more than 1 cm above the sand for at most 0.056 s continuously. The prone figure’s toe clearance from the footrest was within 0.4 mm.
- Direct seeks and rewinds through lift, release, shutter actuation and landing reproduced the same bone transforms, bulb compression and visible tracks. At 1280 × 720, close-up review found the skull showing through the cap, the trousers breaking through the coat and missing shadows beyond the moving shadow map. The revised crown, weighted skirt and projected ground shadows were rechecked in the controls, attendant, camera station and low truck views.
- Measuring the deformed index finger relative to the palm isolates the grip from the swing of the arm. From 0.10 s before lift to 0.25 s after, the attendant's fingertip region moved more than 24 mm. The same region on the demonstrator's glove stayed within 0.001 mm of its original position in the grip frame through the elevator check at 3.8 s. One bending joint per glove and different weights per finger approximate the release. Cloth near the knuckles can stretch.

## Close-up review

The controls view at 2× showed a coarse shirt front, disappearing lapel edges and little separation between skin, leather and wool under the wing. The revised figures have overlapping collars, waistcoats and stitched gloves. A shared material uses separate surface masks and a repeating herringbone texture for colour and relief. Eye movements and blinks use the mission clock. In the camera station view at 1.5× the folds now form a continuous pleated surface, grain follows the wooden lens board and the convex front element reflects the horizon. The 1280 × 720 retest also covered the attendant holding the upright and walking clear. These details are illustrative, particularly the individual faces and expressions.

Compared with the [Apollo 11 suit rig](../src/spacecraft/apollo-suit.js), this scene adds visible finger movement, eye blinks and simultaneous contact with multiple moving controls. The single surviving first-flight view cannot verify the motion between poses. The accuracy of human motion relative to Apollo 11 remains unverified.
