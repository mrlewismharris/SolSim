// Ground elapsed time from NASA SP-4029, Apollo 11, pp. 113–119.
// Prelaunch holds use elapsed UTC, not the stopped countdown clock.
const start = Date.UTC(1969, 6, 16, 13, 32);
const seconds = (text) =>
  text.split(":").reduce((n, x) => 60 * n + Number(x), 0);
const log = `
guidance -16.968 Guidance release
start -8.9 S-IC start command
ignite -6.4 First F-1 ignition
countdown -5 Final countdown
thrust -1.6 All engines ready
zero 0 Range zero
release 0.30 Hold-down release
lift 0.63 Liftoff
yaw 1.7 Tower clearance yaw
yawEnd 9.7 Yaw complete
pitch 13.2 Pitch and roll
rollEnd 31.1 Roll complete
sound 1:06.3 Mach 1
maxq 1:23 Max Q
bend 1:31.5 Peak bending load
centre 2:15.2 Centre engine cutoff
pitchEnd 2:40 Pitch complete
meco 2:41.63 S-IC cutoff
split 2:42.3 First stage separation
second 2:44 S-II ignition
ring 3:12.3 Interstage release
escape 3:17.9 Escape tower release
guidance2 3:24.1 Iterative guidance
apex 4:59.1 S-IC apogee
centre2 7:40.62 S-II centre cutoff
impact 9:03.7 S-IC impact · est.
seco 9:08.22 S-II cutoff
split2 9:09 Second stage separation
third 9:12.2 S-IVB ignition
ullage 9:21 Ullage case release
apex2 9:47 S-II apogee
parkCut 11:39.33 S-IVB cutoff
park 11:49.33 Earth parking orbit
level 11:59.3 Local horizontal
nav 13:21.1 Orbital navigation
impact2 20:13.7 S-II impact · est.
prep 2:34:38.2 Restart preparation
restart 2:44:08.2 Restart command
tli 2:44:16.2 TLI burn
tliEnd 2:50:03.03 S-IVB cutoff
injection 2:50:13.03 Translunar injection
turn 3:05:03.9 Transposition attitude
detach 3:15:23 Columbia separates
rcs 3:17:04.6 Separation burn
rcsEnd 3:17:11.7 Separation cutoff
dock 3:24:03.7 Dock with Eagle
extract 4:17:03 Extract Eagle
evade 4:40:01.72 Evasive burn
evadeEnd 4:40:04.65 Evasive cutoff
slingTurn 4:41:07.6 S-IVB slingshot attitude
vent 4:51:07.7 Hydrogen vent
dump 5:03:07.6 Oxygen dump
dumpEnd 5:04:55.8 Dump complete
sling 5:37:47.6 S-IVB slingshot burn
slingEnd 5:42:27.8 APS cutoff
tv 10:32:00 First TV recording
tvEnd 10:48:00 Recording ends
mcc 26:44:58.64 Outbound correction
mccEnd 26:45:01.77 Correction cutoff
tv2 30:28:00 TV broadcast
tv2End 31:18:00 Transmission ends
tv3 33:59:00 TV broadcast
tv3End 34:35:00 Transmission ends
tv4 55:08:00 TV broadcast
inspect 55:30:00 Eagle inspection
tv4End 56:44:00 Transmission ends
returnCM 57:55:00 Return to Columbia
balance 61:39:55 Equal gravity point
loi 75:49:50.37 Lunar orbit insertion
loiEnd 75:55:47.90 LOI cutoff
aristarchus 77:13:00 Aristarchus sighting
tv5 78:20:00 Lunar broadcast
flyby 78:42:00 S-IVB lunar flyby
tv5End 79:00:00 Transmission ends
circ 80:11:36.75 Circularisation burn
circEnd 80:11:53.63 Circularisation cutoff
prepLM 95:20:00 Final descent preparations
checkLM 97:45:00 Eagle systems check
ready 100:00:00 Checks complete
undock 100:12:00 Eagle undocks
sep 100:39:52.90 Columbia separation burn
sepEnd 100:40:01.90 Separation cutoff
doi 101:36:14 Descent orbit insertion
doiEnd 101:36:44 Insertion cutoff
acquisition 102:17:17 Eagle data acquired
radar 102:20:53 Landing radar
align 102:24:40 Abort guidance aligned
yawLM 102:27:32 Communications yaw
settle 102:32:58 Propellant settling
pdi 102:33:05.01 Powered descent
fixed 102:33:31 Fixed throttle
faceUp 102:37:59 Face-up rotation complete
alarm1 102:38:22 1202 alarm
updates 102:38:45 Radar updates enabled
alarm2 102:39:02 1202 alarm
throttle 102:39:31 Throttle recovery
approach 102:41:32 Approach phase
antenna 102:41:37 Radar antenna shift
holdLM 102:41:53 Attitude hold
autoLM 102:42:03 Automatic guidance
alarm3 102:42:18 1201 alarm
scale 102:42:19 Low radar scale
alarm4 102:42:43 1202 alarm
alarm5 102:42:58 1202 alarm
aim 102:43:09 Landing point revised
holdAlt 102:43:13 Altitude hold
manual 102:43:22 Rate of descent control
badRadar 102:44:11 Radar data lost
goodRadar 102:44:21 Radar restored
low 102:44:28 Low fuel light
dust 102:44:35 Dust visible
badRadar2 102:44:59 Radar data lost
goodRadar2 102:45:03 Radar restored
touch 102:45:39.90 Tranquility Base
shutdown 102:45:41.40 Descent cutoff
evaGo 104:40:00 EVA approved
evaPrep 106:11:00 EVA preparations
hatch 109:07:33 EVA hatch opens
porch 109:19:16 Commander on porch
mesa 109:21:18 Equipment bay deployed
tvMoon 109:22:00 First clear lunar TV
ladder 109:23:28 Foot of ladder
step 109:24:15 Armstrong’s first step
examine 109:24:48 Surface examination
lowerCam 109:26:54 Camera lowered
camera 109:30:23 Camera mounted
photo 109:30:53 Surface photography
sample 109:33:58 Contingency sample
sampleEnd 109:37:08 Sample secured
exit 109:39:57 Aldrin begins egress
ladder2 109:41:56 Aldrin at ladder
secondStep 109:43:16 Aldrin on surface
plaque 109:52:19 Plaque unveiled
read 109:52:40 Plaque reading
pan 109:59:28 TV panorama
tripod 110:02:53 TV camera positioned
wind 110:03:20 Solar wind experiment
flag 110:09:43 US flag planted
mobility 110:13:15 Lunar mobility tests
call 110:16:30 Presidential call
callEnd 110:18:21 Call ends
bulk 110:20:06 Bulk sample collection
gear 110:34:13 Landing gear inspection
bulkEnd 110:35:36 Bulk sample secured
bay 110:53:38 Science bay opens
seismic 110:55:42 Seismometer deployed
laser 111:03:57 Retroreflector deployed
data 111:08:39 Seismic data received
littleWest 111:10:55 Traverse to Little West crater
rocks 111:11:00 Documented samples
windEnd 111:20:00 Solar wind foil retrieved
inside 111:29:39 Aldrin inside
transfer 111:35:51 Samples transferred
inside2 111:37:00 Armstrong inside
close 111:39:13 EVA hatch closes
discard 114:05:00 Equipment discarded
ascent 124:22:00.79 Lunar liftoff
insert 124:29:15.67 Ascent stage cutoff
csi 125:19:35 Coelliptic burn
csiEnd 125:20:22 Burn cutoff
cdh 126:17:49.60 Height adjustment
cdhEnd 126:18:07.40 Height burn cutoff
tpi 127:03:51.80 Terminal approach burn
tpiEnd 127:04:14.50 Approach cutoff
trim1 127:18:30.80 Rendezvous trim 1
trim2 127:33:30.80 Rendezvous trim 2
brake 127:36:57 Braking
tpf 127:46:09.80 Final approach burn
tpfEnd 127:46:38.20 Final cutoff
station 127:52:05.30 Stationkeeping
redock 128:03:00 Dock with Columbia
commander 129:20:00 Commander enters Columbia
pilot 129:45:00 LM pilot enters Columbia
jettison 130:09:31.20 Eagle jettison
finalSep 130:30:01 Final separation burn
finalEnd 130:30:08.10 Separation cutoff
tei 135:23:42.28 Trans-Earth injection
teiEnd 135:26:13.69 TEI cutoff
homeTrim 150:29:57.40 Return correction
homeEnd 150:30:07.40 Correction cutoff
tv6 155:36:00 TV broadcast
tv6End 155:54:00 Transmission ends
tv7 177:10:00 TV broadcast
tv7End 177:13:00 Transmission ends
tv8 177:32:00 TV broadcast
tv8End 177:44:00 Transmission ends
sm 194:49:12.70 Service module release
entry 195:03:05.70 Atmospheric entry
visual 195:07:00 Aircraft sighting
ship 195:08:00 Ship radar contact
drogue 195:12:06.90 Drogue deployment
mains 195:13:00 Main chutes · est.
report 195:13:22 Main chutes reported
voice 195:14:00 Recovery beacon
final 195:17:24 1,500 feet reported
splash 195:18:35 Pacific splashdown
upright 195:26:15 Capsule upright
collar 195:32:00 Flotation collar
open 195:49:00 Hatch opened
egress 195:57:00 Crew egress
hornet 196:21:00 Aboard USS Hornet
end 196:26:00 Mobile quarantine`;
export const apollo11 = {
  id: "apollo11",
  motion: "Reconstructed",
  title: "Apollo 11",
  name: "Columbia & Eagle",
  vehicle: "Saturn V",
  site: "Kennedy · LC-39A",
  start,
  notes: {
    entry: "Columbia enters over the dark Pacific, heat shield first.",
    drogue: "The drogue parachutes steady Columbia in the predawn light.",
    splash: "Columbia splashes down about nine minutes before sunrise.",
  },
  events: [
    ["pad", (Date.UTC(1969, 4, 20, 16, 30) - start) / 1000, "Crawler rollout"],
    ["arrive", (Date.UTC(1969, 4, 20, 23, 46) - start) / 1000, "Pad 39A"],
    ["terminal", -145920, "Terminal countdown"],
    ["hold", -77520, "T−9 h hold"],
    ["resume", -37920, "Countdown resumes"],
    ["hold2", -18120, "T−3½ h hold"],
    ["resume2", -12600, "Countdown resumes"],
    ...log
      .trim()
      .split("\n")
      .map((row) => {
        const [key, time, ...label] = row.split(" ");
        const title = label.join(" ");
        return [key, seconds(time), title, title.includes("est.") ? "Reconstructed" : "Recorded"];
      }),
  ],
};
export const events = Object.fromEntries(
  apollo11.events.map(([key, t]) => [key, t]),
);
