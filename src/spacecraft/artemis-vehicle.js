import * as T from "three";
import { launchNoise } from "./launch-clouds.js";
import { createJets } from "./engine-jets.js";
import { hardwareDetail } from "./hardware-detail.js";
import { finishes } from "./artemis-hardware.js";
import { sls } from "./artemis-sls.js";
import { recovery } from "./artemis-recovery.js";
import { orion } from "./artemis-orion.js";
export { artemisWing } from "./artemis-orion.js";

export function createArtemisVehicle(root, turbulence = { value: launchNoise() }, crewed = false) {
  const m = finishes();
  // The daylight cameras stop down for the solid exhaust.
  const jets = createJets(turbulence, crewed ? .24 : 1);
  const launcher = sls(root, m, jets, crewed);
  const upper = root.getObjectByName("ICPS");
  const spacecraft = orion(root, m, jets, turbulence, crewed);
  const parachutes = recovery(root, m);
  if (crewed) root.traverse(node => {
    if (node.userData.inspection) node.userData.inspection.article = "Artemis II";
  });
  const glow = new T.PointLight(0xffba74, 0, 65);
  root.add(glow);
  root.traverse(hardwareDetail(turbulence));
  return flight => {
    const { t, engines } = flight;
    jets.setTime(t, flight.altitude);
    launcher(flight);
    const heat = spacecraft(flight);
    parachutes(flight);
    const flicker = 1 + .065 * Math.sin(41 * t) + .045 * Math.cos(23 * t);
    if (heat > 0) {
      glow.color.setHex(0xff5222);
      glow.position.y = 82.6;
      glow.intensity = heat * 21;
    } else if (engines.icps[0] || engines.oms[0]) {
      glow.color.setHex(engines.icps[0] ? 0x95cbff : 0xffb680);
      // The last RL10 firing is on the independent disposal trajectory.
      glow.position.y = engines.icps[0] ? 63.08 + upper.position.y : 78;
      glow.intensity = (engines.icps[0] * 29 + engines.oms[0] * 14) * flicker;
    } else {
      glow.position.y = -2.1;
      glow.color.setHex(engines.srb[0] ? 0xffba74 : 0x99c8ff);
      glow.intensity = (engines.srb[0] * 810 + engines.rs25[0] * 382) * flicker;
    }
  };
}
