import { createBaikonur } from "./baikonur-models.js";
import { soyuz5 } from "./soyuz-events.mjs";
import { createSoyuzSite } from "./soyuz-site.js";
import { createSoyuzVehicle } from "./soyuz-vehicle.js";
import { createSnowField } from "./soyuz-field.js";
import { separationAttitudes } from "../camera/soyuz-broadcast.mjs";

let model;
export function drawSoyuz(...args) {
  model ??= createBaikonur({
    title: "Soyuz 5",
    heading: soyuz5.heading,
    vehicleModel: createSoyuzVehicle,
    siteModel: createSoyuzSite,
    recoveryModel: createSnowField,
    release: separationAttitudes,
    span: ({ t, e, dockingRange }, height) =>
      t >= e.rescue ? 36 : t >= e.land - 8 ? 12 : t >= e.drogue ? 52 : height < 70 ? 69 : t < e.core + 5 ? 44
        : t < e.deploy + 8 || dockingRange < 16 ? 18 : t < e.release + 10 ? 10 : 4,
  });
  model.render(...args);
  return model;
}
