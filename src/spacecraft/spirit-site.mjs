// Geographic radians, true bearings and metres above MSL. The local X axis
// follows the takeoff or landing run, Z points to the pilot's right.
const rad = Math.PI / 180;
const site = (lat, lon, heading, elevation) => ({
  latitude: lat * rad, longitude: lon * rad, heading: heading * rad, elevation,
});
// Hold the eastern end short of the road. The estimated western end
// lies behind the starting position, independent of the 2,500 ft roll.
const length = 5000 * .3048;
export const roosevelt = {
  ...site(40.74327, -73.60366, 90, 31), length, centre: 1370 - length/2,
  tractorX: 1070, wiresX: 1410,
};
export const bourget = site(48.95, 2.43, 270, 42);
export const tower = site(48.85826, 2.2945, 90, 34);
export const fishery = site(51.29, -12.68, 90, 0);
