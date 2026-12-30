import { createBaikonur } from "./baikonur-models.js";
import { createVostokSite, createRecoverySite } from "./vostok-site.js";
import { createVostokVehicle } from "./vostok-vehicle.js";

let model;
export function drawVostok(...args) {
  model ??= createBaikonur({
    title: "Vostok 1",
    vehicleModel: createVostokVehicle,
    siteModel: createVostokSite,
    recoveryModel: createRecoverySite,
    span: ({ t, e }, height) =>
      t >= e.eject ? 55 : height < 70 ? 62 : t < e.core + 5 ? 39 : t < e.deploy + 8 ? 13 : 5,
  });
  model.render(...args);
  return model;
}
