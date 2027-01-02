# Earth, space weather and graphics

[Back to the roadmap](../../roadmap.md)

| Feature | Description | Priority |
| --- | --- | --- |
| [Frame times and replay performance](../frame-performance.md) | Reuse cloud lighting in still, paused views, keep spacecraft meshes indexed and reduce stalls from map uploads and instrument updates. Compare the same six views with and without the profiler. | Complete |
| First use of mission hardware | STS-31 and Artemis now prepare booster exhaust before ignition. Reduce remaining pauses when loading spacecraft models, textures and new materials. | High |
| [Mission surface stability](../mission-depth.md) | Keep painted details visible on curved surfaces and check for overlapping faces in the finished meshes. The [catalogue retest](../mission-depth.md#checks-across-the-catalogue) covers launch sites, spacecraft, aircraft, payloads and lunar rover hardware as well as both Artemis missions. | Complete |
| Day and night terminator | Toggle the daylight boundary and twilight bands on planetary globes and ground-track maps. Mark sunrise and sunset along a spacecraft’s path. | Medium |
| Historical Earth | Extend the 1957 reconstruction of Tyuratam and the Aral Sea to other places and dates. Add archived weather, show source dates in the view and flag gaps filled with modern imagery or estimates. | Medium |
| Live space weather for auroras | Use current solar and geomagnetic observations to drive the intensity and extent of Earth’s auroras. Show the observation time and indicate when the simulator falls back to illustrative activity. | Medium |
| Adaptive graphics quality | Let users set a target frame rate. Gradually adjust 3D resolution and expensive effects as rendering load changes, keeping the interface sharp and preserving manual settings. | Medium |
