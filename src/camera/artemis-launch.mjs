// NASA KSC full launch program, 30 fps ~medium.mp4. First booster flash
// at frame 357059. Index measured frames relative to 03:17:12 (T−69.967).
// Use the middle of a dissolve, and the first new frame of a hard cut.
export const launchEpoch = 357059 / 30;
const met = frame => Math.round((frame - 2099) * 1000 / 30) / 1000;
export const launchCuts = [
  [-60, "perimeter"], [met(515), "icps"], [met(1009), "profile"],
  [met(1501), "skirts"], [met(2147), "overhead"], [met(2245), "lagoon"],
  [met(2551), "closeTrack"], [met(3048), "south"], [met(3234), "closeTrack"],
  [met(3477), "wideTrack"], [met(3762), "south"], [met(3977), "wideTrack"],
  [met(4290), "south"], [met(4931), "aft"], [met(5128), "south"],
  [met(5273), "aft"], [met(5711), "horizon"], [met(6029), "aft"],
  [met(6303), "horizon"], [met(7044), "airborne"],
];

export const launchWindows = {
  perimeter: ["Launch complex · south", -60, 6],
  icps: ["Upper umbilicals · 917", -60, 1.6],
  profile: ["Launcher profile · 907", -60, 3],
  skirts: ["Engine skirts · 808", -60, 1.6],
  overhead: ["Tower · looking down", -60, 5],
  lagoon: ["Across the lagoon", -60, 15.067],
  closeTrack: ["Coast · tight tracking", 15.067, 45.933],
  south: ["Southern range", 31.633, 105.8],
  wideTrack: ["Wide tracking", 45.933, 73.033],
  aft: ["Range · behind the plume", 94.4, 140.133],
  horizon: ["Range · booster trail", 120.4, 164.833],
  airborne: ["Airborne tracker", 164.833, 232.5],
};
